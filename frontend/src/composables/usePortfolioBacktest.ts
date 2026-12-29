/**
 * Grundlage des Rückblicks: der heutige Bestand mit den langen Kursverläufen.
 *
 * Dashboard und Entnahmeplan rechnen damit denselben Depotwert früherer Tage
 * (T-131, T-188). Was der Rückblick aussagt und was nicht, steht in
 * `domain/portfolioHistory.ts`.
 */
import { computed, ref, toRaw, watch, type ComputedRef } from 'vue'
import type { StockInfoClient } from '@/api/stockinfo/client'
import { fxKey, majorCurrency } from '@/domain/fx'
import { convertHoldings, type RateCut } from '@/domain/fxHistory'
import type { BacktestInput } from '@/domain/portfolioHistory'
import { unvaluedRows, type RebalancingResult } from '@/domain/rebalancing'
import { type PositionResult } from '@/domain/rebalancingRows'
import type { HistoryPoint } from '@/domain/sparkline'
import { useFxHistoryStore } from '@/stores/fxHistory'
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
  const fxHistoryStore = useFxHistoryStore()

  const activeRows = computed(() => (result.value?.rows ?? []).filter((row) => row.isActive))

  /** Kurswährungen, die der Rückblick in die Depotwährung umrechnet. */
  const foreignPairs = computed(() => {
    const pairs = new Map<string, { base: string; quote: string }>()
    for (const { position, quote, baseCurrency } of result.value?.rows ?? []) {
      const currency = quote ? majorCurrency(quote.currency) : baseCurrency
      if (position.enabled && currency !== baseCurrency)
        pairs.set(fxKey(currency, baseCurrency), { base: currency, quote: baseCurrency })
    }
    return [...pairs.values()]
  })
  const fxStates = computed(() =>
    foreignPairs.value.map(({ base, quote }) => ({
      pair: fxKey(base, quote),
      state: fxHistoryStore.get(base, quote, 'day'),
    })),
  )
  const fxReady = computed(() => fxStates.value.every(({ state }) => state?.status === 'ready'))
  /** Laufen die Abrufe früherer Wechselkurse noch? */
  const fxLoading = computed(
    () =>
      !!client && fxStates.value.some(({ state }) => state === null || state.status === 'loading'),
  )
  const completeValuation = computed(
    () => !!result.value && unvaluedRows(result.value).length === 0,
  )

  /**
   * Kurse einer Position, Pence in Pfund.
   *
   * Ohne Vues Hülle um jeden Punkt: Bei 25 Papieren sind es über 100 000. Einen
   * neuen Verlauf ersetzt der Store als Ganzes, `get` bemerkt ihn weiterhin.
   */
  function pricesOf(row: PositionResult): HistoryPoint[] {
    const points = toRaw(historyStore.get(row.position, BACKTEST_PERIOD).points)
    return row.quote?.currency === 'GBp'
      ? points.map(({ date, close }) => ({ date, close: close / 100 }))
      : points
  }

  const converted = computed(() =>
    fxReady.value && completeValuation.value
      ? convertHoldings(
          activeRows.value.map((row) => {
            const currency = row.quote ? majorCurrency(row.quote.currency) : row.baseCurrency
            const state =
              currency === row.baseCurrency
                ? null
                : fxHistoryStore.get(currency, row.baseCurrency, 'day')
            return {
              fx: state?.status === 'ready' ? state.history : null,
              input: {
                units: row.position.units,
                points: pricesOf(row),
                constantValue: row.marketValue,
              },
            }
          }),
        )
      : null,
  )

  /** Bestände mit ihrem Kursverlauf in Depotwährung — Grundlage des Rückblicks. */
  const inputs = computed<BacktestInput[]>(() => converted.value?.inputs ?? [])

  /** Zeitraum, auf den fehlende Wechselkurse den Rückblick kürzen. */
  const cut = computed<RateCut | null>(() => converted.value?.cut ?? null)

  /** Warum es wegen fehlender Wechselkurse keinen Rückblick gibt; sonst `null`. */
  const fxProblem = computed<{ pairs: string; reason: string | null } | null>(() => {
    const failed = fxStates.value.flatMap(({ pair, state }) =>
      state?.status === 'failed' ? [{ pair, reason: state.reason }] : [],
    )
    if (failed.length > 0)
      return { pairs: failed.map(({ pair }) => pair).join(', '), reason: failed[0]!.reason }
    if (converted.value && inputs.value.length === 0 && foreignPairs.value.length > 0)
      return { pairs: fxStates.value.map(({ pair }) => pair).join(', '), reason: null }
    return null
  })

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

  /** Erst nach dem ersten `loadHistories` werden Wechselkurse geholt. */
  const requested = ref(false)

  async function loadRates(): Promise<void> {
    if (!client) return
    await Promise.all(
      foreignPairs.value.map(({ base, quote }) =>
        fxHistoryStore.ensure(client, base, quote, 'day'),
      ),
    )
  }

  // Die Währungen stehen erst mit den Kursen fest, oft nach dem Ladeaufruf.
  watch(
    () => foreignPairs.value.map(({ base, quote }) => fxKey(base, quote)).join(),
    () => {
      if (requested.value) void loadRates()
    },
  )

  /** Holt den langen Verlauf aller Positionen und die Wechselkurse; ein heutiger Stand bleibt liegen. */
  async function loadHistories(): Promise<void> {
    requested.value = true
    await Promise.all([
      loadRates(),
      ...portfolioStore.positions
        .filter((position) => position.enabled)
        .map((position) => historyStore.ensure(client, position, BACKTEST_PERIOD)),
    ])
  }

  return {
    inputs,
    cut,
    fxProblem,
    fxLoading,
    completeValuation,
    historiesComplete,
    loadHistories,
  }
}
