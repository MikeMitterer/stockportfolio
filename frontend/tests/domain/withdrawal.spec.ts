/**
 * Unit-Tests für die Entnahme-Simulation (T-177): src/domain/montecarlo.ts
 * und src/domain/withdrawal.ts.
 *
 * Fokus: dass die Renditen wirklich aus der Geschichte stammen, dass dieselben
 * Eingaben dasselbe Ergebnis ergeben und dass die x%-Strategie so rechnet, wie
 * man sie von Hand nachrechnet.
 */

import { describe, expect, it } from 'vitest'
import {
  BLOCK_YEARS,
  band,
  monthlyCloses,
  returnHistory,
  sampleReturnPaths,
  seededRandom,
} from '@/domain/montecarlo'
import {
  ageOn,
  dynamicSpendingStrategy,
  evaluateStrategy,
  fixedPercentStrategy,
  highestRate,
  strategyFrom,
} from '@/domain/withdrawal'
import type { WithdrawalGoal, WithdrawalRules, WithdrawalStrategyKey } from '@/types/portfolio'
import type { HistoryPoint } from '@/domain/sparkline'

/** Ein Schlusskurs am 15. jedes Monats ab Januar 2000, aus einer Liste von Kursen. */
function monthlySeries(closes: number[]): HistoryPoint[] {
  return closes.map((close, index) => {
    const year = 2000 + Math.floor(index / 12)
    const month = String((index % 12) + 1).padStart(2, '0')
    return { date: `${year}-${month}-15`, close }
  })
}

describe('Renditen aus der Kurshistorie', () => {
  it('nimmt je Monat den letzten Schlusskurs', () => {
    const points: HistoryPoint[] = [
      { date: '2020-01-31', close: 12 },
      { date: '2020-01-02', close: 10 },
      { date: '2020-02-28', close: 14 },
    ]
    expect(monthlyCloses(points).map((point) => point.close)).toEqual([12, 14])
  })

  it('bildet aus jedem Monat einen Zwölf-Monats-Zeitraum', () => {
    // Jeden Monat 1 % höher: jeder Zeitraum bringt 1,01^12 − 1.
    const closes = Array.from({ length: 49 }, (_, index) => 100 * 1.01 ** index)
    const history = returnHistory(monthlySeries(closes))!
    expect(history.annualReturns).toHaveLength(49 - 12)
    for (const value of history.annualReturns) expect(value).toBeCloseTo(1.01 ** 12 - 1, 10)
    expect(history.from).toBe('2000-01-15')
    expect(history.to).toBe('2004-01-15')
    expect(history.years).toBe(4)
    expect(history.solid).toBe(false)
  })

  it('verweigert eine Geschichte unter drei Jahren', () => {
    const closes = Array.from({ length: 36 }, () => 100)
    expect(returnHistory(monthlySeries(closes))).toBeNull()
  })

  it('nennt eine Geschichte ab fünfzehn Jahren belastbar', () => {
    const closes = Array.from({ length: 15 * 12 + 1 }, () => 100)
    expect(returnHistory(monthlySeries(closes))!.solid).toBe(true)
  })

  it('misst bei einem fehlenden Monat weiter zwölf Kalendermonate, nicht dreizehn', () => {
    // 5 % im Jahr, gleichmäßig verteilt; der 21. Monat fehlt.
    const series = monthlySeries(Array.from({ length: 61 }, (_, i) => 100 * 1.05 ** (i / 12)))
    const history = returnHistory(series.filter((_, index) => index !== 20))!
    expect(history.annualReturns).toHaveLength(61 - 12)
    // Der fehlende Monat fällt als Anfang (20) und als Ende (8) aus.
    const gaps = history.annualReturns.flatMap((value, index) => (value === null ? [index] : []))
    expect(gaps).toEqual([8, 20])
    for (const value of history.annualReturns)
      if (value !== null) expect(value).toBeCloseTo(0.05, 10)
    expect(history.years).toBe(5)
    expect(history.missingMonths).toBe(1)
  })

  it('wertet den gerade begonnenen Monat nicht als vollen Monatsschluss', () => {
    // Monatsende auf Monatsende; der letzte Kurs stammt vom Monatsersten.
    const series = Array.from({ length: 61 }, (_, index) => ({
      date: `${2000 + Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}-28`,
      close: 100,
    }))
    series[60] = { date: '2005-01-01', close: 90 }
    const history = returnHistory(series)!
    expect(history.annualReturns[47]).toBe(0)
    expect(history.annualReturns[48]).toBeNull()
  })

  it('verweigert eine lange Spanne, in der kaum ein Zeitraum vollständig ist', () => {
    // Zwei Abschnitte zu je 20 Monaten, dazwischen zehn Jahre ohne Kurs.
    const series = monthlySeries(Array.from({ length: 160 }, () => 100))
    expect(returnHistory(series.filter((_, i) => i < 20 || i >= 140))).toBeNull()
  })

  it('zählt für die Belastbarkeit vorhandene Monate, nicht die Spanne', () => {
    const series = monthlySeries(Array.from({ length: 20 * 12 }, () => 100))
    expect(returnHistory(series.filter((_, i) => i < 60 || i >= 150))!.solid).toBe(false)
  })
})

describe('Ziehen der Renditepfade', () => {
  it('zieht nur Renditen, die in der Geschichte vorkommen', () => {
    const returns = [0.1, -0.3, 0.05, 0.2]
    const paths = sampleReturnPaths(returns, 50, 30, seededRandom(1))
    expect(paths).toHaveLength(50)
    for (const path of paths) {
      expect(path).toHaveLength(30)
      for (const value of path) expect(returns).toContain(value)
    }
  })

  it('läuft innerhalb eines Blocks Jahr für Jahr durch die Geschichte', () => {
    // Index = Rendite: Ein Pfad zeigt, welche Zeiträume er der Reihe nach zog.
    const returns = Array.from({ length: 600 }, (_, index) => index)
    const [path] = sampleReturnPaths(returns, 1, BLOCK_YEARS, () => 0)
    expect(path).toEqual([0, 12, 24, 36, 48])
  })

  it('springt nach einem Block oder am Ende der Daten an einen neuen Monat', () => {
    const returns = Array.from({ length: 30 }, (_, index) => index)
    // Erster Zug Monat 15: danach 27, dann endet die Geschichte → neuer Zug.
    const draws = [15 / 30, 0, 0]
    let call = 0
    const [path] = sampleReturnPaths(returns, 1, 4, () => draws[call++] ?? 0)
    expect(path).toEqual([15, 27, 0, 12])
  })

  it('bricht einen Block an einer Lücke ab und zieht nie einen fehlenden Zeitraum', () => {
    const returns = Array.from({ length: 40 }, (_, index) => (index === 12 ? null : index))
    // Ab Monat 0 käme Monat 12, der fehlt → neuer Zug: der 13. vorhandene ist Monat 13.
    const draws = [0, 12 / 39, 0]
    let call = 0
    const [path] = sampleReturnPaths(returns, 1, 4, () => draws[call++] ?? 0)
    expect(path).toEqual([0, 13, 25, 37])
    for (const drawn of sampleReturnPaths(returns, 50, 30, seededRandom(3)))
      for (const value of drawn) expect(value).not.toBeNull()
  })

  it('ergibt mit demselben Startwert dieselben Pfade', () => {
    const returns = [0.1, -0.3, 0.05, 0.2, 0.07]
    const first = sampleReturnPaths(returns, 20, 25, seededRandom(42))
    const second = sampleReturnPaths(returns, 20, 25, seededRandom(42))
    const other = sampleReturnPaths(returns, 20, 25, seededRandom(43))
    expect(second).toEqual(first)
    expect(other).not.toEqual(first)
  })
})

describe('x%-Strategie', () => {
  const base = 100_000

  it('entnimmt ohne Inflationsanpassung jedes Jahr denselben Betrag', () => {
    const outcome = evaluateStrategy([[0, 0, 0]], fixedPercentStrategy(4, false), base, 0.02, 60)
    expect(outcome.years.slice(0, 3).map((year) => year.withdrawal!.p50)).toEqual([
      4000, 4000, 4000,
    ])
    expect(outcome.years.map((year) => year.value.p50)).toEqual([100_000, 96_000, 92_000, 88_000])
    expect(outcome.years.map((year) => year.age)).toEqual([60, 61, 62, 63])
  })

  it('erhöht mit Inflationsanpassung den Betrag jährlich um die Inflation', () => {
    const outcome = evaluateStrategy([[0, 0, 0]], fixedPercentStrategy(4, true), base, 0.02, 60)
    const amounts = outcome.years.slice(0, 3).map((year) => year.withdrawal!.p50)
    expect(amounts[0]).toBeCloseTo(4000, 6)
    expect(amounts[1]).toBeCloseTo(4080, 6)
    expect(amounts[2]).toBeCloseTo(4161.6, 6)
  })

  it('entnimmt vor der Rendite: Einbruch im ersten Jahr wirkt auf den Rest', () => {
    const outcome = evaluateStrategy([[-0.5]], fixedPercentStrategy(10, false), base, 0, 60)
    expect(outcome.years[1]!.value.p50).toBe(45_000)
  })

  it('zählt einen Pfad als gescheitert, sobald ein Betrag nicht voll gedeckt ist', () => {
    const paths = [
      [0, 0, 0],
      [-0.9, 0, 0],
    ]
    const outcome = evaluateStrategy(paths, fixedPercentStrategy(30, false), base, 0, 60)
    // Pfad 2: 70.000 × 0,1 = 7.000 — der zweite Betrag von 30.000 reicht nicht.
    expect(outcome.successRate).toBe(0.5)
    expect(outcome.firstWithdrawal).toBe(30_000)
  })

  it('liefert für eine feste Simulation reproduzierbare Bänder', () => {
    const returns = [0.25, -0.35, 0.08, 0.12, -0.05, 0.3, 0.02]
    const run = () =>
      evaluateStrategy(
        sampleReturnPaths(returns, 500, 30, seededRandom(7)),
        fixedPercentStrategy(4, true),
        base,
        0.02,
        65,
      )
    const first = run()
    expect(run()).toEqual(first)
    const last = first.years[first.years.length - 1]!
    expect(last.age).toBe(95)
    expect(last.value.p10).toBeLessThanOrEqual(last.value.p50)
    expect(last.value.p50).toBeLessThanOrEqual(last.value.p90)
  })
})

describe('Vanguard Dynamic Spending', () => {
  const base = 100_000

  /** Entnahmen eines einzelnen Pfades bei 4 % Quote, +5 % und −2,5 %. */
  function amounts(returns: number[], inflation = 0): number[] {
    const strategy = dynamicSpendingStrategy(4, 5, 2.5)
    return evaluateStrategy([returns], strategy, base, inflation, 60).years.flatMap((year) =>
      year.withdrawal ? [year.withdrawal.p50] : [],
    )
  }

  it('folgt innerhalb der Grenzen dem Depotwert, nach oben wie nach unten', () => {
    // Nach der Entnahme bleiben 96.000; +7 % und dann +2 % liegen in den Grenzen.
    const [first, second, third] = amounts([0.07, 0.02, 0])
    expect(first).toBe(4000)
    expect(second).toBeCloseTo(96_000 * 1.07 * 0.04, 6)
    expect(third).toBeCloseTo(96_000 * 1.07 * 0.96 * 1.02 * 0.04, 6)
    expect(second).toBeGreaterThan(first!)
    expect(third).toBeLessThan(second!)
  })

  it('steigt nach einem starken Jahr höchstens um die Obergrenze', () => {
    expect(amounts([0.5, 0])[1]).toBeCloseTo(4000 * 1.05, 6)
  })

  it('sinkt nach einem Einbruch höchstens um die Untergrenze', () => {
    expect(amounts([-0.4, 0])[1]).toBeCloseTo(4000 * 0.975, 6)
  })

  it('misst beide Grenzen am inflationsangepassten Vorjahr', () => {
    expect(amounts([0.5, 0], 0.03)[1]).toBeCloseTo(4000 * 1.03 * 1.05, 6)
    expect(amounts([-0.4, 0], 0.03)[1]).toBeCloseTo(4000 * 1.03 * 0.975, 6)
  })

  it('gilt als gescheitert, wenn das Depot die Untergrenze nicht mehr deckt', () => {
    const strategy = dynamicSpendingStrategy(30, 5, 2.5)
    const outcome = evaluateStrategy([[-0.9, 0]], strategy, base, 0, 60)
    expect(outcome.successRate).toBe(0)
    // Erstes Jahr 30.000, im zweiten sind nur noch 7.000 da.
    expect(outcome.years.map((year) => Math.round(year.withdrawal?.p50 ?? 0))).toEqual([
      30_000, 7000, 0,
    ])
  })
})

describe('Durchschnittliche Jahresentnahme (T-215)', () => {
  it('rechnet in heutiger Kaufkraft und zählt aufgebrauchte Jahre mit null', () => {
    const strategy = fixedPercentStrategy(30, true)
    const outcome = evaluateStrategy([[-0.9, 0, 0]], strategy, 100_000, 0.1, 60)
    // 30.000, dann der Rest von 7.000 zu 1,1-fachen Preisen, dann nichts mehr.
    expect(outcome.averageWithdrawal.p50).toBeCloseTo((30_000 + 7000 / 1.1 + 0) / 3, 6)
  })

  it('ist die erste Entnahme, wenn eine inflationsangepasste bis zum Ende reicht', () => {
    const strategy = fixedPercentStrategy(4, true)
    const outcome = evaluateStrategy([[0.05, 0.05, 0.05]], strategy, 100_000, 0.02, 60)
    expect(outcome.averageWithdrawal.p50).toBeCloseTo(4000, 6)
  })
})

describe('Depoterhalt (T-217)', () => {
  const preserved = (path: number[], ratePercent = 4) =>
    evaluateStrategy([path], fixedPercentStrategy(ratePercent, false), 100_000, 0.02, 60)
      .preservedRate

  it('verlangt am Ende die Kaufkraft des Basisbetrags', () => {
    // 96.000 bleiben nach der Entnahme, nötig sind 102.000: genau 6,25 % Rendite.
    expect(preserved([0.0625])).toBe(1)
    expect(preserved([0.0626])).toBe(1)
    expect(preserved([0.0624])).toBe(0)
    // Zwei Jahre: (96.000 · 1,1 − 4.000) · r, nötig 104.040.
    expect(preserved([0.1, 0.0241])).toBe(1)
    expect(preserved([0.1, 0.0239])).toBe(0)
  })

  it('zählt nur Durchläufe, in denen jeder Betrag ausgezahlt wurde', () => {
    const paths = [
      [0.5, 0.5],
      [0.02, 0.02],
      [-0.95, 0.5],
    ]
    const outcome = evaluateStrategy(paths, fixedPercentStrategy(10, false), 100_000, 0.02, 60)
    expect(outcome.successRate).toBeCloseTo(2 / 3, 10)
    expect(outcome.preservedRate).toBeCloseTo(1 / 3, 10)
  })
})

describe('Mögliche Entnahmequote (T-219)', () => {
  const rules = {
    ratePercent: 4,
    inflationAdjusted: true,
    inflationPercent: 2,
    dynamicRatePercent: 4,
    ceilingPercent: 5,
    floorPercent: 2.5,
  }
  const random = seededRandom(5)
  const returns = Array.from({ length: 200 }, () => 0.08 + 0.3 * (random() - 0.5))
  const paths = sampleReturnPaths(returns, 80, 20, seededRandom(1))

  /** Alle 1.000 Quoten einzeln ausgewertet, als Gegenprobe zur Suche. */
  function byExhaustion(
    key: WithdrawalStrategyKey,
    goal: WithdrawalGoal,
    tried: WithdrawalRules,
  ): number[] {
    return Array.from({ length: 1000 }, (_, index) => {
      const strategy = strategyFrom(key, tried, (index + 1) / 10)
      const inflation = tried.inflationPercent / 100
      const outcome = evaluateStrategy(paths, strategy, 100_000, inflation, 60)
      return goal === 'preserve' ? outcome.preservedRate : outcome.successRate
    })
  }

  it.each([
    ['fixed', 'deplete', {}],
    ['fixed', 'preserve', { inflationAdjusted: false }],
    ['dynamic', 'deplete', {}],
    ['dynamic', 'preserve', {}],
    ['dynamic', 'deplete', { floorPercent: 95 }],
    ['dynamic', 'preserve', { floorPercent: 95, inflationPercent: -1 }],
  ] as const)('%s, %s, %o: findet die höchste von allen Quoten', (key, goal, changes) => {
    const tried = { ...rules, ...changes }
    const shares = byExhaustion(key, goal, tried)
    for (let certainty = 50; certainty <= 100; certainty += 1) {
      const best = shares.map((share) => share * 100 >= certainty - 1e-9).lastIndexOf(true)
      expect(highestRate(paths, key, tried, goal, certainty, 100_000)).toBe(
        best < 0 ? null : (best + 1) / 10,
      )
    }
  })

  it('findet die höchste auch über einer Quote, die das Ziel verfehlt', () => {
    // 93,9 % gehen in diesem Verlauf nicht auf, 93,8 % und 94,0 % schon.
    const path = [[-0.17, 0.39, 0.11, 0.32, -0.26, 0.14]]
    const wide = { ...rules, floorPercent: 95 }
    const reached = [93.8, 93.9, 94, 94.1].map(
      (rate) =>
        evaluateStrategy(path, strategyFrom('dynamic', wide, rate), 100_000, 0.02, 60).successRate,
    )
    expect(reached).toEqual([1, 0, 1, 0])
    expect(highestRate(path, 'dynamic', wide, 'deplete', 100, 100_000)).toBe(94)
  })

  it('findet keine, wenn schon die kleinste Quote das Ziel verfehlt', () => {
    const flat = [Array.from({ length: 25 }, () => 0)]
    expect(highestRate(flat, 'fixed', rules, 'preserve', 90, 500_000)).toBeNull()
    expect(highestRate(flat, 'fixed', rules, 'deplete', 90, 500_000)).toBe(3.1)
  })
})

describe('band', () => {
  it('liest 10., 50. und 90. Perzentil linear zwischen den Nachbarn', () => {
    const values = Array.from({ length: 11 }, (_, index) => index * 10)
    expect(band(values)).toEqual({ p10: 10, p50: 50, p90: 90 })
  })
})

describe('ageOn', () => {
  it('zählt vollendete Lebensjahre, der Geburtstag selbst zählt mit', () => {
    expect(ageOn('1965-06-15', new Date(2026, 5, 14))).toBe(60)
    expect(ageOn('1965-06-15', new Date(2026, 5, 15))).toBe(61)
  })

  it('weist ungültige und künftige Daten ab', () => {
    expect(ageOn('15.06.1965', new Date(2026, 0, 1))).toBeNull()
    expect(ageOn('2030-01-01', new Date(2026, 0, 1))).toBeNull()
  })
})
