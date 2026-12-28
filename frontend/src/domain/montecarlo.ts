/**
 * Monte-Carlo-Simulation aus tatsächlich beobachteten Renditen (T-177).
 *
 * Keine Normalverteilung: Eine Glockenkurve mit Volatilität kennt weder den
 * Einbruch von 2008 noch zwei schlechte Jahre hintereinander. Hier stammt jede
 * Jahresrendite aus der Kurshistorie eines Wertpapiers — ein Zeitraum von
 * zwölf Monaten, der wirklich so stattgefunden hat.
 *
 * Gezogen wird in Blöcken: Ab einem zufälligen Monat läuft die Geschichte
 * Jahr für Jahr weiter, höchstens `BLOCK_YEARS` lang oder bis Daten fehlen;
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
 * So viele Zwölf-Monats-Zeiträume liefert die kürzeste Geschichte ohne Lücke
 * (Anfang nach 0 bis 24 Monaten). Eine lückenhafte muss ebenso viele bieten.
 */
const MIN_PERIODS = MIN_HISTORY_MONTHS - 12 + 1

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

/** Fortlaufende Nummer des Kalendermonats eines Datums `JJJJ-MM-TT`. */
function monthNumber(date: string): number {
  return Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) - 1
}

/**
 * So viele Tage darf ein Zeitraum von einem Jahr abweichen. Handelsfreie Tage
 * am Monatsende bleiben darunter; der laufende Monat zählt erst, wenn sein
 * letzter Kurs weit genug am Monatsende liegt.
 */
const PERIOD_TOLERANCE_DAYS = 15

/** Rendite zwischen zwei Kursen; `null`, wenn einer fehlt oder kein Jahr dazwischen liegt. */
function annualReturn(opening?: HistoryPoint, closing?: HistoryPoint): number | null {
  if (!opening || !closing) return null
  const days = (Date.parse(closing.date) - Date.parse(opening.date)) / 86_400_000
  if (Math.abs(days - 365) > PERIOD_TOLERANCE_DAYS) return null
  return closing.close / opening.close - 1
}

/** Was die Simulation aus der Kurshistorie zieht — und woher. */
export interface ReturnHistory {
  /**
   * Rendite des Zwölf-Monats-Zeitraums ab jedem Kalendermonat, beginnend mit
   * dem ersten; `null`, wenn am Anfang oder Ende ein Monatsschluss fehlt.
   */
  annualReturns: (number | null)[]
  /** Erster und letzter verwendeter Monatsschluss. */
  from: string
  to: string
  /** Spanne der Geschichte in Jahren, auf eine Stelle gerundet. */
  years: number
  /** Kalendermonate innerhalb der Spanne ohne Kurs. */
  missingMonths: number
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
 * Gezählt wird in Kalendermonaten, nicht in vorhandenen Kursen: Fehlt ein
 * Monat, würden sonst dreizehn Monate als ein Jahr gelten.
 *
 * @returns `null`, wenn weniger Zeiträume vollständig sind, als eine
 *          lückenlose Geschichte von `MIN_HISTORY_MONTHS` liefert.
 */
export function returnHistory(points: HistoryPoint[]): ReturnHistory | null {
  const monthly = monthlyCloses(points)
  if (monthly.length === 0) return null
  const from = monthly[0]!.date
  const to = monthly[monthly.length - 1]!.date
  const firstMonth = monthNumber(from)
  const span = monthNumber(to) - firstMonth
  const closes = new Map(monthly.map((point) => [monthNumber(point.date) - firstMonth, point]))

  const annualReturns: (number | null)[] = []
  for (let start = 0; start + 12 <= span; start += 1) {
    annualReturns.push(annualReturn(closes.get(start), closes.get(start + 12)))
  }
  if (annualReturns.filter((value) => value !== null).length < MIN_PERIODS) return null
  return {
    annualReturns,
    from,
    to,
    years: Math.round((span / 12) * 10) / 10,
    missingMonths: span + 1 - monthly.length,
    solid: monthly.length > SOLID_HISTORY_YEARS * 12,
  }
}

/** Wie stark die Jahresrenditen einer Kurshistorie schwanken; alles als Bruch. */
export interface ReturnSpread {
  /** Standardabweichung der Zwölf-Monats-Renditen. */
  deviation: number
  worst: number
  best: number
  /** Anteil der Zeiträume mit Verlust. */
  lossShare: number
}

/** Schwankung der Zwölf-Monats-Renditen; `null` bei weniger als zwei Zeiträumen. */
export function returnSpread(annualReturns: (number | null)[]): ReturnSpread | null {
  const values = annualReturns.filter((value): value is number => value !== null)
  if (values.length < 2) return null
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length
  const squares = values.reduce((sum, value) => sum + (value - mean) ** 2, 0)
  return {
    deviation: Math.sqrt(squares / (values.length - 1)),
    worst: Math.min(...values),
    best: Math.max(...values),
    lossShare: values.filter((value) => value < 0).length / values.length,
  }
}

/**
 * Zieht Renditepfade aus der Geschichte.
 *
 * Ein Pfad ist eine Jahresrendite je Jahr. Die Pfade sind unabhängig von der
 * Strategie: Wer zwei Strategien vergleicht, rechnet beide über dieselben
 * Pfade, damit der Unterschied aus der Strategie kommt und nicht vom Zufall.
 *
 * @param annualReturns Zwölf-Monats-Renditen je Kalendermonat; `null` wird nie
 *                      gezogen und beendet einen Block.
 * @param runs          Zahl der Pfade.
 * @param years         Jahre je Pfad.
 * @param random        Zufallsquelle.
 */
export function sampleReturnPaths(
  annualReturns: (number | null)[],
  runs: number,
  years: number,
  random: Random,
): number[][] {
  const starts = annualReturns.flatMap((value, index) => (value === null ? [] : [index]))
  if (starts.length === 0) return []
  const paths: number[][] = []
  for (let run = 0; run < runs; run += 1) {
    const path: number[] = []
    let cursor = starts[pick(random, starts.length)]!
    let inBlock = 0
    for (let year = 0; year < years; year += 1) {
      // Hinter dem Ende der Daten und in einer Lücke gibt es keinen Zeitraum.
      if (inBlock === BLOCK_YEARS || (annualReturns[cursor] ?? null) === null) {
        cursor = starts[pick(random, starts.length)]!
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
