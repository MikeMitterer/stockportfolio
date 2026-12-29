/**
 * Hinweise an „Dieses Jahr“ der Entnahmeseite (T-188).
 *
 * Der Plan rechnet mit dem Stand vom Januar. Hat die App ihn nicht
 * aufgezeichnet, bietet sie eine Schätzung aus Januarkursen und heutigem
 * Bestand an und rechnet erst nach der Übernahme damit (T-200). Beides
 * weicht vom Dashboard ab; die Karte nennt deshalb Herkunft und heutigen Wert.
 * Reicht das Depot nicht für den geplanten Betrag, steht statt einer Grenze
 * der Depotwert da.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, type DOMWrapper, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { deleteDB } from 'idb'
import WithdrawalPlanPanel from '@/components/WithdrawalPlanPanel.vue'
import { STOCK_INFO_CLIENT, type StockInfoClient } from '@/api/stockinfo/client'
import { closeDb, DB_NAME } from '@/db/schema'
import { emptyPortfolio } from '@/db/seed'
import { setFormatterLocale } from '@/domain/formatters'
import type { RebalancingResult } from '@/domain/rebalancing'
import type { HistoryPoint } from '@/domain/sparkline'
import { i18n, type AppLocale } from '@/i18n'
import { LOCALES } from '@/stores/locale'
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
vi.mock('vue-router', () => ({
  useRouter: () => ({ resolve: () => ({ href: '#/method' }) }),
}))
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

const startYear = year - 1
const start: WithdrawalPlanEntry = {
  year: startYear,
  value: 500_000,
  source: null,
  withdrawn: null,
  inflationPercent: null,
}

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

/** Was zuletzt zu einem Jahr gespeichert wurde. */
const savedYear = (wanted: number) =>
  saved.at(-1)!.plan!.years.find((entry) => entry.year === wanted)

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
  setFormatterLocale(LOCALES[locale].numberLocale)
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
      startYear,
      rules,
      years: years.some((entry) => entry.year === startYear)
        ? years
        : [{ ...start, year: startYear }, ...years],
    },
  }
  const wrapper: VueWrapper<InstanceType<typeof WithdrawalPlanPanel>> = mount(WithdrawalPlanPanel, {
    props: {
      withdrawal,
      valuation,
      missing: [],
      missingLoading: false,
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
    expect(card.find('.ux-hint__trigger').exists()).toBe(true)
  })

  it.each<[AppLocale, string, string]>([
    ['de', 'Schätzung 400000', 'geschätzt aus Januarkursen und heutigem Bestand, heute 700000'],
    ['en', 'Estimate 400000', 'estimated from January prices and today’s holdings, today 700000'],
  ])('bietet auf %s ohne Aufzeichnung eine Schätzung an', async (locale, offer, origin) => {
    // Nur ein Tageswert vom Sommer: Die App war im Januar nicht offen.
    recorded.points = [{ date: `${year}-07-01`, close: 650_000 }]
    const panel = await render(locale, [], histories)
    const button = panel.get('.plan__estimate')
    expect(button.text()).toBe(offer)
    expect(button.attributes('aria-label')).toContain(String(year))
    expect(panel.get('.plan__open-years').text()).toContain(String(year))
    // Ohne Übernahme rechnet nichts damit.
    expect(panel.get('.plan__value').text()).not.toContain('400000')
    expect(panel.get('.plan__dynamic').text()).not.toMatch(/\d/)
    expect(saved).toEqual([])

    await button.trigger('click')
    await settle()
    expect(savedYear(year)).toMatchObject({ value: 400_000, source: 'estimated' })
    expect(panel.get('.plan__value').text()).toContain(origin)
    // Ziel 4 % von 400.000 = 16.000; Untergrenze 20.000 × 1,02 × 0,975.
    expect(panel.get('.plan__dynamic').text()).toContain('19890')
    expect(panel.find('.plan__open-years').exists()).toBe(false)
    expect(panel.find('.plan__estimate').exists()).toBe(false)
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

  it.each(['250.000', '250000', '250.000,00'])(
    'liest %s in jedem Betragsfeld des Plans als 250000 (T-225)',
    async (typed) => {
      const panel = await render('de', [], { AAA: histories.AAA! })
      const isCurrent = (row: DOMWrapper<Element>) => row.text().startsWith(String(year))
      const cells = panel.findAll('.plan__row').find(isCurrent)!
      const type = async (input: Pick<DOMWrapper<Element>, 'setValue' | 'trigger'>) => {
        await input.setValue(typed)
        await input.trigger('blur')
      }
      await type(cells.get('.plan__cell-value input'))
      await type(cells.get('.plan__cell-withdrawn input'))
      await type(panel.get('.plan__start-amount input'))
      expect(savedYear(year)).toMatchObject({ value: 250_000, withdrawn: 250_000 })
      expect(savedYear(startYear)).toMatchObject({ value: 250_000 })
    },
  )

  it('schreibt mit einer Entnahme keinen Depotwert fest', async () => {
    const panel = await render('de', [], { AAA: histories.AAA! })
    const input = panel.get('.plan__cell-withdrawn input')
    await input.setValue('15000')
    await input.trigger('blur')
    expect(savedYear(year)).toMatchObject({ value: null, source: null, withdrawn: 15_000 })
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
    const kept = [
      {
        year,
        value: 400_000,
        source: 'estimated' as const,
        withdrawn: null,
        inflationPercent: null,
      },
    ]
    const card = (await render('de', kept, histories, 'gone')).get('.plan__value')
    expect(card.text()).toContain('400000')
    expect(card.text()).not.toContain('700000')
    expect(card.find('.ux-hint__trigger').exists()).toBe(false)
  })

  it('schreibt bei fremdem Depot mit einer Entnahme keinen Depotwert fest', async () => {
    const panel = await render('de', [], histories, 'gone')
    const input = panel.get('.plan__cell-withdrawn input')
    await input.setValue('15000')
    await input.trigger('blur')
    expect(savedYear(year)).toMatchObject({ value: null, source: null, withdrawn: 15_000 })
    expect(panel.get('.plan__value').text()).toContain('offen')
  })

  it('ergänzt den aufgezeichneten Wert, wenn die Entnahme während des Ladens eingetragen wird', async () => {
    recorded.points = [{ date: `${year}-01-05`, close: 440_000 }]
    let release = () => {}
    const gate = new Promise<void>((done) => (release = done))
    const panel = await render('de', [], histories, undefined, gate)
    expect(panel.get('.plan__missing').text()).toContain('wird ermittelt')
    const input = panel.get('.plan__cell-withdrawn input')
    await input.setValue('15000')
    await input.trigger('blur')
    expect(savedYear(year)).toMatchObject({ value: null, withdrawn: 15_000 })
    release()
    await settle()
    expect(savedYear(year)).toMatchObject({ value: 440_000, source: 'recorded', withdrawn: 15_000 })
  })

  it('holt für einen geleerten Depotwert den aufgezeichneten zurück', async () => {
    recorded.points = [{ date: `${year}-01-05`, close: 440_000 }]
    const entered = [
      { year, value: 450_000, source: null, withdrawn: 15_000, inflationPercent: null },
    ]
    const panel = await render('de', entered, histories)
    const input = panel.get('.plan__cell-value input')
    await input.setValue('')
    await input.trigger('blur')
    await settle()
    expect(savedYear(year)).toMatchObject({ value: 440_000, source: 'recorded', withdrawn: 15_000 })
  })

  it('nennt keine Herkunft bei einem eingetragenen Wert', async () => {
    const entered = [
      { year, value: 450_000, source: null, withdrawn: null, inflationPercent: null },
    ]
    const card = (await render('de', entered, histories)).get('.plan__value')
    expect(card.text()).toContain('450000')
    expect(card.text()).not.toContain('Januar')
  })
})

describe('Startjahr und Startbetrag (T-200)', () => {
  const known = [{ year, value: 400_000, source: null, withdrawn: null, inflationPercent: null }]
  const enter = async (panel: VueWrapper, selector: string, value: string) => {
    const input = panel.get(`${selector} input`)
    await input.setValue(value)
    await input.trigger('blur')
    await settle()
  }

  it('fragt nach dem Startbetrag eines früheren Jahres, statt den alten zu behalten', async () => {
    const panel = await render('de', known)
    await enter(panel, '.plan__start-year', String(year - 5))
    expect(panel.get('.plan__fixed').text()).toContain('offen')
    expect(panel.get('.plan__missing').text()).toContain(`Startjahr ${year - 5}`)
    expect(panel.get('.plan__open-years').text()).toContain(`${year - 5}–${year - 2}`)
    expect(panel.get('.plan__open-years').text()).toContain('Depotauszug')

    await enter(panel, '.plan__start-amount', '250000')
    expect(savedYear(year - 5)).toMatchObject({ value: 250_000, source: null })
    expect(savedYear(startYear)).toMatchObject({ value: 500_000 })
    // 10.000 mit fünfmal 2 % Inflation.
    expect(panel.get('.plan__fixed').text()).toContain('11041')

    await enter(panel, '.plan__start-year', String(startYear))
    expect(panel.get('.plan__fixed').text()).toContain('20400')
  })

  it('verlangt für die x%-Strategie nur den Startbetrag', async () => {
    const panel = await render('de', known)
    await panel.setProps({
      withdrawal: { ...panel.props('withdrawal'), preferredStrategy: 'fixed' },
    })
    await enter(panel, '.plan__start-year', String(year - 5))
    expect(panel.get('.plan__open-years').text()).toContain(`${year - 5}.`)
    expect(panel.get('.plan__open-years').text()).not.toContain('–')
  })
})

describe('Inflation je Jahr (T-200)', () => {
  const known = [{ year, value: 700_000, source: null, withdrawn: null, inflationPercent: null }]

  it.each<[AppLocale, string, string, string, string]>([
    ['de', '7,8', 'Annahme 2,0', 'Inflation 2,0', 'Inflation laut Tabelle'],
    ['en', '7.8', 'Assumed 2.0', 'inflation 2.0', 'inflation as in the table'],
  ])('rechnet auf %s mit der eingetragenen Rate', async (locale, typed, assumed, before, after) => {
    const panel = await render(locale, known)
    const input = panel.get('.plan__cell-inflation input')
    expect(input.attributes('placeholder')).toContain(assumed)
    expect(input.attributes('aria-label')).toContain(`${year - 1}`)
    expect(panel.get('.plan__rules').text()).toContain(before)

    await input.setValue(typed)
    await input.trigger('blur')
    await settle()
    expect(savedYear(year)).toMatchObject({ inflationPercent: 7.8, value: 700_000 })
    expect((input.element as HTMLInputElement).value).toBe(typed)
    expect(panel.get('.plan__fixed').text()).toContain('21560')
    // Obergrenze: 20.000 × 1,078 × 1,05.
    expect(panel.get('.plan__dynamic').text()).toContain('22638')
    expect(panel.get('.plan__rules').text()).toContain(after)
  })

  it('nennt die Annahme, solange noch Jahre ohne Eintrag dabei sind', async () => {
    const years = [
      { ...start, year: year - 2 },
      { ...start, inflationPercent: 6 },
      { ...known[0]! },
    ]
    const panel = await render('de', years)
    const input = panel.get('.plan__start-year input')
    await input.setValue(String(year - 2))
    await input.trigger('blur')
    await settle()
    expect(panel.get('.plan__rules').text().replaceAll('\u00a0', ' ')).toContain(
      'Inflation laut Tabelle, sonst 2,0 %.',
    )
  })

  it('blendet die Spalte aus, wenn die Inflation nichts bewirkt', async () => {
    const panel = await render('de', known)
    const withdrawal = panel.props('withdrawal')
    await panel.setProps({
      withdrawal: {
        ...withdrawal,
        preferredStrategy: 'fixed',
        plan: { ...withdrawal.plan!, rules: { ...rules, inflationAdjusted: false } },
      },
    })
    expect(panel.find('.plan__cell-inflation').exists()).toBe(false)
  })
})

it('erklärt einen vom Depotwert gedeckelten Betrag', async () => {
  const panel = await render('de', [
    { year, value: 10_000, source: null, withdrawn: null, inflationPercent: null },
  ])
  expect(panel.get('.plan__dynamic').text()).toContain('10000')
  expect(panel.get('.plan__limit').text()).toContain('nur noch 10000')
  expect(panel.get('.plan__cell-dynamic').text()).toContain('ganzer Depotwert')
})

describe('Werte des Plans (T-208)', () => {
  const enter = async (panel: VueWrapper, field: string, value: string) => {
    const input = panel.get(`${field} input`)
    await input.setValue(value)
    await input.trigger('blur')
    await flushPromises()
  }
  const copy = (panel: VueWrapper) => panel.get('.plan-rules__copy button').trigger('click')

  it('ändert nur den Plan und rechnet sofort damit', async () => {
    const panel = await render('de')
    await enter(panel, '.plan-rules__rate', '6')
    expect(saved).toHaveLength(1)
    expect(Object.keys(saved[0]!)).toEqual(['plan'])
    expect(saved[0]!.plan!.rules).toEqual({ ...rules, ratePercent: 6 })
    // 6 % von 500.000, ein Jahr mit 2 % Inflation.
    expect(panel.get('.plan__fixed').text()).toContain('30600')
  })

  it('überträgt auf Knopfdruck und bleibt danach von der Simulation unabhängig', async () => {
    const panel = await render('de')
    await enter(panel, '.plan-rules__rate', '6')
    await copy(panel)
    expect(saved.at(-1)).toEqual({ ...rules, ratePercent: 6 })
    expect(panel.get('.plan-rules__copy [role="status"]').text()).toContain('Übernommen')

    await panel.setProps({ withdrawal: { ...panel.props('withdrawal'), ratePercent: 3 } })
    expect(panel.get('.plan__fixed').text()).toContain('30600')
  })

  it('zeigt und überträgt nur Werte der angezeigten Strategie', async () => {
    const panel = await render('de')
    const { plan } = panel.props('withdrawal')
    await panel.setProps({
      withdrawal: {
        ...panel.props('withdrawal'),
        preferredStrategy: 'fixed',
        plan: { ...plan!, rules: { ...rules, inflationAdjusted: false } },
      },
    })
    expect(panel.find('.plan-rules__ceiling').exists()).toBe(false)
    await copy(panel)
    // Ohne Anpassung wirkt auch die Inflation nicht und fehlt.
    expect(saved.at(-1)).toEqual({ ratePercent: 4, inflationAdjusted: false })
  })
})

describe('Bevorzugte Strategie (T-193)', () => {
  const known = [{ year, value: 400_000, source: null, withdrawn: null, inflationPercent: null }]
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

describe('Überholter Abruf', () => {
  it('lässt die Schätzung stehen, wenn er verspätet endet', async () => {
    let finish!: (points: HistoryPoint[]) => void
    const late = new Promise<HistoryPoint[]>((resolve) => (finish = resolve))
    const papers = { ...histories, CCC: late as unknown as HistoryPoint[] }
    const panel = await render('de', [], papers)
    expect(panel.find('.plan__estimate').exists()).toBe(true)
    // In einem zweiten Fenster angelegt und gleich wieder gelöscht.
    const { positions: held } = usePortfolioStore().portfolio!
    held.push({ ...positions[0]!, id: 'CCC', symbol: 'CCC' })
    await settle()
    held.pop()
    await settle()
    finish([])
    await settle()
    expect(panel.find('.plan__estimate').exists()).toBe(true)
  })
})
