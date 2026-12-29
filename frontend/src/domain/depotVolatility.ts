/**
 * Wie stark das eigene Depot im Vergleich zum Index schwankt (T-223).
 *
 * Aus der kurzen Depotzeit kommt nur dieses Verhältnis. Welche Jahre es gab und
 * was sie im Schnitt brachten, sagt weiter die lange Geschichte des Index:
 * Wenige gute Jahre dürfen die Prognose nicht schönrechnen.
 *
 * Reine Funktionen, kein DOM.
 */
import { monthlyCloses } from './montecarlo'
import type { ValueSnapshot } from './portfolioHistory'
import type { HistoryPoint } from './sparkline'

/**
 * So viele gemeinsame Monatsrenditen braucht der Vergleich: zwei Jahre.
 *
 * Aus 24 Werten ist eine Schwankung auf rund 15 % genau geschätzt. Bei weniger
 * entschiede ein einzelner Monat über die ganze Prognose.
 */
export const MIN_COMMON_MONTHS = 24

/** So weit dürfen die Monatsschlüsse von Depot und Index auseinanderliegen. */
const CLOSE_TOLERANCE_DAYS = 5

const DAY = 86_400_000

/** Gemessenes Verhältnis der Schwankungen. */
export interface VolatilityRatio {
  /** Schwankung des Depots geteilt durch die des Index. */
  factor: number
  /** Erster und letzter verglichener Monatsschluss. */
  from: string
  to: string
}

/** Ergebnis des Vergleichs; ohne `ratio` reichen die gemeinsamen Monate nicht. */
export interface VolatilityComparison {
  months: number
  ratio: VolatilityRatio | null
}

/**
 * Wertentwicklung aus importierten Tageswerten, ohne Ein- und Auszahlungen.
 *
 * Zugänge zählen zum Tagesbeginn, Abgänge zum Tagesende, wie in Portfolio
 * Performance. Selbst aufgezeichnete Tage nennen keine Zahlungen, und Tage mit
 * leerem Depot fehlen: Über eine solche Lücke hinweg sähe eine Zahlung wie
 * Gewinn oder Verlust aus. Dort beginnt deshalb ein neuer Abschnitt.
 *
 * @returns Abschnitte aufeinanderfolgender Tage, jeder beginnt bei 1.
 */
export function transferFreeSeries(snapshots: ValueSnapshot[]): HistoryPoint[][] {
  const days = snapshots
    .filter((day) => day.imported && day.transfers !== undefined)
    .sort((a, b) => a.date.localeCompare(b.date))
  const segments: HistoryPoint[][] = []
  days.forEach(({ date, total, transfers = 0 }, index) => {
    const previous = days[index - 1]
    if (!previous || Date.parse(date) - Date.parse(previous.date) !== DAY) {
      segments.push([{ date, close: 1 }])
      return
    }
    const growth = (total + Math.max(0, -transfers)) / (previous.total + Math.max(0, transfers))
    const segment = segments.at(-1)!
    segment.push({ date, close: segment.at(-1)!.close * growth })
  })
  return segments
}

function deviation(values: number[]): number {
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length
  return Math.sqrt(values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length)
}

/**
 * Vergleicht die Schwankung der Monatsrenditen in den gemeinsamen Monaten.
 *
 * @param depot Zusammenhängende Abschnitte der Wertentwicklung des Depots.
 * @param index Kurse des Index in der Währung, in der die Prognose rechnet.
 */
export function compareVolatility(
  depot: HistoryPoint[][],
  index: HistoryPoint[],
): VolatilityComparison {
  const indexCloses = new Map(
    monthlyCloses(index).map((point) => [point.date.slice(0, 7), point] as const),
  )
  const depotReturns: number[] = []
  const indexReturns: number[] = []
  const dates: string[] = []

  for (const segment of depot) {
    let opening: { depot: HistoryPoint; index: HistoryPoint } | null = null
    for (const close of monthlyCloses(segment)) {
      const match = indexCloses.get(close.date.slice(0, 7))
      const distance = match ? Math.abs(Date.parse(match.date) - Date.parse(close.date)) : Infinity
      if (!match || distance > CLOSE_TOLERANCE_DAYS * DAY) {
        opening = null
        continue
      }
      if (opening) {
        depotReturns.push(Math.log(close.close / opening.depot.close))
        indexReturns.push(Math.log(match.close / opening.index.close))
        dates.push(opening.depot.date, close.date)
      }
      opening = { depot: close, index: match }
    }
  }

  const months = depotReturns.length
  if (months < MIN_COMMON_MONTHS) return { months, ratio: null }
  const factor = deviation(depotReturns) / deviation(indexReturns)
  if (!Number.isFinite(factor)) return { months, ratio: null }
  return { months, ratio: { factor, from: dates[0]!, to: dates.at(-1)! } }
}

/**
 * Macht die Ausschläge der Jahresrenditen größer oder kleiner.
 *
 * Skaliert wird der Abstand zum Mittel der logarithmierten Renditen. So bleibt
 * die Durchschnittsrendite je Jahr mit Zinseszins gleich, und auch ein stark
 * schwankendes Depot verliert nie mehr als alles.
 */
export function scaleReturns(annualReturns: (number | null)[], factor: number): (number | null)[] {
  const logs = annualReturns.map((value) => (value === null ? null : Math.log(1 + value)))
  const known = logs.filter((value) => value !== null)
  const mean = known.reduce((sum, value) => sum + value, 0) / (known.length || 1)
  return logs.map((value) => (value === null ? null : Math.exp(mean + (value - mean) * factor) - 1))
}
