/**
 * Umrechnung einer Kurshistorie mit früheren Wechselkursen (T-201).
 *
 * Gerechnet wird mit Monatsschlüssen: Mehr nutzt die Simulation nicht, und ein
 * Monatskurs liegt je Paar bis in die Nachkriegszeit vor. Fehlende
 * Wechselkurse werden nicht ersetzt; der Kurs dieses Monats fällt dann weg.
 */
import { monthlyCloses, type ReturnHistory } from './montecarlo'
import type { HistoryPoint } from './sparkline'
import type { FxHistory } from '@/types/fx'

/** So weit dürfen Kurs und Wechselkurs desselben Monats auseinanderliegen. */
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
