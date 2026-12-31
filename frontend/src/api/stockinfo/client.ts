/**
 * HTTP-Client für die StockInfo-API.
 *
 * Einzige Stelle im Projekt, die StockInfo-Pfade kennt. Seit T-82 laufen alle
 * Abfragen über den eigenen Server (`/api/stockinfo`); der Browser spricht
 * StockInfo nicht mehr direkt an. Welche Adresse der Server dafür nutzt,
 * liefert `target()` — nur für die Anzeige.
 */

import { ApiError } from './errors'
import {
  normalizeFields,
  normalizeFx,
  normalizeFxHistory,
  normalizeInstruments,
  normalizeInstrumentTypes,
  normalizeQuote,
} from './normalizers'
import { i18n, translate } from '@/i18n'
import type {
  DailyPoint,
  FieldsResponse,
  FxHistoryResponse,
  FxInterval,
  FxResponse,
  HealthResponse,
  InstrumentSummary,
  InstrumentTypesResponse,
  Period,
  QuoteResponse,
} from './types'

/** Injizierbare fetch-Implementierung — erlaubt Mocking in Tests. */
export type FetchFn = typeof globalThis.fetch

/** Weiterleitung des eigenen Servers zu StockInfo. */
export const STOCKINFO_PROXY_PATH = '/api/stockinfo'

/** Nennt die vom Server genutzte StockInfo-Adresse. */
const STOCKINFO_TARGET_PATH = '/api/stockinfo-target'

/**
 * Kopfzeilen jeder Abfrage. Ohne `X-StockInfo-Client` lehnt der eigene Server
 * ab: Der Header unterscheidet die Oberfläche von einem fremden Link (T-235).
 */
const REQUEST_HEADERS = { Accept: 'application/json', 'X-StockInfo-Client': 'StockPortfolio' }

/** Vom Server gemeldete StockInfo-Adressen, nur für die Anzeige. */
export interface StockInfoTarget {
  url: string | null
  dashboardUrl: string | null
}

export class StockInfoClient {
  private readonly baseUrl: string
  private readonly fetchFn: FetchFn

  /**
   * @param baseUrl Basis-URL ohne trailing slash; Standard ist die Weiterleitung
   *   des eigenen Servers. Tests geben eine eigene Adresse an.
   * @param fetchFn Optionale fetch-Implementierung (Default: globales `fetch`).
   */
  constructor(
    baseUrl: string = STOCKINFO_PROXY_PATH,
    fetchFn: FetchFn = globalThis.fetch.bind(globalThis),
  ) {
    this.baseUrl = baseUrl.replace(/\/+$/, '')
    this.fetchFn = fetchFn
  }

  /** Basis der Anfragen; Stores nutzen sie als Schlüssel ihres Caches. */
  get url(): string {
    return this.baseUrl
  }

  /**
   * StockInfo-Adressen, die der Server nutzt: API aus `STOCKINFO_API_URL`,
   * Dashboard aus `STOCKINFO_DASHBOARD_URL` (T-166).
   *
   * @returns Je Adresse `null`, wenn der Server keine kennt.
   */
  async target(): Promise<StockInfoTarget> {
    const body = await this.request<{ url?: unknown; dashboardUrl?: unknown }>(
      STOCKINFO_TARGET_PATH,
      'GET',
      false,
    )
    const address = (value: unknown) => (typeof value === 'string' && value ? value : null)
    return { url: address(body.url), dashboardUrl: address(body.dashboardUrl) }
  }

  /** Katalog aller bekannten Instrumente. */
  async getInstruments(): Promise<InstrumentSummary[]> {
    return normalizeInstruments(
      await this.request<unknown>('/instruments'),
      `${this.baseUrl}/instruments`,
    )
  }

  /** Felddefinitionen werden unabhängig von den Kursen geladen. */
  async getFields(): Promise<FieldsResponse> {
    return normalizeFields(await this.request<unknown>('/fields'), `${this.baseUrl}/fields`)
  }

  /** Verfügbare Plugin-Typen, unabhängig von bereits aufgenommenen Assets. */
  async getInstrumentTypes(): Promise<InstrumentTypesResponse> {
    return normalizeInstrumentTypes(
      await this.request<unknown>('/instrument-types'),
      `${this.baseUrl}/instrument-types`,
    )
  }

  /** Eine Einheit Ausgangswährung entspricht rate Einheiten Zielwährung. */
  async getFx(base: string, quote: string): Promise<FxResponse> {
    const path = `/fx?base=${encodeURIComponent(base)}&quote=${encodeURIComponent(quote)}`
    return normalizeFx(await this.request<unknown>(path), base, quote, `${this.baseUrl}${path}`)
  }

  /** Frühere Wechselkurse, so weit StockInfo zurückreicht: alle Tage oder der letzte je Monat. */
  async getFxHistory(
    base: string,
    quote: string,
    interval: FxInterval = 'month',
  ): Promise<FxHistoryResponse> {
    const pair = `base=${encodeURIComponent(base)}&quote=${encodeURIComponent(quote)}`
    const path = `/fx/history?${pair}&interval=${interval}`
    const body = await this.request<unknown>(path)
    return normalizeFxHistory(body, base, quote, interval, `${this.baseUrl}${path}`)
  }

  /** Kurs zu einer ISIN (bevorzugt Xetra/EUR). */
  async getQuoteByIsin(isin: string): Promise<QuoteResponse> {
    return this.requestQuote(`/quote/${encodeURIComponent(isin)}`)
  }

  /** Kurs zu einem vollständigen Yahoo-Symbol inkl. Suffix, z.B. `VGWL.DE`. */
  async getQuoteBySymbol(symbol: string): Promise<QuoteResponse> {
    return this.requestQuote(`/quote?symbol=${encodeURIComponent(symbol)}`)
  }

  /** Tages-Schlusskurse (EOD) zu einer ISIN. */
  async getDailyHistory(isin: string, period: Period = '3m'): Promise<DailyPoint[]> {
    return this.request<DailyPoint[]>(`/quote/${encodeURIComponent(isin)}/daily?period=${period}`)
  }

  /**
   * Tagesschlusskurse zu einem Symbol.
   *
   * Nötig für Positionen ohne ISIN — Cash hat keine, und selbst gepflegte
   * Papiere manchmal auch nicht.
   */
  async getDailyHistoryBySymbol(symbol: string, period: Period = '3m'): Promise<DailyPoint[]> {
    return this.request<DailyPoint[]>(
      `/quote/by-symbol/${encodeURIComponent(symbol)}/daily?period=${period}`,
    )
  }

  /** Erzwingt serverseitiges Neuladen eines Papiers. */
  async refreshByIsin(isin: string): Promise<QuoteResponse> {
    return this.requestQuote(`/refresh/${encodeURIComponent(isin)}`, 'POST')
  }

  /**
   * Dasselbe für Papiere ohne ISIN.
   *
   * Ohne diesen Weg fiel ein solches Papier still auf `getQuoteBySymbol`
   * zurück — der Dienst hätte dann seine TTL angewandt, und ein Knopf namens
   * „neu laden" hätte den zwischengespeicherten Kurs geliefert.
   */
  async refreshBySymbol(symbol: string): Promise<QuoteResponse> {
    return this.requestQuote(`/refresh/by-symbol/${encodeURIComponent(symbol)}`, 'POST')
  }

  /** Health-Check der API. */
  async health(): Promise<HealthResponse> {
    return this.request<HealthResponse>('/health')
  }

  /** Alle Kurswege durchlaufen dieselbe Prüfung, bevor ein Store sie erhält. */
  private async requestQuote(path: string, method: 'GET' | 'POST' = 'GET'): Promise<QuoteResponse> {
    return normalizeQuote(await this.request<unknown>(path, method), `${this.baseUrl}${path}`)
  }

  /**
   * Führt eine Anfrage aus und wirft `ApiError` bei jedem Fehlerfall.
   *
   * @param path   Pfad inkl. führendem Slash und Query-String.
   * @param method HTTP-Methode (Default `GET`).
   * @param relative Pfad an die Basis anhängen (Standard) oder unverändert nutzen.
   * @returns Deserialisierter Response-Body.
   * @throws {ApiError} Bei Netzwerkfehler (`status: 0`) oder HTTP-Status >= 400.
   */
  private async request<T>(
    path: string,
    method: 'GET' | 'POST' = 'GET',
    relative = true,
  ): Promise<T> {
    const url = relative ? `${this.baseUrl}${path}` : path

    let response: Response
    try {
      response = await this.fetchFn(url, {
        method,
        // Der eigene Server verlangt bei POST JSON und prüft die Herkunft.
        headers:
          method === 'POST'
            ? { ...REQUEST_HEADERS, 'Content-Type': 'application/json' }
            : REQUEST_HEADERS,
      })
    } catch (cause) {
      const detail = cause instanceof Error ? cause.message : translate('errors.network')
      throw new ApiError(0, detail, url)
    }

    if (!response.ok) {
      throw new ApiError(response.status, await readErrorDetail(response), url)
    }

    return (await response.json()) as T
  }
}

/** Form einer StockInfo-Kennung: Kleinbuchstaben und Ziffern, mindestens ein Unterstrich. */
const STOCKINFO_CODE = /^[a-z][a-z0-9]*(_[a-z0-9]+)+$/

/** Katalogschlüssel des Satzes zu einer StockInfo-Kennung. */
function reasonKey(code: string): string {
  return `errors.reason.${code}`
}

/** Meldet, ob StockPortfolio für die Kennung einen eigenen Satz hat. */
function isKnownStockInfoCode(code: string): boolean {
  return /^[a-z_]+$/.test(code) && code !== 'unknown' && i18n.global.te(reasonKey(code), 'en')
}

/**
 * Bildet aus StockInfos `{code, params}` einen übersetzten Satz. Nur Werte aus
 * Text oder Zahl gehen in die Platzhalter ein. `identity_conflict` trägt je
 * Identitätsform andere Werte; der Satz nennt deshalb die vorhandenen als eine
 * Angabe. Eine unbekannte Kennung ergibt den allgemeinen Satz mit der Kennung.
 */
function describeStockInfoCode(code: string, params: unknown): string {
  if (!isKnownStockInfoCode(code)) return translate('errors.reason.unknown', { code })
  const values: Record<string, string> = {}
  if (params && typeof params === 'object') {
    for (const [name, value] of Object.entries(params)) {
      if (typeof value === 'string' || typeof value === 'number') values[name] = String(value)
    }
  }
  if (code === 'identity_conflict') {
    const listing = [values.ticker, values.mic].filter(Boolean).join('/')
    values.identity = [listing, values.isin].filter(Boolean).join(', ') || values.kind || code
  }
  return translate(reasonKey(code), values)
}

/**
 * Bildet die Meldung zu einer Fehlerantwort: Fehler der eigenen Weiterleitung
 * (`stockinfo_*`), StockInfos Kennungen (`code` oder Kennung als `detail`) als
 * übersetzter Satz, ein `detail`-Satz im alten Format unverändert.
 * Fällt auf den HTTP-Statustext zurück, wenn der Body nichts davon trägt.
 */
async function readErrorDetail(response: Response): Promise<string> {
  try {
    const message = errorBodyMessage(await response.json())
    if (message !== null) return message
  } catch {
    // Body war kein JSON — Statustext genügt.
  }
  return response.statusText || translate('notify.unknownError')
}

/** Meldung aus einem Fehler-Body, oder `null`, wenn er keine trägt. */
function errorBodyMessage(body: unknown): string | null {
  if (!body || typeof body !== 'object') return null
  const fields = body as Record<string, unknown>
  // Fehler der Weiterleitung selbst: StockInfo nicht erreichbar, zu langsam
  // oder nicht konfiguriert. Die übrigen Antworten stammen von StockInfo.
  if (typeof fields.error === 'string' && fields.error.startsWith('stockinfo_')) {
    return translate(`errors.stockinfo.${fields.error}`)
  }
  if (typeof fields.code === 'string') return describeStockInfoCode(fields.code, fields.params)
  return detailMessage(fields.detail)
}

/** Meldung aus `detail`; Objekte und Listen nie als JSON zeigen. */
function detailMessage(detail: unknown): string | null {
  if (typeof detail !== 'string') return null
  // Das 503 einer Migration oder eines Starts trägt die Kennung als `detail`. Auch eine
  // unbekannte Kennung in dieser Form (Kleinbuchstaben mit Unterstrich, etwa
  // maintenance_running) geht über den allgemeinen Satz, nie roh in die Oberfläche.
  if (STOCKINFO_CODE.test(detail)) return describeStockInfoCode(detail, undefined)
  // Ein Satz im alten Format bleibt lesbar.
  return detail
}

/** Injection-Key für den Client (Vue provide/inject). */
export const STOCK_INFO_CLIENT = Symbol('stockInfoClient')
