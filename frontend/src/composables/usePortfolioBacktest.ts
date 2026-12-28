/**
 * Grundlage des Rückblicks: der heutige Bestand mit den langen Kursverläufen.
 *
 * Dashboard und Entnahmeplan rechnen damit denselben Depotwert früherer Tage
 * (T-131, T-188). Was der Rückblick aussagt und was nicht, steht in
 * `domain/portfolioHistory.ts`.
 */
import { computed, type ComputedRef } from 'vue'
import type { StockInfoClient } from '@/api/stockinfo/client'
import { majorCurrency } from '@/domain/fx'
import type { BacktestInput } from '@/domain/portfolioHistory'
import type { RebalancingResult } from '@/domain/rebalancing'
import { useHistoryStore } from '@/stores/history'
import { usePortfolioStore } from '@/stores/portfolio'

/**
 * Zeitraum, den der Rückblick lädt.
 *
 * Der längste, den die API kennt: Das Diagramm schneidet daraus zu, statt je
 * Schaltfläche eine eigene Abfrage zu stellen.
 */
const BACKTEST_PERIOD = 'max' as const

export function usePortfolioBacktest(
  client: StockInfoClient | null,
  result: ComputedRef<RebalancingResult | null>,
) {
  const portfolioStore = usePortfolioStore()
  const historyStore = useHistoryStore()

  const activeRows = computed(() => (result.value?.rows ?? []).filter((row) => row.isActive))

  /** Ohne historische Wechselkurse lässt sich ein Depot mit Fremdwährung nicht zurückrechnen. */
  const needsHistoricalFx = computed(() =>
    (result.value?.rows ?? []).some(
      (row) =>
        row.position.enabled && row.quote && majorCurrency(row.quote.currency) !== row.baseCurrency,
    ),
  )
  const completeValuation = computed(
    () => !!result.value && result.value.rows.every((row) => !row.position.enabled || row.isActive),
  )

  /** Bestände mit ihrem Kursverlauf — Grundlage des Rückblicks. */
  const inputs = computed<BacktestInput[]>(() =>
    needsHistoricalFx.value || !completeValuation.value
      ? []
      : activeRows.value.map((row) => ({
          units: row.position.units,
          points: historyStore.get(row.position, BACKTEST_PERIOD).points.map((point) => ({
            ...point,
            close: row.quote?.currency === 'GBp' ? point.close / 100 : point.close,
          })),
          constantValue: row.marketValue,
        })),
  )

  /**
   * Hat jede Position außer Cash einen Verlauf? Ohne ihn geht sie mit ihrem
   * heutigen Wert ein; für einen einzelnen Betrag ist das zu ungenau.
   */
  const historiesComplete = computed(() =>
    activeRows.value.every(
      (row) =>
        row.position.group === 'cash' ||
        historyStore.get(row.position, BACKTEST_PERIOD).points.length > 0,
    ),
  )

  /** Holt den langen Verlauf aller Positionen; ein heutiger Stand bleibt liegen. */
  async function loadHistories(): Promise<void> {
    await Promise.all(
      portfolioStore.positions
        .filter((position) => position.enabled)
        .map((position) => historyStore.ensure(client, position, BACKTEST_PERIOD)),
    )
  }

  return { inputs, needsHistoricalFx, completeValuation, historiesComplete, loadHistories }
}
