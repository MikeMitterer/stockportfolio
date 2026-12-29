/**
 * Renditebasis der Entnahme-Simulation (T-189).
 *
 * Führt StockInfo einen Index, rechnet die Seite mit ihm, sonst mit dem
 * gewählten Wertpapier — nie mit beiden.
 */
import { computed, effectScope, nextTick, type EffectScope } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/data/repository', () => import('../helpers/localRepositories'))
import { createPinia, setActivePinia } from 'pinia'
import { deleteDB } from 'idb'
import { StockInfoClient } from '@/api/stockinfo/client'
import { useWithdrawalSimulation } from '@/composables/useWithdrawalSimulation'
import { seededRandom } from '@/domain/montecarlo'
import { closeDb, DB_NAME } from '@/db/schema'
import { useInstrumentsStore } from '@/stores/instruments'
import { readWithdrawal, useSettingsStore } from '@/stores/settings'
import type { WithdrawalSettings } from '@/types/portfolio'
import catalogFixture from '../fixtures/stockinfo/instruments-200.json'

const acwi = '^892400-USD-STRD'
const world = '^990100-USD-STRD'
const dax = '^GDAXI'
const asset = { isin: null, symbol: 'ASSET', name: 'Eigener ETF', currency: 'EUR' }

const papers = catalogFixture.response.body
function indexListing(symbol: string, name: string) {
  return {
    ...papers[0]!,
    listing_id: symbol,
    identity: { kind: 'index', index_symbol: symbol },
    symbol,
    name,
    type: 'index',
    isin: null,
    currency: 'USD',
  }
}

/** Monatskurse bis `daysAgo` Tage vor heute, 10 % Zuwachs je zwölf Monate. */
function monthlyPoints(years: number, daysAgo = 0) {
  const last = new Date(Date.now() - daysAgo * 86_400_000)
  return Array.from({ length: years * 12 + 1 }, (_, index) => {
    const back = years * 12 - index
    const date = back
      ? new Date(Date.UTC(last.getUTCFullYear(), last.getUTCMonth() - back + 1, 0))
      : last
    return { date: date.toISOString().slice(0, 10), close: 100 * 1.1 ** (index / 12) }
  })
}

/** Antwort auf `/fx/history`; bis 1998 steht die D-Mark für den Euro. */
function fxHistoryBody(points: { date: string; rate: number }[]) {
  return {
    base: 'USD',
    quote: 'EUR',
    interval: 'month',
    first_date: points[0]!.date,
    last_date: points.at(-1)!.date,
    segments: [
      { first_date: points[0]!.date, last_date: '1998-12-31', substitute_currency: 'DEM' },
      { first_date: '1999-01-31', last_date: points.at(-1)!.date, substitute_currency: null },
    ],
    points,
    cached: false,
    stale: false,
  }
}

let scope: EffectScope
beforeEach(async () => {
  setActivePinia(createPinia())
  await closeDb()
  await deleteDB(DB_NAME)
  scope = effectScope()
})
afterEach(async () => {
  scope.stop()
  await closeDb()
})

/** Startet die Simulation mit diesem Katalog und diesen Kursen je Kürzel. */
async function simulate(
  indexes: ReturnType<typeof indexListing>[],
  histories: Record<string, ReturnType<typeof monthlyPoints>>,
  stored: Partial<WithdrawalSettings> = {},
  rates: { date: string; rate: number }[] = [],
) {
  const requested: string[] = []
  const client = new StockInfoClient('https://contract.test', async (input) => {
    const path = decodeURIComponent(new URL(String(input)).pathname)
    if (path === '/instruments') return new Response(JSON.stringify([...indexes, ...papers]))
    if (path === '/fx/history') {
      if (rates.length > 0) return new Response(JSON.stringify(fxHistoryBody(rates)))
      return new Response(JSON.stringify({ code: 'fx_pair_not_found' }), { status: 404 })
    }
    const symbol = path.split('/').at(-2)!
    requested.push(symbol)
    return new Response(JSON.stringify(histories[symbol] ?? []))
  })
  const settings = useSettingsStore()
  settings.settings.life = { birthDate: '1961-06-15', lifeExpectancy: 95 }
  settings.settings.withdrawal = readWithdrawal({ basis: asset, ...stored })
  const adjust = (changes: Partial<WithdrawalSettings>) => {
    // Wie nach dem Neuladen: Gelesen wird, was gespeichert wurde.
    settings.settings.withdrawal = readWithdrawal(
      JSON.parse(JSON.stringify({ ...settings.settings.withdrawal, ...changes })),
    )
  }
  const simulation = scope.run(() =>
    useWithdrawalSimulation(
      computed(() => settings.settings.withdrawal),
      adjust,
      client,
      computed(() => 100_000),
      computed(() => 'EUR'),
    ),
  )!
  await useInstrumentsStore().load(client)
  return { simulation, adjust, requested }
}

describe('Renditebasis der Simulation', () => {
  it('rechnet mit dem Index, auch wenn vorher ein Asset gewählt war', async () => {
    const { simulation, requested } = await simulate(
      [indexListing(world, 'MSCI World'), indexListing(acwi, 'MSCI ACWI')],
      { [acwi]: monthlyPoints(38), ASSET: monthlyPoints(9) },
    )
    await vi.waitFor(() => expect(simulation.outcomes.value).toHaveLength(2))

    expect(simulation.basis.value?.symbol).toBe(acwi)
    expect(simulation.usesIndex.value).toBe(true)
    expect(simulation.basisOptions.value.map((option) => option.instrument.symbol)).toEqual([
      acwi,
      world,
    ])
    expect(simulation.history.value?.years).toBe(38)
    expect(simulation.shortage.value).toBeNull()
    expect(requested).toEqual([acwi])
  })

  it('rechnet ohne Index mit dem gewählten Asset und ohne Dividendenzuschlag', async () => {
    const { simulation, requested } = await simulate(
      [],
      { ASSET: monthlyPoints(9) },
      { indexBasis: { isin: null, symbol: acwi, name: 'MSCI ACWI', currency: 'USD' } },
    )
    await vi.waitFor(() => expect(simulation.outcomes.value).toHaveLength(2))

    expect(simulation.basis.value?.symbol).toBe('ASSET')
    expect(simulation.usesIndex.value).toBe(false)
    expect(simulation.spread.value?.worst).toBeCloseTo(0.1, 5)
    expect(simulation.shortage.value).toBe('thin')
    expect(requested).toEqual(['ASSET'])
  })

  it('behält den gewählten Index und lässt das Asset unberührt', async () => {
    const { simulation, adjust } = await simulate(
      [indexListing(world, 'MSCI World'), indexListing(acwi, 'MSCI ACWI')],
      { [acwi]: monthlyPoints(38), [world]: monthlyPoints(50) },
    )
    simulation.chooseBasis(world)
    await vi.waitFor(() => expect(simulation.history.value?.years).toBe(50))

    adjust({ ratePercent: 5 })
    expect(simulation.basis.value?.symbol).toBe(world)
    expect(useSettingsStore().settings.withdrawal.basis).toEqual(asset)
  })

  it('schlägt Dividenden nur auf, wo der Index keine enthält, und lässt sie ändern', async () => {
    const { simulation } = await simulate(
      [indexListing(acwi, 'MSCI ACWI'), indexListing(dax, 'DAX')],
      { [acwi]: monthlyPoints(38), [dax]: monthlyPoints(30) },
    )
    await vi.waitFor(() => expect(simulation.spread.value?.worst).toBeCloseTo(0.12, 5))
    simulation.setDividend(1.5)
    expect(simulation.spread.value?.worst).toBeCloseTo(0.115, 5)

    // Der DAX enthält Dividenden schon; ein mitgenommener Zuschlag zählte sie doppelt.
    simulation.chooseBasis(dax)
    await vi.waitFor(() => expect(simulation.history.value?.years).toBe(30))
    expect(simulation.spread.value?.worst).toBeCloseTo(0.1, 5)
  })

  it.each([
    ['aus einer Fassung ohne Zuordnung', {}],
    ['mit Zuordnung', { dividendIndex: world }],
  ])(
    'nimmt den Zuschlag %s nicht mit, wenn ein anderer Index nachrückt (T-218)',
    async (_, own) => {
      const flat = monthlyPoints(30).map((point) => ({ ...point, close: 100 }))
      const stored = {
        indexBasis: { isin: null, symbol: world, name: 'MSCI World', currency: 'USD' },
        dividendPercent: 1.5,
        convertBasis: false,
        ...own,
      }
      const { simulation } = await simulate([indexListing(dax, 'DAX')], { [dax]: flat }, stored)
      await vi.waitFor(() => expect(simulation.outcomes.value).toHaveLength(2))
      expect(simulation.basis.value?.symbol).toBe(dax)
      expect(simulation.dividendPercent.value).toBe(0)
      expect(simulation.spread.value?.best).toBe(0)
      // 100.000 abzüglich zehn Entnahmen ab 4.000 mit 2 % Inflation.
      expect(simulation.outcomes.value[0]!.outcome.years[10]!.value.p50).toBeCloseTo(56_201.12, 2)

      // Führt der Katalog den gewählten Index wieder, gilt der eigene Zuschlag weiter.
      useInstrumentsStore().instruments = [
        ...useInstrumentsStore().instruments,
        indexListing(world, 'MSCI World') as never,
      ]
      expect(simulation.basis.value?.symbol).toBe(world)
      expect(simulation.dividendPercent.value).toBe(1.5)
    },
  )

  it('bindet einen eigenen Zuschlag an den vorgeschlagenen Index (T-218)', async () => {
    const { simulation } = await simulate([indexListing(dax, 'DAX')], { [dax]: monthlyPoints(30) })
    await vi.waitFor(() => expect(simulation.outcomes.value).toHaveLength(2))
    simulation.setDividend(0.7)
    expect(simulation.dividendPercent.value).toBe(0.7)

    // Der MSCI ACWI kommt dazu und rückt als Vorschlag vor den DAX.
    const catalog = useInstrumentsStore()
    catalog.instruments = [...catalog.instruments, indexListing(acwi, 'MSCI ACWI') as never]
    expect(simulation.basis.value?.symbol).toBe(acwi)
    expect(simulation.dividendPercent.value).toBe(2)
  })

  it('meldet eine zu kurze Kurshistorie erst, wenn sie geladen ist', async () => {
    const { simulation } = await simulate([], { ASSET: monthlyPoints(1) })
    expect(simulation.shortage.value).toBeNull()
    await vi.waitFor(() => expect(simulation.shortage.value).toBe('tooShort'))
  })

  it('nennt den letzten Kurs eines veralteten Index', async () => {
    const outdated = monthlyPoints(38, 20)
    const { simulation } = await simulate([indexListing(acwi, 'MSCI ACWI')], { [acwi]: outdated })
    await vi.waitFor(() => expect(simulation.outdatedSince.value).toBe(outdated.at(-1)!.date))
  })

  it('rechnet einen Dollar-Index mit früheren Wechselkursen um', async () => {
    const prices = monthlyPoints(38)
    // Der Dollar verliert jedes Jahr 5 %; die ersten acht Jahre fehlen.
    const rates = prices
      .slice(8 * 12)
      .map(({ date }, index) => ({ date, rate: 0.95 ** (index / 12) }))
    const { simulation, adjust } = await simulate(
      [indexListing(acwi, 'MSCI ACWI')],
      { [acwi]: prices },
      { dividendPercent: 0, dividendIndex: acwi },
      rates,
    )
    await vi.waitFor(() => expect(simulation.outcomes.value).toHaveLength(2))

    expect(simulation.spread.value?.worst).toBeCloseTo(1.1 * 0.95 - 1, 5)
    expect(simulation.history.value?.from).toBe(rates[0]!.date)
    expect(simulation.conversion.value).toEqual({
      currency: 'USD',
      substituteCurrency: 'DEM',
      priceSpan: { from: prices[0]!.date, to: prices.at(-1)!.date },
    })
    expect(simulation.unconverted.value).toBeNull()

    simulation.setDividend(2)
    expect(simulation.spread.value?.worst).toBeCloseTo(1.1 * 0.95 - 1 + 0.02, 5)

    // Abgeschaltet zählt der Index selbst, mit seiner ganzen Geschichte (T-209).
    simulation.setDividend(0)
    adjust({ convertBasis: false })
    expect(simulation.spread.value?.worst).toBeCloseTo(0.1, 5)
    expect(simulation.history.value?.from).toBe(prices[0]!.date)
    expect(simulation.conversion.value).toBeNull()
    expect(simulation.unconverted.value).toBeNull()
  })

  it('rechnet ohne Wechselkurse mit den Renditen der Kurswährung und sagt es', async () => {
    const { simulation } = await simulate(
      [indexListing(acwi, 'MSCI ACWI')],
      { [acwi]: monthlyPoints(38) },
      { dividendPercent: 0, dividendIndex: acwi },
    )
    await vi.waitFor(() => expect(simulation.historySettled.value).toBe(true))

    expect(simulation.spread.value?.worst).toBeCloseTo(0.1, 5)
    expect(simulation.conversion.value).toBeNull()
    expect(simulation.unconverted.value).toMatchObject({ currency: 'USD' })
  })

  it('fällt auf die Kurswährung zurück, wenn die Wechselkurse zu kurz reichen', async () => {
    const prices = monthlyPoints(38)
    const { simulation } = await simulate(
      [indexListing(acwi, 'MSCI ACWI')],
      { [acwi]: prices },
      {},
      prices.slice(-24).map(({ date }) => ({ date, rate: 0.8 })),
    )
    await vi.waitFor(() => expect(simulation.historySettled.value).toBe(true))

    expect(simulation.history.value?.years).toBe(38)
    expect(simulation.unconverted.value).not.toBeNull()
    expect(simulation.outdatedSince.value).toBeNull()
  })
})

describe('Auslosung der Durchläufe (T-205)', () => {
  it('bleibt bei geänderter Quote gleich und wechselt erst mit „Neu auslosen“', async () => {
    const swinging = monthlyPoints(20).map((point, index) => ({
      ...point,
      close: point.close * (1 + 0.3 * Math.sin(index / 5)),
    }))
    const { simulation, adjust } = await simulate([], { ASSET: swinging }, { strategy: 'compare' })
    await vi.waitFor(() => expect(simulation.outcomes.value).toHaveLength(2))
    const returns = () =>
      simulation.courses.value.map(({ years }) => years.map((year) => year.annualReturn))
    const figures = () => JSON.stringify(simulation.outcomes.value)

    const drawn = returns()
    const byDefault = figures()
    expect(drawn[1]).toEqual(drawn[0])
    adjust({ ratePercent: 6 })
    expect(returns()).toEqual(drawn)
    adjust({ ratePercent: 4 })
    expect(figures()).toBe(byDefault)

    simulation.redraw()
    await nextTick()
    const redrawn = returns()
    expect(redrawn[0]).not.toEqual(drawn[0])
    expect(redrawn[1]).toEqual(redrawn[0])
    expect(figures()).not.toBe(byDefault)
    adjust({ ratePercent: 6 })
    expect(returns()).toEqual(redrawn)
  })

  it('behält die Börsenjahre bei anderem Zuschlag und anderer Inflation (T-213)', async () => {
    let value = 100
    const random = seededRandom(7)
    const uneven = monthlyPoints(40).map((point) => {
      value *= 1.006 + 0.16 * (random() - 0.5)
      return { ...point, close: value }
    })
    const { simulation, adjust } = await simulate(
      [indexListing(acwi, 'MSCI ACWI')],
      { [acwi]: uneven },
      { convertBasis: false },
    )
    await vi.waitFor(() => expect(simulation.courses.value).not.toHaveLength(0))
    /** Börsenrenditen ohne den Zuschlag, je Verlauf. */
    const years = () =>
      (['poor', 'middle', 'good'] as const).map((key) => {
        simulation.course.value = key
        return simulation.courses.value[0]!.years.map((year) =>
          (year.annualReturn - simulation.dividendPercent.value / 100).toFixed(9),
        )
      })
    const drawn = years()
    simulation.course.value = 'middle'
    expect(simulation.courseShift.value).toBeNull()

    for (const dividendPercent of [2.1, 4, 0]) {
      for (const inflationPercent of [1.1, 10]) {
        simulation.setDividend(dividendPercent)
        adjust({ inflationPercent })
        await nextTick()
        expect(years()).toEqual(drawn)
      }
    }
    // Gemessen: Ein Viertel statt der Hälfte trägt jetzt weniger.
    simulation.course.value = 'middle'
    expect(simulation.courseShift.value).toBeCloseTo(0.25, 1)

    simulation.redraw()
    await nextTick()
    expect(years()).not.toEqual(drawn)
    simulation.course.value = 'middle'
    expect(simulation.courseShift.value).toBeNull()
  })
})
