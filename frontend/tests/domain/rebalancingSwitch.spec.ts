/**
 * Schalter „Rebalancing“ je Position (T-163, T-164): Bei Cash und Geldmarkt
 * ist er ohne Zutun aus — sie dienen zum Rebalancen und dürfen vom Ziel
 * abweichen. Aus heißt: kein ↓/↑/→, Ziel und Rechnung bleiben dieselben.
 * Gespeichert wird `rebalancing` mit genau der Bedeutung des Schalters.
 */
import { describe, expect, it } from 'vitest'
import { computeRebalancing } from '@/domain/rebalancing'
import { rebalancingDefault, rebalancingEnabled } from '@/domain/rebalancingRows'
import { computeTradePlan } from '@/domain/tradePlan'
import type { Portfolio, Position, QuoteMap } from '@/types/portfolio'
import {
  makePosition,
  makeQuote,
  makeSettings,
  PORTFOLIO_HEAD,
} from '../helpers/portfolioFactories'

const SETTINGS = makeSettings()

/**
 * ETF 70 % bei Ziel 40 %, Geldmarkt 10 % bei Ziel 30 %, Cash 20 % bei Ziel
 * 30 % — alle drei liegen außerhalb ihres Bandes.
 */
function compute(overrides: { cash?: Partial<Position>; moneymarket?: Partial<Position> } = {}) {
  const portfolio: Portfolio = {
    ...PORTFOLIO_HEAD,
    positions: [
      makePosition({ id: 'etf', isin: 'IE000000ETF0', units: 70, targetPercent: 40 }),
      makePosition({
        id: 'mm',
        isin: 'IE000000MM00',
        group: 'moneymarket',
        units: 10,
        targetPercent: 30,
        ...overrides.moneymarket,
      }),
      makePosition({
        id: 'cash',
        isin: null,
        symbol: 'CASH',
        group: 'cash',
        kind: null,
        units: 200,
        targetPercent: 30,
        ...overrides.cash,
      }),
    ],
  }
  const quotes: QuoteMap = new Map([
    ['IE000000ETF0', makeQuote({ isin: 'IE000000ETF0', price: 10 })],
    ['IE000000MM00', makeQuote({ isin: 'IE000000MM00', price: 10 })],
  ])
  const result = computeRebalancing(portfolio, quotes, SETTINGS)
  const row = (id: string) => result.rows.find((entry) => entry.position.id === id)!
  const group = (name: string) => result.groups.find((entry) => entry.group === name)!
  return { result, row, group }
}

describe('Schalter „Rebalancing“', () => {
  it('ist bei Cash und Geldmarkt ohne Zutun aus; sie zeigen dann kein ↓/↑', () => {
    const { row } = compute()
    expect(row('cash')).toMatchObject({
      rebalancingEnabled: false,
      suggestion: 'ok',
      isNearBand: false,
    })
    expect(row('mm')).toMatchObject({
      rebalancingEnabled: false,
      suggestion: 'ok',
      isNearBand: false,
    })
    expect(row('etf')).toMatchObject({ rebalancingEnabled: true, suggestion: 'sell' })
  })

  it('Vorgabe je Gruppe: aus bei Cash und Geldmarkt, sonst an', () => {
    expect(rebalancingDefault('cash')).toBe(false)
    expect(rebalancingDefault('moneymarket')).toBe(false)
    expect(rebalancingDefault('bonds')).toBe(true)
  })

  it('Ziel, Abweichung und Stückzahl bis zum Ziel bleiben unverändert', () => {
    const { row } = compute()
    expect(row('cash').targetValue).toBe(300)
    expect(row('cash').relativeDeltaPercent).toBeCloseTo(-33.33, 2)
    expect(row('mm').unitsDelta).toBe(20)
  })

  it('eingeschaltet verhält sich Cash wie jede andere Position', () => {
    const { row, group } = compute({ cash: { rebalancing: true } })
    expect(row('cash')).toMatchObject({ rebalancingEnabled: true, suggestion: 'buy' })
    expect(group('cash')).toMatchObject({ rebalancingEnabled: true, suggestion: 'buy' })
  })

  it('ausgeschaltet zeigt auch eine Position anderer Gruppen kein ↓/↑', () => {
    expect(rebalancingEnabled(makePosition({ rebalancing: false }))).toBe(false)
    expect(rebalancingEnabled(makePosition())).toBe(true)
  })

  it('der Gruppenkopf folgt seinen Positionen', () => {
    const { group } = compute()
    expect(group('cash')).toMatchObject({ rebalancingEnabled: false, suggestion: 'ok' })
    expect(group('moneymarket')).toMatchObject({ rebalancingEnabled: false, suggestion: 'ok' })
    expect(group('stocks')).toMatchObject({ rebalancingEnabled: true, suggestion: 'sell' })
  })

  it('ein gespeicherter Wert zählt nur als Wahrheitswert', () => {
    const stored = { ...makePosition({ group: 'cash' }), rebalancing: 'ja' } as unknown as Position
    expect(rebalancingEnabled(stored)).toBe(false)
  })

  it('auch der Rebalancing-Plan zeigt bei ausgeschaltetem Rebalancing kein ↓/↑', () => {
    const { result } = compute()
    const plan = computeTradePlan(result.rows, {}, result.total, SETTINGS.bands, 0)
    const after = (id: string) => plan.rows.find((entry) => entry.current.position.id === id)!
    expect(after('cash').suggestionAfter).toBe('ok')
    expect(after('mm').suggestionAfter).toBe('ok')
    expect(after('etf').suggestionAfter).toBe('sell')
    // Die Beträge des Plans bleiben dieselben: Ziel und Abweichung zählen weiter.
    expect(after('cash').deviationAfter).toBeCloseTo(-10, 6)
  })
})
