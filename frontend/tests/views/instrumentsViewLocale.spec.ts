/**
 * Kursspalte der Assets-Seite in beiden Sprachen (T-190).
 *
 * „noch keiner“ stand fest in der `render`-Funktion der Spalte. Die Lint-Regel
 * für feste Texte sieht nur das Template; deshalb prüft der Test die gerenderte
 * Zelle.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/data/repository', () => import('../helpers/localRepositories'))
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { h } from 'vue'
import { NNotificationProvider } from 'naive-ui'
import { deleteDB } from 'idb'
import InstrumentsView from '@/views/InstrumentsView.vue'
import { STOCK_INFO_CLIENT, type StockInfoClient } from '@/api/stockinfo/client'
import type { InstrumentSummary } from '@/api/stockinfo/types'
import { closeDb, DB_NAME } from '@/db/schema'
import { i18n, type AppLocale } from '@/i18n'

const unpriced: InstrumentSummary = {
  identity: { kind: 'isin_only', isin: 'IE0000000001' },
  listing_id: 'unpriced-listing',
  manual_fields: [],
  shadowed_fields: [],
  isin: 'IE0000000001',
  symbol: 'AAA.DE',
  exchange: 'Xetra',
  name: 'Test ETF',
  type: 'etf',
  currency: 'EUR',
  provider: null,
  ter: null,
  replication: null,
  fund_size: null,
  volatility: null,
  accumulating: null,
  meta_fetched_at: null,
  latest_price: null,
  latest_quote_time: null,
  latest_currency: null,
  latest_fetched_at: null,
  history_count: 0,
}

const initialLocale = i18n.global.locale.value
let wrapper: VueWrapper | null = null

beforeEach(async () => {
  setActivePinia(createPinia())
  await closeDb()
  await deleteDB(DB_NAME)
})

afterEach(async () => {
  wrapper?.unmount()
  wrapper = null
  i18n.global.locale.value = initialLocale
  await closeDb()
})

async function render(instrument: InstrumentSummary): Promise<void> {
  const client = {
    url: '/api/stockinfo',
    getInstruments: async () => [instrument],
    getFields: async () => Promise.reject(new Error('kein Feldkatalog im Test')),
  } as unknown as StockInfoClient
  wrapper = mount(NNotificationProvider, {
    slots: { default: () => h(InstrumentsView) },
    global: { provide: { [STOCK_INFO_CLIENT as symbol]: client } },
  })

  await vi.waitFor(async () => {
    await flushPromises()
    expect(wrapper?.find('td[data-col-key="latest_price"]').exists()).toBe(true)
  })
}

describe('Asset ohne Kurs', () => {
  it.each<[AppLocale, string]>([
    ['de', 'noch keiner'],
    ['en', 'none yet'],
  ])('nennt den fehlenden Kurs auf %s als „%s“', async (locale, expected) => {
    i18n.global.locale.value = locale
    await render(unpriced)

    expect(wrapper!.get('td[data-col-key="latest_price"]').text()).toBe(expected)
  })
})

describe('Index in der Assets-Übersicht', () => {
  it('steht mit seiner Gattung da, aber ohne Schalter „In Auswahl“ (T-191)', async () => {
    i18n.global.locale.value = 'de'
    await render({
      ...unpriced,
      identity: { kind: 'index', index_symbol: '^990100-USD-STRD' },
      isin: null,
      symbol: '^990100-USD-STRD',
      type: 'index',
    })

    expect(wrapper!.get('td[data-col-key="type"]').text()).toBe('Index')
    expect(wrapper!.get('td[data-col-key="allowed"]').find('[role="switch"]').exists()).toBe(false)
  })
})
