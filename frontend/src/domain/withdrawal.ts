/**
 * Entnahmestrategien und ihr Verlauf über die Renditepfade (T-177).
 *
 * Gerechnet wird in Jahresschritten: Zu Jahresbeginn wird entnommen, danach
 * wirkt die Jahresrendite auf den Rest. Alle Beträge sind nominal, also in
 * Euro des jeweiligen Jahres — eine inflationsangepasste Entnahme wächst
 * deshalb sichtbar.
 *
 * Eine Strategie ist eine Funktion, die aus dem Stand zu Jahresbeginn den
 * geplanten Betrag bildet. Weitere Strategien kommen als weitere Funktion
 * dazu; Simulation und Auswertung bleiben dieselben.
 */

import { band, type Band } from './montecarlo'

/** Was eine Strategie zu Jahresbeginn weiß. */
export interface WithdrawalContext {
  /** Jahr seit Beginn, ab 0. */
  year: number
  /** Depotwert zu Jahresbeginn, vor der Entnahme. */
  value: number
  /** Geplanter Betrag des Vorjahres; im ersten Jahr `null`. */
  previous: number | null
  /** Basisbetrag zu Beginn. */
  base: number
  /** Inflationsrate je Jahr als Bruch (0,02 für 2 %). */
  inflation: number
}

/** Geplanter Betrag eines Jahres. */
export type WithdrawalStrategy = (context: WithdrawalContext) => number

/**
 * x%-Strategie: im ersten Jahr x % des Basisbetrags.
 *
 * Ohne Inflationsanpassung bleibt es bei diesem Betrag; mit Anpassung wächst
 * er jedes Jahr um die Inflationsrate — die bekannte 4-%-Regel ist genau das
 * mit x = 4. Der Depotwert spielt nach dem ersten Jahr keine Rolle mehr; das
 * ist ihre Stärke (planbar) und ihre Schwäche (sie merkt keinen Einbruch).
 *
 * @param ratePercent       Quote in Prozent des Basisbetrags.
 * @param inflationAdjusted Betrag jährlich um die Inflation erhöhen?
 */
export function fixedPercentStrategy(
  ratePercent: number,
  inflationAdjusted: boolean,
): WithdrawalStrategy {
  return ({ previous, base, inflation }) => {
    if (previous === null) return (base * ratePercent) / 100
    return inflationAdjusted ? previous * (1 + inflation) : previous
  }
}

/**
 * Vanguard Dynamic Spending: jedes Jahr dieselbe Quote vom aktuellen Depotwert,
 * aber nur innerhalb einer Ober- und Untergrenze (T-178).
 *
 * Beide Grenzen beziehen sich auf den an die Inflation angepassten Betrag des
 * Vorjahres, also auf seine Kaufkraft. Steigt das Depot stark, wächst die
 * Entnahme höchstens um die Obergrenze; bricht es ein, sinkt sie höchstens um
 * die Untergrenze. Ein lange fallendes Depot kann damit trotzdem ausgehen:
 * Die Untergrenze hält die Entnahme dann über dem, was die Quote erlaubt.
 *
 * @param ratePercent    Quote in Prozent des Depotwerts zu Jahresbeginn.
 * @param ceilingPercent Höchster Anstieg gegenüber dem Vorjahr in Prozent.
 * @param floorPercent   Höchster Rückgang gegenüber dem Vorjahr in Prozent, positiv.
 */
export function dynamicSpendingStrategy(
  ratePercent: number,
  ceilingPercent: number,
  floorPercent: number,
): WithdrawalStrategy {
  return ({ value, previous, inflation }) => {
    const target = (value * ratePercent) / 100
    if (previous === null) return target
    const adjusted = previous * (1 + inflation)
    const ceiling = adjusted * (1 + ceilingPercent / 100)
    const floor = adjusted * (1 - floorPercent / 100)
    return Math.min(ceiling, Math.max(floor, target))
  }
}

/** Verlauf eines Pfades: Depotwert zu Jahresbeginn und tatsächlich Entnommenes. */
interface PathOutcome {
  /** Ein Wert mehr als Jahre: der letzte ist der Stand am Ende. */
  values: number[]
  withdrawals: number[]
  /** Wurde jeder geplante Betrag voll ausgezahlt? */
  covered: boolean
}

/**
 * Rechnet eine Strategie über einen Renditepfad.
 *
 * Reicht das Depot nicht mehr für den geplanten Betrag, wird ausgezahlt, was
 * da ist; danach steht es auf null. Das gilt als „nicht gereicht“.
 */
function runPath(
  path: number[],
  strategy: WithdrawalStrategy,
  base: number,
  inflation: number,
): PathOutcome {
  const values = [base]
  const withdrawals: number[] = []
  let value = base
  let previous: number | null = null
  let covered = true
  path.forEach((annualReturn, year) => {
    const planned = Math.max(0, strategy({ year, value, previous, base, inflation }))
    const paid = Math.min(planned, value)
    // Ein Cent Spielraum: Fließkomma lässt sonst ein exakt aufgehendes Depot
    // als knapp gescheitert erscheinen.
    if (planned - paid > 0.005) covered = false
    withdrawals.push(paid)
    value = Math.max(0, (value - paid) * (1 + annualReturn))
    values.push(value)
    previous = planned
  })
  return { values, withdrawals, covered }
}

/** Ein Jahr der Auswertung. */
export interface WithdrawalYear {
  /** Alter zu Jahresbeginn. */
  age: number
  /** Depotwert zu Jahresbeginn, vor der Entnahme. */
  value: Band
  /** Entnahme in diesem Jahr; im Abschlussjahr `null`. */
  withdrawal: Band | null
}

/** Ergebnis einer Strategie über alle Pfade. */
export interface WithdrawalOutcome {
  /** Je Jahr ab heute, dazu ein Abschlusspunkt mit dem Endstand. */
  years: WithdrawalYear[]
  /** Anteil der Pfade, in denen jeder geplante Betrag voll ausgezahlt wurde (0 bis 1). */
  successRate: number
  /** Geplanter Betrag im ersten Jahr. */
  firstWithdrawal: number
  runs: number
}

/**
 * Wertet eine Strategie über alle Renditepfade aus.
 *
 * @param paths     Renditepfade aus `sampleReturnPaths`.
 * @param strategy  Entnahmestrategie.
 * @param base      Basisbetrag.
 * @param inflation Inflationsrate je Jahr als Bruch.
 * @param startAge  Alter zu Beginn.
 */
export function evaluateStrategy(
  paths: number[][],
  strategy: WithdrawalStrategy,
  base: number,
  inflation: number,
  startAge: number,
): WithdrawalOutcome {
  const outcomes = paths.map((path) => runPath(path, strategy, base, inflation))
  const horizon = paths[0]?.length ?? 0
  const years: WithdrawalYear[] = []
  for (let year = 0; year <= horizon; year += 1) {
    years.push({
      age: startAge + year,
      value: band(outcomes.map((outcome) => outcome.values[year]!)),
      withdrawal:
        year < horizon ? band(outcomes.map((outcome) => outcome.withdrawals[year]!)) : null,
    })
  }
  const covered = outcomes.filter((outcome) => outcome.covered).length
  return {
    years,
    successRate: outcomes.length ? covered / outcomes.length : 0,
    firstWithdrawal: Math.max(
      0,
      strategy({ year: 0, value: base, previous: null, base, inflation }),
    ),
    runs: outcomes.length,
  }
}

/**
 * Spanne der Jahresentnahme: vom niedrigsten 10. bis zum höchsten 90.
 * Perzentil aller Jahre — dieselben Ränder wie die Fläche im Diagramm.
 */
export function withdrawalRange(outcome: WithdrawalOutcome): { low: number; high: number } {
  const bands = outcome.years.flatMap((year) => (year.withdrawal ? [year.withdrawal] : []))
  if (bands.length === 0) return { low: 0, high: 0 }
  return {
    low: Math.min(...bands.map((entry) => entry.p10)),
    high: Math.max(...bands.map((entry) => entry.p90)),
  }
}

/**
 * Vollendete Lebensjahre an einem Tag.
 *
 * @param birthDate ISO-Datum `YYYY-MM-DD`.
 * @param today     Stichtag.
 * @returns `null` bei ungültigem Datum oder einem Geburtstag in der Zukunft.
 */
export function ageOn(birthDate: string, today: Date): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate)
  if (!match) return null
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])]
  let age = today.getFullYear() - year
  const beforeBirthday =
    today.getMonth() + 1 < month || (today.getMonth() + 1 === month && today.getDate() < day)
  if (beforeBirthday) age -= 1
  return age >= 0 ? age : null
}
