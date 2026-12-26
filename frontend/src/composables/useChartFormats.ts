/**
 * Schreibweise der Achsen für Diagramme über die Zeit.
 *
 * Gezeichnet wird im Fundament (`UxLineChart`); Sprache und Genauigkeit weiß
 * nur die App. Beide Verlaufsdiagramme, Kurs und Gesamtwert, schreiben ihre
 * Achsen damit gleich.
 */
import { computed } from 'vue'
import type { ChartPoint, DateContext } from '@mmit/ux-foundation/charts'

import { axisDigits, changeFrom, extent } from '@/domain/chart'
import { formatterLocale, percentSigned } from '@/domain/formatters'
import type { HistoryPoint } from '@/domain/sparkline'

/** Ab so vielen Tagen liegen die Marken der Zeitachse mindestens einen Monat auseinander. */
const MONTH_LABELS_FROM_DAYS = 180

const DAY_MS = 86_400_000

/** Tageswerte als Punkte des Diagramms; ein Datum ohne Uhrzeit ist Mitternacht UTC. */
export function toChartPoints(points: readonly HistoryPoint[]): ChartPoint[] {
  return points.map((point) => ({ x: Date.parse(point.date), y: point.close }))
}

/**
 * @param series Die gezeigten Reihen. Die erste trägt die Prozentachse: Ihr
 *   erster Wert ist der Bezug.
 */
export function useChartFormats(series: () => readonly HistoryPoint[][]) {
  /** Spanne der gezeigten Werte — sie bestimmt, wie genau die Achsen schreiben. */
  const span = computed(() => {
    const range = extent(series().flat())
    return range ? range.max - range.min : 0
  })

  /** Über viele Monate steht der Tag nur im Weg, sonst ist der Monat allein zu grob. */
  const axisDateParts = computed<Intl.DateTimeFormatOptions>(() => {
    const times = series().flatMap((points) =>
      points.length > 0 ? [Date.parse(points[0]!.date), Date.parse(points.at(-1)!.date)] : [],
    )
    // Es zählt, wie weit die Werte reichen, nicht der gewählte Zeitraum: Ein
    // junges Papier hat auch unter „Max“ nur Wochen.
    const long = (Math.max(...times) - Math.min(...times)) / DAY_MS >= MONTH_LABELS_FROM_DAYS
    return long ? { month: 'short', year: '2-digit' } : { day: '2-digit', month: '2-digit' }
  })

  /** Wert an der Achse: ohne Währung und nur so genau wie nötig, sonst wird die Achse breit. */
  function formatAxisValue(value: number): string {
    return value.toLocaleString(formatterLocale(), {
      maximumFractionDigits: axisDigits(span.value),
    })
  }

  /** Veränderung in Prozent, bei kaum bewegten Werten (Geldmarkt) mit mehr Stellen. */
  function formatPercent(value: number): string {
    const first = series()[0]?.[0]?.close ?? 0
    return percentSigned(value, Math.max(1, axisDigits(changeFrom(first + span.value, first))))
  }

  /**
   * Tag eines Werts, an der Achse gekürzt.
   *
   * In UTC, weil ein Datum ohne Uhrzeit als Mitternacht UTC gelesen wird; in
   * Ortszeit stünde westlich davon der Vortag.
   */
  function formatDate(time: number, context: DateContext): string {
    return new Date(time).toLocaleDateString(formatterLocale(), {
      timeZone: 'UTC',
      ...(context === 'axis' ? axisDateParts.value : {}),
    })
  }

  return { formatAxisValue, formatPercent, formatDate }
}
