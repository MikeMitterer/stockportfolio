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
import {
  dynamicSpendingStrategy,
  fixedPercentStrategy,
  pickPath,
  tracePath,
} from '@/domain/withdrawal'
import {
  fillRecordedValues,
  januaryValues,
  numberRanges,
  planYears,
  withPlanEntry,
  withStartYear,
} from '@/domain/withdrawalPlan'
import type { WithdrawalPlan, WithdrawalPlanEntry } from '@/types/portfolio'

const RULES = {
  ratePercent: 4,
  inflationAdjusted: true,
  inflationPercent: 2,
  dynamicRatePercent: 4,
  ceilingPercent: 5,
  floorPercent: 2.5,
}

/** Ein Jahr des Plans; nicht Genanntes ist nicht eingetragen. */
function entry(year: number, changes: Partial<WithdrawalPlanEntry> = {}): WithdrawalPlanEntry {
  return { year, value: null, source: null, withdrawn: null, inflationPercent: null, ...changes }
}

/** Plan ab 2025 mit 500.000 als Startbetrag, dazu die genannten Jahre. */
function plan(...later: WithdrawalPlanEntry[]): WithdrawalPlan {
  const start = later.some(({ year }) => year === 2025) ? [] : [entry(2025, { value: 500_000 })]
  return { portfolioId: null, startYear: 2025, rules: RULES, years: [...start, ...later] }
}

describe('Entnahmeplan', () => {
  it('beginnt mit der Quote vom Startbetrag', () => {
    const [first] = planYears(plan(), 2025)
    expect(first).toMatchObject({ year: 2025, value: 500_000, fixed: 20_000, dynamic: 20_000 })
    expect(first!.limit).toBeNull()
  })

  it('kürzt nach einem Einbruch höchstens bis zur Untergrenze', () => {
    // Ziel 4 % von 400.000 = 16.000; Untergrenze 20.000 × 1,02 × 0,975 = 19.890.
    const current = planYears(plan(entry(2026, { value: 400_000 })), 2026).at(-1)!
    expect(current.fixed).toBeCloseTo(20_400, 6)
    expect(current.dynamic).toBeCloseTo(19_890, 6)
    expect(current.limit).toBe('floor')
  })

  it('erhöht nach einem Anstieg höchstens bis zur Obergrenze', () => {
    // Ziel 4 % von 700.000 = 28.000; Obergrenze 20.000 × 1,02 × 1,05 = 21.420.
    const current = planYears(plan(entry(2026, { value: 700_000 })), 2026).at(-1)!
    expect(current.dynamic).toBeCloseTo(21_420, 6)
    expect(current.limit).toBe('ceiling')
  })

  it('folgt zwischen den Grenzen dem Depotwert', () => {
    const current = planYears(plan(entry(2026, { value: 510_000 })), 2026).at(-1)!
    expect(current.dynamic).toBeCloseTo(20_400, 6)
    expect(current.limit).toBeNull()
  })

  it('misst die Grenzen an der tatsächlichen Entnahme des Vorjahres', () => {
    const risen = entry(2026, { value: 700_000 })
    const years = [entry(2025, { value: 500_000, withdrawn: 10_000 })]
    // Obergrenze 10.000 × 1,02 × 1,05 = 10.710.
    expect(planYears(plan(...years, risen), 2026).at(-1)!.dynamic).toBeCloseTo(10_710, 6)
    // Ohne Entnahme bliebe der Betrag sonst für immer null.
    const none = [entry(2025, { value: 500_000, withdrawn: 0 })]
    expect(planYears(plan(...none, risen), 2026).at(-1)!.dynamic).toBeCloseTo(21_420, 6)
  })

  it('lässt auch das laufende Jahr offen, solange kein Depotwert im Plan steht', () => {
    const years = [entry(2026, { value: 490_000, source: 'recorded', withdrawn: 21_000 })]
    const rows = planYears(plan(...years), 2027)
    expect(rows.map((row) => row.value)).toEqual([500_000, 490_000, null])
    expect(rows.map((row) => row.source)).toEqual([null, 'recorded', null])
    expect(rows[1]!.withdrawn).toBe(21_000)
  })

  it('lässt ein Jahr ohne Depotwert offen und rechnet danach weiter', () => {
    const years = [entry(2027, { value: 400_000 })]
    const rows = planYears(plan(...years), 2027)
    expect(rows[1]).toMatchObject({ year: 2026, value: null, dynamic: null, limit: null })
    // Unbekanntes Jahr gilt als inflationsangepasst: 20.000 × 1,02² × 0,975.
    expect(rows[2]!.dynamic).toBeCloseTo(20_000 * 1.02 ** 2 * 0.975, 6)
  })

  it('zahlt höchstens den Depotwert aus und rechnet wie die Simulation weiter', () => {
    // Geplant wären 20.400 und 19.890; im Depot liegen nur noch 10.000.
    const current = planYears(plan(entry(2026, { value: 10_000 })), 2026).at(-1)!
    expect(current).toMatchObject({ fixed: 10_000, dynamic: 10_000, limit: 'value' })
    // Maßstab für das Folgejahr bleibt der geplante Betrag, wie in `runPath`.
    const next = planYears(
      plan(entry(2026, { value: 10_000 }), entry(2027, { value: 400_000 })),
      2027,
    ).at(-1)!
    expect(next.fixed).toBeCloseTo(20_000 * 1.02 ** 2, 6)
    expect(next.dynamic).toBeCloseTo(19_890 * 1.02 * 0.975, 6)
    expect(next.limit).toBe('floor')
  })

  it('rechnet jeden Schritt mit der Inflation seines Jahres, sonst mit der Annahme', () => {
    const rows = planYears(
      plan(
        entry(2026, { value: 700_000, inflationPercent: 8 }),
        entry(2027, { value: 700_000 }),
        entry(2028, { value: 700_000, inflationPercent: -1 }),
      ),
      2028,
    )
    expect(rows.map((row) => row.inflationPercent)).toEqual([null, 8, null, -1])
    expect(rows[1]!.fixed).toBeCloseTo(20_000 * 1.08, 6)
    expect(rows[2]!.fixed).toBeCloseTo(20_000 * 1.08 * 1.02, 6)
    expect(rows[3]!.fixed).toBeCloseTo(20_000 * 1.08 * 1.02 * 0.99, 6)
    // Obergrenze: 5 % über dem Vorjahr, angepasst mit derselben Rate.
    expect(rows[1]!.dynamic).toBeCloseTo(20_000 * 1.08 * 1.05, 6)
    expect(rows[2]!.dynamic).toBeCloseTo(20_000 * 1.08 * 1.05 * 1.02 * 1.05, 6)
  })

  it('lässt die x%-Strategie ohne Anpassung von der Inflation unberührt', () => {
    const flat = plan(entry(2026, { value: 700_000, inflationPercent: 8 }))
    flat.rules = { ...RULES, inflationAdjusted: false }
    const current = planYears(flat, 2026).at(-1)!
    expect(current.fixed).toBe(20_000)
    expect(current.dynamic).toBeCloseTo(20_000 * 1.08 * 1.05, 6)
  })

  it('nennt ohne Startbetrag keinen Betrag, statt ohne Grenzen zu rechnen', () => {
    const later = entry(2026, { value: 700_000 })
    const open = planYears(plan(entry(2025), later), 2026)
    expect(open.map((row) => [row.fixed, row.dynamic])).toEqual([
      [null, null],
      [null, null],
    ])
    // Eine eingetragene Entnahme reicht Dynamic Spending als Maßstab.
    const known = planYears(plan(entry(2025, { withdrawn: 20_000 }), later), 2026).at(-1)!
    expect(known.dynamic).toBeCloseTo(21_420, 6)
  })

  it('hat vor dem Startjahr keine Jahre', () => {
    expect(planYears({ ...plan(), startYear: 2030 }, 2026)).toEqual([])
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
  it('ergänzt nur Aufgezeichnetes, auch im Startjahr, und lässt Vorhandenes stehen', () => {
    const old = plan(
      entry(2025, { withdrawn: 20_000 }),
      entry(2026, { value: 480_000 }),
      entry(2027, { value: 470_000, source: 'estimated' }),
    )
    const recorded = new Map([2024, 2025, 2026, 2027, 2029, 2031].map((year) => [year, 455_000.4]))
    expect(fillRecordedValues(old, 2030, recorded)).toEqual([
      entry(2025, { value: 455_000, source: 'recorded', withdrawn: 20_000 }),
      ...old.years.slice(1),
      entry(2029, { value: 455_000, source: 'recorded' }),
    ])
  })

  it('meldet, wenn nichts zu ergänzen ist', () => {
    expect(fillRecordedValues(plan(), 2026, new Map([[2025, 1]]))).toBeNull()
  })
})

describe('Startjahr wechseln (T-200)', () => {
  it('lässt jeden Depotwert bei seinem Jahr und holt ihn beim Zurückwechseln wieder', () => {
    const earlier = { ...plan(), ...withStartYear(plan(), 2023) }
    expect(planYears(earlier, 2025).map((row) => row.value)).toEqual([null, null, 500_000])
    const back = { ...earlier, ...withStartYear(earlier, 2025) }
    expect(planYears(back, 2025)[0]).toMatchObject({ value: 500_000, fixed: 20_000 })
  })

  it('nimmt den Depotwert vom Anlegen nicht als Januarwert eines späteren Jahres', () => {
    const fresh = plan(entry(2025, { value: 700_000, source: 'created' }))
    expect(withStartYear(fresh, 2025).years).toEqual(fresh.years)
    expect(withStartYear(fresh, 2023).years).toEqual([])
  })
})

describe('Einträge eines Jahres', () => {
  it('ändert nur das Genannte und entfernt ein leeres Jahr', () => {
    const years = [entry(2026, { value: 1, source: 'recorded', inflationPercent: 3 })]
    expect(withPlanEntry(years, 2026, { withdrawn: 5 })[0]).toEqual({ ...years[0], withdrawn: 5 })
    const cleared = withPlanEntry(years, 2026, { value: null })
    expect(cleared).toEqual([entry(2026, { inflationPercent: 3 })])
    expect(withPlanEntry(cleared, 2026, { inflationPercent: null })).toEqual([])
  })
})

it('fasst Jahre zu Bereichen zusammen', () => {
  expect(numberRanges([2018, 2019, 2020, 2023, 2025, 2026])).toBe('2018–2020, 2023, 2025–2026')
  expect(numberRanges([])).toBe('')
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

  it('nennt je Jahr, welche Grenze den Betrag bestimmt hat (T-200)', () => {
    const limits = (path: number[], rate = 4) =>
      tracePath(path, dynamicSpendingStrategy(rate, 5, 2.5), 1000, 0.02, 65).map(
        (year) => year.limit,
      )
    // Ein starkes Jahr nach dem Einbruch holt das Depot nicht über die Untergrenze.
    expect(limits([-0.5, 0.2, 0])).toEqual([null, 'floor', 'floor'])
    expect(limits([0.3, 0])).toEqual([null, 'ceiling'])
    expect(limits([-0.9, 0], 30)).toEqual([null, 'value'])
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
