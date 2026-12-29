/** Schwankung des Depots im Vergleich zum Index (T-223), mit festen Kursreihen. */
import { describe, expect, it } from 'vitest'
import { compareVolatility, scaleReturns, transferFreeSeries } from '@/domain/depotVolatility'
import type { ValueSnapshot } from '@/domain/portfolioHistory'

/** Monatsrenditen des Index, logarithmiert. */
const SWINGS = [0.05, -0.04, 0.02, -0.07, 0.06, 0.01]

/** Monatsschlüsse ab Januar 2021; jeder Monat bewegt sich `factor`-mal so stark. */
function closes(months: number, factor = 1, drift = 0) {
  let log = 0
  return Array.from({ length: months + 1 }, (_, month) => {
    if (month > 0) log += SWINGS[month % SWINGS.length]! * factor + drift
    const date = new Date(Date.UTC(2021, month + 1, 0)).toISOString().slice(0, 10)
    return { date, close: 100 * Math.exp(log) }
  })
}

const day = (date: string, total: number, transfers = 0): ValueSnapshot => ({
  date,
  total,
  transfers,
  currency: 'EUR',
  imported: true,
})

describe('compareVolatility', () => {
  it('misst, wie stark das Depot gegenüber dem Index schwankt', () => {
    const { months, ratio } = compareVolatility([closes(36, 0.5)], closes(60))
    expect(months).toBe(36)
    expect(ratio!.factor).toBeCloseTo(0.5, 10)
    expect([ratio!.from, ratio!.to]).toEqual(['2021-01-31', '2024-01-31'])
  })

  it('zählt eine gute Depotzeit nicht als Schwankung', () => {
    expect(compareVolatility([closes(36, 0.5, 0.03)], closes(60)).ratio!.factor).toBeCloseTo(
      0.5,
      10,
    )
  })

  it('verlangt 24 gemeinsame Monate', () => {
    expect(compareVolatility([closes(23)], closes(60))).toEqual({ months: 23, ratio: null })
    expect(compareVolatility([closes(24)], closes(60)).ratio).not.toBeNull()
    expect(compareVolatility([], closes(60))).toEqual({ months: 0, ratio: null })
  })

  it('vergleicht nur Monate, deren Schlusstage zusammenpassen', () => {
    const early = closes(36)
    early[10] = { ...early[10]!, date: early[10]!.date.slice(0, 8) + '05' }
    expect(compareVolatility([early], closes(60)).months).toBe(34)
  })
})

describe('transferFreeSeries', () => {
  it('rechnet Zugänge und Abgänge heraus', () => {
    const [series] = transferFreeSeries([
      day('2024-01-01', 1000),
      day('2024-01-02', 2200, 1000), // 10 % auf 2.000
      day('2024-01-03', 1200, -1000), // unverändert
    ])
    expect(series!.map(({ close }) => close)).toEqual([1, 1.1, 1.1])
  })

  it('beginnt nach einem zwischendurch geleerten Depot neu', () => {
    const series = transferFreeSeries([
      day('2024-01-01', 1000),
      day('2024-01-05', 5000, 5000),
      day('2024-01-06', 5500),
    ])
    expect(series.map((segment) => segment.map(({ close }) => close))).toEqual([[1], [1, 1.1]])
  })

  it('lässt selbst aufgezeichnete Tage aus, sie nennen keine Zahlungen', () => {
    const recorded = { date: '2024-01-02', total: 9000, currency: 'EUR' }
    const series = transferFreeSeries([day('2024-01-01', 1000), recorded, day('2024-01-03', 1000)])
    expect(series.map((segment) => segment.length)).toEqual([1, 1])
  })
})

describe('scaleReturns', () => {
  const returns = [0.3, null, -0.4, 0.1, 0.15]
  const average = (values: (number | null)[]) => {
    const known = values.filter((value) => value !== null)
    return known.reduce((product, value) => product * (1 + value), 1) ** (1 / known.length) - 1
  }

  it('ändert die Ausschläge, nicht die Durchschnittsrendite', () => {
    for (const factor of [0, 0.5, 1, 3]) {
      const scaled = scaleReturns(returns, factor)
      expect(average(scaled)).toBeCloseTo(average(returns), 10)
      expect(scaled[1]).toBeNull()
    }
    expect(scaleReturns(returns, 0.5)[2]).toBeGreaterThan(-0.4)
    expect(scaleReturns(returns, 3)[2]).toBeLessThan(-0.4)
  })

  it('verliert auch bei einem sehr unruhigen Depot nie mehr als alles', () => {
    expect(scaleReturns(returns, 10)[2]).toBeGreaterThan(-1)
  })
})
