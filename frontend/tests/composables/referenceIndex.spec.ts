/**
 * Referenzindex im Gesamtwert-Diagramm (T-143).
 *
 * Geprüft wird der ganze Weg mit festen Daten über ein injiziertes `fetch`:
 * Eingabe gegen Katalog und Kurs prüfen, Verlauf laden, im gezeigten
 * Zeitraum auf den Depotwert normieren. Dazu das Diagramm selbst — mit Index
 * eine benannte Linie, ohne Index das bisherige Bild, und ein Hinweis statt
 * einer falschen Linie.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/data/repository', () => import('../helpers/localRepositories'))
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { deleteDB } from 'idb'
import { computed, defineComponent } from 'vue'
import { StockInfoClient } from '@/api/stockinfo/client'
import type { InstrumentSummary } from '@/api/stockinfo/types'
import { UxLineChart } from '@mmit/ux-foundation/charts'
import PortfolioValueChart from '@/components/PortfolioValueChart.vue'
import { resolveReferenceIndex, useReferenceIndex } from '@/composables/useReferenceIndex'
import { closeDb, DB_NAME } from '@/db/schema'
import { referenceLine, withinDays } from '@/domain/portfolioHistory'
import type { HistoryPoint } from '@/domain/sparkline'
import { useSettingsStore } from '@/stores/settings'
import type { InstrumentRef } from '@/types/portfolio'
import instrumentsFixture from '../fixtures/stockinfo/instruments-200.json'
import quoteFixture from '../fixtures/stockinfo/quote-200.json'

const ISIN = 'IE00B4L5Y983'

/** ISO-Datum `offset` Tage vor heute. */
function daysAgo(offset: number): string {
  const today = new Date()
  const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset)
  return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`
}

/** Tageswerte der letzten `count` Tage, beginnend bei `start`, je Tag um `step` steigend. */
function series(count: number, start: number, step: number): HistoryPoint[] {
  return Array.from({ length: count }, (_, index) => ({
    date: daysAgo(count - 1 - index),
    close: start + index * step,
  }))
}

/** Indexverlauf: 60 Tage, von 100 an je Tag um 1 steigend. */
const indexDaily = series(60, 100, 1).map((point) => ({ ...point, currency: 'EUR' }))

/** StockInfo mit festen Antworten; merkt sich die abgefragten Pfade. */
function fakeStockInfo(
  catalogue: unknown[] = instrumentsFixture.response.body,
  rates: { date: string; rate: number }[] | null = null,
) {
  const requested: string[] = []
  const fetchFn = vi.fn(async (input: RequestInfo | URL) => {
    const url = new URL(String(input))
    const path = `${url.pathname}${url.search}`
    requested.push(path)
    if (url.pathname === '/fx/history' && rates) {
      const [base, quote, interval] = ['base', 'quote', 'interval'].map((name) =>
        url.searchParams.get(name),
      )
      return Response.json({ base, quote, interval, segments: [], points: rates })
    }
    if (url.pathname === '/instruments') return Response.json(catalogue)
    if (url.pathname === `/quote/${ISIN}/daily`) return Response.json(indexDaily)
    if (url.pathname === `/quote/${ISIN}` || url.pathname === '/quote')
      return Response.json(quoteFixture.response.body)
    return Response.json({ detail: 'not found' }, { status: 404 })
  })
  return { client: new StockInfoClient('https://stockinfo.test', fetchFn), requested }
}

beforeEach(async () => {
  setActivePinia(createPinia())
  await closeDb()
  await deleteDB(DB_NAME)
  // jsdom kennt keinen ResizeObserver — das Diagramm misst damit seine Breite.
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      disconnect(): void {}
    },
  )
})

afterEach(async () => {
  vi.unstubAllGlobals()
  await closeDb()
})

describe('Referenzindex festlegen', () => {
  it('übernimmt ein bekanntes Papier per ISIN mit Namen und Währung', async () => {
    const { client } = fakeStockInfo()
    const catalogue = await client.getInstruments()

    const result = await resolveReferenceIndex(client, catalogue, ' ie00b4l5y983 ')

    expect(result).toEqual({
      ok: true,
      value: {
        isin: ISIN,
        symbol: 'EUNL.DE',
        name: 'iShares Core MSCI World UCITS ETF',
        currency: 'EUR',
      },
    })
  })

  it('übernimmt es auch per Ticker, dann über das vollständige Symbol', async () => {
    const { client, requested } = fakeStockInfo()
    const catalogue = await client.getInstruments()

    const result = await resolveReferenceIndex(client, catalogue, 'eunl')

    expect(result).toMatchObject({ ok: true, value: { isin: null, symbol: 'EUNL.DE' } })
    expect(requested).toContain('/quote?symbol=EUNL.DE')
  })

  it('weist eine unbekannte Eingabe ab, ohne einen Kurs abzurufen', async () => {
    const { client, requested } = fakeStockInfo()
    const catalogue = await client.getInstruments()

    const result = await resolveReferenceIndex(client, catalogue, 'IE00BK5BQT80')

    expect(result).toEqual({ ok: false, reason: 'unknown', detail: 'IE00BK5BQT80' })
    expect(requested).toEqual(['/instruments'])
  })

  it('weist einen Ticker ab, der mehrere Listings trifft', async () => {
    const [xetra] = instrumentsFixture.response.body
    const amsterdam = {
      ...xetra,
      identity: { ...xetra!.identity, mic: 'XAMS' },
      symbol: 'EUNL.AS',
      listing_id: '018f3a2c-7b41-7c9e-a3d2-5f1b9c4e2a99',
    }
    const { client } = fakeStockInfo([xetra, amsterdam])
    const catalogue: InstrumentSummary[] = await client.getInstruments()

    const result = await resolveReferenceIndex(client, catalogue, 'EUNL')

    expect(result).toEqual({ ok: false, reason: 'ambiguous', detail: 'EUNL.DE, EUNL.AS' })
  })
})

describe('Referenzindex im Diagramm', () => {
  const selected: InstrumentRef = {
    isin: ISIN,
    symbol: 'EUNL.DE',
    name: 'iShares Core MSCI World UCITS ETF',
    currency: 'EUR',
  }

  /** Bindet das Composable in eine Komponente ein — `useI18n` braucht deren Kontext. */
  function mountReference(client: StockInfoClient, baseCurrency = 'EUR') {
    const host = defineComponent({
      setup: () =>
        useReferenceIndex(
          client,
          computed(() => baseCurrency),
        ),
      render: () => null,
    })
    return mount(host).vm
  }

  it('normiert den geladenen Verlauf auf den ersten Tag des gezeigten Zeitraums', async () => {
    const { client, requested } = fakeStockInfo()
    useSettingsStore().settings.referenceIndex = selected
    const reference = mountReference(client)

    await reference.load()

    expect(requested).toEqual([`/quote/${ISIN}/daily?period=max`])
    expect(reference.note).toBeNull()

    // Depot 60 Tage lang von 10 000 an je Tag um 50 steigend; gezeigt der letzte Monat.
    const depot = withinDays(series(60, 10000, 50), 30, new Date())
    const line = referenceLine(depot, reference.reference!.points)

    // Erster gezeigter Tag ist 30 Tage zurück: Depot 10 000 + 29 · 50, Index 129.
    expect(line[0]).toEqual({ date: daysAgo(30), close: 11450 })
    expect(line.at(-1)!.date).toBe(daysAgo(0))
    // Index von 129 auf 159: dasselbe Verhältnis auf den Depotwert gerechnet.
    expect(line.at(-1)!.close).toBeCloseTo((11450 * 159) / 129, 6)
    expect(line).toHaveLength(depot.length)

    // Anderer Zeitraum, anderer Starttag: die Normierung wechselt mit.
    const week = referenceLine(
      withinDays(series(60, 10000, 50), 7, new Date()),
      reference.reference!.points,
    )
    expect(week[0]).toEqual({ date: daysAgo(7), close: 12600 })
  })

  it('rechnet einen Index in anderer Währung mit dem Wechselkurs jedes Tages um', async () => {
    // Wechselkurs schwankt: 0,80 an geraden, 1,00 an ungeraden Tagen.
    const rates = series(60, 0, 1).map(({ date, close }) => ({ date, rate: close % 2 ? 1 : 0.8 }))
    const { client, requested } = fakeStockInfo(undefined, rates)
    useSettingsStore().settings.referenceIndex = { ...selected, currency: 'USD' }
    const reference = mountReference(client)

    await reference.load()

    expect(requested).toContain('/fx/history?base=USD&quote=EUR&interval=day')
    expect(reference.note).toBeNull()
    expect(reference.reference!.points.slice(0, 3).map((point) => point.close)).toEqual([
      80,
      101,
      expect.closeTo(81.6, 9),
    ])
  })

  it('zeigt einen Hinweis statt einer Linie, wenn frühere Wechselkurse fehlen', async () => {
    const { client } = fakeStockInfo()
    useSettingsStore().settings.referenceIndex = { ...selected, currency: 'USD' }
    const reference = mountReference(client)

    await reference.load()

    expect(reference.reference!.points).toEqual([])
    expect(reference.note).toContain('USD')
  })

  it('zeigt einen Hinweis, wenn StockInfo keinen Verlauf liefert', async () => {
    const { client } = fakeStockInfo()
    useSettingsStore().settings.referenceIndex = { ...selected, isin: 'IE00BK5BQT80' }
    const reference = mountReference(client)

    await reference.load()

    expect(reference.note).toContain(selected.name)
  })

  function chart(props: Record<string, unknown> = {}) {
    const wrapper = mount(PortfolioValueChart, {
      props: {
        backtest: series(60, 900, 1),
        snapshots: series(10, 1000, 1),
        truthFrom: daysAgo(9),
        ...props,
      },
      global: { stubs: { UxLineChart: true } },
    })
    const { lines, legend } = wrapper.getComponent(UxLineChart).props()
    return { wrapper, lines, legend, ids: lines.map((line) => line.id) }
  }

  it('zeichnet den Index als eigene, in der Legende benannte Linie', () => {
    const { lines, legend } = chart({
      reference: { name: 'FTSE All-World', points: series(60, 100, 1) },
    })

    const index = lines.find((line) => line.id === 'reference')
    expect(index?.label).toContain('FTSE All-World')
    expect(index?.emphasis).toBe('dashed')
    // Er beginnt auf der Linie, auf die sich die Prozentachse bezieht.
    expect(index?.points[0]).toEqual(lines[0]?.points[0])
    expect(legend).toBe(true)
  })

  it('sieht ohne Referenzindex aus wie bisher', () => {
    const { wrapper, ids, legend } = chart()

    expect(ids).toEqual(['backtest', 'snapshots'])
    expect(legend).toBe(false)
    expect(wrapper.find('.value-chart__note').exists()).toBe(false)
  })

  it('behält die Depotlinien und nennt den Grund, wenn keine Vergleichslinie möglich ist', () => {
    const { wrapper, ids, legend } = chart({
      reference: { name: 'FTSE All-World', points: [] },
      referenceNote: 'Kein Verlauf',
    })

    // Die Legende nennt nur, was zu sehen ist.
    expect(ids).toEqual(['backtest', 'snapshots'])
    expect(legend).toBe(false)
    expect(wrapper.find('.value-chart__note').text()).toBe('Kein Verlauf')
  })

  it('nennt den Zeitraum, wenn Wechselkurse nur für einen Teil vorliegen (T-204)', () => {
    const cut = { from: daysAgo(9), to: null }
    const index = chart({
      reference: { name: 'FTSE All-World', points: series(10, 100, 1), cut },
    })
    expect(index.wrapper.get('.value-chart__note').text()).toContain('Exchange rates')

    const backtest = chart({ backtest: series(10, 900, 1), backtestCut: cut })
    expect(backtest.wrapper.get('.value-chart__note').text()).toContain('look back')
  })

  it('meldet einen Index, dessen Verlauf nicht in den gezeigten Zeitraum fällt', () => {
    const { wrapper, ids } = chart({
      reference: { name: 'FTSE All-World', points: [{ date: '2001-01-02', close: 100 }] },
    })

    expect(ids).not.toContain('reference')
    expect(wrapper.find('.value-chart__note').text()).toContain('FTSE All-World')
  })
})
