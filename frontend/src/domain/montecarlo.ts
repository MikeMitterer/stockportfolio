/**
 * Monte-Carlo-Simulation aus tatsächlich beobachteten Renditen (T-177).
 *
 * Keine Normalverteilung: Eine Glockenkurve mit Volatilität kennt weder den
 * Einbruch von 2008 noch zwei schlechte Jahre hintereinander. Hier stammt jede
 * Jahresrendite aus der Kursgeschichte eines Wertpapiers — ein Zeitraum von
 * zwölf Monaten, der wirklich so stattgefunden hat.
 *
 * Gezogen wird in Blöcken: Ab einem zufälligen Monat läuft die Geschichte
 * Jahr für Jahr weiter, höchstens `BLOCK_YEARS` lang oder bis die Daten enden;
 * dann geht es an einem neuen zufälligen Monat weiter. So bleiben Folgen wie
 * drei schwache Jahre am Stück erhalten, und trotzdem entstehen aus einer
 * begrenzten Geschichte viele verschiedene Pfade.
 *
 * Reine Funktionen, kein DOM. Der Zufall kommt aus einem Generator mit festem
 * Startwert, damit dieselben Eingaben dasselbe Bild ergeben.
 */

import type { HistoryPoint } from './sparkline'

/** Wie viele Jahre am Stück aus der Geschichte übernommen werden. */
export const BLOCK_YEARS = 5

/**
 * Kürzeste Geschichte, aus der überhaupt gezogen wird: drei Jahre.
 *
 * Darunter gäbe es nur eine Handvoll verschiedener Zwölf-Monats-Zeiträume —
 * die Bänder sähen nach Streuung aus, wären aber nur Wiederholung.
 */
export const MIN_HISTORY_MONTHS = 36

/**
 * Ab dieser Länge gilt die Geschichte als belastbar: fünfzehn Jahre.
 *
 * Kürzer, und sie enthält womöglich keinen vollen Zyklus aus Einbruch und
 * Erholung. Die Seite rechnet trotzdem, sagt es aber dazu.
 */
export const SOLID_HISTORY_YEARS = 15

/** Zufallszahlen von 0 (einschließlich) bis 1 (ausschließlich). */
export type Random = () => number

/**
 * Zufallsgenerator mit festem Startwert (mulberry32).
 *
 * `Math.random` lässt sich nicht festlegen: Jeder Neuaufbau der Seite ergäbe
 * leicht andere Bänder, und kein Test könnte ein Ergebnis nachrechnen.
 *
 * @param seed Startwert; gleiche Werte ergeben dieselbe Folge.
 */
export function seededRandom(seed: number): Random {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

/** Ganze Zahl von 0 bis `count - 1`. */
function pick(random: Random, count: number): number {
  return Math.min(count - 1, Math.floor(random() * count))
}

/**
 * Letzter Schlusskurs je Kalendermonat, nach Datum geordnet.
 *
 * Tageskurse wären feiner, aber Entnahmen planen in Jahren; Monatsenden
 * reichen, um jeden Zwölf-Monats-Zeitraum der Geschichte zu treffen.
 */
export function monthlyCloses(points: HistoryPoint[]): HistoryPoint[] {
  const byMonth = new Map<string, HistoryPoint>()
  const ordered = points
    .filter((point) => Number.isFinite(point.close) && point.close > 0)
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
  for (const point of ordered) byMonth.set(point.date.slice(0, 7), point)
  return [...byMonth.values()]
}

/** Was die Simulation aus der Kursgeschichte zieht — und woher. */
export interface ReturnHistory {
  /** Rendite jedes Zwölf-Monats-Zeitraums, beginnend mit dem ersten Monat. */
  annualReturns: number[]
  /** Erster und letzter verwendeter Monatsschluss. */
  from: string
  to: string
  /** Länge der Geschichte in Jahren, auf eine Stelle gerundet. */
  years: number
  /** Reicht die Geschichte für eine belastbare Aussage? */
  solid: boolean
}

/**
 * Zwölf-Monats-Renditen aus einer Tagesreihe.
 *
 * Jeder Monat ist ein möglicher Anfang: Aus 20 Jahren entstehen so rund 230
 * Zeiträume statt 20 Kalenderjahre. Die Zeiträume überlappen sich — das ist
 * gewollt, denn ein Ruhestand beginnt nicht am 1. Januar.
 *
 * @returns `null`, wenn die Geschichte kürzer als `MIN_HISTORY_MONTHS` ist.
 */
export function returnHistory(points: HistoryPoint[]): ReturnHistory | null {
  const monthly = monthlyCloses(points)
  if (monthly.length < MIN_HISTORY_MONTHS + 1) return null
  const annualReturns: number[] = []
  for (let start = 0; start + 12 < monthly.length; start += 1) {
    annualReturns.push(monthly[start + 12]!.close / monthly[start]!.close - 1)
  }
  const years = Math.round(((monthly.length - 1) / 12) * 10) / 10
  return {
    annualReturns,
    from: monthly[0]!.date,
    to: monthly[monthly.length - 1]!.date,
    years,
    solid: years >= SOLID_HISTORY_YEARS,
  }
}

/**
 * Zieht Renditepfade aus der Geschichte.
 *
 * Ein Pfad ist eine Jahresrendite je Jahr. Die Pfade sind unabhängig von der
 * Strategie: Wer zwei Strategien vergleicht, rechnet beide über dieselben
 * Pfade, damit der Unterschied aus der Strategie kommt und nicht vom Zufall.
 *
 * @param annualReturns Zwölf-Monats-Renditen, monatlich versetzt.
 * @param runs          Zahl der Pfade.
 * @param years         Jahre je Pfad.
 * @param random        Zufallsquelle.
 */
export function sampleReturnPaths(
  annualReturns: number[],
  runs: number,
  years: number,
  random: Random,
): number[][] {
  if (annualReturns.length === 0) return []
  const paths: number[][] = []
  for (let run = 0; run < runs; run += 1) {
    const path: number[] = []
    let cursor = pick(random, annualReturns.length)
    let inBlock = 0
    for (let year = 0; year < years; year += 1) {
      if (inBlock === BLOCK_YEARS || cursor >= annualReturns.length) {
        cursor = pick(random, annualReturns.length)
        inBlock = 0
      }
      path.push(annualReturns[cursor]!)
      // Das nächste Jahr beginnt zwölf Monate später.
      cursor += 12
      inBlock += 1
    }
    paths.push(path)
  }
  return paths
}

/** Untere, mittlere und obere Linie eines Bandes. */
export interface Band {
  p10: number
  p50: number
  p90: number
}

/**
 * Wert an einer Stelle der sortierten Liste, linear zwischen Nachbarn.
 *
 * @param sorted   Aufsteigend sortierte Werte.
 * @param fraction 0 bis 1, etwa 0,1 für das 10. Perzentil.
 */
export function quantile(sorted: number[], fraction: number): number {
  if (sorted.length === 0) return 0
  const position = (sorted.length - 1) * fraction
  const lower = Math.floor(position)
  const upper = Math.ceil(position)
  const weight = position - lower
  return sorted[lower]! * (1 - weight) + sorted[upper]! * weight
}

/** 10., 50. und 90. Perzentil einer Werteliste. */
export function band(values: number[]): Band {
  const sorted = values.slice().sort((a, b) => a - b)
  return { p10: quantile(sorted, 0.1), p50: quantile(sorted, 0.5), p90: quantile(sorted, 0.9) }
}
