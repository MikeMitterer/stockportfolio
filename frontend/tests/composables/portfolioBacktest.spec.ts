/** Rückblick eines gemischten Depots mit früheren Wechselkursen (T-204). */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/data/repository', () => import('../helpers/localRepositories'))
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { computed, effectScope, ref } from 'vue'
import { StockInfoClient } from '@/api/stockinfo/client'
import { usePortfolioBacktest } from '@/composables/usePortfolioBacktest'
import { buildBacktest } from '@/domain/portfolioHistory'
import type { RebalancingResult } from '@/domain/rebalancing'
import { historyKey, useHistoryStore } from '@/stores/history'

const dates = ['2026-04-01', '2026-04-02', '2026-04-03']

function row(symbol: string, currency: string, units: number) {
  const position = { isin: null, symbol, group: 'etfs', units, enabled: true }
  return { position, isActive: true, baseCurrency: 'EUR', marketValue: 1, quote: { currency } }
}

/** Drei Kurse zu 100 je Papier; `rates` je Paar, sonst 404. */
function mountBacktest(rows: ReturnType<typeof row>[], rates: Record<string, number[]>) {
  const history = useHistoryStore()
  for (const { position } of rows)
    history.series.set(historyKey(position as never, 'max'), {
      points: dates.map((date) => ({ date, close: 100 })),
      loading: false,
      error: null,
      fetchedAt: new Date().toISOString(),
    })
  const client = new StockInfoClient('https://stockinfo.test', async (input) => {
    const query = new URL(String(input)).searchParams
    const [base, quote] = [query.get('base'), query.get('quote')]
    const values = rates[`${base}/${quote}`]
    if (!values) return Response.json({ code: 'fx_pair_not_found', params: {} }, { status: 404 })
    const points = values.map((rate, index) => ({ date: dates[index], rate }))
    return Response.json({ base, quote, interval: 'day', segments: [], points })
  })
  // Die Bewertung kommt wie auf der Entnahmeseite erst nach dem Ladeaufruf.
  const valuation = ref<RebalancingResult | null>(null)
  const backtest = effectScope().run(() =>
    usePortfolioBacktest(
      client,
      computed(() => valuation.value),
    ),
  )!
  return { backtest, show: () => (valuation.value = { rows } as never) }
}

describe('Rückblick mit Fremdwährung', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('rechnet jede Position mit dem Wechselkurs des jeweiligen Tages um', async () => {
    const { backtest, show } = mountBacktest(
      [row('EUR.DE', 'EUR', 1), row('USD', 'USD', 2), row('GBP.L', 'GBp', 100)],
      { 'USD/EUR': [0.8, 0.9, 1], 'GBP/EUR': [1.2, 1.1, 1.2] },
    )
    await backtest.loadHistories()
    show()
    await flushPromises()

    // 100 € + 2 · 100 $ + 100 · 100 Pence
    expect(buildBacktest(backtest.inputs.value).map((point) => point.close)).toEqual([
      expect.closeTo(100 + 160 + 120, 9),
      expect.closeTo(100 + 180 + 110, 9),
      expect.closeTo(100 + 200 + 120, 9),
    ])
    expect(backtest.fxProblem.value).toBeNull()
  })

  it('rechnet nichts und nennt das Paar, wenn seine Wechselkurse fehlen', async () => {
    const { backtest, show } = mountBacktest([row('EUR.DE', 'EUR', 1), row('CA', 'CAD', 1)], {})
    await backtest.loadHistories()
    show()
    await flushPromises()

    expect(backtest.inputs.value).toEqual([])
    expect(backtest.fxProblem.value).toMatchObject({ pairs: 'CAD/EUR' })
  })
})
