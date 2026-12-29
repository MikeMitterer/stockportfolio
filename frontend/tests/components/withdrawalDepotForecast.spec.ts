/** Prognose mit den Schwankungen des eigenen Depots (T-223): Quelle, Hinweis und Schalter. */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'
import type { BacktestInput, ValueSnapshot } from '@/domain/portfolioHistory'

const backtest = {
  inputs: ref<BacktestInput[]>([]),
  fxLoading: ref(false),
  historiesComplete: ref(true),
  loadHistories: vi.fn(async () => undefined),
}
vi.mock('@/data/repository', () => import('../helpers/localRepositories'))
vi.mock('@/composables/usePortfolioBacktest', () => ({ usePortfolioBacktest: () => backtest }))

import SwitchField from '@/components/SwitchField.vue'
import WithdrawalDepotForecast from '@/components/WithdrawalDepotForecast.vue'
import WithdrawalForecast from '@/components/WithdrawalForecast.vue'
import { emptyPortfolio } from '@/db/seed'
import { i18n } from '@/i18n'
import { usePortfolioStore } from '@/stores/portfolio'
import { useValueHistoryStore } from '@/stores/valueHistory'

const DAY = 86_400_000
const annualReturns = [0.2, -0.3, 0.1, null, 0.15]

/** Drei Jahre Tageskurse, deren Logarithmus mit dieser Stärke schwingt. */
const daily = (strength: number) =>
  Array.from({ length: 1096 }, (_, index) => ({
    date: new Date(Date.UTC(2021, 0, 1) + index * DAY).toISOString().slice(0, 10),
    close: 1000 * Math.exp(strength * Math.sin(index / 50)),
  }))

const imported = (strength: number): ValueSnapshot[] =>
  daily(strength).map(({ date, close }) => ({
    date,
    total: close,
    transfers: 0,
    imported: true,
    currency: 'EUR',
  }))

async function render(snapshots: ValueSnapshot[], enabled = true) {
  const history = useValueHistoryStore()
  history.snapshots = snapshots
  vi.spyOn(history, 'ensure').mockResolvedValue()
  const wrapper = mount(WithdrawalDepotForecast, {
    props: {
      years: [],
      rules: {} as never,
      strategies: ['fixed'],
      foreign: false,
      total: 1000,
      incomplete: false,
      valueLoading: false,
      basisNote: null,
      annualReturns,
      indexCloses: daily(0.2),
      valuation: null,
      baseCurrency: 'EUR',
      enabled,
      basisName: 'MSCI World',
      formatMoney: String,
    },
    global: {
      plugins: [i18n],
      stubs: {
        WithdrawalForecast: {
          template: '<div><slot name="basis" /></div>',
          props: ['annualReturns', 'basisNote'],
        },
      },
    },
  })
  const shown = () => ({
    returns: wrapper
      .findComponent(WithdrawalForecast)
      .props('annualReturns') as typeof annualReturns,
    hint: wrapper.findComponent(SwitchField).props('hint'),
  })
  return { wrapper, shown }
}

beforeEach(() => {
  setActivePinia(createPinia())
  i18n.global.locale.value = 'de'
  usePortfolioStore().portfolio = emptyPortfolio('Depot', 'EUR')
  backtest.inputs.value = []
  backtest.historiesComplete.value = true
  backtest.fxLoading.value = false
})

describe('Prognose mit der Schwankung des Depots', () => {
  it('misst an importierten Tageswerten und nennt Index, Zeitraum und Verhältnis', async () => {
    const { wrapper, shown } = await render(imported(0.1))
    // Bis die Daten da sind, stehen keine vorläufigen Werte da.
    expect(shown().returns).toBeNull()
    await flushPromises()
    expect(shown().hint).toContain('etwa 50 % so stark wie MSCI World')
    expect(shown().hint).toMatch(
      /von 31\.0?1\.2021 bis 0?1\.0?1\.2024|von 31\.0?1\.2021 bis 31\.12\.2023/,
    )
    expect(shown().hint).toContain('importierten Tageswerten')
    expect(shown().hint).toContain('zu günstig')
    expect(shown().returns[1]).toBeGreaterThan(-0.3)
    await wrapper.findComponent(SwitchField).vm.$emit('update:modelValue', false)
    expect(wrapper.emitted('toggle')).toEqual([[false]])
  })

  it('schätzt ohne Import aus den heutigen Beständen', async () => {
    backtest.inputs.value = [{ units: 2, points: daily(0.3) }]
    const { shown } = await render([])
    await flushPromises()
    expect(shown().hint).toContain('etwa 150 % so stark')
    expect(shown().hint).toContain('Geschätzt')
    expect(shown().hint).not.toContain('zu günstig')
    expect(shown().returns[1]).toBeLessThan(-0.3)
  })

  it('bleibt beim Index, wenn einer Position der Verlauf fehlt', async () => {
    backtest.inputs.value = [{ units: 2, points: daily(0.3) }]
    backtest.historiesComplete.value = false
    const { shown } = await render(imported(0.1).slice(0, 200))
    await flushPromises()
    expect(shown().hint).toContain('24 gemeinsame Monate')
    expect(shown().hint).toContain('vergleichbar sind 5')
    expect(shown().returns).toEqual(annualReturns)
  })

  it('bleibt stehen, wenn ein überholter Abruf verspätet endet', async () => {
    const { shown } = await render(imported(0.1))
    await flushPromises()
    const portfolios = usePortfolioStore()
    const first = portfolios.portfolio
    let finish!: () => void
    backtest.loadHistories.mockReturnValueOnce(
      new Promise<undefined>((resolve) => (finish = () => resolve(undefined))),
    )
    portfolios.portfolio = emptyPortfolio('Zweites', 'EUR')
    await flushPromises()
    expect(shown().returns).toBeNull()
    portfolios.portfolio = first
    await flushPromises()
    finish()
    await flushPromises()
    expect(shown().hint).toContain('etwa 50 %')
    expect(shown().returns).not.toBeNull()
  })

  it('rechnet ausgeschaltet mit dem Index und lädt nichts', async () => {
    backtest.loadHistories.mockClear()
    const { shown } = await render(imported(0.1), false)
    await flushPromises()
    expect(shown().hint).toContain('nicht wie dein Depot')
    expect(shown().returns).toEqual(annualReturns)
    expect(backtest.loadHistories).not.toHaveBeenCalled()
  })
})
