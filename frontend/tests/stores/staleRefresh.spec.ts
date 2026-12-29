/**
 * Eigene Eingaben gegen verspätete Leseantworten (T-212).
 *
 * Läuft bewusst gegen die echten Repositories und den echten Client; nur der
 * Server ist nachgebaut. Jede Leseantwort trägt den Stand vom Beginn der
 * Anfrage und lässt sich zurückhalten.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { activatePrivateData, deactivatePrivateData, PrivateDataClient } from '@/api/data/client'
import { emptyPortfolio } from '@/db/seed'
import { usePortfolioStore } from '@/stores/portfolio'
import { defaultSettings, useSettingsStore } from '@/stores/settings'
import type { Portfolio, Settings } from '@/types/portfolio'

/** Konto-API im Kleinen: Revisionen, Konflikte und anhaltbare Antworten. */
class FakeServer {
  readonly stored = new Map<string, { revision: number; value: unknown }>()
  private readonly held: { method: string; release: () => void }[] = []
  private holding: string[] = []

  put(path: string, value: unknown): void {
    const revision = (this.stored.get(path)?.revision ?? 0) + 1
    this.stored.set(path, { revision, value: structuredClone(value) })
  }

  value<T>(path: string): T {
    return this.stored.get(path)!.value as T
  }

  hold(...methods: string[]): void {
    this.holding = methods
  }

  async release(method: string): Promise<void> {
    const index = this.held.findIndex((entry) => entry.method === method)
    this.held.splice(index, 1)[0]!.release()
    await flushPromises()
  }

  readonly fetch: typeof fetch = async (input, init) => {
    const method = init?.method ?? 'GET'
    const path = String(input).replace('/api/data/', '')
    const response = this.answer(path, method, init?.body as string)
    if (this.holding.includes(method))
      await new Promise<void>((release) => this.held.push({ method, release }))
    return response
  }

  private answer(path: string, method: string, body: string): Response {
    const current = this.stored.get(path)
    if (method === 'PUT') {
      const { revision, value } = JSON.parse(body)
      if (revision !== (current?.revision ?? 0))
        return new Response('{"error":"conflict"}', { status: 409 })
      this.put(path, value)
      return Response.json({ revision: revision + 1 })
    }
    const entry = (key: string) => ({ resourceId: key.split('/')[1], ...this.stored.get(key)! })
    if (path.includes('/'))
      return current ? Response.json(entry(path)) : new Response('{}', { status: 404 })
    const keys = [...this.stored.keys()].filter((key) => key.startsWith(`${path}/`))
    return Response.json({ resources: keys.map(entry) })
  }
}

let server: FakeServer
beforeEach(() => {
  server = new FakeServer()
  activatePrivateData(new PrivateDataClient(server.fetch))
  setActivePinia(createPinia())
})
afterEach(() => deactivatePrivateData())

const SETTINGS = 'settings/current'

describe('Nachladen während einer Eingabe', () => {
  it.each([
    ['vor der Schreibantwort', ['GET', 'PUT']],
    ['nach der Schreibantwort', ['PUT', 'GET']],
  ])('behält die Einstellung, wenn die Leseantwort %s eintrifft', async (_when, order) => {
    server.put(SETTINGS, defaultSettings('depot'))
    const store = useSettingsStore()
    await store.load('depot')
    await store.setWithdrawal({ ratePercent: 5 })

    server.hold('GET', 'PUT')
    const refreshing = store.refreshFromServer()
    await flushPromises()
    const saving = store.setWithdrawal({ ratePercent: 4 })
    await flushPromises()
    server.hold()
    for (const method of order) await server.release(method)
    await Promise.all([refreshing, saving])
    expect(store.settings.withdrawal.ratePercent).toBe(4)

    // Ein anderes Feld schreibt den ganzen Datensatz, ohne Konflikt und ohne alten Wert.
    await store.setWithdrawal({ inflationPercent: 3 })
    expect(server.value<Settings>(SETTINGS).withdrawal).toMatchObject({
      ratePercent: 4,
      inflationPercent: 3,
    })
  })

  it('übernimmt eine fremde Änderung weiterhin', async () => {
    server.put(SETTINGS, defaultSettings('depot'))
    const store = useSettingsStore()
    await store.load('depot')
    const foreign = defaultSettings('depot')
    foreign.withdrawal.ratePercent = 7
    server.put(SETTINGS, foreign)
    await store.refreshFromServer()
    expect(store.settings.withdrawal.ratePercent).toBe(7)
  })

  it('behält auch eine Änderung am Depot', async () => {
    const depot = emptyPortfolio('Alt')
    server.put(`portfolio/${depot.id}`, depot)
    const store = usePortfolioStore()
    await store.load()
    const cash = store.positions[0]!

    server.hold('GET', 'PUT')
    const refreshing = store.refreshFromServer()
    await flushPromises()
    const saving = store.updatePosition(cash.id, { units: 500 })
    await flushPromises()
    server.hold()
    await server.release('GET')
    await server.release('PUT')
    await Promise.all([refreshing, saving])
    expect(store.positions[0]!.units).toBe(500)

    await store.updatePosition(cash.id, { targetPercent: 10 })
    expect(server.value<Portfolio>(`portfolio/${depot.id}`).positions[0]).toMatchObject({
      units: 500,
      targetPercent: 10,
    })
  })
})
