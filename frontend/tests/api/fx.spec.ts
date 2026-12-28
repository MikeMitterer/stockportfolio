import { describe, expect, it } from 'vitest'
import { StockInfoClient } from '@/api/stockinfo/client'

const response = {
  base: 'USD',
  quote: 'EUR',
  rate: 0.8,
  quote_time: '2026-09-10T10:00:00Z',
  fetched_at: '2026-09-10T10:01:00Z',
  cached: true,
  stale: false,
}

describe('FX-Vertrag an der Clientgrenze', () => {
  it('fragt das gerichtete Paar ab und übernimmt optionale Herkunft', async () => {
    let requested = ''
    const client = new StockInfoClient('https://fx.test', async (input) => {
      requested = String(input)
      return new Response(JSON.stringify({ ...response, source: 'test-source' }))
    })
    expect(await client.getFx('USD', 'EUR')).toMatchObject({
      base: 'USD',
      quote: 'EUR',
      rate: 0.8,
      source: 'test-source',
    })
    expect(requested).toBe('https://fx.test/fx?base=USD&quote=EUR')
  })

  it.each(['base', 'quote', 'rate', 'quote_time', 'fetched_at', 'cached', 'stale'])(
    'verlangt das Pflichtfeld %s',
    async (field) => {
      const invalid: Record<string, unknown> = { ...response }
      delete invalid[field]
      const client = new StockInfoClient(
        'https://fx.test',
        async () => new Response(JSON.stringify(invalid)),
      )
      await expect(client.getFx('USD', 'EUR')).rejects.toThrow()
    },
  )

  it.each([
    { rate: 0 },
    { rate: -1 },
    { rate: '0.8' },
    { rate: null },
    { base: 'EUR', quote: 'USD' },
    { base: 'GBp' },
    { quote_time: '2026-09-10' },
    { cached: false, stale: true },
  ])('verwirft eine unbrauchbare Antwort %j', async (changes) => {
    const client = new StockInfoClient(
      'https://fx.test',
      async () => new Response(JSON.stringify({ ...response, ...changes })),
    )
    await expect(client.getFx('USD', 'EUR')).rejects.toThrow()
  })

  it('akzeptiert fehlende Herkunft und zusätzliche Angaben', async () => {
    const client = new StockInfoClient(
      'https://fx.test',
      async () => new Response(JSON.stringify({ ...response, future: true })),
    )
    expect(await client.getFx('USD', 'EUR')).toMatchObject({ rate: 0.8, source: null })
  })
})

/** Gekürzt aus dem Beispiel in StockInfos `docs/rest-core-contract.md` (6.2.0). */
const historyResponse = {
  base: 'USD',
  quote: 'EUR',
  interval: 'month',
  source: 'bundesbank',
  first_date: '1948-06-21',
  last_date: '2026-12-28',
  segments: [
    {
      first_date: '1948-06-21',
      last_date: '1998-12-30',
      origin: 'bundesbank',
      substitute_currency: 'DEM',
    },
    {
      first_date: '1999-01-04',
      last_date: '2026-12-28',
      origin: 'ecb',
      substitute_currency: null,
    },
  ],
  points: [
    { date: '1998-12-30', rate: 0.8553913 },
    { date: '1999-01-29', rate: 0.8784259 },
  ],
  missing_months: [],
  cached: false,
  stale: false,
  fetched_at: '2026-12-28T18:40:00+00:00',
}

describe('Frühere Wechselkurse an der Clientgrenze (T-201)', () => {
  const clientFor = (body: unknown, seen: string[] = []) =>
    new StockInfoClient('https://fx.test', async (input) => {
      seen.push(String(input))
      return new Response(JSON.stringify(body))
    })

  it('fragt Tageskurse ab und weist eine Monatsreihe als Antwort zurück (T-204)', async () => {
    const seen: string[] = []
    const daily = { ...historyResponse, interval: 'day' }
    await clientFor(daily, seen).getFxHistory('USD', 'EUR', 'day')
    expect(seen).toEqual(['https://fx.test/fx/history?base=USD&quote=EUR&interval=day'])
    await expect(clientFor(historyResponse).getFxHistory('USD', 'EUR', 'day')).rejects.toThrow()
  })

  it('fragt Monatskurse des gerichteten Paars ab und behält die Ersatzreihe', async () => {
    const seen: string[] = []
    const history = await clientFor(historyResponse, seen).getFxHistory('USD', 'EUR')
    expect(seen).toEqual(['https://fx.test/fx/history?base=USD&quote=EUR&interval=month'])
    expect(history.points).toEqual(historyResponse.points)
    expect(history.segments.map((segment) => segment.substitute_currency)).toEqual(['DEM', null])
  })

  it.each([
    { base: 'EUR', quote: 'USD' },
    { interval: 'day' },
    { points: [{ date: '1998-12-30', rate: 0 }] },
    { points: [{ date: '30.12.1998', rate: 0.8 }] },
    { points: undefined },
    { segments: undefined },
  ])('verwirft eine unbrauchbare Antwort %j', async (changes) => {
    const client = clientFor({ ...historyResponse, ...changes })
    await expect(client.getFxHistory('USD', 'EUR')).rejects.toThrow()
  })
})
