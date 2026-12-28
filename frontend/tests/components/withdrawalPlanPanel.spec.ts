/**
 * Hinweise an „Dieses Jahr“ der Entnahmeseite (T-188).
 *
 * Der Plan rechnet mit dem Stand vom Januar. Hat die App ihn nicht
 * aufgezeichnet, entsteht er aus Januarkursen und heutigem Bestand. Beides
 * weicht vom Dashboard ab; die Karte nennt deshalb Herkunft und heutigen Wert.
 * Reicht das Depot nicht für den geplanten Betrag, steht statt einer Grenze
 * der Depotwert da.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { deleteDB } from 'idb'
import WithdrawalPlanPanel from '@/components/WithdrawalPlanPanel.vue'
import { STOCK_INFO_CLIENT, type StockInfoClient } from '@/api/stockinfo/client'
import { closeDb, DB_NAME } from '@/db/schema'
import { emptyPortfolio } from '@/db/seed'
import type { RebalancingResult } from '@/domain/rebalancing'
import type { HistoryPoint } from '@/domain/sparkline'
import { i18n, type AppLocale } from '@/i18n'
import { usePortfolioStore } from '@/stores/portfolio'
import { defaultWithdrawal } from '@/stores/settings'
import type {
  Position,
  WithdrawalPlanEntry,
  WithdrawalSettings,
  WithdrawalStrategyKey,
} from '@/types/portfolio'

const year = new Date().getFullYear()
const recorded = vi.hoisted(() => ({ points: [] as { date: string; close: number }[] }))

vi.mock('@/data/repository', () => import('../helpers/localRepositories'))
vi.mock('@/stores/valueHistory', () => ({
  useValueHistoryStore: () => ({
    ensure: async () => undefined,
    loaded: true,
    snapshotLine: recorded.points,
  }),
}))

const rules = {
  ratePercent: 4,
  inflationAdjusted: true,
  inflationPercent: 2,
  dynamicRatePercent: 4,
  ceilingPercent: 5,
  floorPercent: 2.5,
}

const positions: Position[] = [
  { symbol: 'AAA', units: 1000 },
  { symbol: 'BBB', units: 500 },
].map(({ symbol, units }) => ({
  id: symbol,
  isin: null,
  symbol,
  displayName: symbol,
  kind: 'etf',
  group: 'stocks',
  units,
  targetPercent: 50,
  enabled: true,
}))

/** Was die Karte speichern ließ. */
let saved: Partial<WithdrawalSettings>[] = []

/** Heute sind beide Papiere zusammen 700.000 wert. */
const valuation = {
  total: 700_000,
  rows: positions.map((position) => ({
    position,
    isActive: true,
    baseCurrency: 'EUR',
    quote: { currency: 'EUR' },
    marketValue: 350_000,
  })),
} as unknown as RebalancingResult

/** Kurse zum Jahresanfang: 1000 × 300 + 500 × 200 = 400.000. */
const histories: Record<string, HistoryPoint[]> = {
  AAA: [
    { date: `${year}-01-02`, close: 300 },
    { date: `${year}-02-02`, close: 350 },
  ],
  BBB: [
    { date: `${year}-01-02`, close: 200 },
    { date: `${year}-02-02`, close: 700 },
  ],
}

/** IndexedDB und Abrufe laufen über mehrere Umläufe. */
async function settle() {
  for (let round = 0; round < 20; round += 1) {
    await new Promise((done) => setTimeout(done, 0))
    await flushPromises()
  }
}

async function render(
  locale: AppLocale,
  years: WithdrawalPlanEntry[] = [],
  papers: Record<string, HistoryPoint[]> = {},
  owner?: string,
  gate: Promise<void> = Promise.resolve(),
) {
  i18n.global.locale.value = locale
  const portfolio = usePortfolioStore()
  portfolio.portfolio = emptyPortfolio('Test', 'EUR')
  portfolio.portfolio.positions.push(...positions)
  const client = {
    getDailyHistoryBySymbol: async (symbol: string) => {
      await gate
      return papers[symbol] ?? []
    },
  } as unknown as StockInfoClient
  const withdrawal: WithdrawalSettings = {
    ...defaultWithdrawal(),
    ...rules,
    plan: {
      portfolioId: owner ?? portfolio.portfolio.id,
      startYear: year - 1,
      startAmount: 500_000,
      rules,
      years,
    },
  }
  const wrapper: VueWrapper<InstanceType<typeof WithdrawalPlanPanel>> = mount(WithdrawalPlanPanel, {
    props: {
      withdrawal,
      valuation,
      currency: 'EUR',
      formatMoney: (value: number) => String(Math.round(value)),
      // Wie die Seite: Geändertes kommt als Annahme zurück.
      onChange: (changes: Partial<WithdrawalSettings>) => {
        saved.push(changes)
        void wrapper.setProps({ withdrawal: { ...wrapper.props('withdrawal'), ...changes } })
      },
    },
    global: { provide: { [STOCK_INFO_CLIENT as symbol]: client } },
  })
  await settle()
  return wrapper
}

beforeEach(async () => {
  setActivePinia(createPinia())
  recorded.points = []
  saved = []
  await closeDb()
  await deleteDB(DB_NAME)
})

const initialLocale = i18n.global.locale.value
afterEach(async () => {
  i18n.global.locale.value = initialLocale
  await closeDb()
})

describe('Depotwert vor der Entnahme', () => {
  it.each<[AppLocale, string]>([
    ['de', 'Stand vom Januar, heute 700000'],
    ['en', 'As of January, today 700000'],
  ])('nimmt auf %s den aufgezeichneten Januarwert und nennt ihn', async (locale, expected) => {
    recorded.points = [{ date: `${year}-01-05`, close: 440_000 }]
    const card = (await render(locale, [], histories)).get('.plan__value')
    expect(card.text()).toContain('440000')
    expect(card.text()).toContain(expected)
  })

  it.each<[AppLocale, string]>([
    ['de', 'aus Januarkursen und heutigem Bestand, heute 700000'],
    ['en', 'from January prices and today’s holdings, today 700000'],
  ])('rechnet ihn auf %s ohne Aufzeichnung zurück', async (locale, expected) => {
    // Nur ein Tageswert vom Sommer: Die App war im Januar nicht offen.
    recorded.points = [{ date: `${year}-07-01`, close: 650_000 }]
    const panel = await render(locale, [], histories)
    expect(panel.get('.plan__value').text()).toContain('400000')
    expect(panel.get('.plan__value').text()).toContain(expected)
    // Ziel 4 % von 400.000 = 16.000; Untergrenze 20.000 × 1,02 × 0,975.
    expect(panel.get('.plan__dynamic').text()).toContain('19890')
    // Einmal ermittelt, im Plan festgehalten.
    expect(saved).toHaveLength(1)
    expect(saved[0]!.plan!.years).toEqual([
      { year, value: 400_000, source: 'computed', withdrawn: null },
    ])
  })

  it.each<[AppLocale, string, string]>([
    ['de', 'offen', `vom Januar ${year}`],
    ['en', 'open', `of January ${year}`],
  ])('lässt ihn auf %s offen, wenn Kurse fehlen, und bittet darum', async (locale, open, ask) => {
    const panel = await render(locale, [], { AAA: histories.AAA! })
    expect(panel.get('.plan__value').text()).toContain(open)
    expect(panel.get('.plan__dynamic').text()).toContain(open)
    // Die x%-Strategie braucht den Depotwert nicht: 20.000 × 1,02.
    expect(panel.get('.plan__fixed').text()).toContain('20400')
    expect(panel.get('.plan__missing').text()).toContain(ask)
    expect(panel.get('.plan__current').text()).not.toContain('700000')
    expect(saved).toEqual([])
  })

  it('schreibt mit einer Entnahme keinen Depotwert fest', async () => {
    const panel = await render('de', [], { AAA: histories.AAA! })
    const input = panel.get('.plan__cell-withdrawn input')
    await input.setValue('15000')
    await input.trigger('blur')
    expect(saved.at(-1)!.plan!.years).toEqual([
      { year, value: null, source: null, withdrawn: 15_000 },
    ])
  })

  it('ergänzt nichts aus einem anderen Depot als dem des Plans', async () => {
    usePortfolioStore().all = [{ id: 'owner', name: 'Altersdepot' }] as ReturnType<
      typeof usePortfolioStore
    >['all']
    const panel = await render('de', [], histories, 'owner')
    expect(saved).toEqual([])
    expect(panel.get('.plan__missing').text()).toContain('Altersdepot')
  })

  it('ergänzt auch nichts, wenn es das Depot des Plans nicht mehr gibt', async () => {
    const panel = await render('de', [], histories, 'gone')
    expect(saved).toEqual([])
    expect(panel.get('.plan__missing').text()).toContain('gibt es hier nicht')
  })

  it('nennt bei fremdem Depot nicht dessen heutigen Wert', async () => {
    const kept = [{ year, value: 400_000, source: 'computed' as const, withdrawn: null }]
    const card = (await render('de', kept, histories, 'gone')).get('.plan__value')
    expect(card.text()).toContain('400000')
    expect(card.text()).not.toContain('700000')
  })

  it('schreibt bei fremdem Depot mit einer Entnahme keinen Depotwert fest', async () => {
    const panel = await render('de', [], histories, 'gone')
    const input = panel.get('.plan__cell-withdrawn input')
    await input.setValue('15000')
    await input.trigger('blur')
    expect(saved.at(-1)!.plan!.years).toEqual([
      { year, value: null, source: null, withdrawn: 15_000 },
    ])
    expect(panel.get('.plan__value').text()).toContain('offen')
  })

  it('ergänzt den Januarwert, wenn die Entnahme während des Ladens eingetragen wird', async () => {
    let release = () => {}
    const gate = new Promise<void>((done) => (release = done))
    const panel = await render('de', [], histories, undefined, gate)
    expect(panel.get('.plan__missing').text()).toContain('wird ermittelt')
    const input = panel.get('.plan__cell-withdrawn input')
    await input.setValue('15000')
    await input.trigger('blur')
    expect(saved.at(-1)!.plan!.years[0]).toMatchObject({ value: null, withdrawn: 15_000 })
    release()
    await settle()
    expect(saved.at(-1)!.plan!.years).toEqual([
      { year, value: 400_000, source: 'computed', withdrawn: 15_000 },
    ])
  })

  it('ermittelt einen geleerten Depotwert neu, auch mit eingetragener Entnahme', async () => {
    const entered = [{ year, value: 450_000, source: null, withdrawn: 15_000 }]
    const panel = await render('de', entered, histories)
    const input = panel.get('.plan__cell-value input')
    await input.setValue('')
    await input.trigger('blur')
    await settle()
    expect(saved.at(-1)!.plan!.years).toEqual([
      { year, value: 400_000, source: 'computed', withdrawn: 15_000 },
    ])
  })

  it('nennt keine Herkunft bei einem eingetragenen Wert', async () => {
    const entered = [{ year, value: 450_000, source: null, withdrawn: null }]
    const card = (await render('de', entered, histories)).get('.plan__value')
    expect(card.text()).toContain('450000')
    expect(card.text()).not.toContain('Januar')
  })
})

it('erklärt einen vom Depotwert gedeckelten Betrag', async () => {
  const panel = await render('de', [{ year, value: 10_000, source: null, withdrawn: null }])
  expect(panel.get('.plan__dynamic').text()).toContain('10000')
  expect(panel.get('.plan__limit').text()).toContain('nur noch 10000')
  expect(panel.get('.plan__cell-dynamic').text()).toContain('ganzer Depotwert')
})

describe('Bevorzugte Strategie (T-193)', () => {
  const known = [{ year, value: 400_000, source: null, withdrawn: null }]
  async function renderPreferred(
    locale: AppLocale,
    preferredStrategy: WithdrawalStrategyKey,
    years: WithdrawalPlanEntry[] = known,
  ) {
    const panel = await render(locale, years)
    await panel.setProps({ withdrawal: { ...panel.props('withdrawal'), preferredStrategy } })
    return panel
  }
  const strategies = (panel: VueWrapper) =>
    panel.findAll('.plan__kpis > .kpi').map((card) => card.get('.kpi__label').text())
  const columns = (panel: VueWrapper) => panel.findAll('thead th').map((cell) => cell.text())

  it('zeigt nur sie und blendet die andere auf Wunsch gekennzeichnet ein', async () => {
    const panel = await renderPreferred('de', 'fixed')
    expect(strategies(panel)).toEqual(['x%-Strategie', 'Depotwert vor der Entnahme'])
    expect(columns(panel)).not.toContain('Vanguard Dynamic Spending')
    // Auch Grenzen, Regeln und Hinweise der anderen Strategie bleiben weg.
    expect(panel.text()).not.toContain('Dynamic Spending')

    const button = panel.get('.plan__other button')
    expect(button.text()).toBe('Andere Strategie anzeigen')
    await button.trigger('click')
    expect(strategies(panel)).toEqual([
      'x%-Strategie · bevorzugt',
      'Vanguard Dynamic Spending',
      'Depotwert vor der Entnahme',
    ])
    expect(columns(panel)).toContain('Vanguard Dynamic Spending')

    await button.trigger('click')
    expect(strategies(panel)).toHaveLength(2)
  })

  it.each<[AppLocale, string]>([
    ['de', `vom Januar ${year}`],
    ['en', `of January ${year}`],
  ])('verlangt auf %s für die x%-Strategie keinen Januarwert', async (locale, january) => {
    const panel = await renderPreferred(locale, 'fixed', [])
    expect(panel.get('.plan__fixed').text()).toContain('20400')
    expect(panel.get('.plan__missing').text()).toContain(january)
    expect(panel.text()).not.toContain('Dynamic Spending')

    // Eingeblendet braucht Dynamic Spending den Wert, und die Hinweise sagen es.
    await panel.get('.plan__other button').trigger('click')
    expect(panel.get('.plan__missing').text()).toContain('Dynamic Spending')
    expect(panel.get('.plan__hint').text()).toContain('Dynamic Spending')
  })

  it('verlinkt Infos nur zu den gezeigten Strategien (T-195)', async () => {
    const panel = await renderPreferred('de', 'fixed')
    const infoLinks = { fixed: 'https://example.org/fix', dynamic: 'https://example.org/dynamisch' }
    await panel.setProps({ withdrawal: { ...panel.props('withdrawal'), infoLinks } })
    const targets = () => panel.findAll('a').map((link) => link.attributes('href'))
    expect(targets()).toEqual([infoLinks.fixed])
    await panel.get('.plan__other button').trigger('click')
    expect(targets()).toEqual([infoLinks.fixed, infoLinks.dynamic])
  })

  it('stellt Dynamic Spending voran, wenn sie bevorzugt ist', async () => {
    const panel = await renderPreferred('en', 'dynamic')
    expect(strategies(panel)[0]).toBe('Vanguard Dynamic Spending')
    expect(panel.get('.plan__rules').text()).not.toContain('x% strategy')
    await panel.get('.plan__other button').trigger('click')
    expect(strategies(panel).slice(0, 2)).toEqual([
      'Vanguard Dynamic Spending · preferred',
      'x% strategy',
    ])
  })

  it('zeigt ohne Festlegung beide gleichrangig', async () => {
    const panel = await render('de', known)
    expect(strategies(panel).slice(0, 2)).toEqual(['x%-Strategie', 'Vanguard Dynamic Spending'])
    expect(panel.find('.plan__other').exists()).toBe(false)
  })
})
