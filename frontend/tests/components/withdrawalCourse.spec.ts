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
      series: [
        { key: 'dynamic', label: 'Dynamic Spending', tone: 'secondary', targetPercent: 4, years },
      ],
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

describe('Depotwert und tatsächliche Quote (T-202)', () => {
  it.each<[AppLocale, string, string]>([
    [
      'de',
      '8,3 % von € 480.000, Ziel 4,0 %',
      'höchstens 8,3 % des Depotwerts, mit 66; das Ziel sind 4,0 %',
    ],
    [
      'en',
      '8.3 % of €480,000, target 4.0 %',
      'up to 8.3 % of the portfolio value, at age 66; the target is 4.0 %',
    ],
  ])('nennt sie auf %s mit der Tastatur und im Text', async (locale, quota, highest) => {
    const course = render(locale, [-0.5, 0.2, 0.2, 0])
    const chart = course.get('[role="slider"]')
    expect(chart.attributes('tabindex')).toBe('0')
    await chart.trigger('focus')
    await chart.trigger('keydown', { key: 'ArrowRight' })
    expect(chart.attributes('aria-valuenow')).toBe('66')
    const spoken = chart.attributes('aria-valuetext')!.replaceAll('\u00a0', ' ')
    expect(spoken).toContain(quota)
    expect(course.get('.course-chart__tip').text().replaceAll('\u00a0', ' ')).toContain(quota)
    expect(course.get('.withdrawal__floor-reason').text()).toContain(highest)

    await chart.trigger('keydown', { key: 'End' })
    expect(chart.attributes('aria-valuenow')).toBe('68')
    await chart.trigger('blur')
    expect(course.find('.course-chart__tip').exists()).toBe(false)
  })

  it('behält das angetippte Jahr, nachdem der Finger weg ist', async () => {
    const course = render('de', [-0.5, 0.2, 0.2, 0])
    const chart = course.get('[role="slider"]')
    const area = course.get('.course-chart__svg')
    // Reihenfolge am Telefon: antippen, loslassen, erst dann der Fokus.
    const tap = async () => {
      await area.trigger('pointerdown', { clientX: 1000, pointerType: 'touch' })
      await area.trigger('pointerleave', { pointerType: 'touch' })
    }
    await tap()
    await chart.trigger('focus')
    expect(chart.attributes('aria-valuenow')).toBe('68')
    expect(course.find('.course-chart__tip').exists()).toBe(true)

    // Wird aus dem Antippen ein Scrollen, bleibt kein Tooltip stehen.
    await area.trigger('pointercancel', { pointerType: 'touch' })
    expect(course.find('.course-chart__tip').exists()).toBe(false)
    await tap()
    expect(course.find('.course-chart__tip').exists()).toBe(true)
    await area.trigger('pointerleave', { pointerType: 'mouse' })
    expect(course.find('.course-chart__tip').exists()).toBe(false)
  })

  it('nennt ein aufgebrauchtes Depot statt einer Quote', async () => {
    const course = render('de', [-1, 0.2, 0])
    const chart = course.get('[role="slider"]')
    await chart.trigger('focus')
    await chart.trigger('keydown', { key: 'End' })
    expect(chart.attributes('aria-valuetext')).toContain('Depot aufgebraucht')
    expect(chart.attributes('aria-valuetext')).not.toMatch(/NaN|Infinity|Ziel/)
  })
})
