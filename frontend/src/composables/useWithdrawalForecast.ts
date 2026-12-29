/**
 * View-Model der Prognose im Entnahmeplan (T-222).
 *
 * Renditebasis und Zahl der Durchläufe sind die der Simulation, die Regeln die
 * des Plans. Gerechnet wird bis zur Lebenserwartung; ein in der Simulation
 * gewähltes Endalter gilt hier nicht.
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { BandSeries } from '@/components/WithdrawalBandChart.vue'
import { useLifeSpan } from '@/composables/useLifeSpan'
import { STRATEGY_TONES } from '@/composables/useWithdrawalCharts'
import { RUNS, SEED } from '@/composables/useWithdrawalSimulation'
import { sampleReturnPaths, seededRandom } from '@/domain/montecarlo'
import { strategyFrom } from '@/domain/withdrawal'
import { forecastPlan, restOfYear, type PlanForecast } from '@/domain/withdrawalForecast'
import type { PlanYear } from '@/domain/withdrawalPlan'
import { useSettingsStore } from '@/stores/settings'
import type { WithdrawalRules, WithdrawalStrategyKey } from '@/types/portfolio'

/** Was die Prognose vom Plan und vom Depot braucht. */
export interface ForecastInput {
  /** Jahre des Plans, das laufende zuletzt. */
  years: PlanYear[]
  rules: WithdrawalRules
  /** Gezeigte Strategien. */
  strategies: WithdrawalStrategyKey[]
  /** Gehört der Plan zu einem anderen als dem gewählten Depot? */
  foreign: boolean
  /** Heutiger Depotwert. */
  total: number
  /** Fehlen im Depotwert Positionen? */
  incomplete: boolean
  /** Werden davon gerade noch welche geladen? */
  valueLoading: boolean
  /** Zwölf-Monats-Renditen der Simulation; `null`, solange sie fehlen. */
  annualReturns: (number | null)[] | null
  /** Warum sie fehlen. */
  basisNote: string | null
}

/** Prognose einer Strategie. */
export interface StrategyForecast {
  strategy: WithdrawalStrategyKey
  forecast: PlanForecast
}

export function useWithdrawalForecast(
  input: ForecastInput,
  strategyName: (strategy: WithdrawalStrategyKey) => string,
) {
  const { t } = useI18n()
  const { lifeIssue, endAge } = useLifeSpan()
  const settingsStore = useSettingsStore()

  const current = computed(() => input.years.at(-1)!)

  /**
   * Jahre nach dem laufenden bis zu dem, in das die Lebenserwartung fällt.
   *
   * Gezählt in Kalenderjahren: Volle Lebensjahre ab heute ergäben vor dem
   * Geburtstag ein Jahr mehr als danach.
   */
  const horizon = computed(() => {
    const { birthDate } = settingsStore.settings.life
    if (lifeIssue.value || !birthDate) return 0
    return Number(birthDate.slice(0, 4)) + endAge.value! - current.value.year
  })
  const base = computed(() => input.years[0]!.value)

  /** Entnahme des laufenden Jahres, eingetragen oder möglich. */
  const thisYear = (strategy: WithdrawalStrategyKey) =>
    current.value.withdrawn ?? current.value[strategy]

  /** Jahr, dessen Depotwert den gezeigten Strategien fehlt; `null`, wenn alles da ist. */
  const openYear = computed(() => {
    if (base.value === null) return input.years[0]!.year
    const open = input.strategies.some(
      (strategy) => thisYear(strategy) === null || current.value.carried[strategy] === null,
    )
    return open ? current.value.year : null
  })

  /** Was statt der Prognose dasteht; fehlende Lebensdaten meldet die Seite selbst. */
  const note = computed<string | null>(() => {
    if (!lifeIssue.value && horizon.value <= 0)
      return t('withdrawal.forecastLastYear', { age: endAge.value, year: current.value.year })
    if (input.foreign) return t('withdrawal.forecastForeign')
    if (openYear.value !== null) return t('withdrawal.forecastNeedsYear', { year: openYear.value })
    if (input.incomplete)
      return t(input.valueLoading ? 'withdrawal.valueLoading' : 'withdrawal.forecastPartial')
    if (input.total <= 0) return t('withdrawal.forecastNeedsValue')
    return input.basisNote
  })

  /** Ein Jahr mehr als gezeigt: Das erste gilt für den Rest des laufenden. */
  const paths = computed(() =>
    input.annualReturns && horizon.value > 0
      ? sampleReturnPaths(input.annualReturns, RUNS, horizon.value + 1, seededRandom(SEED))
      : [],
  )

  const forecasts = computed<StrategyForecast[]>(() => {
    if (note.value || lifeIssue.value || paths.value.length === 0) return []
    return input.strategies.map((strategy) => ({
      strategy,
      forecast: forecastPlan(
        paths.value,
        strategyFrom(strategy, input.rules),
        {
          today: input.total,
          openWithdrawal: current.value.withdrawn === null ? thisYear(strategy)! : 0,
          restOfYear: restOfYear(new Date()),
          base: base.value!,
          previous: current.value.carried[strategy]!,
        },
        input.rules.inflationPercent / 100,
        current.value.year,
      ),
    }))
  })

  /** Reihe je Strategie: bekannte Beträge des Plans, danach das Band. */
  function toSeries(
    field: 'value' | 'withdrawal',
    known: (row: PlanYear, strategy: WithdrawalStrategyKey) => number | null,
  ): BandSeries[] {
    return forecasts.value.map(({ strategy, forecast }) => ({
      key: strategy,
      label: strategyName(strategy),
      tone: STRATEGY_TONES[strategy],
      points: forecast.years.map((year) => ({ at: year.year, band: year[field] })),
      past: input.years.flatMap((row) => {
        const value = known(row, strategy)
        return value === null ? [] : [{ at: row.year, value }]
      }),
    }))
  }

  const valueSeries = computed(() => toSeries('value', (row) => row.value))
  const withdrawalSeries = computed(() =>
    toSeries('withdrawal', (row, strategy) => row.withdrawn ?? row[strategy]),
  )

  return { lifeIssue, endAge, note, forecasts, valueSeries, withdrawalSeries, current }
}
