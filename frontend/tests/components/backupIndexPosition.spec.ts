/**
 * Ein Backup bringt keinen Index in den Bestand (T-191).
 *
 * Maßgeblich ist StockInfos Kennzeichnung im aktuellen Katalog; ohne Katalog
 * die Gattung, die beim Sichern in der Datei stand. Die übrigen Positionen
 * bleiben einspielbar.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'

vi.mock('@/data/repository', () => import('../helpers/localRepositories'))
vi.mock('@/composables/useAppNotification', () => ({
  useAppNotification: () => ({ notify: () => undefined }),
}))
const restored = vi.hoisted(() => ({ symbols: [] as string[] }))
vi.mock('@/stores/backup', () => ({
  useBackupStore: () => ({
    restore: async (backup: { portfolio: { positions: { symbol: string }[] } }) => {
      restored.symbols = backup.portfolio.positions.map((position) => position.symbol)
      // Nach Erfolg lädt die Karte die Seite neu; das gibt es hier nicht.
      throw new Error('Test endet vor dem Neuladen')
    },
  }),
}))

import BackupPanel from '@/components/BackupPanel.vue'
import { STOCK_INFO_CLIENT, StockInfoClient } from '@/api/stockinfo/client'
import { i18n, type AppLocale } from '@/i18n'
import { usePortfolioStore } from '@/stores/portfolio'
import type { Portfolio } from '@/types/portfolio'
import catalogFixture from '../fixtures/stockinfo/instruments-200.json'

const symbol = '^990100-USD-STRD'
const source = JSON.parse(
  readFileSync(resolve(__dirname, '../fixtures/browser/valid-portfolio.backup.json'), 'utf8'),
) as { portfolio: Portfolio }
const papers = source.portfolio.positions.map((position) => position.symbol)

function fileWithIndex(kind: string | null): string {
  const position = { ...source.portfolio.positions[1]!, id: 'index', isin: null, symbol, kind }
  position.displayName = 'MSCI World'
  const positions = [...source.portfolio.positions, position]
  return JSON.stringify({ ...source, portfolio: { ...source.portfolio, positions } })
}

const catalogue = [
  {
    ...catalogFixture.response.body[0]!,
    identity: { kind: 'index', index_symbol: symbol },
    symbol,
    type: 'index',
  },
]
const online = async () => new Response(JSON.stringify(catalogue))
const offline = async () => {
  throw new Error('offline')
}

let wrapper: VueWrapper | null = null

/** Wählt die Datei, bestätigt beide Schritte und liefert den Text der Vorschau. */
async function restore(file: string, fetchFn: typeof fetch): Promise<string> {
  const store = usePortfolioStore()
  store.portfolio = { ...source.portfolio, id: 'active', name: 'Aktiv', positions: [] }
  wrapper = mount(BackupPanel, {
    attachTo: document.body,
    global: {
      provide: { [STOCK_INFO_CLIENT as symbol]: new StockInfoClient('https://t.test', fetchFn) },
    },
  })
  const input = wrapper.get<HTMLInputElement>('input[type="file"]')
  Object.defineProperty(input.element, 'files', { value: [{ text: async () => file }] })
  await input.trigger('change')
  await vi.waitFor(() =>
    expect(wrapper!.get('.backup__confirm button').attributes('disabled')).toBeUndefined(),
  )
  const preview = wrapper.get('.backup__preview').text()
  await wrapper.get('.backup__confirm button').trigger('click')
  await flushPromises()
  const label = i18n.global.t('backup.replaceAction')
  const buttons = [
    ...document.querySelectorAll<HTMLButtonElement>('[role="dialog"] button, .n-modal button'),
  ]
  buttons.find((button) => button.textContent?.trim() === label)!.click()
  await flushPromises()
  return preview
}

beforeEach(() => {
  setActivePinia(createPinia())
  restored.symbols = []
})
afterEach(() => {
  wrapper?.unmount()
  i18n.global.locale.value = 'de'
})

describe('Backup mit einem Index als Position', () => {
  it.each<[AppLocale, string]>([
    ['de', 'Nicht übernommen: MSCI World.'],
    ['en', 'Not restored: MSCI World.'],
  ])('lässt ihn auf %s weg und nennt ihn in der Vorschau', async (locale, expected) => {
    i18n.global.locale.value = locale
    // Die Datei selbst verrät nichts: Es zählt, was StockInfo sagt.
    expect(await restore(fileWithIndex('etf'), online as typeof fetch)).toContain(expected)
    expect(restored.symbols).toEqual(papers)
  })

  it('erkennt ihn ohne StockInfo an der gesicherten Gattung', async () => {
    const preview = await restore(fileWithIndex('index'), offline as typeof fetch)
    expect(preview).toContain('Nicht übernommen: MSCI World.')
    expect(restored.symbols).toEqual(papers)
  })

  it('lässt ein Backup ohne Index unverändert', async () => {
    const preview = await restore(JSON.stringify(source), online as typeof fetch)
    expect(preview).not.toContain('Nicht übernommen')
    expect(restored.symbols).toEqual(papers)
  })
})
