/** Zusammenfassung fehlgeschlagener Kursabfragen für die Meldung „Kurse fehlen“. */

/** Was die Zusammenfassung von einem Ausfall braucht. */
interface FailedQuote {
  symbol: string
  shortReason: string
}

/**
 * Fasst Ausfälle je Grund zusammen: „AAA, BBB: Grund · CCC: anderer Grund“.
 *
 * Ist StockInfo nicht erreichbar, trifft derselbe Satz jede Position; je
 * Position wiederholt füllte er am Telefon den halben Bildschirm (T-184).
 *
 * @param failures Ausfälle in Anzeigereihenfolge; Gründe und Kürzel behalten sie.
 */
export function summarizeQuoteFailures(failures: readonly FailedQuote[]): string {
  const symbolsByReason = new Map<string, string[]>()
  for (const { symbol, shortReason } of failures) {
    symbolsByReason.set(shortReason, [...(symbolsByReason.get(shortReason) ?? []), symbol])
  }
  return [...symbolsByReason]
    .map(([reason, symbols]) => `${symbols.join(', ')}: ${reason}`)
    .join(' · ')
}
