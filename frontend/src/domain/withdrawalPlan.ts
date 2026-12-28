/**
 * Entnahmeplan (T-188): Was darf ich dieses Jahr entnehmen?
 *
 * Anders als die Simulation rechnet der Plan nicht mit möglichen, sondern mit
 * den tatsächlichen Depotwerten: ein Schritt je Kalenderjahr vom Startjahr bis
 * heute, für beide Strategien. Reine Funktionen, kein DOM.
 */

import type { WithdrawalPlan, WithdrawalRules } from '@/types/portfolio'
import {
  dynamicSpendingStep,
  fixedPercentStrategy,
  type SpendingLimit,
  type SpendingStep,
  type WithdrawalStrategy,
} from './withdrawal'

/** Ein Jahr des Plans. */
export interface PlanYear {
  year: number
  /** Depotwert vor der Entnahme; `null`, wenn ihn niemand kennt. */
  value: number | null
  /** Stammt der Depotwert aus den aufgezeichneten Januarwerten? */
  recorded: boolean
  /** Möglicher Betrag der x%-Strategie. */
  fixed: number
  /** Möglicher Betrag nach Dynamic Spending; `null` ohne Depotwert. */
  dynamic: number | null
  /**
   * Was den Betrag nach Dynamic Spending bestimmt hat: eine Grenze der Regel
   * oder `value`, wenn der Depotwert nicht reicht; `null`, wenn nichts griff.
   */
  limit: SpendingLimit | 'value' | null
  /** Tatsächlich entnommen; `null`, wenn nichts eingetragen ist. */
  withdrawn: number | null
}

/** Die x%-Strategie als Folge fester Jahresbeträge. */
function fixedRule(rules: WithdrawalRules): WithdrawalStrategy {
  return fixedPercentStrategy(rules.ratePercent, rules.inflationAdjusted)
}

/**
 * Mögliche Entnahmen je Jahr vom Startjahr bis heute.
 *
 * Die Grenzen von Dynamic Spending beziehen sich auf das, was im Vorjahr
 * wirklich entnommen wurde; ohne Eintrag gilt der damals geplante Betrag. Eine
 * eingetragene Null zählt dafür nicht als Entnahme, sonst bliebe jeder spätere
 * Betrag null. Fehlt der Depotwert eines Jahres, gilt für das Folgejahr der
 * inflationsangepasste Betrag davor.
 *
 * Möglich ist höchstens der Depotwert. Das Folgejahr misst sich wie in der
 * Simulation am geplanten Betrag, nicht am gekürzten.
 *
 * @param plan         Entnahmeplan.
 * @param currentYear  Laufendes Kalenderjahr.
 * @param currentValue Depotwert heute.
 * @param recorded     Aufgezeichnete Depotwerte je Jahr, falls keiner eingetragen ist.
 */
export function planYears(
  plan: WithdrawalPlan,
  currentYear: number,
  currentValue: number,
  recorded: ReadonlyMap<number, number> = new Map(),
): PlanYear[] {
  const { rules, startYear, startAmount: base } = plan
  const inflation = rules.inflationPercent / 100
  const fixedStrategy = fixedRule(rules)
  const entries = new Map(plan.years.map((entry) => [entry.year, entry]))

  const valueOf = (year: number): Pick<PlanYear, 'value' | 'recorded'> => {
    if (year === startYear) return { value: base, recorded: false }
    const entered = entries.get(year)?.value ?? null
    if (entered !== null) return { value: entered, recorded: false }
    const january = recorded.get(year) ?? null
    if (january !== null) return { value: january, recorded: true }
    return { value: year === currentYear ? currentValue : null, recorded: false }
  }

  const rows: PlanYear[] = []
  let fixedPrevious: number | null = null
  let dynamicPrevious: number | null = null
  for (let year = startYear; year <= currentYear; year += 1) {
    const { value, recorded: fromRecord } = valueOf(year)
    const withdrawn = entries.get(year)?.withdrawn ?? null
    const fixed: number = fixedStrategy({
      year: year - startYear,
      value: value ?? 0,
      previous: fixedPrevious,
      base,
      inflation,
    })
    const step: SpendingStep | null =
      value === null ? null : dynamicSpendingStep(rules, value, dynamicPrevious, inflation)
    const available = value ?? Infinity
    rows.push({
      year,
      value,
      recorded: fromRecord,
      fixed: Math.min(fixed, available),
      dynamic: step && Math.min(step.amount, available),
      limit: step && (step.amount > available ? 'value' : step.limit),
      withdrawn,
    })
    fixedPrevious = fixed
    const carried: number | null =
      step?.amount ?? (dynamicPrevious === null ? null : dynamicPrevious * (1 + inflation))
    dynamicPrevious = withdrawn || carried
  }
  return rows
}

/**
 * Erster aufgezeichneter Depotwert je Jahr, sofern er aus dem Januar stammt.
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
