/**
 * Prognose im Entnahmeplan (T-222): Aussage, Diagramme und Tabelle, und was
 * dasteht, wenn eine Angabe fehlt.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import WithdrawalForecast from '@/components/WithdrawalForecast.vue'
import WithdrawalBandChart from '@/components/WithdrawalBandChart.vue'
import { planYears } from '@/domain/withdrawalPlan'
import { i18n } from '@/i18n'
import { useSettingsStore } from '@/stores/settings'
import type { WithdrawalPlanEntry } from '@/types/portfolio'

vi.mock('@/data/repository', () => import('../helpers/localRepositories'))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), resolve: () => ({ href: '#/method' }) }),
}))

vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    disconnect() {}
  },
)

const year = new Date().getFullYear()
const rules = {
  ratePercent: 4,
  inflationAdjusted: true,
  inflationPercent: 2,
  dynamicRatePercent: 4,
  ceilingPercent: 5,
  floorPercent: 2.5,
}
const annualReturns = Array.from({ length: 240 }, (_, month) => 0.07 + 0.2 * Math.sin(month / 7))

const entry = (at: number, changes: Partial<WithdrawalPlanEntry> = {}): WithdrawalPlanEntry => ({
  year: at,
  value: 500_000,
  source: null,
  withdrawn: null,
  inflationPercent: null,
  ...changes,
})

function render(props: Record<string, unknown> = {}, entries = [entry(year - 1), entry(year)]) {
  return mount(WithdrawalForecast, {
    props: {
      years: planYears({ portfolioId: null, startYear: year - 1, rules, years: entries }, year),
      rules,
      strategies: ['fixed', 'dynamic'],
      foreign: false,
      total: 520_000,
      incomplete: false,
      valueLoading: false,
      annualReturns,
      basisNote: null,
      currency: 'EUR',
      formatMoney: (value: number) => `€ ${Math.round(value)}`,
      ...props,
    },
    slots: { basis: '<p class="basis">MSCI World</p>' },
    global: { plugins: [i18n] },
  })
}

afterEach(() => {
  vi.useRealTimers()
})

beforeEach(() => {
  setActivePinia(createPinia())
  i18n.global.locale.value = 'de'
  useSettingsStore().settings.life = {
    birthDate: `${year - 65}-01-01`,
    lifeExpectancy: 90,
  }
})

describe('Prognose im Entnahmeplan', () => {
  it('nennt jedes Jahr bis zur Lebenserwartung, zuerst die nächsten fünf', async () => {
    const forecast = render()
    const shown = () => forecast.findAll('.forecast__row th').map((cell) => Number(cell.text()))
    expect(shown()).toEqual([1, 2, 3, 4, 5].map((ahead) => year + ahead))
    await forecast.get('.forecast__body button').trigger('click')
    expect(shown()).toHaveLength(25)
    expect(shown().at(-1)).toBe(year + 25)
    expect(forecast.find('input').exists()).toBe(false)
    expect(forecast.find('.basis').exists()).toBe(true)
  })

  it.each(['01-05', '06-14', '06-15', '12-29'])(
    'endet vor wie nach dem Geburtstag im selben Jahr: Stichtag %s',
    async (day) => {
      vi.useFakeTimers({ toFake: ['Date'], now: new Date(`${year}-${day}T12:00:00`) })
      const life = { birthDate: `${year - 65}-06-15`, lifeExpectancy: 95 }
      useSettingsStore().settings.life = life
      const forecast = render()
      await forecast.get('.forecast__body button').trigger('click')
      expect(forecast.findAll('.forecast__row th').at(-1)!.text()).toBe(`${year + 30}`)
      expect(forecast.get('.forecast__lead').text()).toContain(`${year + 30}`)
    },
  )

  it('sagt es, wenn die Lebenserwartung noch in das laufende Jahr fällt', () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(`${year}-01-05T12:00:00`) })
    useSettingsStore().settings.life = { birthDate: `${year - 65}-06-15`, lifeExpectancy: 65 }
    const forecast = render()
    expect(forecast.get('.forecast__missing').text()).toContain(`erreichst du noch ${year}`)
    expect(forecast.findAll('.forecast__row')).toHaveLength(0)
  })

  it('zeichnet bekannte Jahre und danach die Spanne', () => {
    const [value, withdrawal] = render({}, [
      entry(year - 1, { withdrawn: 18_000 }),
      entry(year),
    ]).findAllComponents(WithdrawalBandChart)
    const past = value!.props('series')[0]!.past
    expect(past).toEqual([
      { at: year - 1, value: 500_000 },
      { at: year, value: 500_000 },
    ])
    expect(value!.props('series')[0]!.points[0]!.at).toBe(year + 1)
    expect(withdrawal!.props('series')[1]!.past![0]).toEqual({ at: year - 1, value: 18_000 })
    expect(value!.findAll('.band-chart__known')).toHaveLength(4)
  })

  it('sagt, ob die Entnahme des laufenden Jahres noch abgezogen ist', () => {
    expect(render().get('.forecast__start').text()).toContain('noch keine Entnahme eingetragen')
    const entered = render({}, [entry(year - 1), entry(year, { withdrawn: 20_000 })])
    expect(entered.get('.forecast__start').text()).toContain('ist eingetragen')
  })

  it.each([
    ['ein anderes Depot', { foreign: true }, undefined, 'zu dem der Plan gehört'],
    ['Kurse', { incomplete: true }, undefined, 'unvollständig'],
    ['Kurse, die noch laden', { incomplete: true, valueLoading: true }, undefined, 'wird geladen'],
    ['einen Depotwert über null', { total: 0 }, undefined, 'über null'],
    [
      'die Renditebasis',
      { annualReturns: null, basisNote: 'Wähle ein Wertpapier' },
      undefined,
      'Wähle ein Wertpapier',
    ],
    ['den Startbetrag', {}, [entry(year)], `fehlt der Depotwert ${year - 1}`],
    ['den Januarwert', {}, [entry(year - 1)], `fehlt der Depotwert ${year}`],
  ])('nennt statt der Prognose %s', (_name, props, entries, text) => {
    const forecast = render(props, entries)
    expect(forecast.get('.forecast__missing').text()).toContain(text)
    expect(forecast.findComponent(WithdrawalBandChart).exists()).toBe(false)
  })

  it('nennt keine Spanne, wo alle Verläufe denselben Betrag ergeben', () => {
    const forecast = render({ strategies: ['fixed'] })
    expect(forecast.find('.forecast__withdrawal .forecast__range').exists()).toBe(false)
    expect(forecast.findAll('.forecast__value .forecast__range').length).toBeGreaterThan(0)
    expect(forecast.get('.forecast__lead').text()).toContain('beträgt die Entnahme')
  })

  it('braucht den Januarwert für die x%-Strategie allein nicht', () => {
    const forecast = render({ strategies: ['fixed'] }, [entry(year - 1)])
    expect(forecast.findAll('.forecast__row')).toHaveLength(5)
  })

  it('verlangt fehlende Lebensdaten', () => {
    useSettingsStore().settings.life = { birthDate: null, lifeExpectancy: 90 }
    const forecast = render()
    expect(forecast.text()).toContain('Geburtsdatum')
    expect(forecast.findAll('.forecast__row')).toHaveLength(0)
  })
})
