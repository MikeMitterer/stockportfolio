/**
 * Reihen der Diagramme auf der Entnahmeseite: Ergebnisse der Simulation mit
 * Namen und Ton der Strategie.
 */
import { computed, type ComputedRef } from 'vue'
import { useI18n } from 'vue-i18n'
import type { BandSeries, BandTone } from '@/components/WithdrawalBandChart.vue'
import type { CourseSeries } from '@/components/WithdrawalCourseChart.vue'
import type { StrategyCourse, StrategyOutcome } from '@/composables/useWithdrawalSimulation'
import type { WithdrawalStrategyKey } from '@/types/portfolio'

/** Der Ton gehört zur Strategie, nicht zur Reihenfolge — einzeln wie im Vergleich. */
export const STRATEGY_TONES: Record<WithdrawalStrategyKey, BandTone> = {
  fixed: 'primary',
  dynamic: 'secondary',
}

export function useWithdrawalCharts(
  simulation: {
    outcomes: ComputedRef<StrategyOutcome[]>
    courses: ComputedRef<StrategyCourse[]>
    preserveLine: ComputedRef<{ age: number; value: number }[] | null>
  },
  strategyName: (strategy: WithdrawalStrategyKey) => string,
) {
  const { t } = useI18n()

  const describe = (strategy: WithdrawalStrategyKey) => ({
    key: strategy,
    label: strategyName(strategy),
    tone: STRATEGY_TONES[strategy],
  })

  const valueSeries = computed<BandSeries[]>(() =>
    simulation.outcomes.value.map(({ strategy, outcome }) => ({
      ...describe(strategy),
      points: outcome.years.map((year) => ({ at: year.age, band: year.value })),
    })),
  )

  /** Wert, der beim Depoterhalt übrig bleiben soll; `null` beim Depotverzehr. */
  const preserveTarget = computed(() => {
    const points = simulation.preserveLine.value
    return (
      points && {
        label: t('withdrawal.legendPreserve'),
        points: points.map(({ age, value }) => ({ at: age, value })),
      }
    )
  })

  const withdrawalSeries = computed<BandSeries[]>(() =>
    simulation.outcomes.value.map(({ strategy, outcome }) => ({
      ...describe(strategy),
      points: outcome.years.flatMap((year) =>
        year.withdrawal ? [{ at: year.age, band: year.withdrawal }] : [],
      ),
    })),
  )

  const courseSeries = computed<CourseSeries[]>(() =>
    simulation.courses.value.map(({ strategy, years }) => ({ ...describe(strategy), years })),
  )

  return { valueSeries, preserveTarget, withdrawalSeries, courseSeries }
}
