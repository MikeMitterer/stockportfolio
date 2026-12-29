/** Hauptaussage im Ergebnis der Simulation (T-211). */
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import WithdrawalKpis from '@/components/WithdrawalKpis.vue'
import { i18n, type AppLocale } from '@/i18n'

function lead(
  locale: AppLocale,
  successRate: number,
  flexible = false,
  preservedRate: number | null = null,
): string {
  i18n.global.locale.value = locale
  const band = { p10: 0, p50: 1, p90: 2 }
  const kpis = mount(WithdrawalKpis, {
    props: {
      outcome: {
        years: [
          { age: 65, value: band, withdrawal: band },
          { age: 95, value: band, withdrawal: null },
        ],
        successRate,
        preservedRate: preservedRate ?? 0,
        firstWithdrawal: 1,
        averageWithdrawal: band,
        runs: 200,
      },
      flexible,
      preserveAmount: preservedRate === null ? null : 180,
      formatMoney: String,
    },
    global: { plugins: [i18n] },
  })
  return kpis.get('.withdrawal-kpis__lead').text().replace(/\s+/g, ' ')
}

describe('Hauptaussage im Ergebnis', () => {
  it.each<[AppLocale, number, string, string]>([
    ['de', 1, '100 % der Durchläufe reichen bis 95.', 'In keinem der 200 Durchläufe war'],
    ['de', 0.995, '99 % der Durchläufe reichen bis 95.', 'In 1 von 200 Durchläufen war'],
    ['de', 0.6, '60 % der Durchläufe reichen bis 95.', 'In 80 von 200 Durchläufen war'],
    ['en', 1, '100 % of the runs last until 95.', 'In none of the 200 runs was'],
    ['en', 0.6, '60 % of the runs last until 95.', 'In 80 of 200 runs the money was'],
  ])('sagt auf %s bei %d, wie oft das Geld reicht', (locale, rate, share, depleted) => {
    const text = lead(locale, rate)
    expect(text).toContain(share)
    expect(text).toContain(depleted)
  })

  it.each<[AppLocale, number, string, string]>([
    [
      'de',
      0.6,
      '60 % der Durchläufe erhalten das Depot bis 95.',
      'In 80 von 200 Durchläufen hat es',
    ],
    ['de', 1, '100 % der Durchläufe erhalten das Depot', 'In keinem der 200 Durchläufe hat es'],
    ['en', 0.6, '60 % of the runs preserve the portfolio until 95.', 'In 80 of 200 runs it has'],
  ])('nennt auf %s bei Depoterhalt den Anteil dafür: %d (T-217)', (locale, rate, share, missed) => {
    const text = lead(locale, 1, false, rate)
    expect(text).toContain(share)
    expect(text).toContain(missed)
  })

  it('nennt nur bei Dynamic Spending, dass die Entnahme sinken kann', () => {
    expect(lead('de', 0.6, true)).toContain('kann dabei in schwachen Jahren sinken')
    expect(lead('de', 0.6)).not.toContain('sinken')
  })
})
