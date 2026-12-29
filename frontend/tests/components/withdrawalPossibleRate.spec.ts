/** Mögliche Entnahmequote im Ergebnis der Simulation (T-219). */
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import WithdrawalPossibleRate from '@/components/WithdrawalPossibleRate.vue'
import { i18n, type AppLocale } from '@/i18n'

function possible(locale: AppLocale, ratePercent: number | null, current = 4) {
  i18n.global.locale.value = locale
  return mount(WithdrawalPossibleRate, {
    props: {
      possible: { ratePercent, amount: 16_000 },
      current,
      certaintyPercent: 90,
      formatMoney: String,
    },
    global: { plugins: [i18n] },
  })
}

describe('Mögliche Entnahmequote', () => {
  it('nennt Quote und Betrag und übernimmt sie mit einem Klick', async () => {
    const view = possible('de', 3.2)
    expect(view.text()).toContain('höchstens 3,2 % Entnahme möglich: 16000 im ersten Jahr')
    await view.get('button').trigger('click')
    expect(view.emitted('adopt')).toEqual([[3.2]])
  })

  it('bietet die eingestellte Quote nicht noch einmal an', () => {
    const view = possible('de', 4)
    expect(view.text()).toContain('Das ist deine eingestellte Quote.')
    expect(view.find('button').exists()).toBe(false)
  })

  it.each<[AppLocale, string]>([
    ['de', 'Mit keiner Entnahmequote erreichen 90 % der Durchläufe das Ziel.'],
    ['en', 'No withdrawal rate lets 90 % of the runs reach the goal.'],
  ])('sagt es auf %s, wenn keine Quote das Ziel erreicht', (locale, text) => {
    const view = possible(locale, null)
    expect(view.text()).toContain(text)
    expect(view.find('button').exists()).toBe(false)
  })
})
