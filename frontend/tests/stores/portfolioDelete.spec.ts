/**
 * Löschen eines Depots gegen eine Konto-API, die sich wie die echte verhält:
 * Mit dem Depot verschwinden Freigabeliste und Tageswerte (T-226).
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { activatePrivateData, DATA_ERROR_EVENT, PrivateDataClient } from '@/api/data/client'
import { emptyPortfolio } from '@/db/seed'
import { useInstrumentsStore } from '@/stores/instruments'
import { usePortfolioStore } from '@/stores/portfolio'

const resources = new Map<string, { revision: number; value: unknown }>()

const server: typeof fetch = async (input, init) => {
  const [, kind, id] = /\/api\/data\/([^/]+)(?:\/(.+))?$/.exec(String(input))!
  const key = `${kind}/${id}`
  if (!id) {
    const listed = [...resources].filter(([name]) => name.startsWith(`${kind}/`))
    return Response.json({
      resources: listed.map(([name, entry]) => ({ resourceId: name.split('/')[1], ...entry })),
    })
  }
  const stored = resources.get(key)
  if (init?.method === 'PUT') {
    const revision = (stored?.revision ?? 0) + 1
    resources.set(key, { revision, value: JSON.parse(String(init.body)).value })
    return Response.json({ revision })
  }
  if (!stored) return Response.json({ error: 'not_found' }, { status: 404 })
  if (init?.method === 'DELETE') {
    resources.delete(key)
    if (kind === 'portfolio') {
      resources.delete(`allowlist/${id}`)
      resources.delete(`snapshots/${id}`)
    }
    return Response.json({ ok: true })
  }
  return Response.json({ resourceId: id, ...stored })
}

beforeEach(() => {
  setActivePinia(createPinia())
  resources.clear()
  activatePrivateData(new PrivateDataClient(server))
})

describe('Depot mit eigener Freigabeliste löschen', () => {
  it('meldet keinen Fehler und wechselt zum verbleibenden Depot', async () => {
    const [kept, removed] = [emptyPortfolio('Bleibt', 'EUR'), emptyPortfolio('Geht', 'EUR')]
    for (const depot of [kept, removed])
      resources.set(`portfolio/${depot.id}`, { revision: 1, value: depot })
    resources.set(`allowlist/${removed.id}`, { revision: 1, value: { 'isin:one': false } })
    const store = usePortfolioStore()
    await store.load()
    await store.switchTo(removed.id)
    await useInstrumentsStore().hydrateAllowlist()
    const failed = vi.fn()
    window.addEventListener(DATA_ERROR_EVENT, failed)

    await expect(store.deletePortfolio(removed.id)).resolves.toBe(kept.id)

    window.removeEventListener(DATA_ERROR_EVENT, failed)
    expect(failed).not.toHaveBeenCalled()
    expect(store.all.map(({ id }) => id)).toEqual([kept.id])
    expect([...resources.keys()]).toEqual([`portfolio/${kept.id}`])
  })
})
