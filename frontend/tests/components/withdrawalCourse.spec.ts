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
import { dynamicSpendingStrategy, fixedPercentStrategy, tracePath } from '@/domain/withdrawal'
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

function render(locale: AppLocale, path: number[], strategy = dynamicSpendingStrategy(4, 5, 2.5)) {
  i18n.global.locale.value = locale
  setFormatterLocale(LOCALES[locale].numberLocale)
  const years = tracePath(path, strategy, 1_000_000, 0.02, 65)
  return mount(WithdrawalCourse, {
    props: {
      course: 'poor',
      shift: null,
      series: [{ key: 'dynamic', label: 'Dynamic Spending', tone: 'secondary', years }],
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

describe('Angaben zu einem Jahr (T-202, T-214)', () => {
  /** Text des Screenreaders für das zweite Jahr; der Tooltip zeigt dieselben Angaben. */
  async function secondYear(...args: Parameters<typeof render>) {
    const course = render(...args)
    const chart = course.get('[role="slider"]')
    await chart.trigger('focus')
    await chart.trigger('keydown', { key: 'ArrowRight' })
    const plain = (text: string) => text.replaceAll('\u00a0', ' ')
    return {
      course,
      spoken: plain(chart.attributes('aria-valuetext')!),
      tip: plain(course.get('.course-chart__tip').text()),
    }
  }

  it.each<[AppLocale, string[], string]>([
    [
      'de',
      [
        'Mit 66 Jahren. Börse in diesem Jahr: +20,0 %',
        'Depotwert am Jahresanfang: € 480.000',
        'Vorjahr samt Inflation: € 40.800',
        'Untergrenze: € 39.780, Vorjahr − 2,5 %',
        'Obergrenze: € 42.840, Vorjahr + 5,0 %',
        'Quote: € 19.200, 4,0 % vom Depot',
        'Entnahme (€ 3.315 im Monat): € 39.780, 8,3 % vom Depot',
        '▼ Untergrenze erreicht',
      ],
      'höchstens 8,3 % des Depotwerts, mit 66; das Ziel sind 4,0 %',
    ],
    [
      'en',
      [
        'At age 66. Market this year: +20.0 %',
        'Floor: €39,780, prev. year − 2.5 %',
        'Rate: €19,200, 4.0 % of portfolio',
        'Withdrawal (€3,315 per month): €39,780, 8.3 % of portfolio',
        '▼ Floor reached',
      ],
      'up to 8.3 % of the portfolio value, at age 66; the target is 4.0 %',
    ],
  ])('beschriftet auf %s jede Zahl', async (locale, parts, highest) => {
    const { course, spoken, tip } = await secondYear(locale, [-0.5, 0.2, 0.2, 0])
    for (const part of parts) expect(spoken).toContain(part)
    expect(tip).toContain('39')
    expect(tip).toContain(parts.at(-1))
    expect(course.get('.withdrawal__floor-reason').text()).toContain(highest)

    const chart = course.get('[role="slider"]')
    expect(chart.attributes('aria-valuenow')).toBe('66')
    await chart.trigger('keydown', { key: 'Home' })
    expect(chart.attributes('aria-valuetext')).toMatch(/Erstes Jahr|First year/)
    expect(chart.attributes('aria-valuetext')).not.toMatch(/Untergrenze|Floor/)
    await chart.trigger('blur')
    expect(course.find('.course-chart__tip').exists()).toBe(false)
  })

  it.each([
    ['Obergrenze', 0.3, '▲ Obergrenze erreicht'],
    ['Band', 0.07, 'Innerhalb des Bandes'],
    ['zu kleines Depot', -0.97, 'Das Depot reicht nicht für die geplanten € 39.780'],
  ])('nennt den Grund: %s', async (_case, annualReturn, reason) => {
    const { spoken } = await secondYear('de', [annualReturn, 0])
    expect(spoken).toContain(reason)
  })

  it('trennt bei der x%-Strategie Quote und Inflationszuschlag', async () => {
    const adjusted = await secondYear('de', [-0.5, 0], fixedPercentStrategy(4, true))
    expect(adjusted.spoken).toContain('4,0 % vom Basisbetrag: € 40.000')
    expect(adjusted.spoken).toContain('Inflationszuschlag seit Beginn: + € 800')
    expect(adjusted.spoken).toContain('€ 40.800, 8,5 % vom Depot')
    const level = await secondYear('de', [-0.5, 0], fixedPercentStrategy(4, false))
    expect(level.spoken).not.toContain('Inflationszuschlag')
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
    expect(chart.attributes('aria-valuetext')).not.toMatch(/NaN|Infinity|vom Depot/)
  })
})
