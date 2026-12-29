/**
 * Prognose des Entnahmeplans (T-222): Wie geht es nach dem laufenden Jahr weiter?
 *
 * Ausgangspunkt ist der heutige Depotwert, nicht der vom Januar: Er enthält
 * schon, was die Börse in diesem Jahr gebracht hat. Offen sind bis zum
 * Jahreswechsel nur eine noch nicht eingetragene Entnahme und die Rendite der
 * restlichen Wochen. Danach läuft jedes Jahr wie in der Simulation, mit den
 * Regeln und dem letzten Betrag des Plans.
 */
import { band, type Band } from './montecarlo'
import { walkPath, type WithdrawalStrategy } from './withdrawal'

/** Stand, von dem aus eine Strategie weiterrechnet. */
export interface ForecastStart {
  /** Heutiger Depotwert. */
  today: number
  /** Entnahme des laufenden Jahres, die im heutigen Wert noch steckt; 0, wenn sie eingetragen ist. */
  openWithdrawal: number
  /** Anteil des laufenden Jahres, der noch vor uns liegt (0 bis 1). */
  restOfYear: number
  /** Startbetrag des Plans. */
  base: number
  /** Betrag, an dem sich das erste Prognosejahr misst. */
  previous: number
}

/** Ein künftiges Jahr. */
export interface ForecastYear {
  year: number
  /** Depotwert zu Jahresbeginn, vor der Entnahme. */
  value: Band
  withdrawal: Band
}

export interface PlanForecast {
  years: ForecastYear[]
  /** Anteil der Durchläufe, in denen jede Entnahme voll ausgezahlt wurde (0 bis 1). */
  successRate: number
}

/** Anteil des Kalenderjahres, der nach diesem Tag noch bleibt (0 bis 1). */
export function restOfYear(today: Date): number {
  const year = today.getFullYear()
  const start = Date.UTC(year, 0, 1)
  const end = Date.UTC(year + 1, 0, 1)
  return (end - Date.UTC(year, today.getMonth(), today.getDate())) / (end - start)
}

/**
 * Macht aus Jahresrenditen Wachstum über einen Teil des Jahres.
 *
 * Der mittlere Ertrag wächst mit der Zeit, die Schwankung nur mit ihrer
 * Wurzel. Wer die ganze Rendite anteilig nähme, bekäme für ein halbes Jahr eine
 * zu schmale Spanne.
 *
 * @param part Anteil des Jahres (0 bis 1).
 */
export function partialYearGrowth(annualReturns: number[], part: number): number[] {
  const logs = annualReturns.map((value) => Math.log(1 + value))
  const mean = logs.reduce((sum, value) => sum + value, 0) / (logs.length || 1)
  return logs.map((value) => Math.exp(mean * part + (value - mean) * Math.sqrt(part)))
}

/**
 * Rechnet den Plan über alle Renditepfade weiter.
 *
 * @param paths       Renditepfade; der erste Eintrag gilt für den Rest des laufenden Jahres.
 * @param strategy    Rechenregel mit den Werten des Plans.
 * @param start       Stand von heute.
 * @param inflation   Inflationsrate je Jahr als Bruch.
 * @param currentYear Laufendes Kalenderjahr.
 */
export function forecastPlan(
  paths: number[][],
  strategy: WithdrawalStrategy,
  start: ForecastStart,
  inflation: number,
  currentYear: number,
): PlanForecast {
  const { today, openWithdrawal, base, previous } = start
  const growth = partialYearGrowth(
    paths.map((path) => path[0]!),
    start.restOfYear,
  )
  const afterWithdrawal = Math.max(0, today - openWithdrawal)
  const count = Math.max(0, (paths[0]?.length ?? 0) - 1)
  const values: number[][] = Array.from({ length: count }, () => [])
  const withdrawals: number[][] = Array.from({ length: count }, () => [])
  let covered = 0

  paths.forEach((path, run) => {
    let value = afterWithdrawal * growth[run]!
    let year = 0
    let short = false
    walkPath(
      path.slice(1),
      strategy,
      { value, base, previous },
      inflation,
      (_step, paid, missed, next) => {
        values[year]!.push(value)
        withdrawals[year]!.push(paid)
        short ||= missed
        value = next
        year += 1
        return true
      },
    )
    if (!short) covered += 1
  })

  return {
    years: values.map((list, index) => ({
      year: currentYear + 1 + index,
      value: band(list),
      withdrawal: band(withdrawals[index]!),
    })),
    successRate: paths.length ? covered / paths.length : 0,
  }
}
