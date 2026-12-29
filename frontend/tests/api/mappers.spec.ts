/**
 * Unit-Tests für src/api/stockinfo/mappers.ts — die Grenze zwischen API und Domain.
 */

import { describe, expect, it } from 'vitest'
import { cacheKeyOf, toQuoteCacheEntry } from '@/api/stockinfo/mappers'
import type { QuoteResponse } from '@/api/stockinfo/types'

/** Vollständige Antwort wie die API sie für einen ETF liefert. */
function fullQuote(overrides: Partial<QuoteResponse> = {}): QuoteResponse {
  return {
    identity: { kind: 'isin_only', isin: 'IE00B3RBWM25' },
    isin: 'IE00B3RBWM25',
    symbol: 'VGWL.DE',
    exchange: 'Xetra',
    name: 'Vanguard FTSE All-World UCITS ETF',
    type: 'etf',
    currency: 'EUR',
    price: 162.92,
    quote_time: '2026-08-07T10:35:10+00:00',
    volume: 23597,
    ter: 0.14,
    provider: 'Vanguard',
    replication: 'Physical(Optimized sampling)',
    fund_size: 23318,
    volatility: 10.31,
    accumulating: false,
    source: 'cache',
    cached: true,
    stale: false,
    fetched_at: '2026-08-07T10:51:55.777289+00:00',
    ...overrides,
  }
}

/** Minimale Antwort — nur die laut Schema erforderlichen Felder sind gesetzt. */
function minimalQuote(): QuoteResponse {
  return {
    identity: { kind: 'listed', ticker: 'XYZ', mic: 'XETR' },
    isin: null,
    symbol: 'XYZ.DE',
    exchange: null,
    name: 'XYZ',
    type: 'stock',
    currency: 'EUR',
    price: 42,
    quote_time: '2026-08-07T10:00:00+00:00',
    volume: null,
    ter: null,
    provider: null,
    replication: null,
    fund_size: null,
    volatility: null,
    accumulating: null,
    source: null,
    cached: false,
    stale: false,
    fetched_at: '2026-08-07T10:00:00+00:00',
  }
}

describe('toQuoteCacheEntry', () => {
  it('übernimmt alle relevanten Felder einer vollständigen Antwort', () => {
    const entry = toQuoteCacheEntry(fullQuote())

    expect(entry.isin).toBe('IE00B3RBWM25')
    expect(entry.symbol).toBe('VGWL.DE')
    expect(entry.price).toBe(162.92)
    expect(entry.currency).toBe('EUR')
    expect(entry.volatility).toBe(10.31)
    expect(entry.name).toBe('Vanguard FTSE All-World UCITS ETF')
    expect(entry.ter).toBe(0.14)
    expect(entry.accumulating).toBe(false)
    expect(entry.cached).toBe(true)
    expect(entry.stale).toBe(false)
  })

  it('mappt snake_case fetched_at auf camelCase fetchedAt', () => {
    const entry = toQuoteCacheEntry(fullQuote())
    expect(entry.fetchedAt).toBe('2026-08-07T10:51:55.777289+00:00')
  })

  it('weist fehlende Kurswährung auch beim direkten Mapperaufruf ab', () => {
    const response = { ...minimalQuote(), currency: null } as unknown as QuoteResponse
    expect(() => toQuoteCacheEntry(response)).toThrow('currency')
  })

  it('behält null-Felder als null (kein Default-Wert erfunden)', () => {
    const entry = toQuoteCacheEntry(minimalQuote())
    expect(entry.isin).toBeNull()
    expect(entry.volatility).toBeNull()
    expect(entry.name).toBe('XYZ')
    expect(entry.ter).toBeNull()
    expect(entry.accumulating).toBeNull()
  })

  it('übernimmt das stale-Flag der API unverändert', () => {
    expect(toQuoteCacheEntry(fullQuote({ stale: true })).stale).toBe(true)
  })
})

describe('cacheKeyOf', () => {
  it('nimmt ISIN wenn vorhanden', () => {
    expect(cacheKeyOf({ isin: 'IE00B3RBWM25', symbol: 'VGWL.DE' })).toBe('IE00B3RBWM25')
  })

  it('fällt auf Symbol zurück', () => {
    expect(cacheKeyOf({ isin: null, symbol: 'VGWL.DE' })).toBe('VGWL.DE')
  })
})
