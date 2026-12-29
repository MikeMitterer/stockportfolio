/**
 * Domain-Typen für Portfolio-, Positions- und Settings-Daten.
 * Referenz: docs/superpowers/specs/2026-08-06-rebalancing-webapp-design.md §5.
 */

import type { DetailValue } from './details'

/**
 * Assetklassen.
 *
 * `moneymarket` steht für geldmarktnahe Papiere (z.B. Ultrashort-Bond-ETFs).
 * Sie zählen zusammen mit Cash zur verfügbaren Liquidität und damit zur
 * Investitionsreserve — Laufzeit-Anleihen (`bonds`) tun das nicht.
 */
/** Gemeinsame Reihenfolge für Berechnung, Anzeige, Formulare und Backups. */
export const ASSET_GROUPS = ['etfs', 'stocks', 'bonds', 'metals', 'moneymarket', 'cash'] as const
export type AssetGroup = (typeof ASSET_GROUPS)[number]

export type Suggestion = 'buy' | 'sell' | 'ok'

/**
 * Gattung des Papiers.
 *
 * Entscheidet, welche externen Verweise gelten: ein Meldefonds-Nachweis
 * ergibt nur bei Fonds Sinn — eine Aktie kann keiner sein. Auch Profilseiten
 * wie extraETF trennen ihre Adressen danach.
 */
/** Offene StockInfo-Kennung; neue Plugin-Typen benötigen keine lokale Enumeration. */
export type InstrumentKind = string

export interface Position {
  id: string
  isin: string | null
  symbol: string
  displayName: string
  group: AssetGroup
  /** Gattung laut API; `null` bei Cash oder solange unbekannt. */
  kind: InstrumentKind | null
  units: number
  targetPercent: number
  enabled: boolean
  /**
   * Schalter „Rebalancing“ (T-163, T-164), gleichbedeutend mit dem Schalter
   * im Bearbeiten-Dialog. Aus: Die Position dient zum Rebalancen und darf vom
   * Ziel abweichen — kein ↓/↑/→, Ziel und Rechnung bleiben.
   *
   * Fehlt der Wert, gilt die Vorgabe der Gruppe (`rebalancingDefault`): aus
   * bei Cash und Geldmarkt, sonst an. Gespeichert wird nur eine Abweichung
   * davon.
   */
  rebalancing?: boolean
  notes?: string
}

export interface Portfolio {
  id: string
  name: string
  /** Kennzeichnet die einmalige Trennung früherer Aktien-/ETF-Bestände. */
  assetGroupVersion?: 2
  /** Neue Depots wählen ihre Währung; vorhandene Depots waren EUR. */
  baseCurrency?: string
  /** Geldschwellen gehören zum Depot und seiner Basiswährung. */
  amountSettings?: { securityBuffer: AmountSetting; minTradeSize: AmountSetting }
  positions: Position[]
  createdAt: string
  updatedAt: string
  /**
   * Tag des letzten Ausgleichs, ISO-Datum — `null`/fehlend heißt: noch nie.
   *
   * Steht am Depot, nicht in den Einstellungen: Wann zuletzt ausgeglichen
   * wurde, ist eine Tatsache dieses Depots. Bei mehreren Depots wäre ein
   * gemeinsames Datum schlicht falsch.
   */
  lastRebalancedAt?: string | null
}

export interface Bands {
  lowerPercent: number
  upperPercent: number
}

/**
 * Was einen Ausgleich auslöst.
 *
 * - `bands`    — laufend, sobald ein Anteil sein Band verlässt.
 * - `calendar` — nur zum Termin, dann aber alles, was abweicht.
 * - `both`     — Bänder laufend, der Termin nimmt zusätzlich die kleineren
 *                Abweichungen mit.
 *
 * Reines Kalender-Rebalancing ist die schwächere Variante: Ein Einbruch im
 * März wartet bis Dezember. `both` ist deshalb die empfohlene Kombination.
 */
export type RebalancingTrigger = 'bands' | 'calendar' | 'both'

export interface RebalancingSchedule {
  trigger: RebalancingTrigger
  /** Abstand zwischen zwei Terminen in Monaten; 12 = jährlich. */
  intervalMonths: number
}

/**
 * Verweis auf eine externe Seite zu einem Papier.
 *
 * Konfigurierbar, weil solche Quellen weder allgemeingültig noch stabil sind:
 * der Meldefonds-Nachweis der ÖKB gilt nur für Österreich, und Anbieter
 * ändern ihre Adressen. Statt das im Code festzuschreiben, pflegt der Nutzer
 * seine eigenen Verweise.
 *
 * Im `urlTemplate` werden `{isin}` und `{symbol}` ersetzt.
 */
export interface ExternalLink {
  id: string
  label: string
  urlTemplate: string
  /** Für welche Gattungen der Verweis gilt — leer heißt „für alle". */
  appliesTo: InstrumentKind[]
  /** Depotgruppen; leer oder fehlend heißt „für alle“. */
  appliesToGroups?: AssetGroup[]
  enabled: boolean
}

/**
 * Ein Betrag, der wahlweise absolut oder als Anteil am Depot gilt.
 *
 * Beide Lesarten sind berechtigt und hängen davon ab, was jemand meint: Ein
 * Notgroschen von „drei Monatsausgaben" wächst nicht mit dem Depot, ein
 * Liquiditätsanteil schon. Dieselbe Wahl stellt sich beim
 * Mindest-Handelsvolumen — deshalb eine gemeinsame Form statt zweier
 * gleichaussehender Typen.
 */
export interface AmountSetting {
  /** `percent` = Anteil am Gesamtvermögen, `absolute` = fester Betrag in der Depotwährung. */
  mode: 'percent' | 'absolute'
  value: number
}

export interface Settings {
  activePortfolioId: string
  totalRounding: number
  bands: Bands
  securityBuffer: AmountSetting
  /**
   * Betrag, unter dem sich ein Trade nicht lohnt.
   *
   * Relative Bänder machen kleine Positionen empfindlich — genau das ist ihr
   * Zweck. In Euro gerechnet heißt es aber, dass ein Ziel von 2 % bei einem
   * Band von 6 % schon bei 120 € ein Signal gibt; dafür lohnt keine Order.
   * Wer diese Grenze setzt, bekommt für solche Fälle kein Signal mehr — die
   * Abweichung bleibt sichtbar, der Handlungsbedarf entfällt.
   *
   * `0` schaltet die Prüfung ab.
   */
  minTradeSize: AmountSetting
  /** Auslöser und Terminabstand des Ausgleichs. */
  rebalancing: RebalancingSchedule
  refresh: { autoOnLoad: boolean; staleAfterMinutes: number }
  links: ExternalLink[]
  /** Vergleichslinie im Gesamtwert-Diagramm; `null` heißt: keine (T-143). */
  referenceIndex: InstrumentRef | null
  /** Lebensdaten für die Entnahmeplanung (T-177); je Konto, nicht je Depot. */
  life: LifeData
  /** Annahmen der Entnahmeseite (T-177). */
  withdrawal: WithdrawalSettings
  ui: {
    /**
     * Sekunden, nach denen sich eine Meldung von selbst ausblendet.
     *
     * `0` heißt: stehen lassen, bis die Ursache behoben ist oder der Nutzer
     * wegklickt. Unabhängig davon verschwindet jede Meldung sofort, sobald ihr
     * Grund entfällt — der Zähler beendet nur das Warten darauf.
     */
    notificationSeconds: number
    /**
     * Zeitraum der Verlaufslinie in der Tabelle.
     *
     * `day` ist ein Sonderfall: Zwischen zwei Schlusskursen gibt es keinen
     * Verlauf, wohl aber eine Veränderung — Gewinn oder Verlust vom letzten
     * Handelstag auf heute.
     */
    historyPeriod: HistoryPeriod
    /**
     * Eigene Texte im Statusbadge statt des Punkts (T-161).
     *
     * Leer heißt: Punkt behalten. Gelesen über `readStatusLabels`.
     */
    statusLabels: StatusLabels
  }
}

/**
 * Lebensdaten: bis zu welchem Alter eine Entnahme reichen soll.
 *
 * Das Geburtsdatum ist eine personenbezogene Angabe; es liegt wie alle
 * Einstellungen in der Konto-API (siehe Sicherheitsprofil).
 */
export interface LifeData {
  /** ISO-Datum `YYYY-MM-DD`; `null` heißt: noch nicht erfasst. */
  birthDate: string | null
  /**
   * Lebenserwartung im 90. Perzentil, als Alter in Jahren.
   *
   * Das Alter, das nur jede zehnte Person erreicht — wer damit plant, rechnet
   * lieber zu lang als zu kurz.
   */
  lifeExpectancy: number | null
}

/** Entnahmestrategien der Simulation. */
export type WithdrawalStrategyKey = 'fixed' | 'dynamic'

/** Was die Entnahmeseite zeigt: eine Strategie oder beide im Vergleich. */
export type WithdrawalSelection = WithdrawalStrategyKey | 'compare'

/**
 * Wann ein Durchlauf der Simulation gelungen ist (T-217): Das Geld reicht bis
 * zum Endalter, oder das Depot behält dabei auch seine Kaufkraft.
 */
export type WithdrawalGoal = 'deplete' | 'preserve'

/** Rechenregeln beider Strategien. */
export interface WithdrawalRules {
  /** Entnahmequote der x%-Strategie in Prozent des Basisbetrags. */
  ratePercent: number
  /** Betrag jährlich um die Inflation erhöhen? */
  inflationAdjusted: boolean
  /** Angenommene Inflation je Jahr in Prozent; gilt für beide Strategien. */
  inflationPercent: number
  /** Dynamic Spending: Quote in Prozent des Depotwerts zu Jahresbeginn. */
  dynamicRatePercent: number
  /** Dynamic Spending: höchster Anstieg gegenüber dem inflationsangepassten Vorjahr in Prozent. */
  ceilingPercent: number
  /** Dynamic Spending: höchster Rückgang gegenüber dem inflationsangepassten Vorjahr, positiv. */
  floorPercent: number
}

/**
 * Woher ein Depotwert im Plan stammt, wenn ihn niemand eingetippt hat:
 * aufgezeichneter Januarwert, übernommene Schätzung aus damaligen Kursen und
 * heutigem Bestand oder der Depotwert beim Anlegen des Plans.
 */
export type PlanValueSource = 'recorded' | 'estimated' | 'created'

/** Was in einem Jahr des Entnahmeplans tatsächlich war; `null` heißt: nicht eingetragen. */
export interface WithdrawalPlanEntry {
  year: number
  /** Depotwert vor der Entnahme. */
  value: number | null
  /** Herkunft des Depotwerts; `null` bei eigener Angabe. */
  source: PlanValueSource | null
  withdrawn: number | null
  /** Inflation vom Vorjahr auf dieses Jahr in Prozent; `null` heißt: Annahme des Plans. */
  inflationPercent: number | null
}

/**
 * Entnahmeplan (T-188): die laufende, tatsächliche Entnahme.
 *
 * Der Plan hält seine eigenen Regeln. Teilte er sie mit „Simulation“,
 * änderte jedes Ausprobieren den Betrag, nach dem jemand wirklich entnimmt.
 */
export interface WithdrawalPlan {
  /** Depot, mit dem der Plan angelegt wurde; nur dessen Januarwerte gehören hinein. */
  portfolioId: string | null
  /** Der Depotwert dieses Jahres ist der Startbetrag; darauf beziehen sich die Quoten. */
  startYear: number
  rules: WithdrawalRules
  years: WithdrawalPlanEntry[]
}

/** Annahmen der Entnahme-Simulation samt Entnahmeplan. */
export interface WithdrawalSettings extends WithdrawalRules {
  /** Papier, aus dessen Kurshistorie die Renditen stammen, solange StockInfo keinen Index führt. */
  basis: InstrumentRef | null
  /** Gewählter Index; `null` heißt: der vorgeschlagene (T-189). */
  indexBasis: InstrumentRef | null
  /** Dividendenzuschlag auf Indexrenditen in Prozent; `null` heißt: Vorschlag je Index. */
  dividendPercent: number | null
  /** Kürzel des Index, für den der eigene Zuschlag eingetragen wurde (T-218). */
  dividendIndex: string | null
  /** Renditen einer Basis in fremder Währung in die Depotwährung umrechnen (T-209). */
  convertBasis: boolean
  /** Prognose mit den Schwankungen des eigenen Depots statt denen des Index (T-223). */
  matchVolatility: boolean
  /** Überschriebener Basisbetrag; `null` heißt: aktueller Depotwert. */
  baseAmount: number | null
  /** Strategie, nach der wirklich entnommen wird; `null` heißt: keine festgelegt (T-193). */
  preferredStrategy: WithdrawalStrategyKey | null
  /** Eigene Webadresse mit Infos zur Strategie; `null` heißt: kein Link (T-195). */
  infoLinks: Record<WithdrawalStrategyKey, string | null>
  /** Gezeigte Strategie oder der Vergleich beider. */
  strategy: WithdrawalSelection
  /** Ziel, an dem die Durchläufe gemessen werden. */
  goal: WithdrawalGoal
  /** Anteil der Durchläufe in Prozent, der das Ziel mit der möglichen Quote erreicht (T-219). */
  certaintyPercent: number
  /** Durchgespieltes Endalter; `null` heißt: Lebenserwartung aus den Einstellungen. */
  endAge: number | null
  /** Laufender Entnahmeplan; `null`, solange keiner angelegt ist. */
  plan: WithdrawalPlan | null
}

/** Handlungsrichtung eines Status-Badges: ↓ kaufen, ↑ verkaufen, ✓ und → halten. */
export type StatusDirection = 'buy' | 'sell' | 'hold'

/** Ein Text je Handlungsrichtung; leer heißt „Punkt behalten“. */
export type StatusLabels = Record<StatusDirection, string>

/**
 * Ein gewähltes Papier aus StockInfo, das nicht im Depot liegen muss.
 *
 * Verwendet für den Referenzindex des Gesamtwert-Diagramms (T-143) und die
 * Renditebasis der Entnahme-Simulation (T-177). Abgerufen wird es wie eine
 * Position: über die ISIN, wenn eine bekannt ist, sonst über das vollständige
 * Symbol.
 */
export interface InstrumentRef {
  isin: string | null
  symbol: string
  name: string
  /** Kurswährung laut StockInfo, etwa `EUR` oder `USD`. */
  currency: string
}

/** Zeitraum der Verlaufslinie in der Positionstabelle. */
export type HistoryPeriod = 'day' | 'week' | 'month'

/** Vollständige StockInfo-Identität; ein Symbol allein ist nicht eindeutig. */
export type InstrumentIdentity =
  | { kind: 'listed'; ticker: string; mic: string; isin?: string | null }
  | { kind: 'pair'; base: string; quote_currency: string }
  | { kind: 'isin_only'; isin: string }
  /** Vergleichswert wie der MSCI World, kein handelbares Papier (`isIndex`). */
  | { kind: 'index'; index_symbol: string }

export interface QuoteCacheEntry {
  /** null/fehlend: noch nicht geladen; leere Map: geladen, keine Zusatzwerte. */
  details?: Record<string, DetailValue> | null
  identity: InstrumentIdentity
  isin: string | null
  symbol: string
  price: number
  currency: string
  /** Aktuelle offene Typkennung laut StockInfo. */
  type: string | null
  volatility: number | null
  name: string | null
  ter: number | null
  accumulating: boolean | null
  fetchedAt: string
  cached: boolean
  stale: boolean
}

export type QuoteMap = Map<string, QuoteCacheEntry>
