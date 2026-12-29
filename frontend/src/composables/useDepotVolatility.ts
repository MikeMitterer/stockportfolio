/**
 * View-Model der Anpassung an die Schwankung des eigenen Depots (T-223).
 *
 * Am genauesten sind importierte Tageswerte, weil sie Ein- und Auszahlungen
 * nennen. Reichen sie nicht, gilt der Rückblick: die heutigen Bestände zu ihren
 * früheren Kursen, Cash mit gleichbleibendem Wert.
 */
import { consola } from 'consola'
import { computed, ref, watch } from 'vue'
import type { StockInfoClient } from '@/api/stockinfo/client'
import { usePortfolioBacktest } from '@/composables/usePortfolioBacktest'
import {
  compareVolatility,
  scaleReturns,
  transferFreeSeries,
  type VolatilityRatio,
} from '@/domain/depotVolatility'
import { buildBacktest } from '@/domain/portfolioHistory'
import type { RebalancingResult } from '@/domain/rebalancing'
import type { HistoryPoint } from '@/domain/sparkline'
import { usePortfolioStore } from '@/stores/portfolio'
import { useValueHistoryStore } from '@/stores/valueHistory'

export interface VolatilityInput {
  /** Ist die Anpassung eingeschaltet? */
  enabled: boolean
  valuation: RebalancingResult | null
  baseCurrency: string
  /** Zwölf-Monats-Renditen des Index; `null`, solange sie fehlen. */
  annualReturns: (number | null)[] | null
  /** Kurse des Index, aus denen die Renditen stammen. */
  indexCloses: HistoryPoint[]
}

/** Stand der Anpassung für die Anzeige. */
export type VolatilityState =
  | { kind: 'off' | 'loading' }
  | { kind: 'short'; months: number }
  | { kind: 'measured' | 'estimated'; ratio: VolatilityRatio }

export function useDepotVolatility(input: VolatilityInput, client: StockInfoClient | null) {
  const portfolioStore = usePortfolioStore()
  const valueHistory = useValueHistoryStore()
  const backtest = usePortfolioBacktest(
    client,
    computed(() => input.valuation),
  )

  /** Wovon die Daten des Depots abhängen; leer, solange keine gebraucht werden. */
  const dataKey = computed(() => {
    const id = portfolioStore.portfolio?.id
    if (!input.enabled || !id) return ''
    const papers = portfolioStore.positions.map((position) => position.isin ?? position.symbol)
    return [id, input.baseCurrency, ...papers].join('|')
  })
  /** Schlüssel, für den der Abruf beendet ist, auch wenn er scheiterte. */
  const settledKey = ref('')

  watch(
    dataKey,
    async (key) => {
      if (!key) return
      try {
        await Promise.all([
          valueHistory.ensure(portfolioStore.portfolio!.id, input.baseCurrency),
          backtest.loadHistories(),
        ])
      } catch (cause) {
        consola.warn('depotVolatility: Daten des Depots nicht geladen', { cause })
      }
      // Ein überholter Abruf sagt nichts über das inzwischen gewählte Depot.
      if (key === dataKey.value) settledKey.value = key
    },
    { immediate: true },
  )

  const state = computed<VolatilityState>(() => {
    if (!input.enabled) return { kind: 'off' }
    if (settledKey.value !== dataKey.value) return { kind: 'loading' }

    const measured = compareVolatility(
      transferFreeSeries(valueHistory.snapshots),
      input.indexCloses,
    )
    if (measured.ratio) return { kind: 'measured', ratio: measured.ratio }
    if (backtest.fxLoading.value) return { kind: 'loading' }

    // Ohne Verlauf ginge eine Position als unbewegt ein und drückte die Schwankung.
    const estimated = compareVolatility(
      backtest.historiesComplete.value ? [buildBacktest(backtest.inputs.value)] : [],
      input.indexCloses,
    )
    if (estimated.ratio) return { kind: 'estimated', ratio: estimated.ratio }
    return { kind: 'short', months: Math.max(measured.months, estimated.months) }
  })

  /** Renditen für die Prognose; `null`, solange noch offen ist, ob angepasst wird. */
  const annualReturns = computed(() => {
    const current = state.value
    if (!input.annualReturns || current.kind === 'loading') return null
    return 'ratio' in current
      ? scaleReturns(input.annualReturns, current.ratio.factor)
      : input.annualReturns
  })

  return { state, annualReturns }
}
