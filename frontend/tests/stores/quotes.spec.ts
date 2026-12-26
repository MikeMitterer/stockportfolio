/**
 * Unit-Tests für den Quotes-Store.
 * API-Client gemockt, IndexedDB über `fake-indexeddb`.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { deleteDB } from 'idb'
import { useQuotesStore } from '@/stores/quotes'
import { installFakeStorage } from '../fixtures/storage'
import { QuoteCacheRepository } from '@/db/repository'
import { closeDb, DB_NAME } from '@/db/schema'
import { ApiError } from '@/api/stockinfo/errors'
import type { StockInfoClient } from '@/api/stockinfo/client'
import type { QuoteResponse } from '@/api/stockinfo/types'
import type { Position } from '@/types/portfolio'

beforeEach(async () => {
  installFakeStorage()
  setActivePinia(createPinia())
  await closeDb()
  await deleteDB(DB_NAME)
})

afterEach(async () => {
  vi.useRealTimers()
  await closeDb()
})

function makeQuoteResponse(symbol: string, price: number, isin: string | null): QuoteResponse {
  return {
    identity: { kind: 'listed', ticker: symbol, mic: 'XETR', isin },
    isin,
    symbol,
    exchange: 'Xetra',
    name: `${symbol} Fonds`,
    type: 'etf',
    currency: 'EUR',
    price,
    quote_time: '2026-08-07T10:00:00+00:00',
    volume: null,
    ter: null,
    provider: null,
    replication: null,
    fund_size: null,
    volatility: null,
    accumulating: null,
    source: 'cache',
    cached: true,
    stale: false,
    fetched_at: '2026-08-07T10:00:00+00:00',
  }
}

function makePosition(overrides: Partial<Position> = {}): Position {
  return {
    id: 'p-1',
    isin: 'IE0000000001',
    symbol: 'AAA.DE',
    displayName: 'AAA',
    group: 'stocks',
    kind: 'etf',
    units: 10,
    targetPercent: 50,
    enabled: true,
    ...overrides,
  }
}

function mockClient(overrides: Partial<StockInfoClient> = {}): StockInfoClient {
  return {
    getQuoteByIsin: vi.fn(async (isin: string) => makeQuoteResponse('AAA.DE', 100, isin)),
    getQuoteBySymbol: vi.fn(async (symbol: string) => makeQuoteResponse(symbol, 200, null)),
    refreshByIsin: vi.fn(async (isin: string) => makeQuoteResponse('AAA.DE', 999, isin)),
    refreshBySymbol: vi.fn(async (symbol: string) => makeQuoteResponse(symbol, 888, null)),
    ...overrides,
  } as unknown as StockInfoClient
}

describe('useQuotesStore — loadQuotes', () => {
  it('lädt Kurse für alle aktiven Wertpapier-Positionen', async () => {
    const store = useQuotesStore()
    await store.loadQuotes(mockClient(), [
      makePosition({ id: 'a', isin: 'IE0000000001' }),
      makePosition({ id: 'b', isin: 'IE0000000002' }),
    ])

    expect(store.quotes.size).toBe(2)
    expect(store.quotes.get('IE0000000001')?.price).toBe(100)
  })

  it('überspringt Cash-Positionen', async () => {
    const client = mockClient()
    const store = useQuotesStore()

    await store.loadQuotes(client, [
      makePosition({ id: 'a' }),
      makePosition({ id: 'cash', isin: null, symbol: 'CASH', group: 'cash' }),
    ])

    expect(store.quotes.size).toBe(1)
    expect(client.getQuoteBySymbol).not.toHaveBeenCalled()
  })

  it('überspringt deaktivierte Positionen', async () => {
    const client = mockClient()
    const store = useQuotesStore()

    await store.loadQuotes(client, [
      makePosition({ id: 'a', isin: 'IE0000000001' }),
      makePosition({ id: 'b', isin: 'IE0000000002', enabled: false }),
    ])

    expect(store.quotes.size).toBe(1)
    expect(client.getQuoteByIsin).toHaveBeenCalledTimes(1)
  })

  it('nutzt getQuoteBySymbol für Positionen ohne ISIN', async () => {
    const client = mockClient()
    const store = useQuotesStore()

    await store.loadQuotes(client, [makePosition({ isin: null, symbol: 'NOISIN.DE' })])

    expect(client.getQuoteBySymbol).toHaveBeenCalledWith('NOISIN.DE')
    expect(store.quotes.get('NOISIN.DE')?.price).toBe(200)
  })

  it('ein fehlgeschlagener Kurs bricht die anderen nicht ab', async () => {
    const client = mockClient({
      getQuoteByIsin: vi.fn(async (isin: string) => {
        if (isin === 'BAD') throw new ApiError(404, 'Keine Auflösung für ISIN BAD', '/quote/BAD')
        return makeQuoteResponse('AAA.DE', 100, isin)
      }) as unknown as StockInfoClient['getQuoteByIsin'],
    })
    const store = useQuotesStore()

    await store.loadQuotes(client, [
      makePosition({ id: 'a', isin: 'IE0000000001' }),
      makePosition({ id: 'b', isin: 'BAD', symbol: 'BAD.DE' }),
      makePosition({ id: 'c', isin: 'IE0000000003' }),
    ])

    expect(store.quotes.size).toBe(2)
    expect(store.failures).toHaveLength(1)
    expect(store.failures[0]?.symbol).toBe('BAD.DE')
  })

  it('behält den alten Kurs und markiert ihn stale, wenn ein Refresh scheitert', async () => {
    let shouldFail = false
    const client = mockClient({
      getQuoteByIsin: vi.fn(async (isin: string) => {
        if (shouldFail) throw new ApiError(503, 'weg', '/quote')
        return makeQuoteResponse('AAA.DE', 100, isin)
      }) as unknown as StockInfoClient['getQuoteByIsin'],
    })
    const store = useQuotesStore()
    const position = makePosition()

    await store.loadQuotes(client, [position])
    expect(store.quotes.get('IE0000000001')?.stale).toBe(false)

    shouldFail = true
    await store.loadQuotes(client, [position])

    const entry = store.quotes.get('IE0000000001')
    expect(entry?.price).toBe(100)
    expect(entry?.stale).toBe(true)
    expect(store.failures).toHaveLength(1)
  })

  it('begrenzt die Parallelität auf 6 gleichzeitige Anfragen', async () => {
    let active = 0
    let peak = 0
    const client = mockClient({
      getQuoteByIsin: vi.fn(async (isin: string) => {
        active += 1
        peak = Math.max(peak, active)
        await new Promise((resolve) => setTimeout(resolve, 1))
        active -= 1
        return makeQuoteResponse('AAA.DE', 100, isin)
      }) as unknown as StockInfoClient['getQuoteByIsin'],
    })
    const store = useQuotesStore()

    const positions = Array.from({ length: 20 }, (_, index) =>
      makePosition({ id: `p-${index}`, isin: `ISIN${index}` }),
    )
    await store.loadQuotes(client, positions)

    expect(peak).toBeLessThanOrEqual(6)
    expect(client.getQuoteByIsin).toHaveBeenCalledTimes(20)
  })

  it('setzt loading während des Ladens und danach zurück', async () => {
    const store = useQuotesStore()
    expect(store.loading).toBe(false)

    const pending = store.loadQuotes(mockClient(), [makePosition()])
    expect(store.loading).toBe(true)

    await pending
    expect(store.loading).toBe(false)
  })

  it('leere Positionsliste führt zu leerem Cache ohne API-Aufruf', async () => {
    const client = mockClient()
    const store = useQuotesStore()

    await store.loadQuotes(client, [])

    expect(store.quotes.size).toBe(0)
    expect(client.getQuoteByIsin).not.toHaveBeenCalled()
  })
})

describe('useQuotesStore — Persistenz', () => {
  it('schreibt geladene Kurse nach IndexedDB', async () => {
    const store = useQuotesStore()
    await store.loadQuotes(mockClient(), [makePosition()])

    const persisted = await new QuoteCacheRepository().loadAll()

    expect(persisted.get('IE0000000001')?.price).toBe(100)
  })

  it('hydrate lädt den persistierten Cache zurück', async () => {
    const first = useQuotesStore()
    await first.loadQuotes(mockClient(), [makePosition()])

    setActivePinia(createPinia())
    const second = useQuotesStore()
    expect(second.quotes.size).toBe(0)

    await second.hydrate()

    expect(second.quotes.get('IE0000000001')?.price).toBe(100)
    expect(second.lastRefreshAt).not.toBeNull()
  })

  it('hydrate ohne gespeicherte Kurse ändert nichts', async () => {
    const store = useQuotesStore()
    await store.hydrate()

    expect(store.quotes.size).toBe(0)
    expect(store.lastRefreshAt).toBeNull()
  })
})

/**
 * Ein Klick soll etwas bewirken.
 *
 * `GET /quote/{isin}` beim Dienst respektiert eine TTL von sechs Stunden —
 * innerhalb davon kommt der Kurs aus dessen SQLite-DB. Für das automatische
 * Laden beim Seitenaufruf ist das genau richtig; wer dagegen ausdrücklich auf
 * „Aktualisieren" drückt, erwartet frische Kurse und nicht dieselbe Zahl.
 */
describe('useQuotesStore — loadQuotes mit force', () => {
  it('geht ohne force über den TTL-Weg', async () => {
    const client = mockClient()
    const store = useQuotesStore()

    await store.loadQuotes(client, [makePosition({ isin: 'IE0000000001' })])

    expect(client.getQuoteByIsin).toHaveBeenCalledWith('IE0000000001')
    expect(client.refreshByIsin).not.toHaveBeenCalled()
  })

  it('erzwingt mit force den Server-Refresh', async () => {
    const client = mockClient()
    const store = useQuotesStore()

    await store.loadQuotes(client, [makePosition({ isin: 'IE0000000001' })], { force: true })

    expect(client.refreshByIsin).toHaveBeenCalledWith('IE0000000001')
    expect(client.getQuoteByIsin).not.toHaveBeenCalled()
    expect(store.quotes.get('IE0000000001')?.price).toBe(999)
  })

  /**
   * Die stille Ausnahme, die es vorher gab: Ohne ISIN fiel der Refresh auf
   * `getQuoteBySymbol` zurück — der Knopf sagte „neu laden" und las den Cache.
   */
  it('erzwingt ihn auch für Papiere ohne ISIN', async () => {
    const client = mockClient()
    const store = useQuotesStore()

    await store.loadQuotes(client, [makePosition({ isin: null, symbol: 'AAA.DE' })], {
      force: true,
    })

    expect(client.refreshBySymbol).toHaveBeenCalledWith('AAA.DE')
    expect(client.getQuoteBySymbol).not.toHaveBeenCalled()
  })
})

/**
 * Fortschritt und Handlung sind zwei verschiedene Dinge.
 *
 * Der Balken oben zeigt jeden Kursabruf — auch den beim Seitenaufruf, den
 * niemand angestoßen hat. Der Spinner am Knopf gehört dagegen allein dem
 * Klick: Ein drehender Knopf, den keiner gedrückt hat, behauptet eine Handlung,
 * die es nicht gab.
 */
describe('useQuotesStore — Fortschritt', () => {
  it('zählt jeden fertigen Kurs mit und ist danach still', async () => {
    const store = useQuotesStore()
    const totals: number[] = []

    const client = mockClient({
      getQuoteByIsin: vi.fn(async (isin: string) => {
        totals.push(store.progressTotal)
        return makeQuoteResponse('AAA.DE', 100, isin)
      }) as unknown as StockInfoClient['getQuoteByIsin'],
    })

    await store.loadQuotes(client, [
      makePosition({ id: 'a', isin: 'IE0000000001' }),
      makePosition({ id: 'b', isin: 'IE0000000002' }),
    ])

    expect(totals).toEqual([2, 2])
    expect(store.busy).toBe(false)
    expect(store.progressTotal).toBe(0)
  })

  it('zählt auch den Einzel-Refresh mit', async () => {
    const store = useQuotesStore()
    let duringRequest = 0

    const client = mockClient({
      refreshByIsin: vi.fn(async (isin: string) => {
        duringRequest = useQuotesStore().progressTotal
        return makeQuoteResponse('AAA.DE', 999, isin)
      }) as unknown as StockInfoClient['refreshByIsin'],
    })

    await store.refreshOne(client, makePosition({ id: 'a' }))

    expect(duringRequest).toBe(1)
    expect(store.busy).toBe(false)
  })

  it('bleibt nach einem Fehlschlag nicht stehen', async () => {
    const client = mockClient({
      refreshByIsin: vi.fn(async () => {
        throw new ApiError(503, 'Upstream weg', '/refresh')
      }) as unknown as StockInfoClient['refreshByIsin'],
    })
    const store = useQuotesStore()

    await store.refreshOne(client, makePosition({ id: 'a' }))

    expect(store.busy).toBe(false)
  })

  it('meldet den Knopf-Zustand nur beim erzwungenen Abruf', async () => {
    const store = useQuotesStore()
    const observed: boolean[] = []

    const client = mockClient({
      getQuoteByIsin: vi.fn(async (isin: string) => {
        observed.push(store.forcing)
        return makeQuoteResponse('AAA.DE', 100, isin)
      }) as unknown as StockInfoClient['getQuoteByIsin'],
      refreshByIsin: vi.fn(async (isin: string) => {
        observed.push(store.forcing)
        return makeQuoteResponse('AAA.DE', 999, isin)
      }) as unknown as StockInfoClient['refreshByIsin'],
    })

    await store.loadQuotes(client, [makePosition()])
    await store.loadQuotes(client, [makePosition()], { force: true })

    expect(observed).toEqual([false, true])
    expect(store.forcing).toBe(false)
  })

  it('lässt den Knopf in Ruhe, wenn es gar nichts zu holen gibt', async () => {
    const store = useQuotesStore()

    // Nur Cash: `loadQuotes` bricht ab, bevor irgendein Abruf ergeht.
    await store.loadQuotes(mockClient(), [makePosition({ group: 'cash', isin: null })], {
      force: true,
    })
    const seen = store.forcing || store.busy

    expect(seen).toBe(false)
  })
})

/**
 * Schonfrist beim automatischen Laden.
 *
 * Ein Wechsel zwischen Dashboard und Ausgleichen baut die Ansicht neu auf und
 * löste bisher jedes Mal n HTTP-Anfragen aus — für Kurse, die zehn Sekunden
 * alt sein konnten. Der Knopf bleibt davon unberührt: Wer klickt, will neue
 * Kurse, egal wie alt die vorhandenen sind.
 */
describe('useQuotesStore — loadQuotesIfStale', () => {
  it('lädt, wenn noch gar keine Kurse da sind', async () => {
    const client = mockClient()
    const store = useQuotesStore()

    await store.loadQuotesIfStale(client, [makePosition()], 60)

    expect(client.getQuoteByIsin).toHaveBeenCalledTimes(1)
  })

  it('lädt nicht noch einmal, solange die Kurse jung sind', async () => {
    const client = mockClient()
    const store = useQuotesStore()

    await store.loadQuotes(client, [makePosition()])
    await store.loadQuotesIfStale(client, [makePosition()], 60)

    expect(client.getQuoteByIsin).toHaveBeenCalledTimes(1)
  })

  it('lädt wieder, sobald die Frist um ist', async () => {
    const client = mockClient()
    const store = useQuotesStore()

    await store.loadQuotes(client, [makePosition()])
    // Frist 0 Minuten: alles gilt sofort als alt.
    await store.loadQuotesIfStale(client, [makePosition()], 0)

    expect(client.getQuoteByIsin).toHaveBeenCalledTimes(2)
  })

  /**
   * Sonst bekäme eine gerade angelegte Position bis zum Ende der Frist keinen
   * Kurs — die Schonfrist darf nur für Vollständiges gelten.
   */
  it('lädt trotz Frist, wenn einer Position der Kurs fehlt', async () => {
    const client = mockClient()
    const store = useQuotesStore()

    await store.loadQuotes(client, [makePosition({ id: 'a', isin: 'IE0000000001' })])
    await store.loadQuotesIfStale(
      client,
      [
        makePosition({ id: 'a', isin: 'IE0000000001' }),
        makePosition({ id: 'b', isin: 'IE0000000002' }),
      ],
      60,
    )

    expect(store.quotes.has('IE0000000002')).toBe(true)
  })

  /**
   * Befund T-69 Runde 1: `hydrate()` bildete den Zeitpunkt aus dem jüngsten
   * Einzelkurs. Ein Teilabruf um 10:30 verlängerte so die Frist der übrigen,
   * um 10:00 geholten Kurse bis 11:30.
   */
  it.each([
    ['im selben Tab', false, false],
    ['nach neuem Seitenaufbau', true, false],
    ['im selben Tab bei blockiertem localStorage', false, true],
  ])(
    'hält die ursprüngliche Frist nach Teilabruf und erneutem hydrate — %s',
    async (_label, reload, blocked) => {
      if (blocked) {
        Object.defineProperty(window, 'localStorage', {
          configurable: true,
          get: () => {
            throw new DOMException('blockiert', 'SecurityError')
          },
        })
      }
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date('2026-10-01T10:00:00Z'))
      const client = mockClient({
        getQuoteByIsin: vi.fn(async (isin: string) => ({
          ...makeQuoteResponse('AAA.DE', 100, isin),
          fetched_at: new Date().toISOString(),
        })),
      } as Partial<StockInfoClient>)
      const first = makePosition({ id: 'a', isin: 'IE0000000001' })
      const added = makePosition({ id: 'b', isin: 'IE0000000002' })
      await useQuotesStore().loadQuotes(client, [first])

      vi.setSystemTime(new Date('2026-10-01T10:30:00Z'))
      await useQuotesStore().loadQuotesIfStale(client, [first, added], 60)

      vi.setSystemTime(new Date('2026-10-01T10:31:00Z'))
      if (reload) setActivePinia(createPinia())
      const store = useQuotesStore()
      await store.hydrate()
      expect(store.lastRefreshAt).toBe('2026-10-01T10:00:00.000Z')

      vi.setSystemTime(new Date('2026-10-01T11:01:00Z'))
      vi.mocked(client.getQuoteByIsin).mockClear()
      await store.loadQuotesIfStale(client, [first, added], 60)
      expect(
        vi
          .mocked(client.getQuoteByIsin)
          .mock.calls.map(([isin]) => isin)
          .sort(),
      ).toEqual(['IE0000000001', 'IE0000000002'])
    },
  )

  /** Eine dauerhaft fehlende Position löste vorher bei jedem Wechsel einen vollen Durchgang aus. */
  it('holt innerhalb der Frist nur fehlende Kurse und behält Bestand, Ausfälle und Zeitstempel', async () => {
    const client = mockClient({
      getQuoteByIsin: vi.fn(async (isin: string) => {
        if (isin === 'IE0000000003') throw new Error('kaputt')
        return makeQuoteResponse('AAA.DE', 100, isin)
      }),
    } as Partial<StockInfoClient>)
    const store = useQuotesStore()
    const first = makePosition({ id: 'a', isin: 'IE0000000001' })
    const broken = makePosition({ id: 'c', isin: 'IE0000000003' })
    await store.loadQuotes(client, [first, broken])
    const stamp = store.lastRefreshAt
    vi.mocked(client.getQuoteByIsin).mockClear()

    await store.loadQuotesIfStale(
      client,
      [first, makePosition({ id: 'b', isin: 'IE0000000002' }), broken],
      60,
    )

    expect(vi.mocked(client.getQuoteByIsin).mock.calls.map(([isin]) => isin)).toEqual([
      'IE0000000002',
      'IE0000000003',
    ])
    expect([...store.quotes.keys()].sort()).toEqual(['IE0000000001', 'IE0000000002'])
    expect(store.failures.map((failure) => failure.key)).toEqual(['IE0000000003'])
    expect(store.lastRefreshAt).toBe(stamp)
  })

  it('lässt Cash außen vor — dafür gibt es nie einen Kurs', async () => {
    const client = mockClient()
    const store = useQuotesStore()

    await store.loadQuotes(client, [makePosition({ id: 'a' })])
    await store.loadQuotesIfStale(
      client,
      [makePosition({ id: 'a' }), makePosition({ id: 'c', isin: null, group: 'cash' })],
      60,
    )

    expect(client.getQuoteByIsin).toHaveBeenCalledTimes(1)
  })
})

describe('useQuotesStore — refreshOne', () => {
  it('aktualisiert nur den Kurs der angegebenen Position', async () => {
    const client = mockClient()
    const store = useQuotesStore()
    const positionA = makePosition({ id: 'a', isin: 'IE0000000001' })

    await store.loadQuotes(client, [positionA, makePosition({ id: 'b', isin: 'IE0000000002' })])
    await store.refreshOne(client, positionA)

    expect(store.quotes.get('IE0000000001')?.price).toBe(999)
    expect(store.quotes.get('IE0000000002')?.price).toBe(100)
  })

  it('nimmt für Papiere ohne ISIN den Refresh-Weg, nicht den Cache', async () => {
    const client = mockClient()
    const store = useQuotesStore()

    await store.refreshOne(client, makePosition({ isin: null, symbol: 'AAA.DE' }))

    expect(client.refreshBySymbol).toHaveBeenCalledWith('AAA.DE')
    expect(client.getQuoteBySymbol).not.toHaveBeenCalled()
  })

  it('tut nichts bei Cash-Positionen', async () => {
    const client = mockClient()
    const store = useQuotesStore()

    await store.refreshOne(client, makePosition({ isin: null, symbol: 'CASH', group: 'cash' }))

    expect(client.refreshByIsin).not.toHaveBeenCalled()
  })

  it('vermerkt einen Fehlschlag in failures', async () => {
    const client = mockClient({
      refreshByIsin: vi.fn(async () => {
        throw new ApiError(503, 'Upstream weg', '/refresh')
      }) as unknown as StockInfoClient['refreshByIsin'],
    })
    const store = useQuotesStore()

    await store.refreshOne(client, makePosition({ symbol: 'AAA.DE' }))

    expect(store.failures).toHaveLength(1)
    // Mit Statuscode: „Upstream weg" allein sagt nicht, ob der Dienst
    // geantwortet hat oder gar nicht erst erreichbar war.
    expect(store.failures[0]?.reason).toContain('Upstream weg')
    expect(store.failures[0]?.reason).toContain('503')
  })

  it('nennt nach Sammellauf und Einzel-Refresh denselben kurzen Grund (T-184)', async () => {
    const refreshByIsin = vi.fn(async (isin: string) => {
      throw new ApiError(502, 'Dienst weg', `/refresh/${isin}`)
    }) as unknown as StockInfoClient['refreshByIsin']
    const client = mockClient({ refreshByIsin })
    const store = useQuotesStore()
    const single = makePosition({ id: 'p-2', isin: 'IE0000000002', symbol: 'BBB.DE' })

    await store.loadQuotes(client, [makePosition(), single], { force: true })
    await store.refreshOne(client, single)

    expect(store.failures.map((failure) => failure.shortReason)).toEqual([
      'Dienst weg',
      'Dienst weg',
    ])
    // An der Position selbst bleibt der ausführliche Satz.
    expect(store.failures[1]?.reason).toContain('502')
  })

  it('persistiert den aktualisierten Kurs', async () => {
    const client = mockClient()
    const store = useQuotesStore()
    const position = makePosition()

    await store.loadQuotes(client, [position])
    await store.refreshOne(client, position)

    const persisted = await new QuoteCacheRepository().loadAll()
    expect(persisted.get('IE0000000001')?.price).toBe(999)
  })

  /**
   * Der Ladezustand je Position — daran hängt der Spinner am Knopf im
   * Drilldown. Wichtig ist beides: dass er während des Abrufs steht und dass
   * er danach verschwindet, auch wenn der Abruf schiefgeht. Ein Knopf, der
   * nach einem Fehler ewig dreht, ist schlimmer als gar keine Anzeige.
   */
  it('merkt sich die Position, solange ihr Kurs geholt wird', async () => {
    const position = makePosition({ id: 'a' })
    let duringRequest: string[] = []

    const client = mockClient({
      refreshByIsin: vi.fn(async () => {
        duringRequest = [...useQuotesStore().refreshing]
        return makeQuoteResponse('AAA.DE', 999, 'IE0000000001')
      }) as unknown as StockInfoClient['refreshByIsin'],
    })
    const store = useQuotesStore()

    await store.refreshOne(client, position)

    expect(duringRequest).toEqual(['a'])
    expect([...store.refreshing]).toEqual([])
  })

  it('gibt die Position auch nach einem Fehlschlag wieder frei', async () => {
    const client = mockClient({
      refreshByIsin: vi.fn(async () => {
        throw new ApiError(503, 'Upstream weg', '/refresh')
      }) as unknown as StockInfoClient['refreshByIsin'],
    })
    const store = useQuotesStore()

    await store.refreshOne(client, makePosition({ id: 'a' }))

    expect([...store.refreshing]).toEqual([])
  })

  it('lässt Cash-Positionen gar nicht erst als ladend gelten', async () => {
    const client = mockClient()
    const store = useQuotesStore()

    await store.refreshOne(client, makePosition({ id: 'c', isin: null, group: 'cash' }))

    expect([...store.refreshing]).toEqual([])
  })
})

/**
 * Was der Code-Review vom 2026-08-19 gefunden hat.
 *
 * Alle drei Fälle haben denselben Kern: Der Store behandelt „ist fertig" und
 * „hat etwas erreicht" als dasselbe — beim Zeitstempel, beim leeren Aufruf und
 * bei zwei Läufen gleichzeitig.
 */
describe('useQuotesStore — Zustand bei Fehlschlag und Überlappung', () => {
  it('stempelt den Zeitstempel nicht, wenn kein einziger Kurs ankam', async () => {
    const client = mockClient({
      getQuoteByIsin: vi.fn(async () => {
        throw new ApiError(503, 'Dienst weg', '/quote')
      }) as unknown as StockInfoClient['getQuoteByIsin'],
    })
    const store = useQuotesStore()

    await store.loadQuotes(client, [makePosition()])

    expect(store.lastRefreshAt).toBeNull()
  })

  /**
   * Der eigentliche Schaden: Ein Totalausfall galt als frischer Abruf, und die
   * Schonfrist aus T-33 unterband danach jede Wiederholung — bei der Vorgabe
   * von 60 Minuten also eine Stunde lang.
   */
  it('lässt nach einem Totalausfall sofort wieder laden', async () => {
    let shouldFail = true
    const client = mockClient({
      getQuoteByIsin: vi.fn(async (isin: string) => {
        if (shouldFail) throw new ApiError(503, 'Dienst weg', '/quote')
        return makeQuoteResponse('AAA.DE', 100, isin)
      }) as unknown as StockInfoClient['getQuoteByIsin'],
    })
    const store = useQuotesStore()

    await store.loadQuotes(client, [makePosition()])
    shouldFail = false
    await store.loadQuotesIfStale(client, [makePosition()], 60)

    expect(store.quotes.get('IE0000000001')?.price).toBe(100)
  })

  it('stempelt weiterhin, wenn wenigstens ein Kurs ankam', async () => {
    const client = mockClient({
      getQuoteByIsin: vi.fn(async (isin: string) => {
        if (isin === 'IE0000000002') throw new ApiError(503, 'Dienst weg', '/quote')
        return makeQuoteResponse('AAA.DE', 100, isin)
      }) as unknown as StockInfoClient['getQuoteByIsin'],
    })
    const store = useQuotesStore()

    await store.loadQuotes(client, [
      makePosition({ id: 'a', isin: 'IE0000000001' }),
      makePosition({ id: 'b', isin: 'IE0000000002' }),
    ])

    expect(store.lastRefreshAt).not.toBeNull()
  })

  /**
   * Der Aktualisieren-Knopf steht in der Kopfzeile und damit auf jeder Route —
   * auch dort, wo das Depot gar nicht geladen ist. Ein Klick durfte nie den
   * gesamten Kursbestand löschen.
   */
  it('leert den Cache nicht, wenn gar keine Positionen übergeben werden', async () => {
    const client = mockClient()
    const store = useQuotesStore()

    await store.loadQuotes(client, [makePosition()])
    await store.loadQuotes(client, [], { force: true })

    expect(store.quotes.size).toBe(1)
    expect(await new QuoteCacheRepository().loadAll()).toHaveProperty('size', 1)
  })

  it('leert ihn sehr wohl, wenn das Depot nur noch Cash enthält', async () => {
    const client = mockClient()
    const store = useQuotesStore()

    await store.loadQuotes(client, [makePosition()])
    await store.loadQuotes(client, [makePosition({ id: 'c', isin: null, group: 'cash' })])

    expect(store.quotes.size).toBe(0)
  })

  /**
   * Zwei Läufe können sich überlappen: Der automatische Abruf läuft noch,
   * während der Klick einen zweiten startet. Der schnellere darf den Zustand
   * des langsameren nicht abräumen — sonst hört der Spinner auf, der Knopf
   * entsperrt sich, und der Nutzer drückt ein drittes Mal.
   */
  it('hält den Ladezustand, bis auch der zweite Lauf fertig ist', async () => {
    // Halter statt loser Variable: TypeScript verengt eine `let`-Bindung, die
    // nur in einer Closure beschrieben wird, sonst auf `never`.
    const slow: { resolve: (() => void) | null } = { resolve: null }
    const client = mockClient({
      refreshByIsin: vi.fn(
        () =>
          new Promise((resolve) => {
            slow.resolve = () => resolve(makeQuoteResponse('AAA.DE', 999, 'IE0000000001'))
          }),
      ) as unknown as StockInfoClient['refreshByIsin'],
    })
    const store = useQuotesStore()

    const forced = store.loadQuotes(client, [makePosition()], { force: true })
    await store.loadQuotes(client, [makePosition()]) // schneller Lauf, dazwischen

    expect(store.forcing).toBe(true)
    expect(store.busy).toBe(true)

    slow.resolve?.()
    await forced

    expect(store.forcing).toBe(false)
    expect(store.busy).toBe(false)
  })
})
