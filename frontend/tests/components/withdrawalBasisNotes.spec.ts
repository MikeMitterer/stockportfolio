/** Sätze zur Währung in der Datenbasis der Simulation (T-201, T-209). */
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import WithdrawalBasisNotes from '@/components/WithdrawalBasisNotes.vue'
import { i18n, type AppLocale } from '@/i18n'

function basisLine(locale: AppLocale, converts: boolean): string {
  i18n.global.locale.value = locale
  const notes = mount(WithdrawalBasisNotes, {
    props: {
      basis: { isin: null, symbol: 'INDEX', name: 'Index', currency: 'USD' },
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
      ownCurrency: converts ? null : 'USD',
      conversion: converts ? { currency: 'USD', substituteCurrency: 'DEM', priceSpan: null } : null,
      unconverted: null,
      baseCurrency: 'EUR',
    },
    global: { plugins: [i18n] },
  })
  // Beides ist gewollt und keine Warnung.
  expect(notes.find('.n-alert').exists()).toBe(false)
  return notes.get('.withdrawal__basis-line').text()
}

describe('Währung der Renditebasis', () => {
  it.each<[AppLocale, string, string]>([
    ['de', 'Deutsche Mark', 'Renditen in USD, ohne Wechselkurse'],
    ['en', 'German Mark', 'returns in USD, without exchange rates'],
  ])('erklärt auf %s die Zeit vor dem Euro und die Wahl ohne Umrechnung', (locale, mark, own) => {
    const converted = basisLine(locale, true)
    expect(converted).toContain('1999')
    expect(converted).toContain(mark)
    expect(converted).not.toContain('DEM')

    const unconverted = basisLine(locale, false)
    expect(unconverted).toContain(own)
    expect(unconverted).not.toContain('1999')
  })
})
