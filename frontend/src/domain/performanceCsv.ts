/**
 * Liest die Tageswerte eines Depots aus dem CSV-Export von Portfolio
 * Performance (T-224).
 *
 * Geschrieben wird die Datei dort von `PerformanceIndex.exportTo`: Semikolon
 * als Trennzeichen, Datum als ISO-Tag, Beträge mit zwei Nachkommastellen in der
 * Schreibweise des Rechners. Spaltennamen folgen der Sprache des Programms. Eine
 * Währung steht nicht darin. Reine Funktionen, kein DOM.
 */
import type { ValueSnapshot } from './portfolioHistory'

/** Stand eines Tages aus der Datei. */
export interface PerformanceDay {
  /** ISO-Datum. */
  date: string
  total: number
  /** Zugänge minus Abgänge dieses Tages. */
  transfers: number
}

/** Warum eine Datei abgewiesen wird; den Satz dazu bildet die Anzeige. */
export interface PerformanceCsvError {
  key: 'columns' | 'date' | 'duplicate' | 'amount' | 'empty'
  params?: { line: number; value: string }
}

export type PerformanceCsvResult =
  { ok: true; days: PerformanceDay[] } | { ok: false; error: PerformanceCsvError }

/** Benötigte Spalten mit deutschem und englischem Namen. */
const COLUMNS = {
  date: ['datum', 'date'],
  total: ['wert', 'value'],
  deposits: ['zugänge', 'deposits'],
  withdrawals: ['abgänge', 'withdrawals'],
} as const

type Column = keyof typeof COLUMNS

/** Zellen einer Zeile. Kein Wert der Datei enthält Semikolon oder Zeilenumbruch. */
function cells(line: string): string[] {
  return line.split(';').map((cell) => cell.trim().replace(/^"(.*)"$/, '$1'))
}

function findColumns(header: string[]): Record<Column, number> | null {
  const names = header.map((name) => name.toLowerCase())
  const at = (column: Column) =>
    names.findIndex((name) => (COLUMNS[column] as readonly string[]).includes(name))
  const found = {
    date: at('date'),
    total: at('total'),
    deposits: at('deposits'),
    withdrawals: at('withdrawals'),
  }
  return Object.values(found).includes(-1) ? null : found
}

/** ISO-Tag aus `2021-01-31` oder, nach dem Speichern in Excel, `31.01.2021`. */
function parseDay(text: string): string | null {
  const german = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(text)
  const iso = german
    ? `${german[3]}-${german[2]!.padStart(2, '0')}-${german[1]!.padStart(2, '0')}`
    : text
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null
  const time = Date.parse(`${iso}T00:00:00Z`)
  // Den 30. Februar rechnet `Date` sonst still in den März um.
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(iso) ? iso : null
}

/**
 * Betrag mit genau zwei Nachkommastellen, `1.234,56` wie `1,234.56`.
 *
 * Ohne Nachkommastellen bliebe `1.234` mehrdeutig; so etwas schreibt Portfolio
 * Performance nicht, deshalb gilt es als unlesbar.
 */
function parseAmount(text: string): number | null {
  const match = /^(-?)(\d{1,3}(?:([.,’'\s])\d{3})?(?:\3\d{3})*|\d+)([.,])(\d{2})$/.exec(text)
  if (!match || match[3] === match[4]) return null
  return Number(`${match[1]}${match[2]!.replace(/\D/g, '')}.${match[5]}`)
}

/** Liest die ganze Datei oder nennt den ersten Grund, warum das nicht geht. */
export function parsePerformanceCsv(text: string): PerformanceCsvResult {
  const [header = '', ...lines] = text.replace(/^\uFEFF/, '').split(/\r?\n/)
  const columns = findColumns(cells(header))
  if (!columns) return { ok: false, error: { key: 'columns' } }

  const days = new Map<string, PerformanceDay>()
  for (const [index, raw] of lines.entries()) {
    if (!raw.trim()) continue
    const line = index + 2
    const row = cells(raw)
    const reject = (key: PerformanceCsvError['key'], value = ''): PerformanceCsvResult => ({
      ok: false,
      error: { key, params: { line, value } },
    })

    const date = parseDay(row[columns.date] ?? '')
    if (!date) return reject('date', row[columns.date])
    if (days.has(date)) return reject('duplicate', row[columns.date])
    const amounts: number[] = []
    for (const column of ['total', 'deposits', 'withdrawals'] as const) {
      const amount = parseAmount(row[columns[column]] ?? '')
      if (amount === null) return reject('amount', row[columns[column]])
      amounts.push(amount)
    }
    const [total, deposits, withdrawals] = amounts as [number, number, number]
    days.set(date, { date, total, transfers: deposits - withdrawals })
  }

  // Vor dem ersten Kauf steht dort null; das ist kein Stand des Depots.
  const filled = [...days.values()].filter((day) => day.total > 0)
  if (filled.length === 0) return { ok: false, error: { key: 'empty' } }
  return { ok: true, days: filled.sort((a, b) => a.date.localeCompare(b.date)) }
}

/**
 * Ergänzt Tageswerte um die Tage aus der Datei.
 *
 * Selbst aufgezeichnete Tage bleiben, wie sie sind. Früher importierte ersetzt
 * ein neuer Import, damit sich eine verbesserte Datei einspielen lässt.
 */
export function mergePerformanceDays<T extends ValueSnapshot>(
  existing: T[],
  days: PerformanceDay[],
  currency: string,
): (T | ValueSnapshot)[] {
  const taken = new Set(newDays(existing, days, currency).map((day) => day.date))
  return [
    ...existing.filter((entry) => entry.currency !== currency || !taken.has(entry.date)),
    ...days
      .filter((day) => taken.has(day.date))
      .map((day): ValueSnapshot => ({ ...day, currency, imported: true })),
  ]
}

/** Selbst aufgezeichnete Werte je Tag. */
function recordedDays(existing: ValueSnapshot[], currency: string): Map<string, number> {
  return new Map(
    existing
      .filter((entry) => entry.currency === currency && !entry.imported)
      .map((entry) => [entry.date, entry.total]),
  )
}

/** Tage der Datei, für die es keine eigene Aufzeichnung gibt. */
export function newDays(
  existing: ValueSnapshot[],
  days: PerformanceDay[],
  currency: string,
): PerformanceDay[] {
  const recorded = recordedDays(existing, currency)
  return days.filter((day) => !recorded.has(day.date))
}

/**
 * Mittlere Abweichung der Datei von den selbst aufgezeichneten Tagen, in Prozent.
 *
 * Die Datei nennt weder Währung noch Depot; an gemeinsamen Tagen fällt eine
 * Verwechslung auf. Der Median, weil ein einzelner Ausreißer nichts heißt.
 *
 * @returns `null` ohne gemeinsamen Tag.
 */
export function deviationPercent(
  existing: ValueSnapshot[],
  days: PerformanceDay[],
  currency: string,
): number | null {
  const recorded = recordedDays(existing, currency)
  const deviations = days
    .flatMap((day) => {
      const own = recorded.get(day.date)
      return own ? [(day.total / own - 1) * 100] : []
    })
    .sort((a, b) => a - b)
  return deviations[Math.floor(deviations.length / 2)] ?? null
}
