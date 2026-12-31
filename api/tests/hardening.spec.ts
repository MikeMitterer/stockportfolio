/** Schutz der Konto-API gegen Umgehungen, belegt im Sicherheitslauf T-227. */
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import Database from 'better-sqlite3'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AccountService, hashSetupCode } from '../src/auth/service.js'
import { createSqliteRepository, type AccountRepository } from '../src/persistence/repository.js'
import { createApiRouter } from '../src/routers/api.js'

const origin = 'http://portfolio.test'
const password = 'Test-password-123'
const quarterHour = 15 * 60_000

let directory: string
let repository: AccountRepository
let app: ReturnType<typeof createApiRouter>
let now: number
let adminId: string

function post(path: string, body: unknown, cookie = '') {
  return app.request(`${origin}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin, Cookie: cookie },
    body: JSON.stringify(body),
  })
}

const login = (secret: string, username = 'mike') =>
  post('/api/auth/login', { username, password: secret })

beforeEach(async () => {
  directory = mkdtempSync(join(tmpdir(), 'stockportfolio-hardening-'))
  repository = createSqliteRepository(join(directory, 'test.sqlite'))
  now = 100_000
  const service = new AccountService(repository, hashSetupCode('setup-code'), () => now)
  app = createApiRouter(service, repository, {
    publicOrigin: origin,
    secureCookies: false,
    remoteAddress: () => '10.0.0.1',
  })
  adminId = (await service.setup('setup-code', 'mike', password, '10.0.0.1')).id
})

afterEach(() => {
  repository.close()
  rmSync(directory, { recursive: true, force: true })
})

describe('Sperre nach Fehlversuchen', () => {
  it('gilt auch für gleichzeitig gesendete Anmeldungen', async () => {
    const guesses = Array.from({ length: 12 }, (_, index) => `Wrong-password-${index}`)
    const responses = await Promise.all([...guesses, password].map((guess) => login(guess)))
    // Das richtige Passwort kommt als 13. und darf nicht mehr geprüft werden.
    expect(responses.at(-1)?.status).toBe(429)
    expect(responses.filter(({ status }) => status === 401)).toHaveLength(4)
  })

  it('gilt auch für gleichzeitige Kennwortwechsel', async () => {
    const cookie = (await login(password)).headers.get('set-cookie') ?? ''
    const attempts = [...Array.from({ length: 12 }, () => 'Wrong-password-1'), password]
    const responses = await Promise.all(
      attempts.map((currentPassword) =>
        post('/api/auth/password', { currentPassword, password: 'Admin-password-456' }, cookie),
      ),
    )
    expect(responses.at(-1)?.status).toBe(429)
  })

  it('lässt nach vier Fehlversuchen das richtige Passwort zu und zählt danach neu', async () => {
    for (let round = 0; round < 2; round += 1) {
      for (let count = 0; count < 4; count += 1)
        expect((await login('Wrong-password-1')).status).toBe(401)
      expect((await login(password)).status).toBe(200)
    }
  })

  it('bewahrt abgelaufene Fehlversuche nicht auf', async () => {
    await login('Wrong-password-1', 'unknown')
    for (let count = 0; count < 5; count += 1) await login('Wrong-password-1', 'blocked')
    const stored = () => {
      const database = new Database(repository.filePath, { readonly: true })
      const rows = database.prepare('SELECT key FROM login_attempts').all()
      database.close()
      return rows.length
    }
    expect(stored()).toBe(2)
    now += quarterHour
    await login('Wrong-password-1', 'other')
    expect(stored()).toBe(1)
  })
})

describe('eigenes Passwort', () => {
  it('lässt sich nicht ohne das bisherige über das Zurücksetzen ändern', async () => {
    const cookie = (await login(password)).headers.get('set-cookie') ?? ''
    const path = `/api/admin/users/${adminId}/reset-password`
    const response = await post(path, { password: 'Admin-password-456' }, cookie)
    expect(response.status).toBe(403)
    expect(await response.json()).toEqual({ error: 'forbidden' })
    expect((await login(password)).status).toBe(200)
  })
})

/**
 * Sonst legte jemand an einer offenen Admin-Sitzung einen zweiten Admin an und
 * übernähme darüber das Konto des ersten (T-236).
 */
describe('Admin-Konten nur mit dem eigenen Passwort', () => {
  const second = { username: 'second', password: 'Second-password-123', role: 'admin' }
  const resetTo = 'Reset-password-123'
  let cookie: string

  const reset = (username: string, body: object) =>
    post(
      `/api/admin/users/${repository.findUserByName(username)?.id}/reset-password`,
      { password: resetTo, ...body },
      cookie,
    )
  const create = (body: object) => post('/api/admin/users', { ...second, ...body }, cookie)

  beforeEach(async () => {
    cookie = (await login(password)).headers.get('set-cookie') ?? ''
  })

  it('legt einen Admin nur damit an', async () => {
    for (const body of [{}, { currentPassword: 'Wrong-password-1' }]) {
      const response = await create(body)
      expect(response.status).toBe(403)
      expect(await response.json()).toEqual({ error: 'invalid_own_password' })
    }
    expect(repository.findUserByName('second')).toBeNull()
    expect((await create({ currentPassword: password })).status).toBe(201)
  })

  it('setzt einen anderen Admin nur damit zurück, auch einen deaktivierten', async () => {
    await create({ currentPassword: password })
    const session = (await login(second.password, 'second')).headers.get('set-cookie') ?? ''
    const sessionStatus = async () =>
      (await app.request(`${origin}/api/auth/session`, { headers: { Cookie: session } })).status
    for (const body of [{}, { currentPassword: 'Wrong-password-1' }])
      expect((await reset('second', body)).status).toBe(403)
    expect(await sessionStatus()).toBe(200)
    expect((await reset('second', { currentPassword: password })).status).toBe(200)
    expect(await sessionStatus()).toBe(401)
    expect((await login(resetTo, 'second')).status).toBe(200)

    await post(`/api/admin/users/${repository.findUserByName('second')?.id}/deactivate`, {}, cookie)
    expect((await reset('second', {})).status).toBe(403)
  })

  it('teilt sich die Sperre mit dem Wechsel des eigenen Passworts', async () => {
    const guesses = Array.from({ length: 3 }, () => create({ currentPassword: 'Wrong-password-1' }))
    await Promise.all(guesses)
    for (let count = 0; count < 2; count += 1)
      await post('/api/auth/password', { currentPassword: 'x', password: resetTo }, cookie)
    expect((await create({ currentPassword: password })).status).toBe(429)
    expect(repository.findUserByName('second')).toBeNull()
  })

  it('verlangt es bei normalen Konten nicht', async () => {
    expect((await create({ role: 'user' })).status).toBe(201)
    expect((await reset('second', {})).status).toBe(200)
  })
})

describe('Größe einer Anfrage', () => {
  const kilobytes = (count: number) => 'x'.repeat(count * 1024)

  it('ist ohne Anmeldung eng begrenzt', async () => {
    const response = await post('/api/auth/login', {
      username: 'mike',
      password,
      padding: kilobytes(65),
    })
    expect(response.status).toBe(413)
    expect(await response.json()).toEqual({ error: 'request_too_large' })
  })

  it('gibt die große Grenze erst nach geprüfter Sitzung, auch ohne Längenangabe', async () => {
    let sent = 0
    const endless = new ReadableStream<Uint8Array>({
      pull(controller) {
        sent += 1
        if (sent > 40) controller.close()
        else controller.enqueue(new Uint8Array(1024 * 1024))
      },
    })
    const response = await app.request(`${origin}/api/data/portfolio/depot`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Origin: origin },
      body: endless,
      duplex: 'half',
    } as RequestInit)
    expect(response.status).toBe(401)
    expect(sent).toBeLessThan(3)
  })

  it('reicht für ein großes Depot und hat auch dort eine Grenze', async () => {
    const cookie = (await login(password)).headers.get('set-cookie') ?? ''
    const save = (note: string) =>
      app.request(`${origin}/api/data/portfolio/depot`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Origin: origin, Cookie: cookie },
        body: JSON.stringify({
          revision: 0,
          value: { id: 'depot', name: 'Depot', positions: [], note },
        }),
      })
    expect((await save(kilobytes(33 * 1024))).status).toBe(413)
    expect((await save(kilobytes(5 * 1024))).status).toBe(200)
  })
})
