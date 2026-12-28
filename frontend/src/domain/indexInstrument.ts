/**
 * Ein Index ist ein Vergleichswert und kein handelbares Papier (T-191).
 *
 * StockInfo führt beide im selben Katalog. Ob etwas ein Index ist, sagt allein
 * StockInfos Kennzeichnung; Name und Kürzel verraten es nicht zuverlässig.
 */
import type { InstrumentIdentity, Position } from '@/types/portfolio'

/** Gattung, unter der StockInfo einen Index führt. */
const INDEX_TYPE = 'index'

/** Kennzeichnet StockInfo diesen Eintrag als Index? */
export function isIndex(entry: { identity: InstrumentIdentity; type: string | null }): boolean {
  return entry.identity.kind === 'index' || entry.type === INDEX_TYPE
}

/**
 * Trennt Positionen, die StockInfo als Index führt, von den übrigen.
 *
 * Es zählt der aktuelle Katalog, dazu die Gattung, die beim Sichern von
 * StockInfo kam: Ohne erreichbaren Dienst ist sie der einzige Hinweis.
 *
 * @param indexSymbols Kürzel aller Indizes im Katalog.
 */
export function splitIndexPositions(
  positions: Position[],
  indexSymbols: ReadonlySet<string>,
): { kept: Position[]; dropped: Position[] } {
  const isIndexPosition = (position: Position) =>
    position.group !== 'cash' &&
    (position.kind === INDEX_TYPE || (!position.isin && indexSymbols.has(position.symbol)))
  return {
    kept: positions.filter((position) => !isIndexPosition(position)),
    dropped: positions.filter(isIndexPosition),
  }
}

/**
 * Kursindizes ohne Dividenden, in der Reihenfolge des Vorschlags (T-189).
 *
 * Ob eine Reihe Dividenden enthält, sagt StockInfo nur in seinem Vertrag, nicht
 * in der Antwort. MSCI ACWI steht vorn, weil er Schwellenländer einschließt.
 */
const PRICE_INDEXES = ['^892400-USD-STRD', '^990100-USD-STRD']

/** Übliche Dividendenrendite eines Weltindex in Prozent. */
const WORLD_DIVIDEND_PERCENT = 2

/** Rang eines Index im Vorschlag; kleiner ist besser. */
export function indexRank(symbol: string): number {
  const rank = PRICE_INDEXES.indexOf(symbol)
  return rank === -1 ? PRICE_INDEXES.length : rank
}

/**
 * Vorgeschlagener Dividendenzuschlag. Ein unbekannter Index bekommt keinen:
 * Enthält er Dividenden schon, wie der DAX, zählten sie sonst doppelt.
 */
export function suggestedDividendPercent(symbol: string): number {
  return PRICE_INDEXES.includes(symbol) ? WORLD_DIVIDEND_PERCENT : 0
}
