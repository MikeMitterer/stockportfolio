/**
 * Entnahmeplan (T-188): Was darf ich dieses Jahr entnehmen?
 *
 * Anders als die Simulation rechnet der Plan nicht mit möglichen, sondern mit
 * den tatsächlichen Depotwerten: ein Schritt je Kalenderjahr vom Startjahr bis
 * heute, für beide Strategien. Reine Funktionen, kein DOM.
 */

import type {
  PlanValueSource,
  WithdrawalPlan,
  WithdrawalPlanEntry,
  WithdrawalStrategyKey,
} from '@/types/portfolio'
import {
  dynamicSpendingStep,
  fixedPercentStrategy,
  type AmountLimit,
  type SpendingStep,
} from './withdrawal'

/** Zulässige Inflationsrate in Prozent; negativ bei fallenden Preisen. */
export const INFLATION_RANGE = { min: -10, max: 50 }

/** Ein Jahr des Plans. */
export interface PlanYear {
  year: number
  /** Depotwert vor der Entnahme, im Startjahr der Startbetrag; `null`, wenn ihn niemand kennt. */
  value: number | null
  /** Herkunft des Depotwerts; `null` bei eigener Angabe. */
  source: PlanValueSource | null
  /** Eingetragene Inflation vom Vorjahr auf dieses Jahr; `null`, wenn die Annahme des Plans gilt. */
  inflationPercent: number | null
  /** Möglicher Betrag der x%-Strategie; `null` ohne Startbetrag. */
  fixed: number | null
  /** Möglicher Betrag nach Dynamic Spending; `null` ohne Depotwert oder ohne Vorjahr. */
  dynamic: number | null
  /** Was den Betrag nach Dynamic Spending bestimmt hat; `null`, wenn nichts griff. */
  limit: AmountLimit | null
  /** Tatsächlich entnommen; `null`, wenn nichts eingetragen ist. */
  withdrawn: number | null
  /** Betrag, an dem sich das Folgejahr misst; `null`, wenn er offen ist. */
  carried: Record<WithdrawalStrategyKey, number | null>
}

/** Was zu einem Jahr eingetragen ist; im Startjahr zählt keine Inflation. */
function enteredYear(
  year: number,
  entry: WithdrawalPlanEntry | undefined,
  isStart: boolean,
): Pick<PlanYear, 'year' | 'value' | 'source' | 'withdrawn' | 'inflationPercent'> {
  return {
    year,
    value: entry?.value ?? null,
    source: entry?.source ?? null,
    withdrawn: entry?.withdrawn ?? null,
    inflationPercent: isStart ? null : (entry?.inflationPercent ?? null),
  }
}

/** Betrag des Vorjahrs, um die Inflation angepasst; ohne Vorjahr offen. */
function adjusted(amount: number | null, inflation: number): number | null {
  return amount === null ? null : amount * (1 + inflation)
}

/** Kürzt einen Betrag auf das, was im Depot ist; ein offener bleibt offen. */
function atMost(amount: number | null, available: number): number | null {
  return amount === null ? null : Math.min(amount, available)
}

/** Was den Betrag bestimmt hat: der Depotwert vor den Grenzen der Strategie. */
function limitOf(step: SpendingStep | null, available: number): AmountLimit | null {
  if (!step) return null
  return step.amount > available ? 'value' : step.limit
}

/** Rechnet ein Jahr; `previous` sind die Beträge, an denen es sich misst. */
function planYear(
  plan: WithdrawalPlan,
  base: number | null,
  entered: ReturnType<typeof enteredYear>,
  previous: PlanYear['carried'],
): PlanYear {
  const { rules, startYear } = plan
  const { year, value } = entered
  const inflation = (entered.inflationPercent ?? rules.inflationPercent) / 100
  const available = value ?? Infinity

  const fixed =
    base === null
      ? null
      : fixedPercentStrategy(
          rules.ratePercent,
          rules.inflationAdjusted,
        )({
          year: year - startYear,
          value: value ?? 0,
          previous: previous.fixed,
          base,
          inflation,
        }).amount

  const measurable = value !== null && (year === startYear || previous.dynamic !== null)
  const step = measurable ? dynamicSpendingStep(rules, value, previous.dynamic, inflation) : null
  const planned = step ? step.amount : adjusted(previous.dynamic, inflation)

  return {
    ...entered,
    fixed: atMost(fixed, available),
    dynamic: atMost(step && step.amount, available),
    limit: limitOf(step, available),
    carried: { fixed, dynamic: entered.withdrawn || planned },
  }
}

/**
 * Mögliche Entnahmen je Jahr vom Startjahr bis heute.
 *
 * Die Grenzen von Dynamic Spending beziehen sich auf das, was im Vorjahr
 * wirklich entnommen wurde; ohne Eintrag gilt der damals geplante Betrag. Eine
 * eingetragene Null zählt dafür nicht als Entnahme, sonst bliebe jeder spätere
 * Betrag null. Fehlt der Depotwert eines Jahres, gilt für das Folgejahr der
 * inflationsangepasste Betrag davor. Ohne Startbetrag und ohne eingetragene
 * Entnahme fehlt dieser Maßstab; dann bleibt der Betrag offen, statt ohne
 * Grenzen zu gelten.
 *
 * Eine eingetragene Inflation wirkt auf den Schritt vom Vorjahr in dieses
 * Jahr; ohne Eintrag gilt die Annahme aus den Regeln des Plans.
 *
 * Möglich ist höchstens der Depotwert. Das Folgejahr misst sich wie in der
 * Simulation am geplanten Betrag, nicht am gekürzten.
 *
 * Der heutige Depotwert ersetzt keinen fehlenden: Nach Entnahme oder
 * Kursänderung wäre er nicht mehr der Stand zu Jahresbeginn.
 *
 * @param plan        Entnahmeplan.
 * @param currentYear Laufendes Kalenderjahr.
 */
export function planYears(plan: WithdrawalPlan, currentYear: number): PlanYear[] {
  const { startYear } = plan
  const entries = new Map(plan.years.map((entry) => [entry.year, entry]))
  const base = entries.get(startYear)?.value ?? null

  const rows: PlanYear[] = []
  let previous: PlanYear['carried'] = { fixed: null, dynamic: null }
  for (let year = startYear; year <= currentYear; year += 1) {
    const row = planYear(
      plan,
      base,
      enteredYear(year, entries.get(year), year === startYear),
      previous,
    )
    rows.push(row)
    previous = row.carried
  }
  return rows
}

/**
 * Trägt Angaben zu einem Jahr ein und lässt die übrigen stehen.
 *
 * Ein Depotwert ohne genannte Herkunft gilt als eigene Angabe. Ein Jahr, zu
 * dem nichts mehr eingetragen ist, fällt weg.
 */
export function withPlanEntry(
  years: WithdrawalPlanEntry[],
  year: number,
  changes: Partial<Omit<WithdrawalPlanEntry, 'year'>>,
): WithdrawalPlanEntry[] {
  const stored = years.find((entry) => entry.year === year)
  const entry: WithdrawalPlanEntry = {
    year,
    value: stored?.value ?? null,
    source: 'value' in changes ? null : (stored?.source ?? null),
    withdrawn: stored?.withdrawn ?? null,
    inflationPercent: stored?.inflationPercent ?? null,
    ...changes,
  }
  const empty = entry.value === null && entry.withdrawn === null && entry.inflationPercent === null
  return [...years.filter((item) => item.year !== year), ...(empty ? [] : [entry])].sort(
    (a, b) => a.year - b.year,
  )
}

/**
 * Setzt ein anderes Startjahr. Jeder Depotwert bleibt bei seinem Jahr; der
 * Startbetrag ist danach der des neuen Startjahrs.
 *
 * Der Depotwert vom Anlegen des Plans taugt nur, solange die Entnahme damit
 * beginnt: Als späteres Jahr bräuchte es den Stand vom Januar, deshalb fällt
 * er weg.
 */
export function withStartYear(
  plan: WithdrawalPlan,
  startYear: number,
): Pick<WithdrawalPlan, 'startYear' | 'years'> {
  const created = plan.years.find((entry) => entry.source === 'created')
  const years =
    created && created.year !== startYear
      ? withPlanEntry(plan.years, created.year, { value: null })
      : plan.years
  return { startYear, years }
}

/**
 * Hält fehlende Januarwerte aus der Aufzeichnung im Plan fest, für alle Jahre
 * auf einmal. Jahre mit Wert bleiben unberührt, gleich woher er stammt.
 *
 * Schätzungen gehören nicht hierher: Sie nehmen den heutigen Bestand für
 * damals an, und ob das stimmt, weiß nur der Nutzer (T-200).
 *
 * @param recorded Aufgezeichnete Januarwerte je Jahr.
 * @returns Jahre des Plans mit den ergänzten Werten; `null`, wenn nichts zu ergänzen ist.
 */
export function fillRecordedValues(
  plan: WithdrawalPlan,
  currentYear: number,
  recorded: ReadonlyMap<number, number>,
): WithdrawalPlanEntry[] | null {
  const known = new Set(
    plan.years.filter((entry) => entry.value !== null).map((entry) => entry.year),
  )
  let years = plan.years
  for (const [year, value] of recorded) {
    if (year < plan.startYear || year > currentYear || known.has(year)) continue
    years = withPlanEntry(years, year, { value: Math.round(value), source: 'recorded' })
  }
  return years === plan.years ? null : years
}

/** Fasst aufsteigende ganze Zahlen zu Bereichen zusammen, etwa `2018–2020, 2023`. */
export function numberRanges(values: number[]): string {
  const ranges: { from: number; to: number }[] = []
  for (const value of values) {
    const last = ranges[ranges.length - 1]
    if (last && value === last.to + 1) last.to = value
    else ranges.push({ from: value, to: value })
  }
  return ranges.map(({ from, to }) => (from === to ? `${from}` : `${from}–${to}`)).join(', ')
}

/**
 * Erster Depotwert je Jahr, sofern er aus dem Januar stammt.
 *
 * Ein Wert vom Sommer wäre kein Stand zu Jahresbeginn; dann bleibt das Jahr
 * offen, statt still mit einem falschen Zeitpunkt zu rechnen.
 */
export function januaryValues(points: { date: string; close: number }[]): Map<number, number> {
  const values = new Map<number, number>()
  const january = points
    .filter((point) => point.date.slice(5, 7) === '01')
    .sort((a, b) => a.date.localeCompare(b.date))
  for (const point of january) {
    const year = Number(point.date.slice(0, 4))
    if (!values.has(year)) values.set(year, point.close)
  }
  return values
}
