/** Hinweis auf die D-Mark in der umgerechneten Renditebasis (T-201). */
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import WithdrawalBasisNotes from '@/components/WithdrawalBasisNotes.vue'
import { i18n, type AppLocale } from '@/i18n'

function substituteNote(locale: AppLocale, currency: string, baseCurrency: string): string {
  i18n.global.locale.value = locale
  const notes = mount(WithdrawalBasisNotes, {
    props: {
      basis: { isin: null, symbol: 'INDEX', name: 'Index', currency },
      history: {
        annualReturns: [],
        from: '1990-01-31',
        to: '2026-12-28',
        years: 37,
        missingMonths: 0,
        solid: true,
      },
      dividendPercent: 0,
      outdatedSince: null,
      conversion: {
        currency,
        substitute: { currency: 'DEM', until: '1998-12-30' },
        priceSpan: null,
      },
      unconverted: null,
      baseCurrency,
    },
    global: { plugins: [i18n] },
  })
  return notes.get('.withdrawal__substitute').text()
}

describe('Hinweis auf die Ersatzwährung', () => {
  it.each<[AppLocale, string, string]>([
    ['de', 'DEM für den Euro', 'anderen Euroländern'],
    ['en', 'DEM stands in for the euro', 'other euro countries'],
  ])('nennt auf %s den Euro, auch wenn er die Währung der Basis ist', (locale, euro, others) => {
    const euroPortfolio = substituteNote(locale, 'USD', 'EUR')
    expect(euroPortfolio).toContain(euro)
    expect(euroPortfolio).toContain(others)

    const dollarPortfolio = substituteNote(locale, 'EUR', 'USD')
    expect(dollarPortfolio).toContain(euro)
    expect(dollarPortfolio).not.toContain('USD')
    expect(dollarPortfolio).not.toContain(others)
  })
})
