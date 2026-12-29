import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/data/repository', () => import('../helpers/localRepositories'))
import { createPinia, setActivePinia } from 'pinia'
import { deleteDB } from 'idb'
import { closeDb, DB_NAME } from '@/db/schema'
import { useValueHistoryStore } from '@/stores/valueHistory'
import { ValueSnapshotRepository } from '@/db/repository'
import { buildBackup, parseBackup } from '@/domain/backup'
import { emptyPortfolio } from '@/db/seed'
import { defaultSettings } from '@/stores/settings'

beforeEach(async () => {
  await closeDb()
  await deleteDB(DB_NAME)
  setActivePinia(createPinia())
})
afterEach(async () => {
  vi.restoreAllMocks()
  await closeDb()
  await deleteDB(DB_NAME)
})

describe('Währung in Tageswerten und Backups', () => {
  it('mischt beim Laden keine verschiedenen Währungen', async () => {
    const store = useValueHistoryStore()
    await store.load('depot', 'USD')
    await store.record('depot', 100, 'USD', new Date('2026-09-10T12:00:00Z'))
    await new ValueSnapshotRepository().put('depot', '2026-09-09', 80, 'EUR')
    await store.load('depot', 'USD')
    expect(store.snapshots).toEqual([{ date: '2026-09-10', total: 100, currency: 'USD' }])
    await store.record('depot', 125, 'EUR', new Date('2026-09-10T12:00:00Z'))
    await store.load('depot', 'EUR')
    expect(store.snapshots).toContainEqual({ date: '2026-09-10', total: 125, currency: 'EUR' })
    await store.load('depot', 'USD')
    expect(store.snapshots).toEqual([{ date: '2026-09-10', total: 100, currency: 'USD' }])
    expect(await store.exportAll('depot')).toHaveLength(3)
    await store.load('anderes', 'EUR')
    expect(store.snapshots).toEqual([])
    expect(store.backtest).toEqual([])
  })

  it('importiert frühere Tage, behält eigene und sichert die Herkunft im Backup (T-224)', async () => {
    const store = useValueHistoryStore()
    await store.record('depot', 100, 'EUR', new Date('2026-09-10T12:00:00Z'))
    await store.importDays(
      'depot',
      [
        { date: '2022-01-01', total: 70, transfers: 20 },
        { date: '2026-09-10', total: 999, transfers: 0 },
      ],
      'EUR',
    )
    const expected = [
      { date: '2022-01-01', total: 70, currency: 'EUR', imported: true, transfers: 20 },
      { date: '2026-09-10', total: 100, currency: 'EUR' },
    ]
    expect(store.snapshots).toEqual(expected)

    const backup = buildBackup(
      emptyPortfolio('Depot', 'EUR'),
      defaultSettings('depot'),
      new Map(),
      'test',
      '2026-09-10T12:00:00.000Z',
      await store.exportAll('depot'),
    )
    const restored = parseBackup(JSON.stringify(backup))
    expect(restored.ok && restored.backup.valueHistory).toEqual(expected)
  })

  it('lädt Tageswerte beim erneuten Aufbau nur für ein anderes Depot oder eine andere Währung', async () => {
    const store = useValueHistoryStore()
    const reads = vi.spyOn(ValueSnapshotRepository.prototype, 'findByPortfolio')
    await store.ensure('depot', 'EUR')
    await store.ensure('depot', 'EUR')
    expect(reads).toHaveBeenCalledTimes(1)
    await store.ensure('depot', 'USD')
    await store.ensure('anderes', 'USD')
    expect(reads).toHaveBeenCalledTimes(3)
    await store.load('anderes', 'USD')
    expect(reads).toHaveBeenCalledTimes(4)
  })

  it('behält den Rückblick, wenn der Live-Abgleich die Tageswerte desselben Depots neu lädt (T-160)', async () => {
    // Der Rückblick hängt an den Kursverläufen, nicht an den Tageswerten. Ein
    // Neuladen der Tageswerte leerte ihn, und niemand rechnete ihn neu: Das
    // Diagramm blieb ohne Depotlinie, bis jemand die Seite neu lud.
    const store = useValueHistoryStore()
    await store.load('depot', 'EUR')
    store.computeBacktest([
      {
        units: 2,
        points: [
          { date: '2026-09-09', close: 10 },
          { date: '2026-09-10', close: 11 },
        ],
      },
    ])
    expect(store.backtest).toHaveLength(2)

    await store.load('depot', 'EUR')
    expect(store.backtest).toHaveLength(2)

    await store.load('anderes', 'EUR')
    expect(store.backtest).toEqual([])
  })

  it('erhält Depotwährung und Geldschwellen und verwirft nicht zuordenbare Tageswerte', () => {
    const portfolio = emptyPortfolio('USA', 'USD')
    portfolio.amountSettings!.securityBuffer = { mode: 'absolute', value: 100 }
    const backup = buildBackup(
      portfolio,
      defaultSettings(portfolio.id),
      new Map(),
      'test',
      '2026-09-10',
      [{ date: '2026-09-10', total: 200, currency: 'USD' }],
    )
    const raw = {
      ...backup,
      valueHistory: [
        ...backup.valueHistory,
        { date: '2026-09-09', total: 180, currency: 'EUR' },
        { date: '2026-09-08', total: 999 },
      ],
    }
    const result = parseBackup(JSON.stringify(raw))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.backup.portfolio).toMatchObject({
      baseCurrency: 'USD',
      amountSettings: { securityBuffer: { value: 100 } },
    })
    expect(result.backup.valueHistory).toEqual([
      { date: '2026-09-09', total: 180, currency: 'EUR' },
      ...backup.valueHistory,
    ])
    expect(
      parseBackup(JSON.stringify({ ...raw, portfolio: { ...portfolio, baseCurrency: 'ZZZ' } })).ok,
    ).toBe(false)
  })
})
