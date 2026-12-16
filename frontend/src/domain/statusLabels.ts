import type { StatusDirection, StatusLabels } from '@/types/portfolio'

/**
 * Eigene Texte im Statusbadge (T-161).
 *
 * Wer mag, ersetzt den farbigen Punkt im Badge durch ein Wort je
 * Handlungsrichtung, etwa „Buy“, „Sell“ und „Hold“. Das Symbol dahinter
 * bleibt; ohne Text bleibt der Punkt. Die Texte gehören zum Konto und liegen
 * in `Settings.ui.statusLabels`.
 */

/** Reihenfolge der Eingabefelder in den Einstellungen. */
export const STATUS_DIRECTIONS: readonly StatusDirection[] = ['buy', 'sell', 'hold']

/**
 * Beispiele in den Eingabefeldern.
 *
 * Englisch auch in der deutschen Oberfläche (Mike, 2026-12-16): Buy, Sell und
 * Hold sind die Begriffe, die er im Badge sehen will — übersetzt wären es
 * nicht mehr seine Beispiele.
 */
export const STATUS_LABEL_EXAMPLES: Readonly<StatusLabels> = {
  buy: 'Buy',
  sell: 'Sell',
  hold: 'Hold',
}

/**
 * Höchstlänge eines Texts.
 *
 * Die Statusspalte wächst mit dem längsten Text. Zehn Zeichen reichen für
 * „Verkaufen“ und halten die Tabelle noch ohne waagrechtes Scrollen.
 */
export const STATUS_LABEL_MAX_LENGTH = 10

/**
 * Breite je Zeichen in rem, großzügig für die kleine Badge-Schrift.
 *
 * Die Breite der Pille ist über alle Zeilen gleich, damit die Spalte nicht
 * wandert. Gemessen werden kann sie nicht, also wird sie aus der Zeichenzahl
 * des längsten Texts geschätzt; Großbuchstaben brauchen mehr als `1ch`.
 */
const REM_PER_CHAR = 0.5

/** Breite des Punkts, den ein Text ersetzt (siehe `.badge__dot`). */
const DOT_REM = 0.375

export function emptyStatusLabels(): StatusLabels {
  return { buy: '', sell: '', hold: '' }
}

/**
 * Ordnet einen Badge-Zustand seiner Handlungsrichtung zu.
 *
 * ✓ und → verlangen beide keinen Handel und teilen sich deshalb „Halten“.
 */
export function directionOf(state: 'ok' | 'near' | 'buy' | 'sell'): StatusDirection {
  if (state === 'buy' || state === 'sell') return state
  return 'hold'
}

/**
 * Liest gespeicherte Texte typgeprüft.
 *
 * Einstellungen kommen als freies JSON von der Konto-API oder aus einem
 * Backup; was kein Text ist, gilt als leer, Überlängen werden gekürzt.
 */
export function readStatusLabels(value: unknown): StatusLabels {
  const labels = emptyStatusLabels()
  if (typeof value !== 'object' || value === null) return labels
  const entry = value as Record<string, unknown>
  for (const direction of STATUS_DIRECTIONS) {
    const text = entry[direction]
    if (typeof text === 'string') labels[direction] = text.slice(0, STATUS_LABEL_MAX_LENGTH)
  }
  return labels
}

/** Angezeigter Text; nur Leerzeichen zählen als leer. */
export function displayedLabel(labels: StatusLabels, direction: StatusDirection): string {
  return labels[direction].trim()
}

/**
 * Zusätzliche Breite der Pille in rem gegenüber der Fassung mit Punkt.
 *
 * Maßgeblich ist der längste angezeigte Text, damit alle Badges gleich breit
 * bleiben. Ohne Text: `0`, alles bleibt wie bisher.
 */
export function statusBadgeExtraRem(labels: StatusLabels): number {
  const longest = Math.max(
    ...STATUS_DIRECTIONS.map((direction) => displayedLabel(labels, direction).length),
  )
  return longest > 0 ? longest * REM_PER_CHAR - DOT_REM : 0
}
