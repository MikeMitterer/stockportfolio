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
