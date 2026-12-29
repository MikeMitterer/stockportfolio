/**
 * Reine Formatter-Funktionen für Zahlen, Beträge und Prozente.
 *
 * Die Sprache steht als Modulzustand, nicht als Parameter an jeder Funktion:
 * Diese Formatter werden hundertfach in Tabellenzellen aufgerufen, und ein
 * zusätzliches Argument an jeder Stelle wäre Lärm, den niemand liest. Wer die
 * Sprache umstellt, ruft `setFormatterLocale` — der Locale-Store tut das.
 *
 * Kein DOM, kein Reactivity — unit-testbar.
 */

/** Aktive Sprache für alle Formatter. */
let locale = 'de-DE'

/**
 * Stellt Sprache und Zahlenformat um.
 *
 * Alle vorbereiteten Formatter werden verworfen; sie entstehen beim nächsten
 * Aufruf neu. Sie stehen zu lassen wäre der klassische Fehler — die Zahlen
 * blieben deutsch formatiert, während die Beschriftung schon englisch ist.
 *
 * @param next BCP-47-Kennung, z.B. `en-GB`.
 */
export function setFormatterLocale(next: string): void {
  if (next === locale) return
  locale = next
  cache.clear()
  byCurrency.clear()
}

/** Aktive Sprache — für alles, was selbst formatiert (Datumsangaben). */
export function formatterLocale(): string {
  return locale
}

/**
 * Formatter je Bauart, einmal gebaut und gemerkt.
 *
 * `Intl.NumberFormat` zu erzeugen ist teuer genug, dass es sich in einer
 * Tabellenzelle bemerkbar macht.
 */
const cache = new Map<string, Intl.NumberFormat>()

function formatter(name: string, options: Intl.NumberFormatOptions): Intl.NumberFormat {
  const key = `${locale}::${name}`
  let existing = cache.get(key)
  if (!existing) {
    existing = new Intl.NumberFormat(locale, options)
    cache.set(key, existing)
  }
  return existing
}

const EUR = (): Intl.NumberFormat =>
  formatter('eur', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })

const EUR_CENT = (): Intl.NumberFormat =>
  formatter('eurCent', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

/**
 * Anzahl mit passender Form: „1 Position", „3 Positionen".
 *
 * Zusammengeschrieben, weil beides zusammengehört — die Zahl bestimmt die
 * Form. Getrennt stand in jeder Ansicht dasselbe `count === 1 ? … : …`, und
 * eine dieser Stellen war irgendwann anders.
 *
 * @param count    Anzahl.
 * @param singular Form für genau eins.
 * @param plural   Form für alles andere; ohne Angabe `singular` + „en".
 */
export function counted(count: number, singular: string, plural?: string): string {
  return `${INT().format(count)} ${count === 1 ? singular : (plural ?? `${singular}en`)}`
}

/**
 * Nur die Form, ohne Zahl — für Sätze, in denen die Zahl woanders steht.
 *
 * @param count    Anzahl.
 * @param singular Form für genau eins.
 * @param plural   Form für alles andere; ohne Angabe `singular` + „en".
 */
export function pluralize(count: number, singular: string, plural?: string): string {
  return count === 1 ? singular : (plural ?? `${singular}en`)
}

/** Formatter je Währung — getrennt, weil der Code von außen kommt. */
const byCurrency = new Map<string, Intl.NumberFormat>()

/**
 * Betrag in einer beliebigen Währung, ohne Nachkommastellen.
 *
 * Gebraucht für Positionen, die nicht in der Basiswährung notieren: Ihr
 * Marktwert ist in ihrer eigenen Währung richtig und darf nicht mit dem
 * falschen Zeichen danebenstehen — „31.410 €" für einen USD-Betrag ist
 * schlimmer als gar keine Angabe.
 *
 * @param value    Betrag.
 * @param currency ISO-Code, z.B. `USD`.
 */
export function money(value: number, currency: string, decimals = 0): string {
  if (currency === 'GBp') {
    return `${formatter(`pence-${decimals}`, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(value)} GBp`
  }
  const code = currency.toUpperCase()
  const currencyFormatter = forCurrency(code, decimals)
  // Unbekannter Code — dann lieber die nackte Zahl mit angehängtem Kürzel
  // als eine Ausnahme mitten in der Tabelle.
  if (!currencyFormatter) return `${INT().format(value)} ${code}`
  return currencyFormatter.format(value)
}

function forCurrency(code: string, decimals: number): Intl.NumberFormat | null {
  const cacheName = `${code}:${decimals}`
  let currencyFormatter = byCurrency.get(cacheName)
  if (!currencyFormatter) {
    try {
      currencyFormatter = new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: code,
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })
    } catch {
      return null
    }
    byCurrency.set(cacheName, currencyFormatter)
  }
  return currencyFormatter
}

/**
 * Nur die Zahl eines Betrags, ohne Währungszeichen: „15.214,00“.
 *
 * Sie trägt dieselben Trennzeichen wie `money` — in `de-AT` gruppieren
 * Beträge mit Punkt, reine Zahlen dagegen mit Leerzeichen. Für Texte, die
 * den Währungscode selbst setzen, etwa „15.214,00 Mio. EUR“.
 */
export function moneyAmount(value: number, currency: string, decimals = 2): string {
  const currencyFormatter = forCurrency(currency.toUpperCase(), decimals)
  if (!currencyFormatter) {
    return formatter(`decimal-${decimals}`, {
      style: 'decimal',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(value)
  }
  return currencyFormatter
    .formatToParts(value)
    .filter((part) => part.type !== 'currency' && part.type !== 'literal')
    .map((part) => part.value)
    .join('')
}

const PERCENT = (): Intl.NumberFormat =>
  formatter('percent', {
    style: 'decimal',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })

const PERCENT_0 = (): Intl.NumberFormat =>
  formatter('percent_0', {
    style: 'decimal',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })

const NUMBER = (): Intl.NumberFormat =>
  formatter('number', {
    style: 'decimal',
    maximumFractionDigits: 4,
  })

const INT = (): Intl.NumberFormat =>
  formatter('int', {
    style: 'decimal',
    maximumFractionDigits: 0,
  })

/** Formatiert Euro-Beträge — Standard ohne Nachkommastellen. */
export function eur(value: number): string {
  return EUR().format(value)
}

/** Formatiert Euro-Beträge mit Cent-Genauigkeit (für Kurse). */
export function eurCent(value: number): string {
  return EUR_CENT().format(value)
}

/** Zahlformat für Prozentwerte: mindestens eine Nachkommastelle, höchstens die angegebenen. */
function percentNumber(maximumFractionDigits: number): Intl.NumberFormat {
  return maximumFractionDigits === 1
    ? PERCENT()
    : formatter(`percent-${maximumFractionDigits}`, {
        minimumFractionDigits: 1,
        maximumFractionDigits,
      })
}

/** Prozentzahl mit mindestens einer Nachkommastelle, bei Bedarf genauer. */
export function percent(value: number, maximumFractionDigits = 1): string {
  return `${percentNumber(maximumFractionDigits).format(value)} %`
}

/** Zifferngruppen zu je drei Stellen, etwa `1.234` oder `1,234,567.89`; das Dezimalzeichen ist das andere. */
const GROUPED = /^-?[1-9]\d{0,2}(?:(?:\.\d{3})+(?:,\d*)?|(?:,\d{3})+(?:\.\d*)?)$/

/**
 * Liest eine eingetippte Zahl; Komma und Punkt gelten beide als Dezimalzeichen.
 *
 * Stehen beide darin, trennt das hintere die Nachkommastellen. Ein einzelnes
 * Zeichen vor genau drei Ziffern ist mehrdeutig: In einem Betrag trennt es
 * Tausender, in einem Prozentfeld Nachkommastellen.
 *
 * @param text    Eingetippter Text.
 * @param grouped Gilt `1.234` als Tausend, etwa bei Beträgen und Stückzahlen?
 * @returns Die Zahl, `null` bei leerem Feld, `NaN`, wenn es keine Zahl ist.
 */
function parseNumberInput(text: string, grouped: boolean): number | null {
  const trimmed = text.trim().replace('−', '-')
  if (trimmed === '') return null
  const separators = trimmed.match(/[.,]/g) ?? []
  if (GROUPED.test(trimmed) && (grouped || separators.length > 1)) {
    const groupSign = separators[0] ?? ''
    return Number(trimmed.replaceAll(groupSign, '').replace(',', '.'))
  }
  return Number(trimmed.replace(',', '.'))
}

/** Eigenschaften für `NInputNumber`, damit es Zahlen in der gewählten Sprache liest und zeigt. */
export interface NumberInputProps {
  precision: number
  parse: (text: string) => number | null
  format: (value: number | null) => string
}

/**
 * Ein- und Ausgabe eines Zahlenfelds, als `v-bind` an `NInputNumber` (T-221).
 *
 * Naive UI liest von sich aus nur den Punkt und verwirft `7,5` ohne Meldung.
 * Angezeigt wird ohne Tausendertrennung, damit sich im Feld leicht tippen lässt.
 *
 * @param precision         Höchste Zahl der Nachkommastellen.
 * @param options.grouped   Gilt `1.234` als Tausend? Für Beträge und Stückzahlen.
 * @param options.minDigits Nachkommastellen, die immer dastehen; ohne Angabe alle.
 */
export function numberInput(
  precision: number,
  { grouped = false, minDigits = precision }: { grouped?: boolean; minDigits?: number } = {},
): NumberInputProps {
  return {
    precision,
    parse: (text) => parseNumberInput(text, grouped),
    format: (value) =>
      value === null
        ? ''
        : formatter(`input-${minDigits}-${precision}`, {
            useGrouping: false,
            minimumFractionDigits: minDigits,
            maximumFractionDigits: precision,
          }).format(value),
  }
}

/** Formatiert eine Prozentzahl ohne Nachkommastelle. */
export function percentInt(value: number): string {
  return `${PERCENT_0().format(value)} %`
}

/** Signed-Prozent für Delta-Anzeigen: `+5,3 %` / `−7,8 %`. */
export function percentSigned(value: number, maximumFractionDigits = 1): string {
  return `${decimalSigned(value, maximumFractionDigits)} %`
}

/** Zahl mit Vorzeichen und einer Nachkommastelle (bei Bedarf genauer), etwa für Prozentpunkte. */
export function decimalSigned(value: number, maximumFractionDigits = 1): string {
  const sign = value >= 0 ? '+' : '−'
  return `${sign}${percentNumber(maximumFractionDigits).format(Math.abs(value))}`
}

/** Signed-EUR: `+29.000 €` / `−12.000 €`. */
export function eurSigned(value: number): string {
  const sign = value >= 0 ? '+' : '−'
  return `${sign}${EUR().format(Math.abs(value))}`
}

/** Ganzzahl mit Tausendertrenner. */
export function integer(value: number): string {
  return INT().format(value)
}

/** Beliebige Zahl (bis 4 Nachkommastellen) mit DE-Locale. */
export function number(value: number): string {
  return NUMBER().format(value)
}

/**
 * Datum in der Landesschreibweise, ohne Uhrzeit.
 *
 * Für Termine reicht der Tag — eine Uhrzeit suggerierte eine Genauigkeit, die
 * bei „zuletzt ausgeglichen" niemand hat.
 *
 * @param value Datum, ISO-Zeichenkette oder `null`.
 * @returns Formatiertes Datum; bei `null` oder ungültiger Eingabe ein Strich.
 */
export function shortDate(value: Date | string | null | undefined): string {
  if (!value) return '—'

  const date = typeof value === 'string' ? new Date(value) : value
  if (Number.isNaN(date.getTime())) return '—'

  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(date)
}
