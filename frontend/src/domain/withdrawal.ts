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

import type { WithdrawalGoal, WithdrawalRules, WithdrawalStrategyKey } from '@/types/portfolio'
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

/** Welche Grenze von Dynamic Spending den Betrag bestimmt hat. */
export type SpendingLimit = 'ceiling' | 'floor'

/** Bereich, in dem die Entnahme eines Jahres bei Dynamic Spending liegen darf. */
export interface SpendingRange {
  /** Betrag des Vorjahres, an die Inflation angepasst. */
  previous: number
  floor: number
  ceiling: number
  floorPercent: number
  ceilingPercent: number
}

/** Woraus ein geplanter Betrag entsteht, zum Erklären (T-214). */
export type SpendingOrigin =
  | {
      kind: 'fixed'
      ratePercent: number
      /** x % des Basisbetrags. */
      rateAmount: number
      /** Zuwachs durch die Inflation seit Beginn; `null` ohne Anpassung. */
      surcharge: number | null
    }
  | {
      kind: 'dynamic'
      ratePercent: number
      /** Quote vom aktuellen Depotwert, vor den Grenzen. */
      rateAmount: number
      /** Erlaubter Bereich; `null` im ersten Jahr. */
      range: SpendingRange | null
    }

/** Geplanter Betrag eines Jahres. */
export interface SpendingStep {
  amount: number
  origin: SpendingOrigin
  /** `null`, wenn keine Grenze den Betrag bestimmt hat. */
  limit: SpendingLimit | null
}

/** Was den ausgezahlten Betrag bestimmt hat: eine Grenze oder ein zu kleines Depot (`value`). */
export type AmountLimit = SpendingLimit | 'value'

/** Rechenregel für ein Jahr. */
export type WithdrawalStrategy = (context: WithdrawalContext) => SpendingStep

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
    const rateAmount = (base * ratePercent) / 100
    const growth = inflationAdjusted ? 1 + inflation : 1
    const amount = previous === null ? rateAmount : previous * growth
    const surcharge = inflationAdjusted ? amount - rateAmount : null
    return { amount, limit: null, origin: { kind: 'fixed', ratePercent, rateAmount, surcharge } }
  }
}

/** Die Regeln, die Dynamic Spending braucht. */
type DynamicRules = Pick<WithdrawalRules, 'dynamicRatePercent' | 'ceilingPercent' | 'floorPercent'>

/**
 * Ein Jahr Dynamic Spending: Betrag und die Grenze, die ihn bestimmt hat.
 *
 * @param rules     Quote und Grenzen in Prozent.
 * @param value     Depotwert zu Jahresbeginn.
 * @param previous  Betrag des Vorjahres; `null` im ersten Jahr.
 * @param inflation Inflationsrate als Bruch.
 */
export function dynamicSpendingStep(
  rules: DynamicRules,
  value: number,
  previous: number | null,
  inflation: number,
): SpendingStep {
  const target = (value * rules.dynamicRatePercent) / 100
  const { dynamicRatePercent: ratePercent, floorPercent, ceilingPercent } = rules
  const quota = { kind: 'dynamic', ratePercent, rateAmount: target } as const
  if (previous === null) return { amount: target, limit: null, origin: { ...quota, range: null } }
  const adjusted = previous * (1 + inflation)
  const ceiling = adjusted * (1 + ceilingPercent / 100)
  const floor = adjusted * (1 - floorPercent / 100)
  const range = { previous: adjusted, floor, ceiling, floorPercent, ceilingPercent }
  const origin = { ...quota, range }
  if (target > ceiling) return { amount: ceiling, limit: 'ceiling', origin }
  if (target < floor) return { amount: floor, limit: 'floor', origin }
  return { amount: target, limit: null, origin }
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
  const rules = { dynamicRatePercent: ratePercent, ceilingPercent, floorPercent }
  return ({ value, previous, inflation }) => dynamicSpendingStep(rules, value, previous, inflation)
}

/** Rechenregel einer Strategie mit den Annahmen der Seite, auf Wunsch mit anderer Quote. */
export function strategyFrom(
  key: WithdrawalStrategyKey,
  rules: WithdrawalRules,
  ratePercent = key === 'fixed' ? rules.ratePercent : rules.dynamicRatePercent,
): WithdrawalStrategy {
  return key === 'fixed'
    ? fixedPercentStrategy(ratePercent, rules.inflationAdjusted)
    : dynamicSpendingStrategy(ratePercent, rules.ceilingPercent, rules.floorPercent)
}

/** Verlauf eines Pfades: Depotwert zu Jahresbeginn und tatsächlich Entnommenes. */
interface PathOutcome {
  /** Ein Wert mehr als Jahre: der letzte ist der Stand am Ende. */
  values: number[]
  withdrawals: number[]
  /** Je Jahr, was den Betrag bestimmt hat. */
  limits: (AmountLimit | null)[]
  /** Je Jahr der Plan, bevor ein zu kleines Depot ihn kürzt. */
  steps: SpendingStep[]
  /** Wurde jeder geplante Betrag voll ausgezahlt? */
  covered: boolean
}

/**
 * Spielraum unter einem Cent: Fließkomma lässt sonst ein exakt aufgehendes
 * Depot als knapp gescheitert erscheinen.
 */
const CENT_TOLERANCE = 0.005

/** Womit ein Pfad beginnt. */
export interface PathStart {
  /** Depotwert zu Beginn des ersten Jahres, vor der Entnahme. */
  value: number
  /** Betrag, an dem x % der x%-Strategie hängen. */
  base: number
  /** Entnahme im Jahr davor; `null`, wenn die Entnahme erst beginnt. */
  previous: number | null
}

/** Die Entnahme beginnt mit dem ersten Jahr des Pfads. */
const freshStart = (base: number): PathStart => ({ value: base, base, previous: null })

/**
 * Geht einen Renditepfad Jahr für Jahr durch.
 *
 * Reicht das Depot nicht mehr für den geplanten Betrag, wird ausgezahlt, was
 * da ist; danach steht es auf null. Das gilt als „nicht gereicht“ (`short`).
 *
 * @param visit Bekommt jedes Jahr; `false` bricht ab.
 * @returns Endwert, oder `null` nach einem Abbruch.
 */
export function walkPath(
  path: number[],
  strategy: WithdrawalStrategy,
  { value: startValue, base, previous: startPrevious }: PathStart,
  inflation: number,
  visit: (step: SpendingStep, paid: number, short: boolean, value: number) => boolean,
): number | null {
  let value = startValue
  let previous = startPrevious
  for (let year = 0; year < path.length; year += 1) {
    const step = strategy({ year, value, previous, base, inflation })
    const planned = Math.max(0, step.amount)
    const paid = Math.min(planned, value)
    value = Math.max(0, (value - paid) * (1 + path[year]!))
    if (!visit(step, paid, planned - paid > CENT_TOLERANCE, value)) return null
    previous = planned
  }
  return value
}

/** Rechnet eine Strategie über einen Renditepfad und behält jedes Jahr. */
function runPath(
  path: number[],
  strategy: WithdrawalStrategy,
  base: number,
  inflation: number,
): PathOutcome {
  const outcome: PathOutcome = {
    values: [base],
    withdrawals: [],
    limits: [],
    steps: [],
    covered: true,
  }
  walkPath(path, strategy, freshStart(base), inflation, (step, paid, short, value) => {
    if (short) outcome.covered = false
    outcome.steps.push(step)
    outcome.limits.push(short ? 'value' : step.limit)
    outcome.withdrawals.push(paid)
    outcome.values.push(value)
    return true
  })
  return outcome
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
  /** Anteil der Pfade, die zusätzlich die Kaufkraft des Basisbetrags erhalten (0 bis 1). */
  preservedRate: number
  /** Geplanter Betrag im ersten Jahr. */
  firstWithdrawal: number
  /** Durchschnittliche Jahresentnahme eines Pfads bis zum Ende, in heutiger Kaufkraft. */
  averageWithdrawal: Band
  runs: number
}

/** Betrag, der nach `years` Jahren die Kaufkraft hat, die `amount` heute hat. */
export function sameValueLater(amount: number, inflation: number, years: number): number {
  return amount * (1 + inflation) ** years
}

/**
 * Durchschnittliche Jahresentnahme eines Pfads in heutiger Kaufkraft (T-215).
 * Jahre, in denen das Depot aufgebraucht ist, zählen mit null.
 */
function averageInTodaysMoney(withdrawals: number[], inflation: number): number {
  if (withdrawals.length === 0) return 0
  const total = withdrawals.reduce((sum, paid, year) => sum + paid / (1 + inflation) ** year, 0)
  return total / withdrawals.length
}

/** Kleinster Endwert, mit dem ein Pfad das Ziel erreicht, sofern jeder Betrag gedeckt war. */
function requiredEnd(goal: WithdrawalGoal, base: number, inflation: number, years: number): number {
  return goal === 'preserve' ? sameValueLater(base, inflation, years) - CENT_TOLERANCE : 0
}

/**
 * Was eine Entnahme zu Jahresbeginn, die jährlich um `growth` wächst, je Einheit
 * der ersten Entnahme an Startkapital braucht (`cost`).
 *
 * Anders als die mittlere Rendite erfasst das die Reihenfolge: Ein Einbruch in
 * den ersten Jahren wiegt schwerer als derselbe Einbruch am Ende.
 *
 * @returns Dazu `gain`, das Wachstum des Pfads über alle Jahre, und `perUnit`,
 *          das Startkapital für eine gleichbleibende Einheit je Jahr.
 */
function payoutCost(path: number[], growth: number) {
  let gain = 1
  let cost = 0
  let perUnit = 0
  path.forEach((annualReturn, year) => {
    cost += growth ** year / gain
    perUnit += 1 / gain
    gain *= 1 + annualReturn
  })
  return { cost, gain, perUnit }
}

/** Größte gesuchte Quote in Zehntelprozent, wie das Eingabefeld. */
const MAX_RATE_TENTHS = 1000

/**
 * Höchste Entnahmequote auf 0,1 Prozentpunkte, mit der genug Pfade das Ziel
 * erreichen (T-219); `null`, wenn es keine gibt.
 *
 * Geprüft wird jede Quote von oben nach unten. Halbieren reicht nicht: Bei
 * Dynamic Spending können mit höherer Quote wieder mehr Pfade gelingen, weil
 * eine hohe erste Entnahme die folgenden Grenzen verschiebt.
 *
 * Drei Abkürzungen ändern am Ergebnis nichts:
 * - Die Suche beginnt dort, wo genug Pfade wenigstens die kleinste erlaubte
 *   Folge von Entnahmen tragen: jedes Jahr so tief, wie die Regel es zulässt.
 * - Ein Pfad endet, wenn das Ziel selbst ohne weitere Entnahme verfehlt würde.
 * - Eine Quote scheidet aus, sobald zu viele Pfade gescheitert sind; die zuletzt
 *   gescheiterten kommen zuerst an die Reihe.
 *
 * @param certaintyPercent Verlangter Anteil gelungener Pfade in Prozent.
 */
export function highestRate(
  paths: number[][],
  key: WithdrawalStrategyKey,
  rules: WithdrawalRules,
  goal: WithdrawalGoal,
  certaintyPercent: number,
  base: number,
): number | null {
  if (paths.length === 0) return null
  const inflation = rules.inflationPercent / 100
  const allowedMisses = Math.floor(paths.length * (1 - certaintyPercent / 100) + 1e-9)
  const required = requiredEnd(goal, base, inflation, paths[0]!.length)
  const leastGrowth =
    key === 'fixed'
      ? 1 + (rules.inflationAdjusted ? inflation : 0)
      : (1 + inflation) * (1 - rules.floorPercent / 100)

  const candidates = paths.map((path) => {
    const { cost, gain, perUnit } = payoutCost(path, leastGrowth)
    // Der Cent Spielraum je Jahr zählt mit, sonst fiele ein Grenzfall heraus.
    const affordable = base + CENT_TOLERANCE * perUnit - required / gain
    /** Wachstum ab dem Ende jedes Jahres bis zum Schluss. */
    const remaining = path.map(() => 1)
    for (let year = path.length - 2; year >= 0; year -= 1)
      remaining[year] = remaining[year + 1]! * (1 + path[year + 1]!)
    return { path, remaining, limit: (affordable / cost / base) * 100 }
  })
  const limits = candidates.map(({ limit }) => limit).sort((a, b) => a - b)
  const start = Math.min(MAX_RATE_TENTHS, Math.ceil(limits[allowedMisses]! * 10))

  for (let tenths = start; tenths > 0; tenths -= 1) {
    const strategy = strategyFrom(key, rules, tenths / 10)
    let misses = 0
    for (let index = 0; index < candidates.length && misses <= allowedMisses; index += 1) {
      const candidate = candidates[index]!
      const { path, remaining } = candidate
      let year = 0
      const end = walkPath(
        path,
        strategy,
        freshStart(base),
        inflation,
        (_step, _paid, short, value) => {
          const reachable = value * remaining[year]! * (1 + 1e-9)
          year += 1
          return !short && reachable >= required
        },
      )
      if (end !== null && end >= required) continue
      candidates[index] = candidates[misses]!
      candidates[misses] = candidate
      misses += 1
    }
    if (misses <= allowedMisses) return tenths / 10
  }
  return null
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
  const share = (goal: WithdrawalGoal) => {
    const required = requiredEnd(goal, base, inflation, horizon)
    const reached = outcomes.filter(
      ({ covered, values }) => covered && values[horizon]! >= required,
    )
    return outcomes.length ? reached.length / outcomes.length : 0
  }
  return {
    years,
    successRate: share('deplete'),
    preservedRate: share('preserve'),
    firstWithdrawal: Math.max(
      0,
      strategy({ year: 0, value: base, previous: null, base, inflation }).amount,
    ),
    averageWithdrawal: band(
      outcomes.map(({ withdrawals }) => averageInTodaysMoney(withdrawals, inflation)),
    ),
    runs: outcomes.length,
  }
}

/**
 * Ordnet die Pfade vom schlechtesten zum besten, als Nummern in `paths`.
 *
 * Geordnet wird nach der inflationsangepassten Entnahme, die ein Pfad genau bis
 * zum Ende tragen könnte, nicht nach dem Ergebnis einer Strategie. So sehen
 * beide Strategien dieselben Börsenjahre.
 */
export function rankPaths(paths: number[][], inflation: number): number[] {
  return paths
    .map((path, index) => ({ index, rate: 1 / payoutCost(path, 1 + inflation).cost }))
    .sort((a, b) => a.rate - b.rate)
    .map(({ index }) => index)
}

/** Ein Jahr eines einzelnen Verlaufs. */
export interface TracedYear {
  age: number
  /** Börsenrendite dieses Jahres als Bruch. */
  annualReturn: number
  /** Depotwert zu Jahresbeginn, vor der Entnahme. */
  value: number
  withdrawal: number
  /** Geplanter Betrag; höher als die Entnahme, wenn das Depot nicht reicht. */
  planned: number
  origin: SpendingOrigin
  /** Was die Entnahme bestimmt hat; `null`, wenn nichts griff. */
  limit: AmountLimit | null
}

/** Entnahme als Anteil am Depotwert in Prozent; `null`, wenn das Depot aufgebraucht ist. */
export function withdrawalShare({ value, withdrawal }: TracedYear): number | null {
  return value > 0 ? (withdrawal / value) * 100 : null
}

/** Rechnet eine Strategie über einen einzelnen Pfad und behält jedes Jahr. */
export function tracePath(
  path: number[],
  strategy: WithdrawalStrategy,
  base: number,
  inflation: number,
  startAge: number,
): TracedYear[] {
  const { values, withdrawals, limits, steps } = runPath(path, strategy, base, inflation)
  return path.map((annualReturn, year) => ({
    age: startAge + year,
    annualReturn,
    value: values[year]!,
    withdrawal: withdrawals[year]!,
    planned: steps[year]!.amount,
    origin: steps[year]!.origin,
    limit: limits[year]!,
  }))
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
