/**
 * Ausgleichspositionen (T-163): Cash und Geldmarkt dienen zum Rebalancen und
 * dürfen vom Ziel abweichen. Sie bekommen kein ↓/↑/→, Ziel und Rechnung
 * bleiben dieselben.
 */
import { describe, expect, it } from 'vitest'
import { computeRebalancing, isBalancing } from '@/domain/rebalancing'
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

describe('Ausgleichspositionen', () => {
  it('Cash und Geldmarkt sind ohne Zutun Ausgleichspositionen und zeigen kein ↓/↑', () => {
    const { row } = compute()
    expect(row('cash')).toMatchObject({ isBalancing: true, suggestion: 'ok', isNearBand: false })
    expect(row('mm')).toMatchObject({ isBalancing: true, suggestion: 'ok', isNearBand: false })
    expect(row('etf')).toMatchObject({ isBalancing: false, suggestion: 'sell' })
  })

  it('Ziel, Abweichung und Stückzahl bis zum Ziel bleiben unverändert', () => {
    const { row } = compute()
    expect(row('cash').targetValue).toBe(300)
    expect(row('cash').relativeDeltaPercent).toBeCloseTo(-33.33, 2)
    expect(row('mm').unitsDelta).toBe(20)
  })

  it('ausgeschaltet verhält sich die Position wie jede andere', () => {
    const { row, group } = compute({ cash: { balancing: false } })
    expect(row('cash')).toMatchObject({ isBalancing: false, suggestion: 'buy' })
    expect(group('cash')).toMatchObject({ isBalancing: false, suggestion: 'buy' })
  })

  it('eingeschaltet wird auch eine Position anderer Gruppen zur Ausgleichsposition', () => {
    const { row } = compute()
    expect(isBalancing(makePosition({ balancing: true }))).toBe(true)
    expect(isBalancing(makePosition())).toBe(false)
    expect(row('etf').isBalancing).toBe(false)
  })

  it('der Gruppenkopf folgt seinen Positionen', () => {
    const { group } = compute()
    expect(group('cash')).toMatchObject({ isBalancing: true, suggestion: 'ok' })
    expect(group('moneymarket')).toMatchObject({ isBalancing: true, suggestion: 'ok' })
    expect(group('stocks')).toMatchObject({ isBalancing: false, suggestion: 'sell' })
  })

  it('ein gespeicherter Wert zählt nur als Wahrheitswert', () => {
    const stored = { ...makePosition({ group: 'cash' }), balancing: 'nein' } as unknown as Position
    expect(isBalancing(stored)).toBe(true)
  })

  it('auch der Rebalancing-Plan zeigt für Ausgleichspositionen kein ↓/↑', () => {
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
