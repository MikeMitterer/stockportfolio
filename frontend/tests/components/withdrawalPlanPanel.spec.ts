/**
 * Hinweise an „Dieses Jahr“ der Entnahmeseite (T-188).
 *
 * Rechnet der Plan mit einem aufgezeichneten Januarwert, weicht die Karte vom
 * Dashboard ab; dann nennt sie Herkunft und heutigen Wert. Reicht das Depot
 * nicht für den geplanten Betrag, steht statt einer Grenze der Depotwert da.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import WithdrawalPlanPanel from '@/components/WithdrawalPlanPanel.vue'
import { i18n, type AppLocale } from '@/i18n'
import type { WithdrawalPlanEntry, WithdrawalSettings } from '@/types/portfolio'

const year = new Date().getFullYear()

vi.mock('@/data/repository', () => import('../helpers/localRepositories'))
vi.mock('@/stores/valueHistory', () => ({
  useValueHistoryStore: () => ({
    ensure: async () => undefined,
    snapshotLine: [{ date: `${new Date().getFullYear()}-01-05`, close: 440_000 }],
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

function render(locale: AppLocale, years: WithdrawalPlanEntry[] = []) {
  i18n.global.locale.value = locale
  setActivePinia(createPinia())
  const withdrawal = {
    ...rules,
    plan: { startYear: year - 1, startAmount: 500_000, rules, years },
  } as WithdrawalSettings
  return mount(WithdrawalPlanPanel, {
    props: {
      withdrawal,
      total: 700_000,
      currency: 'EUR',
      formatMoney: (value: number) => String(Math.round(value)),
    },
  })
}

const initialLocale = i18n.global.locale.value
afterEach(() => {
  i18n.global.locale.value = initialLocale
})

describe('Depotwert vor der Entnahme', () => {
  it.each<[AppLocale, string]>([
    ['de', 'Stand vom Januar, heute 700000'],
    ['en', 'As of January, today 700000'],
  ])('nennt auf %s die Herkunft eines Januarwerts', (locale, expected) => {
    const card = render(locale).get('.plan__value')
    expect(card.text()).toContain('440000')
    expect(card.text()).toContain(expected)
  })

  it('nennt keine Herkunft bei einem eingetragenen Wert', () => {
    const card = render('de', [{ year, value: 450_000, withdrawn: null }]).get('.plan__value')
    expect(card.text()).toContain('450000')
    expect(card.text()).not.toContain('Stand vom Januar')
  })
})

it('erklärt einen vom Depotwert gedeckelten Betrag', () => {
  const panel = render('de', [{ year, value: 10_000, withdrawn: null }])
  expect(panel.get('.plan__dynamic').text()).toContain('10000')
  expect(panel.get('.plan__limit').text()).toContain('nur noch 10000')
  expect(panel.get('.plan__cell-dynamic').text()).toContain('ganzer Depotwert')
})
