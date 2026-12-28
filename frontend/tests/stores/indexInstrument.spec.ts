/**
 * Ein Index aus StockInfo ist ein Vergleichswert, kein Papier (T-191).
 *
 * Er wird gelesen, kommt aber weder in die Auswahl noch über einen Kursabruf in
 * den Bestand. Erkannt wird er an StockInfos Kennzeichnung, nicht am Namen.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/data/repository', () => import('../helpers/localRepositories'))
import { createPinia, setActivePinia } from 'pinia'
import { deleteDB } from 'idb'
import { StockInfoClient } from '@/api/stockinfo/client'
import { describeFailure } from '@/api/stockinfo/errors'
import { closeDb, DB_NAME } from '@/db/schema'
import { i18n, type AppLocale } from '@/i18n'
import { useInstrumentsStore } from '@/stores/instruments'
import { useQuotesStore } from '@/stores/quotes'
import type { Position } from '@/types/portfolio'
import quoteFixture from '../fixtures/stockinfo/quote-200.json'
import catalogFixture from '../fixtures/stockinfo/instruments-200.json'

const papers = catalogFixture.response.body
const index = {
  identity: { kind: 'index', index_symbol: '^990100-USD-STRD' },
  symbol: '^990100-USD-STRD',
  name: 'MSCI World',
  type: 'index',
}
const indexListing = { ...papers[0]!, ...index, listing_id: 'index-listing' }
const indexQuote = { ...quoteFixture.response.body, ...index }

const position: Position = {
  id: 'index-position',
  isin: null,
  symbol: index.symbol,
  displayName: index.name,
  group: 'stocks',
  kind: null,
  units: 1,
  targetPercent: 10,
  enabled: true,
}

function clientFor(body: unknown): StockInfoClient {
  return new StockInfoClient(
    'https://contract.test',
    async () => new Response(JSON.stringify(body)),
  )
}

const initialLocale = i18n.global.locale.value
beforeEach(async () => {
  setActivePinia(createPinia())
  await closeDb()
  await deleteDB(DB_NAME)
})
afterEach(async () => {
  i18n.global.locale.value = initialLocale
  await closeDb()
})

describe('Papierliste mit Index', () => {
  it('lädt vollständig und bietet den Index nicht zur Auswahl an', async () => {
    const store = useInstrumentsStore()
    await store.load(clientFor([indexListing, ...papers]))

    expect(store.error).toBeNull()
    expect(store.instruments).toHaveLength(papers.length + 1)
    expect(store.instruments[0]).toMatchObject({ identity: index.identity, isin: null })
    expect(store.allowedInstruments).toHaveLength(papers.length)
    expect(store.allowedInstruments.map((entry) => entry.symbol)).not.toContain(index.symbol)
  })

  it('übergeht nur den Eintrag mit einer künftig unbekannten Identitätsform', async () => {
    const store = useInstrumentsStore()
    const future = { ...papers[0]!, listing_id: 'future', identity: { kind: 'basket', id: 7 } }
    await store.load(clientFor([future, ...papers]))

    expect(store.error).toBeNull()
    expect(store.instruments.map((entry) => entry.listing_id)).toEqual(
      papers.map((entry) => entry.listing_id),
    )
  })
})

describe('Kursabruf für eine Position', () => {
  it.each<[AppLocale, string]>([
    ['de', '„MSCI World“ ist ein Index und gehört nicht in den Bestand.'],
    ['en', '“MSCI World” is an index and cannot be held in a portfolio.'],
  ])('weist einen Index auf %s vor der Aufnahme ab', async (locale, expected) => {
    i18n.global.locale.value = locale
    const store = useQuotesStore()
    const refusal = await store.loadOne(clientFor(indexQuote), position).catch(describeFailure)

    expect(refusal).toBe(expected)
    expect(store.quotes.size).toBe(0)
  })

  it('gibt einer schon vorhandenen Index-Position keinen Kurs und nennt den Grund', async () => {
    i18n.global.locale.value = 'de'
    const store = useQuotesStore()
    await store.loadQuotes(clientFor(indexQuote), [position], { force: true })

    expect(store.quotes.size).toBe(0)
    expect(store.failures[0]?.reason).toContain('ist ein Index')
  })
})
