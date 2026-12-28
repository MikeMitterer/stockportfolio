/** Gerichteter Devisenkurs: eine Einheit base entspricht rate Einheiten quote. */
export interface FxRate {
  base: string
  quote: string
  rate: number
  quoteTime: string
  fetchedAt: string
  cached: boolean
  stale: boolean
  source: string | null
}

/** Frühere Tages- oder Monatskurse eines Paars, nach Datum geordnet; Lücken bleiben leer. */
export interface FxHistory {
  base: string
  quote: string
  points: { date: string; rate: number }[]
  /** Abschnitte der ganzen Reihe; vor 1999 steht etwa die D-Mark für den Euro. */
  segments: { firstDate: string; lastDate: string; substituteCurrency: string | null }[]
}

export type FxMap = ReadonlyMap<string, FxRate>
