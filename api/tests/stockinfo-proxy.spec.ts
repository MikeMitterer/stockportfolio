import { afterEach, describe, expect, it } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createSqliteRepository } from '../src/persistence/repository'
import { AccountService, hashSetupCode } from '../src/auth/service'
import { createApiRouter } from '../src/routers/api'
import {
  isAllowedStockInfoPath,
  normalizeStockInfoUrl,
  type ProxyFetch,
} from '../src/stockinfo/proxy'

const directories: string[] = []
const origin = 'http://127.0.0.1:18080'
const stockInfo = 'http://stockinfo:8000'
/** Schickt die Oberfläche bei jeder StockInfo-Abfrage mit (T-235). */
const clientHeader = { 'X-StockInfo-Client': 'Browser' }

afterEach(() => {
  for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true })
})

interface Seen {
  url: string
  init: RequestInit
}

/** Konto-API mit Ersatz-StockInfo; `respond` bestimmt dessen Antwort. */
async function fixture(
  respond: ProxyFetch = async () => Response.json({ ok: true }),
  stockInfoUrl: string | null = stockInfo,
  stockInfoDashboardUrl: string | null = null,
) {
  const directory = mkdtempSync(join(tmpdir(), 'stockportfolio-proxy-'))
  directories.push(directory)
  const repository = createSqliteRepository(join(directory, 'test.sqlite'))
  const service = new AccountService(repository, hashSetupCode('setup-code'))
  const seen: Seen[] = []
  const app = createApiRouter(service, repository, {
    publicOrigin: origin,
    secureCookies: false,
    remoteAddress: () => '10.0.0.1',
    stockInfoUrl,
    stockInfoDashboardUrl,
    stockInfoTimeoutMs: 200,
    stockInfoFetch: async (url, init) => {
      seen.push({ url, init })
      return respond(url, init)
    },
  })
  const json = (body: unknown, cookie?: string) => ({
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: origin,
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: JSON.stringify(body),
  })
  await app.request(
    `${origin}/api/setup`,
    json({ code: 'setup-code', username: 'mike', password: 'Test-password-123' }),
  )
  const login = await app.request(
    `${origin}/api/auth/login`,
    json({ username: 'mike', password: 'Test-password-123' }),
  )
  const cookie = login.headers.get('set-cookie')?.split(';')[0] ?? ''
  return { app, seen, cookie }
}

describe('StockInfo-Weiterleitung über den eigenen Server (T-82)', () => {
  it('lässt genau die vom Frontend genutzten Pfade und Methoden zu', () => {
    for (const path of [
      '/instruments',
      '/fields',
      '/instrument-types',
      '/fx',
      '/fx/history',
      '/health',
      '/quote',
      '/quote/IE00B4L5Y983',
      '/quote/IE00B4L5Y983/daily',
      '/quote/by-symbol/VGWL.DE/daily',
      '/quote/VGWL%2FX/daily',
    ]) {
      expect(isAllowedStockInfoPath('GET', path), path).toBe(true)
    }
    for (const path of ['/refresh/IE00B4L5Y983', '/refresh/by-symbol/VGWL.DE']) {
      expect(isAllowedStockInfoPath('POST', path), path).toBe(true)
    }
    for (const [method, path] of [
      ['GET', '/refresh/IE00B4L5Y983'],
      ['POST', '/quote/IE00B4L5Y983'],
      ['DELETE', '/instruments'],
      ['GET', '/instruments/1'],
      ['GET', '/docs'],
      ['GET', '/openapi.json'],
      ['GET', '/quote/by-symbol'],
      ['POST', '/refresh/by-symbol'],
      ['GET', ''],
      ['GET', '/'],
      ['GET', '/quote/a/b/c'],
      ['PUT', '/fields'],
      ['GET', '/fx/history/USD'],
      // Die Intraday-Historie nutzt das Frontend nicht; sie bleibt zu.
      ['GET', '/quote/IE00B4L5Y983/history'],
    ]) {
      expect(isAllowedStockInfoPath(method, path), `${method} ${path}`).toBe(false)
    }
  })

  it('leitet Pfad, Abfrage, Status und Rumpf unverändert weiter, ohne Cookies', async () => {
    const { app, seen, cookie } = await fixture(
      async () =>
        new Response('{"detail":"kein Kurs"}', {
          status: 404,
          headers: {
            'Content-Type': 'application/json',
            'Set-Cookie': 'stockinfo=1',
            'X-Internal': 'geheim',
          },
        }),
    )
    const response = await app.request(
      `${origin}/api/stockinfo/quote/by-symbol/VGWL.DE/daily?period=3m`,
      {
        headers: {
          Cookie: `${cookie}; other=1`,
          Authorization: 'Bearer x',
          ...clientHeader,
        },
      },
    )
    expect(response.status).toBe(404)
    expect(await response.text()).toBe('{"detail":"kein Kurs"}')
    expect(response.headers.get('content-type')).toBe('application/json')
    // Nur das eigene Sitzungscookie mit gleitender Frist (T-98), keines von StockInfo.
    expect(
      response.headers.getSetCookie().every((value) => value.startsWith('stockportfolio_session=')),
    ).toBe(true)
    expect(response.headers.get('x-internal')).toBeNull()
    expect(seen).toHaveLength(1)
    expect(seen[0]?.url).toBe(`${stockInfo}/quote/by-symbol/VGWL.DE/daily?period=3m`)
    expect(seen[0]?.init.method).toBe('GET')
    // Genau diese Kopfzeilen: keine des Browsers, auch nicht sein eigener Client-Name (T-235).
    expect(seen[0]?.init.headers).toEqual({
      Accept: 'application/json',
      'X-StockInfo-Client': 'StockPortfolio',
    })
  })

  /**
   * 204, 205 und 304 tragen keinen Rumpf; `new Response` wirft schon bei einem
   * leeren ArrayBuffer. Status und erlaubte Kopfzeilen müssen trotzdem ankommen.
   */
  it('leitet Antworten ohne Rumpf mit Status und Kopfzeilen weiter', async () => {
    for (const status of [204, 205, 304]) {
      const { app, cookie } = await fixture(
        async () =>
          new Response(null, {
            status,
            headers: { 'Cache-Control': 'no-store', 'X-Internal': 'geheim' },
          }),
      )
      const response = await app.request(`${origin}/api/stockinfo/health`, {
        headers: { Cookie: cookie, ...clientHeader },
      })
      expect(response.status, String(status)).toBe(status)
      expect(await response.text(), String(status)).toBe('')
      expect(response.headers.get('cache-control'), String(status)).toBe('no-store')
      expect(response.headers.get('x-internal'), String(status)).toBeNull()
    }
  })

  it('leitet Kursabrufe als POST weiter und prüft dabei Herkunft und JSON', async () => {
    const { app, seen, cookie } = await fixture()
    const refreshed = await app.request(`${origin}/api/stockinfo/refresh/IE00B4L5Y983`, {
      method: 'POST',
      headers: {
        Cookie: cookie,
        Origin: origin,
        'Content-Type': 'application/json',
        ...clientHeader,
      },
    })
    expect(refreshed.status).toBe(200)
    expect(seen[0]?.init.method).toBe('POST')
    expect(new Headers(seen[0]?.init.headers).get('X-StockInfo-Client')).toBe('StockPortfolio')
    expect(
      (
        await app.request(`${origin}/api/stockinfo/refresh/IE00B4L5Y983`, {
          method: 'POST',
          headers: {
            Cookie: cookie,
            Origin: 'https://foreign.example',
            'Content-Type': 'application/json',
          },
        })
      ).status,
    ).toBe(403)
    expect(seen).toHaveLength(1)
  })

  it('weist ohne Anmeldung und nicht freigegebene Pfade ab, ohne StockInfo zu fragen', async () => {
    const { app, seen, cookie } = await fixture()
    expect((await app.request(`${origin}/api/stockinfo/instruments`)).status).toBe(401)
    expect((await app.request(`${origin}/api/stockinfo-target`)).status).toBe(401)
    expect(
      (await app.request(`${origin}/api/stockinfo/docs`, { headers: { Cookie: cookie } })).status,
    ).toBe(404)
    expect(
      (await app.request(`${origin}/api/stockinfo/refresh/X`, { headers: { Cookie: cookie } }))
        .status,
    ).toBe(404)
    expect(seen).toHaveLength(0)
  })

  /**
   * Ein Link einer fremden Seite bringt das Sitzungscookie mit (SameSite=Lax),
   * aber keinen eigenen Header. Ohne diese Prüfung legte StockInfo das Asset an,
   * weil der Server seinen Header selbst ergänzt.
   */
  it('weist Aufrufe einer fremden Seite trotz gültiger Sitzung ab (T-235)', async () => {
    const { app, seen, cookie } = await fixture()
    for (const headers of [{}, { 'X-StockInfo-Client': ' ' }]) {
      const response = await app.request(`${origin}/api/stockinfo/quote/IE00B4L5Y983`, {
        headers: { Cookie: cookie, ...headers },
      })
      expect(response.status).toBe(403)
      expect(await response.json()).toEqual({ error: 'client_header_required' })
    }
    expect(seen).toHaveLength(0)
  })

  it('meldet einen nicht erreichbaren, zu langsamen oder fehlenden StockInfo-Dienst', async () => {
    const unreachable = await fixture(async () => {
      throw new TypeError('fetch failed')
    })
    const down = await unreachable.app.request(`${origin}/api/stockinfo/health`, {
      headers: { Cookie: unreachable.cookie, ...clientHeader },
    })
    expect(down.status).toBe(502)
    expect(await down.json()).toEqual({ error: 'stockinfo_unreachable' })

    const slow = await fixture(
      (_url, init) =>
        new Promise<Response>((_resolve, reject) => {
          init.signal?.addEventListener('abort', () => reject(init.signal?.reason))
        }),
    )
    const late = await slow.app.request(`${origin}/api/stockinfo/health`, {
      headers: { Cookie: slow.cookie, ...clientHeader },
    })
    expect(late.status).toBe(504)
    expect(await late.json()).toEqual({ error: 'stockinfo_timeout' })

    const missing = await fixture(undefined, null)
    const none = await missing.app.request(`${origin}/api/stockinfo/health`, {
      headers: { Cookie: missing.cookie, ...clientHeader },
    })
    expect(none.status).toBe(503)
    expect(await none.json()).toEqual({ error: 'stockinfo_not_configured' })
    expect(missing.seen).toHaveLength(0)
  })

  it('nennt angemeldeten Nutzern die konfigurierte Adresse und die des Dashboards', async () => {
    const configured = await fixture()
    expect(
      await (
        await configured.app.request(`${origin}/api/stockinfo-target`, {
          headers: { Cookie: configured.cookie },
        })
      ).json(),
    ).toEqual({ url: stockInfo, dashboardUrl: stockInfo })
    // Eigenes Dashboard, etwa im Dev-Stack auf einem anderen Port (T-166).
    const separate = await fixture(undefined, stockInfo, 'http://127.0.0.1:5173')
    expect(
      await (
        await separate.app.request(`${origin}/api/stockinfo-target`, {
          headers: { Cookie: separate.cookie },
        })
      ).json(),
    ).toEqual({ url: stockInfo, dashboardUrl: 'http://127.0.0.1:5173' })
    const missing = await fixture(undefined, null)
    expect(
      await (
        await missing.app.request(`${origin}/api/stockinfo-target`, {
          headers: { Cookie: missing.cookie },
        })
      ).json(),
    ).toEqual({ url: null, dashboardUrl: null })
  })

  it('liest STOCKINFO_API_URL ohne Leerraum und abschließenden Schrägstrich', () => {
    expect(normalizeStockInfoUrl(' http://stockinfo:8000/ ')).toBe('http://stockinfo:8000')
    expect(normalizeStockInfoUrl('')).toBeNull()
    expect(normalizeStockInfoUrl(undefined)).toBeNull()
  })
})
