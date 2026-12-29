/**
 * Tests für den Settings-Store — Schwerpunkt: gespeicherte Einstellungen aus
 * einer älteren Fassung dürfen die App nicht stolpern lassen.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/data/repository', () => import('../helpers/localRepositories'))
import { createPinia, setActivePinia } from 'pinia'
import { deleteDB } from 'idb'
import { defaultLinks, defaultSettings, useSettingsStore, withDefaults } from '@/stores/settings'
import { SettingsRepository } from '@/db/repository'
import { closeDb, DB_NAME } from '@/db/schema'
import type { Settings } from '@/types/portfolio'

beforeEach(async () => {
  setActivePinia(createPinia())
  await closeDb()
  await deleteDB(DB_NAME)
})

afterEach(async () => {
  await closeDb()
})

describe('withDefaults', () => {
  it('übernimmt einen gespeicherten Referenzindex und verwirft einen unvollständigen', () => {
    const index = {
      isin: 'IE00BK5BQT80',
      symbol: 'VWCE.DE',
      name: 'FTSE All-World',
      currency: 'EUR',
    }

    expect(withDefaults({ referenceIndex: index }).referenceIndex).toEqual(index)
    // Aus einem Backup oder einer fremden Fassung: ohne Währung keine Linie.
    const broken = {
      symbol: 'VWCE.DE',
      name: 'FTSE All-World',
    } as unknown as Settings['referenceIndex']
    expect(withDefaults({ referenceIndex: broken }).referenceIndex).toBeNull()
    expect(withDefaults({}).referenceIndex).toBeNull()
  })

  it('ergänzt fehlende Verweise', () => {
    const stored: Partial<Settings> = {
      activePortfolioId: 'p1',
      securityBuffer: { mode: 'absolute', value: 5000 },
    }
    const merged = withDefaults(stored)

    expect(merged.links.length).toBeGreaterThan(0)
    expect(merged.securityBuffer).toEqual({ mode: 'absolute', value: 5000 })
  })

  it('behält vorhandene Werte bei', () => {
    const stored: Partial<Settings> = {
      activePortfolioId: 'p1',
      bands: { lowerPercent: 3, upperPercent: 7 },
    }
    expect(withDefaults(stored).bands).toEqual({ lowerPercent: 3, upperPercent: 7 })
  })

  it('überschreibt eigene Verweise nicht', () => {
    const customLinks = [
      {
        id: 'meiner',
        label: 'Meiner',
        urlTemplate: 'https://x.test/{isin}',
        appliesTo: [],
        enabled: true,
      },
    ]
    expect(withDefaults({ links: customLinks }).links).toEqual(customLinks)
  })

  it('füllt Teilangaben in verschachtelten Feldern auf', () => {
    const merged = withDefaults({ refresh: { autoOnLoad: false } as Settings['refresh'] })
    expect(merged.refresh.autoOnLoad).toBe(false)
    expect(merged.refresh.staleAfterMinutes).toBe(60)
  })

  it('legt ohne gespeicherten Puffer keinen Betrag fest', () => {
    // Jede Vorgabe wäre geraten: Ein fester Betrag ist für das eine Depot die
    // Hälfte und für das nächste ein Vielfaches.
    expect(withDefaults({ activePortfolioId: 'p1' }).securityBuffer.value).toBe(0)
  })

  it('kommt mit einem völlig leeren Datensatz zurecht', () => {
    const merged = withDefaults({})
    expect(merged.bands.lowerPercent).toBe(6)
    expect(merged.links.length).toBe(defaultLinks().length)
  })
})

describe('useSettingsStore — load', () => {
  it('übernimmt fremde Einstellungen ohne sie erneut zu speichern', async () => {
    const store = useSettingsStore()
    await store.load('p1')
    const repository = new SettingsRepository()
    await repository.save({ ...store.settings, bands: { lowerPercent: 4, upperPercent: 12 } })

    await store.refreshFromServer()

    expect(store.settings.bands).toEqual({ lowerPercent: 4, upperPercent: 12 })
  })

  it('legt beim Erststart die Vorgaben an', async () => {
    const store = useSettingsStore()
    await store.load('p1')

    expect(store.loaded).toBe(true)
    expect(store.settings.activePortfolioId).toBe('p1')
    expect(store.settings.links.length).toBeGreaterThan(0)
  })

  it('ergänzt Verweise in einem alten Datensatz und schreibt sie zurück', async () => {
    // Datensatz ohne `links`, wie ihn eine ältere Fassung hinterlassen hätte.
    const repository = new SettingsRepository()
    const stored = defaultSettings('p1')
    delete (stored as Partial<Settings>).links
    await repository.save(stored as Settings)

    const store = useSettingsStore()
    await store.load('p1')

    expect(store.settings.links.length).toBeGreaterThan(0)
    const reloaded = await repository.load()
    expect(reloaded?.links.length).toBeGreaterThan(0)
  })
})

describe('useSettingsStore — Verweise', () => {
  it('speichert geänderte Verweise dauerhaft', async () => {
    const store = useSettingsStore()
    await store.load('p1')

    await store.setLinks([
      {
        id: 'nur-einer',
        label: 'Nur einer',
        urlTemplate: 'https://x.test/{isin}',
        appliesTo: ['stock'],
        enabled: true,
      },
    ])

    const saved = await new SettingsRepository().load()
    expect(saved?.links).toHaveLength(1)
    expect(saved?.links[0]?.id).toBe('nur-einer')
  })

  it('setzt auf die Vorgaben zurück', async () => {
    const store = useSettingsStore()
    await store.load('p1')
    await store.setLinks([])

    await store.resetLinks()

    expect(store.settings.links).toEqual(defaultLinks())
  })

  it('die Vorgaben trennen ETF- und Aktien-Profile', () => {
    const links = defaultLinks()
    const etfProfile = links.find((link) => link.id === 'extraetf-etf')
    const stockProfile = links.find((link) => link.id === 'extraetf-stock')

    expect(etfProfile?.appliesTo).toEqual(['etf'])
    expect(stockProfile?.appliesTo).toEqual(['stock'])
    expect(etfProfile?.urlTemplate).toContain('etf-profile')
    expect(stockProfile?.urlTemplate).toContain('stock-profile')
  })

  it('der Meldefonds-Nachweis gilt nur für Fonds', () => {
    const oekb = defaultLinks().find((link) => link.id === 'oekb-meldefonds')
    expect(oekb?.appliesTo).toEqual(['etf'])
  })
})

describe('withDefaults — Meldungs-Zähler', () => {
  it('gibt neuen Datensätzen einen Zähler', () => {
    expect(withDefaults({ activePortfolioId: 'p1' }).ui.notificationSeconds).toBeGreaterThan(0)
  })

  it('behält eine gespeicherte 0 — Meldungen sollen dann stehen bleiben', () => {
    // 0 ist ein gültiger Wert, kein „nicht gesetzt". Ein `||`-Rückfall hätte
    // ihn stillschweigend überschrieben.
    const stored: Partial<Settings> = {
      activePortfolioId: 'p1',
      ui: {
        notificationSeconds: 0,
        historyPeriod: 'month',
        statusLabels: { buy: '', sell: '', hold: '' },
      },
    }
    expect(withDefaults(stored).ui.notificationSeconds).toBe(0)
  })

  it('ergänzt den Zähler bei Einstellungen aus einer älteren Fassung', () => {
    // Solche Datensätze kennen den Zähler noch nicht.
    const stored = { activePortfolioId: 'p1', ui: {} } as unknown as Partial<Settings>
    expect(withDefaults(stored).ui.notificationSeconds).toBe(
      defaultSettings('p1').ui.notificationSeconds,
    )
  })
})

describe('withDefaults — Zeitraum der Verlaufslinie', () => {
  it('gibt neuen Datensätzen einen Zeitraum', () => {
    expect(withDefaults({ activePortfolioId: 'p1' }).ui.historyPeriod).toBe('month')
  })

  it('behält eine gespeicherte Wahl', () => {
    const stored = {
      activePortfolioId: 'p1',
      ui: { notificationSeconds: 8, historyPeriod: 'day' },
    } as unknown as Partial<Settings>

    expect(withDefaults(stored).ui.historyPeriod).toBe('day')
  })

  it('ergänzt ihn bei Einstellungen aus einer älteren Fassung', () => {
    // Solche Datensätze kennen nur den Meldungs-Zähler.
    const stored = {
      activePortfolioId: 'p1',
      ui: { notificationSeconds: 8 },
    } as unknown as Partial<Settings>

    expect(withDefaults(stored).ui.historyPeriod).toBe('month')
  })
})

describe('withDefaults — eigene Texte im Statusbadge (T-161)', () => {
  it('lässt sie bei älteren Datensätzen leer, damit der Punkt bleibt', () => {
    const stored = {
      activePortfolioId: 'p1',
      ui: { notificationSeconds: 8, historyPeriod: 'month' },
    } as unknown as Partial<Settings>

    expect(withDefaults(stored).ui.statusLabels).toEqual({ buy: '', sell: '', hold: '' })
  })

  it('behält gespeicherte Texte und verwirft, was kein Text ist', () => {
    // Einstellungen sind freies JSON — auch aus einem Backup von Hand.
    const stored = {
      activePortfolioId: 'p1',
      ui: {
        notificationSeconds: 8,
        historyPeriod: 'month',
        statusLabels: { buy: 'Buy', sell: 42, hold: 'Hold it right there' },
      },
    } as unknown as Partial<Settings>

    expect(withDefaults(stored).ui.statusLabels).toEqual({
      buy: 'Buy',
      sell: '',
      hold: 'Hold it ri',
    })
  })
})

/**
 * Die beiden Felder unter `refresh` steuern das automatische Laden. Sie standen
 * lange nur im Modell; seit sie eine Oberfläche haben, müssen sie einzeln
 * änderbar sein, ohne das jeweils andere zu verlieren — der klassische Fehler
 * beim Zusammenführen verschachtelter Einstellungen.
 */
describe('Einstellungen zum Aktualisieren', () => {
  it('ändert die Frist, ohne den Schalter zu verlieren', async () => {
    const store = useSettingsStore()
    await store.load('p1')

    await store.patch({ refresh: { ...store.settings.refresh, staleAfterMinutes: 15 } })

    expect(store.settings.refresh.staleAfterMinutes).toBe(15)
    expect(store.settings.refresh.autoOnLoad).toBe(true)
  })

  it('ändert den Schalter, ohne die Frist zu verlieren', async () => {
    const store = useSettingsStore()
    await store.load('p1')

    await store.patch({ refresh: { ...store.settings.refresh, autoOnLoad: false } })

    expect(store.settings.refresh.autoOnLoad).toBe(false)
    expect(store.settings.refresh.staleAfterMinutes).toBe(60)
  })

  it('hält beides über einen Neustart hinweg', async () => {
    const store = useSettingsStore()
    await store.load('p1')
    await store.patch({ refresh: { autoOnLoad: false, staleAfterMinutes: 15 } })

    const reloaded = await new SettingsRepository().load()

    expect(reloaded?.refresh).toEqual({ autoOnLoad: false, staleAfterMinutes: 15 })
  })
})

describe('withDefaults — Lebensdaten und Entnahme (T-177)', () => {
  it('übernimmt gültige Lebensdaten und Annahmen unverändert', () => {
    const stored = {
      ...defaultSettings('p1'),
      life: { birthDate: '1965-06-15', lifeExpectancy: 95 },
      withdrawal: {
        basis: { isin: 'IE00BK5BQT80', symbol: 'VWCE.DE', name: 'FTSE All-World', currency: 'EUR' },
        indexBasis: { isin: null, symbol: '^GDAXI', name: 'DAX', currency: 'EUR' },
        dividendPercent: 0,
        dividendIndex: '^GDAXI',
        convertBasis: false,
        matchVolatility: false,
        baseAmount: 500_000,
        preferredStrategy: 'fixed' as const,
        infoLinks: { fixed: 'https://example.org/fix', dynamic: null },
        strategy: 'dynamic' as const,
        goal: 'preserve' as const,
        certaintyPercent: 75,
        ratePercent: 3.5,
        inflationAdjusted: false,
        inflationPercent: 2.5,
        dynamicRatePercent: 4.5,
        ceilingPercent: 6,
        floorPercent: 0,
        endAge: 90,
        plan: {
          portfolioId: 'p1',
          startYear: 2025,
          rules: {
            ratePercent: 3.5,
            inflationAdjusted: false,
            inflationPercent: 2.5,
            dynamicRatePercent: 4.5,
            ceilingPercent: 6,
            floorPercent: 0,
          },
          years: [
            {
              year: 2025,
              value: 500_000,
              source: null,
              withdrawn: 18_000,
              inflationPercent: null,
            },
            {
              year: 2026,
              value: 470_000,
              source: 'estimated' as const,
              withdrawn: null,
              inflationPercent: 2.2,
            },
          ],
        },
      },
    }
    const merged = withDefaults(stored)
    expect(merged.life).toEqual(stored.life)
    expect(merged.withdrawal).toEqual(stored.withdrawal)
  })

  it('übernimmt aus einem älteren Plan den Startbetrag, aber keine ungefragte Schätzung (T-200)', () => {
    const older = withDefaults({
      activePortfolioId: 'p1',
      withdrawal: {
        plan: {
          startYear: 2023,
          startAmount: 99_000,
          years: [
            { year: 2023, value: 1, source: 'recorded', withdrawn: 4000 },
            { year: 2024, value: 3_459_249, source: 'computed', withdrawn: null },
            { year: 2025, value: 110_000, source: null, withdrawn: null },
          ],
        },
      },
    } as unknown as Partial<Settings>)
    const years = older.withdrawal.plan!.years
    expect(years.map(({ year, value }) => [year, value])).toEqual([
      [2023, 99_000],
      [2024, null],
      [2025, 110_000],
    ])
    expect(years[0]).toMatchObject({ source: null, withdrawn: 4000 })
  })

  it('liest Älteres und Ungültiges als „nicht erfasst“ bzw. als Vorgabe', () => {
    const fromOlderVersion = withDefaults({ activePortfolioId: 'p1' } as Partial<Settings>)
    expect(fromOlderVersion.life).toEqual({ birthDate: null, lifeExpectancy: null })
    expect(fromOlderVersion.withdrawal).toEqual(defaultSettings('p1').withdrawal)

    const broken = withDefaults({
      activePortfolioId: 'p1',
      life: { birthDate: '15.06.1965', lifeExpectancy: 400 },
      withdrawal: {
        basis: { symbol: 'X' },
        baseAmount: -1,
        ratePercent: 'vier',
        strategy: 'alles',
        ceilingPercent: 101,
        floorPercent: -2.5,
        endAge: 0,
        plan: { startYear: 2025.5 },
      },
    } as unknown as Partial<Settings>)
    expect(broken.life).toEqual({ birthDate: null, lifeExpectancy: null })
    expect(broken.withdrawal).toEqual(defaultSettings('p1').withdrawal)
  })
})
