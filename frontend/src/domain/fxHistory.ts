/**
 * Umrechnung einer Kurshistorie mit früheren Wechselkursen.
 *
 * Die Simulation rechnet mit Monatsschlüssen (T-201): Mehr nutzt sie nicht, und
 * ein Monatskurs liegt je Paar bis in die Nachkriegszeit vor. Fehlende
 * Wechselkurse werden nicht ersetzt; der Kurs dieses Monats fällt dann weg.
 *
 * Rückblick und Referenzindex rechnen Tag für Tag (T-204). Hat ein Börsentag
 * keinen Wechselkurs, gilt der letzte davor, höchstens sieben Tage alt.
 */
import { monthlyCloses, type ReturnHistory } from './montecarlo'
import type { BacktestInput } from './portfolioHistory'
import type { HistoryPoint } from './sparkline'
import type { FxHistory } from '@/types/fx'

/** So weit dürfen Kurs und Wechselkurs höchstens auseinanderliegen. */
const MAX_DISTANCE_DAYS = 7

function daysBetween(first: string, second: string): number {
  return Math.abs(Date.parse(second) - Date.parse(first)) / 86_400_000
}

/** Monatsschlüsse in der Zielwährung; Monate ohne passenden Wechselkurs fehlen. */
export function convertCloses(points: HistoryPoint[], fx: FxHistory): HistoryPoint[] {
  const rates = new Map(fx.points.map((point) => [point.date.slice(0, 7), point]))
  return monthlyCloses(points).flatMap(({ date, close }) => {
    const rate = rates.get(date.slice(0, 7))
    if (!rate || daysBetween(rate.date, date) > MAX_DISTANCE_DAYS) return []
    return { date, close: close * rate.rate }
  })
}

/** Erster und letzter Tag, wo fehlende Wechselkurse einen Verlauf kürzen; sonst `null`. */
export interface RateCut {
  from: string | null
  to: string | null
}

const NO_CUT: RateCut = { from: null, to: null }

/**
 * Tageskurse in der Zielwährung, ohne Lücke bei den Wechselkursen.
 *
 * Fehlen mittendrin Wechselkurse, bleibt nur der Teil danach: Eine Linie über
 * die Lücke hinweg zeigte einen Verlauf, den niemand kennt.
 *
 * @param points Tageskurse, nach Datum geordnet.
 */
export function convertDaily(
  points: HistoryPoint[],
  fx: FxHistory,
): { points: HistoryPoint[]; cut: RateCut } {
  let cursor = -1
  const converted = points.map(({ date, close }) => {
    while (cursor + 1 < fx.points.length && fx.points[cursor + 1]!.date <= date) cursor += 1
    const rate = fx.points[cursor]
    if (!rate) return null
    // Meist stimmt der Tag; das Datum zu zerlegen wäre dann der größte Aufwand.
    if (rate.date !== date && daysBetween(rate.date, date) > MAX_DISTANCE_DAYS) return null
    return { date, close: close * rate.rate }
  })
  let last = converted.length - 1
  while (last >= 0 && !converted[last]) last -= 1
  let first = last
  while (first > 0 && converted[first - 1]) first -= 1
  const covered = converted.slice(first, last + 1).filter((point) => point !== null)
  if (covered.length === 0) return { points: [], cut: NO_CUT }
  return {
    points: covered,
    cut: {
      from: first > 0 ? covered[0]!.date : null,
      to: last < points.length - 1 ? covered.at(-1)!.date : null,
    },
  }
}

/** Tag, ab dem jedes Papier einen Kurs hat. */
function commonStart(inputs: BacktestInput[]): string {
  return inputs.reduce((latest, { points }) => {
    const first = points[0]?.date ?? ''
    return first > latest ? first : latest
  }, '')
}

/**
 * Bestände für den Rückblick, alle in Depotwährung.
 *
 * Endet eine Reihe früher, weil Wechselkurse fehlen, enden alle dort: Der
 * Rückblick schriebe sonst ihren letzten umgerechneten Kurs fort.
 *
 * @param holdings Bestände; `fx` fehlt bei Kursen in Depotwährung.
 * @returns Leere `inputs`, wenn ein Papier keinen passenden Wechselkurs hat.
 */
export function convertHoldings(holdings: { input: BacktestInput; fx: FxHistory | null }[]): {
  inputs: BacktestInput[]
  cut: RateCut
} {
  const converted = holdings.map(({ input, fx }) => {
    const result = fx ? convertDaily(input.points, fx) : { points: input.points, cut: NO_CUT }
    return { input: { ...input, points: result.points }, to: result.cut.to }
  })
  const ends = converted.flatMap(({ to }) => to ?? [])
  const to = ends.length > 0 ? ends.reduce((a, b) => (a < b ? a : b)) : null
  const inputs = converted.map(({ input }) =>
    to ? { ...input, points: input.points.filter((point) => point.date <= to) } : input,
  )
  const uncovered = inputs.some(
    (input, index) => input.points.length === 0 && holdings[index]!.input.points.length > 0,
  )
  if (uncovered) return { inputs: [], cut: NO_CUT }
  const start = commonStart(inputs)
  const shortened = start > commonStart(holdings.map(({ input }) => input))
  return { inputs, cut: { from: shortened ? start : null, to } }
}

type Span = Pick<ReturnHistory, 'from' | 'to'>

/** Was die Seite zu einer umgerechneten Kurshistorie nennt. */
export interface Conversion {
  /** Währung, in der das Papier notiert. */
  currency: string
  /** Währung, die im verwendeten Zeitraum für den Euro steht, gleich ob Basis oder Ziel. */
  substitute: { currency: string; until: string } | null
  /** Zeitraum der Kurse, wenn fehlende Wechselkurse ihn verkürzt haben. */
  priceSpan: Span | null
}

/**
 * @param used   Zeitraum der umgerechneten Historie.
 * @param points Kurse vor der Umrechnung, nach Datum geordnet.
 */
export function describeConversion(fx: FxHistory, used: Span, points: HistoryPoint[]): Conversion {
  const closes = monthlyCloses(points)
  const prices = { from: closes[0]!.date, to: closes.at(-1)!.date }
  // Am Monatsanfang fehlt der jüngste Wechselkurs oft noch; das ist keine Kürzung.
  const shortened = used.from > prices.from || daysBetween(used.to, prices.to) > 31
  const segment = fx.segments
    .filter(
      ({ substituteCurrency, lastDate }) => substituteCurrency !== null && lastDate >= used.from,
    )
    .at(-1)
  return {
    currency: fx.base,
    substitute: segment ? { currency: segment.substituteCurrency!, until: segment.lastDate } : null,
    priceSpan: shortened ? prices : null,
  }
}
