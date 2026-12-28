/**
 * Unit-Tests für den Entnahmeplan und den einzelnen Verlauf (T-188):
 * src/domain/withdrawalPlan.ts, dazu Auswahl und Schwankung aus
 * src/domain/withdrawal.ts und src/domain/montecarlo.ts.
 *
 * Fokus: Der Betrag eines Jahres stimmt mit der Rechnung von Hand überein,
 * auch an beiden Grenzen und wenn anders entnommen wurde als geplant.
 */

import { describe, expect, it } from 'vitest'
import { returnSpread } from '@/domain/montecarlo'
import { fixedPercentStrategy, pickPath, tracePath } from '@/domain/withdrawal'
import { fillJanuaryValues, januaryValues, planYears } from '@/domain/withdrawalPlan'
import type { WithdrawalPlan } from '@/types/portfolio'

const RULES = {
  ratePercent: 4,
  inflationAdjusted: true,
  inflationPercent: 2,
  dynamicRatePercent: 4,
  ceilingPercent: 5,
  floorPercent: 2.5,
}

function plan(changes: Partial<WithdrawalPlan> = {}): WithdrawalPlan {
  return {
    portfolioId: null,
    startYear: 2025,
    startAmount: 500_000,
    rules: RULES,
    years: [],
    ...changes,
  }
}

describe('Entnahmeplan', () => {
  it('beginnt mit der Quote vom Startbetrag', () => {
    const [first] = planYears(plan(), 2025)
    expect(first).toMatchObject({ year: 2025, value: 500_000, fixed: 20_000, dynamic: 20_000 })
    expect(first!.limit).toBeNull()
  })

  it('kürzt nach einem Einbruch höchstens bis zur Untergrenze', () => {
    // Ziel 4 % von 400.000 = 16.000; Untergrenze 20.000 × 1,02 × 0,975 = 19.890.
    const current = planYears(
      plan({ years: [{ year: 2026, value: 400_000, source: null, withdrawn: null }] }),
      2026,
    ).at(-1)!
    expect(current.fixed).toBeCloseTo(20_400, 6)
    expect(current.dynamic).toBeCloseTo(19_890, 6)
    expect(current.limit).toBe('floor')
  })

  it('erhöht nach einem Anstieg höchstens bis zur Obergrenze', () => {
    // Ziel 4 % von 700.000 = 28.000; Obergrenze 20.000 × 1,02 × 1,05 = 21.420.
    const current = planYears(
      plan({ years: [{ year: 2026, value: 700_000, source: null, withdrawn: null }] }),
      2026,
    ).at(-1)!
    expect(current.dynamic).toBeCloseTo(21_420, 6)
    expect(current.limit).toBe('ceiling')
  })

  it('folgt zwischen den Grenzen dem Depotwert', () => {
    const current = planYears(
      plan({ years: [{ year: 2026, value: 510_000, source: null, withdrawn: null }] }),
      2026,
    ).at(-1)!
    expect(current.dynamic).toBeCloseTo(20_400, 6)
    expect(current.limit).toBeNull()
  })

  it('misst die Grenzen an der tatsächlichen Entnahme des Vorjahres', () => {
    const risen = { year: 2026, value: 700_000, source: null, withdrawn: null }
    const years = [{ year: 2025, value: 500_000, source: null, withdrawn: 10_000 }]
    // Obergrenze 10.000 × 1,02 × 1,05 = 10.710.
    expect(planYears(plan({ years: [...years, risen] }), 2026).at(-1)!.dynamic).toBeCloseTo(
      10_710,
      6,
    )
    // Ohne Entnahme bliebe der Betrag sonst für immer null.
    const none = [{ year: 2025, value: 500_000, source: null, withdrawn: 0 }]
    expect(planYears(plan({ years: [...none, risen] }), 2026).at(-1)!.dynamic).toBeCloseTo(
      21_420,
      6,
    )
  })

  it('lässt auch das laufende Jahr offen, solange kein Depotwert im Plan steht', () => {
    const years = [{ year: 2026, value: 490_000, source: 'recorded' as const, withdrawn: 21_000 }]
    const rows = planYears(plan({ years }), 2027)
    expect(rows.map((row) => row.value)).toEqual([500_000, 490_000, null])
    expect(rows.map((row) => row.january)).toEqual([null, 'recorded', null])
    expect(rows[1]!.withdrawn).toBe(21_000)
  })

  it('lässt ein Jahr ohne Depotwert offen und rechnet danach weiter', () => {
    const years = [{ year: 2027, value: 400_000, source: null, withdrawn: null }]
    const rows = planYears(plan({ years }), 2027)
    expect(rows[1]).toMatchObject({ year: 2026, value: null, dynamic: null, limit: null })
    // Unbekanntes Jahr gilt als inflationsangepasst: 20.000 × 1,02² × 0,975.
    expect(rows[2]!.dynamic).toBeCloseTo(20_000 * 1.02 ** 2 * 0.975, 6)
  })

  it('zahlt höchstens den Depotwert aus und rechnet wie die Simulation weiter', () => {
    // Geplant wären 20.400 und 19.890; im Depot liegen nur noch 10.000.
    const current = planYears(
      plan({ years: [{ year: 2026, value: 10_000, source: null, withdrawn: null }] }),
      2026,
    ).at(-1)!
    expect(current).toMatchObject({ fixed: 10_000, dynamic: 10_000, limit: 'value' })
    // Maßstab für das Folgejahr bleibt der geplante Betrag, wie in `runPath`.
    const next = planYears(
      plan({
        years: [
          { year: 2026, value: 10_000, source: null, withdrawn: null },
          { year: 2027, value: 400_000, source: null, withdrawn: null },
        ],
      }),
      2027,
    ).at(-1)!
    expect(next.fixed).toBeCloseTo(20_000 * 1.02 ** 2, 6)
    expect(next.dynamic).toBeCloseTo(19_890 * 1.02 * 0.975, 6)
    expect(next.limit).toBe('floor')
  })

  it('hat vor dem Startjahr keine Jahre', () => {
    expect(planYears(plan({ startYear: 2030 }), 2026)).toEqual([])
  })
})

describe('Aufgezeichnete Januarwerte', () => {
  it('nimmt je Jahr den frühesten Wert aus dem Januar, unabhängig von der Reihenfolge', () => {
    const values = januaryValues([
      { date: '2026-01-20', close: 450_000 },
      { date: '2026-01-05', close: 440_000 },
      { date: '2025-12-31', close: 430_000 },
      { date: '2026-02-01', close: 460_000 },
      { date: '2027-01-02', close: 500_000 },
    ])
    expect([...values]).toEqual([
      [2026, 440_000],
      [2027, 500_000],
    ])
  })

  it('lässt ein Jahr offen, dessen erster Wert nach dem Januar liegt', () => {
    expect(januaryValues([{ date: '2026-07-01', close: 700_000 }]).size).toBe(0)
  })
})

describe('Januarwerte festhalten', () => {
  const span = (from: number, to: number, value: number) =>
    new Map(Array.from({ length: to - from + 1 }, (_, index) => [from + index, value + index]))

  it('ergänzt nach zehn Jahren alle Lücken auf einmal und lässt Vorhandenes stehen', () => {
    const years = [
      { year: 2018, value: 480_000, source: null, withdrawn: 20_000 },
      { year: 2020, value: null, source: null, withdrawn: 21_000 },
    ]
    const old = plan({ startYear: 2016, years })
    const filled = fillJanuaryValues(old, 2026, new Map([[2019, 455_000.4]]), span(2016, 2026, 1))!

    expect(filled.map((entry) => entry.year)).toEqual(
      Array.from({ length: 10 }, (_, index) => 2017 + index),
    )
    expect(filled.every((entry) => entry.value !== null)).toBe(true)
    // Eigene Angabe bleibt, Aufgezeichnetes geht vor, eine Entnahme bleibt erhalten.
    expect(filled[1]).toEqual(years[0])
    expect(filled[2]).toMatchObject({ value: 455_000, source: 'recorded' })
    expect(filled[3]).toMatchObject({ year: 2020, value: 5, source: 'computed', withdrawn: 21_000 })
  })

  it('rechnet Festgehaltenes nach geändertem Bestand nicht neu', () => {
    const years = fillJanuaryValues(plan(), 2026, new Map(), new Map([[2026, 400_000]]))!
    expect(fillJanuaryValues(plan({ years }), 2026, new Map(), new Map([[2026, 1]]))).toBeNull()
  })

  it('lässt Jahre ohne Januarwert offen', () => {
    const years = fillJanuaryValues(plan(), 2027, new Map(), new Map([[2027, 400_000]]))!
    expect(years.map((entry) => entry.year)).toEqual([2027])
    expect(fillJanuaryValues(plan(), 2027, new Map(), new Map())).toBeNull()
  })
})

describe('Einzelner Verlauf', () => {
  const good = [0.2, 0.1, 0]
  const middle = [0.05, 0.05, 0.05]
  const bad = [-0.3, 0.1, 0]

  it('wählt nach tragbarer Entnahme, unabhängig von der Reihenfolge der Pfade', () => {
    const paths = [middle, bad, good]
    expect(pickPath(paths, 0, 0)).toBe(bad)
    expect(pickPath(paths, 0, 0.5)).toBe(middle)
    expect(pickPath(paths, 0, 1)).toBe(good)
    expect(pickPath([], 0, 0.5)).toBeNull()
  })

  it('unterscheidet früh und spät gefallene Kurse', () => {
    // Gleiche Renditen, andere Folge: Der frühe Einbruch trägt weniger.
    const early = [-0.4, 0.3, 0.3]
    const late = [0.3, 0.3, -0.4]
    expect(pickPath([late, early], 0, 0)).toBe(early)
  })

  it('nennt je Jahr Alter, Börsenrendite, Depotwert und Entnahme', () => {
    const years = tracePath(bad, fixedPercentStrategy(10, false), 1000, 0, 65)
    expect(years.map((year) => year.age)).toEqual([65, 66, 67])
    expect(years.map((year) => year.annualReturn)).toEqual(bad)
    expect(years.map((year) => year.withdrawal)).toEqual([100, 100, 100])
    expect(years[1]!.value).toBeCloseTo(630, 6)
  })
})

describe('Schwankung der Renditebasis', () => {
  it('nennt Streuung, Extreme und Anteil der Verlustjahre ohne Lücken', () => {
    const spread = returnSpread([0.1, null, -0.1, 0.3])!
    expect(spread.worst).toBe(-0.1)
    expect(spread.best).toBe(0.3)
    expect(spread.lossShare).toBeCloseTo(1 / 3, 10)
    expect(spread.deviation).toBeCloseTo(0.2, 10)
  })
})
