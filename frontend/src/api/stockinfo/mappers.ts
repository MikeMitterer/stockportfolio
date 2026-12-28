/**
 * Übersetzt API-Antworten (snake_case) in Domain-Typen (camelCase).
 *
 * Diese Datei ist die Grenze zwischen API und Domain: alles, was nach
 * `src/domain/` und `src/components/` fließt, geht durch hier durch.
 */

import type {
  DetailValueResponse,
  FieldsResponse,
  FxHistoryResponse,
  FxResponse,
  InstrumentTypesResponse,
  InstrumentSummary,
  QuoteResponse,
} from './types'
import type { DetailValue, FieldCatalog } from '@/types/details'
import type { InstrumentTypeCatalog } from '@/types/instrumentTypes'
import type { FxHistory, FxRate } from '@/types/fx'
import type { QuoteCacheEntry } from '@/types/portfolio'
import { requireCurrency } from './normalizers'

/** Mappt eine Kurs-Antwort auf den Domain-Cache-Eintrag. */
export function toQuoteCacheEntry(response: QuoteResponse): QuoteCacheEntry {
  return {
    details: mapDetails(response.details),
    identity: response.identity,
    isin: response.isin,
    symbol: response.symbol,
    price: response.price,
    currency: requireCurrency(response.currency, 'currency', 'quote'),
    type: response.type,
    volatility: response.volatility,
    name: response.name,
    ter: response.ter,
    accumulating: response.accumulating,
    fetchedAt: response.fetched_at,
    cached: response.cached,
    stale: response.stale,
  }
}

/**
 * Mappt einen Instruments-Katalog-Eintrag auf einen Cache-Eintrag.
 * Instrumente ohne `latest_price` liefern `null` — sie haben noch keinen Kurs.
 */
export function instrumentToQuoteCacheEntry(instrument: InstrumentSummary): QuoteCacheEntry | null {
  if (instrument.latest_price === null) return null
  const currency = requireCurrency(instrument.latest_currency, 'latest_currency', 'instruments')
  if (!instrument.latest_fetched_at) return null

  return {
    details: mapDetails(instrument.details),
    identity: instrument.identity,
    isin: instrument.isin,
    symbol: instrument.symbol,
    price: instrument.latest_price,
    currency,
    type: instrument.type,
    volatility: instrument.volatility,
    name: instrument.name,
    ter: instrument.ter,
    accumulating: instrument.accumulating,
    fetchedAt: instrument.latest_fetched_at,
    cached: true,
    stale: false,
  }
}

/** Cache-Key-Konvention der API-Ebene: ISIN bevorzugt, Symbol als Fallback. */
export function cacheKeyOf(entry: Pick<QuoteCacheEntry, 'isin' | 'symbol'>): string {
  return entry.isin ?? entry.symbol
}

function mapDetails(
  input: Record<string, DetailValueResponse> | null | undefined,
): Record<string, DetailValue> | null {
  if (input == null) return null
  return Object.fromEntries(
    Object.entries(input).map(([key, entry]) => [
      key,
      {
        value: entry.value,
        unit: entry.unit,
        currency: entry.currency,
        origin: entry.origin,
        source: entry.source,
        asOf: entry.as_of,
        shadowed: entry.shadowed,
        manualValue: entry.manual_value,
        manualCurrency: entry.manual_currency,
      },
    ]),
  )
}

export function toFieldCatalog(response: FieldsResponse): FieldCatalog {
  return {
    generationId: response.generation_id,
    coreVersion: response.core_version,
    detailsVersion: response.details_version,
    definitions: response.details.map((entry) => ({
      name: entry.name,
      kind: entry.kind,
      unit: entry.unit,
      labelEn: entry.label_en,
      labelDe: entry.label_de,
      overridable: entry.overridable,
      sources: entry.sources,
      minimum: entry.minimum,
      maximum: entry.maximum,
      currencyRequired: entry.currency_required,
      scopes: entry.scopes.map((scope) => ({
        source: scope.source,
        instrumentTypes: scope.instrument_types,
        identityKinds: scope.identity_kinds,
      })),
    })),
  }
}

export function toFxRate(response: FxResponse): FxRate {
  return {
    base: response.base,
    quote: response.quote,
    rate: response.rate,
    quoteTime: response.quote_time,
    fetchedAt: response.fetched_at,
    cached: response.cached,
    stale: response.stale,
    source: response.source,
  }
}

export function toFxHistory(response: FxHistoryResponse): FxHistory {
  return {
    base: response.base,
    quote: response.quote,
    points: response.points,
    segments: response.segments.map((segment) => ({
      firstDate: segment.first_date,
      lastDate: segment.last_date,
      substituteCurrency: segment.substitute_currency,
    })),
  }
}

export function toInstrumentTypeCatalog(response: InstrumentTypesResponse): InstrumentTypeCatalog {
  return {
    types: response.instrument_types,
    complete: response.complete,
    sources: response.sources.map((source) => ({
      name: source.name,
      role: source.role,
      types: source.instrument_types,
      status: source.status,
    })),
  }
}
