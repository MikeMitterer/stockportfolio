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
 * Geschätzte Breite je Zeichen in rem — nur, wo nichts gemessen werden kann.
 *
 * Ohne Layout (Tests, Server) gibt es keine Textbreite. Breite Schriftzeichen
 * (CJK, Emoji) zählen doppelt; die Oberfläche misst ohnehin selbst
 * (`useStatusLabels`).
 */
const REM_PER_CHAR = 0.5

/**
 * Größte Breite eines Worts im Badge in rem.
 *
 * Zehn Zeichen sind nicht gleich breit: Zehn chinesische Zeichen oder
 * Großbuchstaben brauchen fast doppelt so viel Platz wie „Verkaufen“. Breiter
 * als diese Grenze kann die Statusspalte bei 1440 px nicht werden, ohne dass
 * die Tabelle waagrecht scrollt (T-161, R1-F1, R2-F1). Die Einstellungen
 * nehmen deshalb nur Wörter an, die hineinpassen; der Badge kürzt nur noch
 * Altbestand aus einem Backup.
 */
export const STATUS_LABEL_MAX_REM = 4

/** Breite des Punkts, den ein Text ersetzt (siehe `.badge__dot`). */
const DOT_REM = 0.375

/**
 * Zuschlag gegen Rundung: Gemessene Breiten sind Bruchteile von Pixeln, der
 * Rahmen der Pille rundet anders als der Text.
 */
const SLACK_REM = 0.125

/** Breite Schriftzeichen: ostasiatische Zeichen in voller Breite und Emoji. */
const WIDE_CHARACTER =
  /[\u1100-\u115F\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFF60\uFFE0-\uFFE6]|\p{Extended_Pictographic}/u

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

/** Geschätzte Textbreite in rem; Ersatz, wenn nicht gemessen werden kann. */
export function estimateLabelRem(text: string): number {
  let units = 0
  for (const character of text) units += WIDE_CHARACTER.test(character) ? 2 : 1
  return units * REM_PER_CHAR
}

/**
 * Zusätzliche Breite der Pille in rem gegenüber der Fassung mit Punkt.
 *
 * Maßgeblich ist der breiteste angezeigte Text, damit alle Badges gleich
 * breit bleiben, höchstens `STATUS_LABEL_MAX_REM`. `widthOf` liefert die
 * Breite eines Texts in rem — gemessen in der Oberfläche, sonst geschätzt.
 * Ohne Text: `0`, alles bleibt wie bisher.
 */
export function statusBadgeExtraRem(
  labels: StatusLabels,
  widthOf: (text: string) => number = estimateLabelRem,
): number {
  const widest = Math.max(
    0,
    ...STATUS_DIRECTIONS.map((direction) => displayedLabel(labels, direction))
      .filter((text) => text.length > 0)
      .map((text) => Math.min(widthOf(text), STATUS_LABEL_MAX_REM)),
  )
  return widest > 0 ? Math.max(0, widest - DOT_REM) + SLACK_REM : 0
}
