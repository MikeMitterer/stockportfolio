/**
 * Unvollständiger Depotwert auf der Entnahmeseite (T-216).
 *
 * 10.000 € Cash und 1.000 Stück zu 100 USD ergeben bei 0,90 zusammen
 * 100.000 €; 4 % davon sind 4.000 €. Ohne Kurs oder Wechselkurs bleiben
 * 10.000 € und 400 €.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/data/repository', () => import('../helpers/localRepositories'))
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { h } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { NDialogProvider, NMessageProvider, NNotificationProvider } from 'naive-ui'
import WithdrawalView from '@/views/WithdrawalView.vue'
import { STOCK_INFO_CLIENT, StockInfoClient } from '@/api/stockinfo/client'
import { toQuoteCacheEntry } from '@/api/stockinfo/mappers'
import { normalizeQuote } from '@/api/stockinfo/normalizers'
import { emptyPortfolio } from '@/db/seed'
import { setFormatterLocale } from '@/domain/formatters'
import { i18n, type AppLocale } from '@/i18n'
import { LOCALES } from '@/stores/locale'
import { useInstrumentsStore } from '@/stores/instruments'
import { usePortfolioStore } from '@/stores/portfolio'
import { useQuotesStore } from '@/stores/quotes'
import { defaultWithdrawal, useSettingsStore } from '@/stores/settings'
import fixture from '../fixtures/stockinfo/quote-200.json'

type Gap = 'quote' | 'rate' | 'none'

let wrapper: VueWrapper | null = null
let answerFx: () => Response | Promise<Response>

const rate = () =>
  Response.json({
    base: 'USD',
    quote: 'EUR',
    rate: 0.9,
    quote_time: '2026-10-01T10:00:00Z',
    fetched_at: '2026-10-01T10:01:00Z',
    cached: true,
    stale: false,
  })
const noRate = () => Response.json({ detail: { code: 'fx_unavailable' } }, { status: 503 })

/** Der Kurs von 100 USD, wie ihn StockInfo liefert. */
function addQuote(): void {
  const body = { ...fixture.response.body, symbol: 'USDX', price: 100, currency: 'USD' }
  // Als neue Map wie nach einem Abruf; der Store beobachtet nur den Austausch.
  useQuotesStore().quotes = new Map([['USDX', toQuoteCacheEntry(normalizeQuote(body, 'test'))]])
}

async function open(gap: Gap, view = 'current', locale: AppLocale = 'de', enabled = true) {
  i18n.global.locale.value = locale
  setFormatterLocale(LOCALES[locale].numberLocale)
  answerFx = gap === 'rate' ? noRate : rate
  const portfolio = usePortfolioStore()
  const depot = emptyPortfolio('Teilbetrag', 'EUR')
  depot.positions[0]!.units = 10_000
  depot.positions.push({
    id: 'usd',
    isin: null,
    symbol: 'USDX',
    displayName: 'Dollar-Aktie',
    kind: 'stock',
    group: 'stocks',
    units: 1000,
    targetPercent: 50,
    enabled,
  })
  portfolio.portfolio = depot
  portfolio.loaded = true
  const settings = useSettingsStore()
  settings.loaded = true
  settings.settings.withdrawal = defaultWithdrawal()
  useInstrumentsStore().loaded = true
  vi.spyOn(useQuotesStore(), 'hydrate').mockResolvedValue()
  if (gap !== 'quote') addQuote()
  const client = new StockInfoClient('https://stockinfo.test', async (input) =>
    new URL(String(input)).pathname === '/fx' ? answerFx() : Response.json([]),
  )
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:pathMatch(.*)*', component: { template: '<div />' } }],
  })
  await router.push(`/withdrawal?view=${view}`)
  const page = () => h(NNotificationProvider, null, { default: () => h(WithdrawalView) })
  const dialogs = () => h(NDialogProvider, null, { default: page })
  wrapper = mount(() => h(NMessageProvider, null, { default: dialogs }), {
    global: { plugins: [router], provide: { [STOCK_INFO_CLIENT as symbol]: client } },
  })
  await flushPromises()
  return wrapper
}

beforeEach(() => setActivePinia(createPinia()))

const initialLocale = i18n.global.locale.value
afterEach(() => {
  wrapper?.unmount()
  wrapper = null
  i18n.global.locale.value = initialLocale
  vi.restoreAllMocks()
})

const digits = (text: string) => text.replace(/[^\d]/g, '')

describe('Unvollständiger Depotwert', () => {
  it.each<[Gap, AppLocale, string, string]>([
    ['quote', 'de', 'Depotwert unvollständig', 'Ohne Kurs: Dollar-Aktie.'],
    ['rate', 'de', 'Depotwert unvollständig', 'Ohne Wechselkurs: Dollar-Aktie (USD).'],
    ['quote', 'en', 'Portfolio value incomplete', 'Without a price: Dollar-Aktie.'],
    ['rate', 'en', 'Portfolio value incomplete', 'Without an exchange rate: Dollar-Aktie (USD).'],
  ])('fehlt ein %s, sagen es auf %s beide Bereiche', async (gap, locale, title, reason) => {
    const current = await open(gap, 'current', locale)
    expect(digits(current.get('.plan__fixed .kpi__value').text())).toBe('400')
    for (const page of [current, await open(gap, 'simulate', locale)]) {
      const notice = page.get('.withdrawal__partial').text()
      expect(notice).toContain(title)
      expect(notice).toContain(reason)
    }
  })

  it('rechnet mit allen Kursen vollständig und ohne Hinweis', async () => {
    const page = await open('quote')
    expect(page.find('.withdrawal__partial').exists()).toBe(true)
    addQuote()
    await vi.waitFor(() => expect(digits(page.get('.plan__fixed .kpi__value').text())).toBe('4000'))
    expect(page.find('.withdrawal__partial').exists()).toBe(false)
  })

  it('zeigt keinen Betrag, solange der Wechselkurs noch geladen wird', async () => {
    const page = await open('none')
    page.unmount()
    setActivePinia(createPinia())
    let arrive!: (response: Response) => void
    const pending = new Promise<Response>((resolve) => (arrive = resolve))
    const opening = open('none')
    answerFx = () => pending
    const loading = await opening
    expect(loading.text()).toContain('Depotwert wird geladen')
    expect(loading.find('.plan__fixed').exists()).toBe(false)
    arrive(rate())
    await flushPromises()
    expect(digits(loading.get('.plan__fixed .kpi__value').text())).toBe('4000')
  })

  it('warnt nicht bei abgeschalteter Position und nicht bei eigenem Basisbetrag', async () => {
    const disabled = await open('quote', 'current', 'de', false)
    expect(disabled.find('.withdrawal__partial').exists()).toBe(false)
    disabled.unmount()

    const page = await open('quote', 'simulate')
    useSettingsStore().settings.withdrawal.baseAmount = 100_000
    await flushPromises()
    expect(page.find('.withdrawal__partial').exists()).toBe(false)
  })

  it.each(['250.000', '250000', '250.000,00'])(
    'liest den Basisbetrag %s als 250000 (T-225)',
    async (typed) => {
      const input = (await open('none', 'simulate')).get('.withdrawal__base input')
      await input.setValue(typed)
      await input.trigger('blur')
      // Gespeichert wird leicht verzögert.
      const store = useSettingsStore()
      await vi.waitFor(() => expect(store.settings.withdrawal.baseAmount).not.toBeNull())
      expect(store.settings.withdrawal.baseAmount).toBe(250_000)
    },
  )

  it('hält den Teilbetrag nicht als Startbetrag eines Plans fest', async () => {
    const page = await open('rate')
    const create = page.findAll('button').find((button) => button.text().includes('Plan'))!
    expect(create.text()).toBe('Plan ohne Startbetrag beginnen')
    await create.trigger('click')
    await flushPromises()
    expect(page.find('.plan__start-amount').exists()).toBe(true)
    expect(page.get('.plan__fixed').text()).not.toMatch(/\d/)
    // Zuerst sucht die Seite einen Januarwert, dann fragt sie nach dem Betrag.
    await vi.waitFor(() => expect(page.get('.plan__missing').text()).toContain('Startbetrag'))
  })
})
