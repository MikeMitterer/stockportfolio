import { afterEach, expect, it } from 'vitest'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createSqliteRepository } from '../src/persistence/repository'
import { createServerApp } from '../src/app'

const directories: string[] = []
afterEach(() => {
  for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true })
})

it('liefert den Gesundheitsstatus und leitet die direkte Admin-Adresse in die Hash-Navigation', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'stockportfolio-app-'))
  directories.push(directory)
  const repository = createSqliteRepository(join(directory, 'test.sqlite'))
  const app = createServerApp(repository, {
    setupCodeHash: null,
    publicDirectory: directory,
    secureCookies: false,
    remoteAddress: () => '127.0.0.1',
  })
  expect((await app.request('http://localhost/healthz')).status).toBe(200)
  const redirect = await app.request('http://localhost/admin/users')
  expect(redirect.status).toBe(302)
  expect(redirect.headers.get('location')).toBe('/#/admin/users')
  repository.close()
})

it('gibt dem Browser für Seite, Skript und API dieselben Schutzregeln mit (T-232)', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'stockportfolio-app-'))
  directories.push(directory)
  writeFileSync(join(directory, 'index.html'), '<!doctype html><title>Test</title>')
  writeFileSync(join(directory, 'main.js'), 'export {}')
  const repository = createSqliteRepository(join(directory, 'test.sqlite'))
  const app = createServerApp(repository, {
    setupCodeHash: null,
    publicDirectory: directory,
    secureCookies: false,
    remoteAddress: () => '127.0.0.1',
  })
  const expectedStatus = {
    '/': 200,
    '/main.js': 200,
    '/api/setup/status': 200,
    '/api/data/portfolios': 401,
  }
  for (const [path, status] of Object.entries(expectedStatus)) {
    const response = await app.request(`http://localhost${path}`)
    expect(response.status, path).toBe(status)
    const policy = response.headers.get('content-security-policy')?.split('; ')
    expect(policy, path).toContain("script-src 'self'")
    expect(policy, path).toContain("frame-ancestors 'none'")
    expect(response.headers.get('x-frame-options'), path).toBe('DENY')
    expect(response.headers.get('x-content-type-options'), path).toBe('nosniff')
  }
  repository.close()
})
