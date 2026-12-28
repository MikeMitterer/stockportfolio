/**
 * Grenzen von Dynamic Spending im einzelnen Verlauf (T-200).
 *
 * Die Dreiecke im Diagramm sieht nur, wer hinschaut; dieselbe Auskunft steht
 * deshalb als Text darunter, samt Grund für sinkende Entnahmen in guten Jahren.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import WithdrawalCourse from '@/components/WithdrawalCourse.vue'
import { setFormatterLocale } from '@/domain/formatters'
import { dynamicSpendingStrategy, tracePath } from '@/domain/withdrawal'
import { i18n, type AppLocale } from '@/i18n'
import { LOCALES } from '@/stores/locale'
import { defaultWithdrawal } from '@/stores/settings'

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
})

function render(locale: AppLocale, path: number[]) {
  i18n.global.locale.value = locale
  setFormatterLocale(LOCALES[locale].numberLocale)
  const years = tracePath(path, dynamicSpendingStrategy(4, 5, 2.5), 1_000_000, 0.02, 65)
  return mount(WithdrawalCourse, {
    props: {
      course: 'poor',
      series: [{ key: 'dynamic', label: 'Dynamic Spending', tone: 'secondary', years }],
      spread: null,
      rules: defaultWithdrawal(),
      currency: 'EUR',
      formatMoney: (value: number) => String(Math.round(value)),
    },
    global: { plugins: [i18n] },
  })
}

describe('Grenzen im einzelnen Verlauf', () => {
  it.each<[AppLocale, string, RegExp]>([
    ['de', 'Untergrenze mit 66–68.', /2,5 % Kaufkraft.*2,0 % Inflation.*−0,55 %/],
    ['en', 'Floor at age 66–68.', /2\.5 % of its purchasing power.*2\.0 %.*−0\.55 %/],
  ])('nennt auf %s Alter und Grund', (locale, ages, reason) => {
    const course = render(locale, [-0.5, 0.2, 0.2, 0])
    expect(course.get('.withdrawal__course-notes').text()).toContain(ages)
    expect(course.get('.withdrawal__floor-reason').text()).toMatch(reason)
    expect(course.findAll('.course-chart__svg .course-chart__mark--floor')).toHaveLength(3)
  })

  it('erklärt die Untergrenze nicht, wenn sie nie greift', () => {
    const course = render('de', [0.3, 0])
    expect(course.get('.withdrawal__course-notes').text()).toContain('Obergrenze mit 66.')
    expect(course.find('.withdrawal__floor-reason').exists()).toBe(false)
  })
})
