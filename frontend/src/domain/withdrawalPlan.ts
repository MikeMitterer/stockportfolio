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
  /** Möglicher Betrag der x%-Strategie. */
  fixed: number
  /** Möglicher Betrag nach Dynamic Spending; `null` ohne Depotwert. */
  dynamic: number | null
  /** Grenze, die den Betrag bestimmt hat; `null`, wenn keine griff. */
  limit: SpendingLimit | null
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
 * wirklich entnommen wurde; ohne Eintrag gilt der damals mögliche Betrag. Eine
 * eingetragene Null zählt dafür nicht als Entnahme, sonst bliebe jeder spätere
 * Betrag null. Fehlt der Depotwert eines Jahres, gilt für das Folgejahr der
 * inflationsangepasste Betrag davor.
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

  const valueOf = (year: number): number | null => {
    if (year === startYear) return base
    const known = entries.get(year)?.value ?? recorded.get(year) ?? null
    return known ?? (year === currentYear ? currentValue : null)
  }

  const rows: PlanYear[] = []
  let fixedPrevious: number | null = null
  let dynamicPrevious: number | null = null
  for (let year = startYear; year <= currentYear; year += 1) {
    const value = valueOf(year)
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
    rows.push({
      year,
      value,
      fixed,
      dynamic: step?.amount ?? null,
      limit: step?.limit ?? null,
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
