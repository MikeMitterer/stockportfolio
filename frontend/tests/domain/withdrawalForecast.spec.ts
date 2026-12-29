/**
 * Unit-Tests für die Prognose des Entnahmeplans (T-222): src/domain/withdrawalForecast.ts.
 *
 * Fokus: Der Übergang vom laufenden Jahr stimmt mit der Rechnung von Hand
 * überein, Verlustjahre kommen vor, und Dynamic Spending misst sich an der
 * tatsächlichen letzten Entnahme.
 */
import { describe, expect, it } from 'vitest'
import { sampleReturnPaths, seededRandom } from '@/domain/montecarlo'
import { strategyFrom } from '@/domain/withdrawal'
import {
  forecastPlan,
  partialYearGrowth,
  restOfYear,
  type ForecastStart,
} from '@/domain/withdrawalForecast'
import { planYears } from '@/domain/withdrawalPlan'
import type { WithdrawalPlan } from '@/types/portfolio'

const RULES = {
  ratePercent: 4,
  inflationAdjusted: true,
  inflationPercent: 0,
  dynamicRatePercent: 4,
  ceilingPercent: 5,
  floorPercent: 2.5,
}

const START: ForecastStart = {
  today: 500_000,
  openWithdrawal: 0,
  restOfYear: 0.5,
  base: 500_000,
  previous: 20_000,
}

const forecast = (
  paths: number[][],
  start: Partial<ForecastStart> = {},
  key: 'fixed' | 'dynamic' = 'fixed',
) => forecastPlan(paths, strategyFrom(key, RULES), { ...START, ...start }, 0, 2026)

const flat = { p10: expect.any(Number), p90: expect.any(Number) }

describe('Prognose des Entnahmeplans', () => {
  it('beginnt im Folgejahr mit dem heutigen Wert und zieht danach jede Entnahme ab', () => {
    const { years, successRate } = forecast([[0, 0, 0]])
    expect(years.map(({ year, value }) => [year, value.p50])).toEqual([
      [2027, 500_000],
      [2028, 480_000],
    ])
    expect(years[0]!.withdrawal).toEqual({ ...flat, p50: 20_000 })
    expect(successRate).toBe(1)
  })

  it('zieht eine noch offene Entnahme des laufenden Jahres ab', () => {
    const { years } = forecast([[0, 0]], { openWithdrawal: 20_000 })
    expect(years[0]!.value.p50).toBe(480_000)
  })

  it('misst Dynamic Spending an der eingetragenen Entnahme, sonst am geplanten Betrag', () => {
    const plan = (withdrawn: number | null): WithdrawalPlan => ({
      portfolioId: null,
      startYear: 2026,
      rules: RULES,
      years: [{ year: 2026, value: 500_000, source: null, withdrawn, inflationPercent: null }],
    })
    const first = (withdrawn: number | null) =>
      forecast(
        [[0, 0]],
        { today: 800_000, previous: planYears(plan(withdrawn), 2026)[0]!.carried.dynamic! },
        'dynamic',
      ).years[0]!.withdrawal.p50
    // 4 % von 800.000 lägen über beiden Obergrenzen.
    expect(first(10_000)).toBeCloseTo(10_500, 6)
    expect(first(null)).toBeCloseTo(21_000, 6)
    // Eine eingetragene Null ist kein Maßstab, sonst bliebe jeder Betrag null.
    expect(first(0)).toBeCloseTo(21_000, 6)
  })

  it('zählt Durchläufe, in denen das Depot nicht reicht', () => {
    const { years, successRate } = forecast(
      [
        [0, -0.5, 0, 0],
        [0, 0, 0, 0],
      ],
      { today: 60_000 },
    )
    expect(successRate).toBe(0.5)
    expect(years[2]!.withdrawal.p10).toBeLessThan(20_000)
  })

  it('schreibt keine Durchschnittsrendite fort: Verlustjahre kommen vor', () => {
    const history = [0.2, 0.15, -0.3, 0.25, 0.1, -0.1, 0.3, 0.05].flatMap((value) =>
      Array.from({ length: 12 }, () => value),
    )
    const paths = sampleReturnPaths(history, 2000, 11, seededRandom(1))
    const losing = paths.filter((path) => path.slice(1).some((value) => value < 0)).length
    expect(losing / paths.length).toBeGreaterThan(0.9)

    // Nach der ersten Entnahme liegt der schlechte Verlauf im Minus; der
    // Durchschnitt allein läge im Plus und ergäbe einen einzigen Betrag.
    const { years } = forecast(paths, { restOfYear: 0 })
    const afterWithdrawal = 480_000
    const mean = history.reduce((sum, value) => sum + value, 0) / history.length
    expect(mean).toBeGreaterThan(0)
    expect(years[1]!.value.p10).toBeCloseTo(afterWithdrawal * 0.7, 6)
    expect(years[1]!.value.p90).toBeCloseTo(afterWithdrawal * 1.3, 6)
  })
})

describe('Rest des laufenden Jahres', () => {
  it('misst den Anteil bis zum Jahreswechsel', () => {
    expect(restOfYear(new Date(2026, 0, 1))).toBe(1)
    expect(restOfYear(new Date(2026, 11, 29))).toBeCloseTo(3 / 365, 10)
  })

  it('lässt ein ganzes Jahr unverändert und die Schwankung mit der Wurzel schrumpfen', () => {
    const returns = [0.3, -0.2, 0.05]
    partialYearGrowth(returns, 1).forEach((growth, index) =>
      expect(growth).toBeCloseTo(1 + returns[index]!, 10),
    )
    const width = (part: number) => {
      const logs = partialYearGrowth(returns, part).map(Math.log)
      return Math.max(...logs) - Math.min(...logs)
    }
    expect(width(0.25) / width(1)).toBeCloseTo(0.5, 10)
  })
})
