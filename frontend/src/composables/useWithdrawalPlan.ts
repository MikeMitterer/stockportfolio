/**
 * View-Model für „Dieses Jahr“ auf der Entnahmeseite (T-188).
 *
 * Ohne Plan zeigt es den Betrag, als begänne die Entnahme heute, mit den
 * Annahmen aus „Durchspielen“. Mit Plan gelten dessen eigene Regeln.
 *
 * Den Depotwert zu Jahresbeginn kennt die App auch, wenn sie im Januar nicht
 * offen war: Dann rechnet sie ihn aus Kursverlauf und heutigem Bestand zurück.
 * Jeder Januarwert wird einmal ermittelt und im Plan festgehalten, und nur aus
 * dem Depot, mit dem der Plan angelegt wurde.
 */
import { consola } from 'consola'
import { computed, ref, watch, type ComputedRef } from 'vue'
import type { StockInfoClient } from '@/api/stockinfo/client'
import { usePortfolioBacktest } from '@/composables/usePortfolioBacktest'
import { buildBacktest } from '@/domain/portfolioHistory'
import type { RebalancingResult } from '@/domain/rebalancing'
import { fillJanuaryValues, januaryValues, planYears, type PlanYear } from '@/domain/withdrawalPlan'
import { usePortfolioStore } from '@/stores/portfolio'
import { useValueHistoryStore } from '@/stores/valueHistory'
import type {
  WithdrawalPlan,
  WithdrawalPlanEntry,
  WithdrawalRules,
  WithdrawalSettings,
} from '@/types/portfolio'

/** Nur die Rechenregeln, ohne die übrigen Annahmen der Seite. */
function rulesOf(settings: WithdrawalRules): WithdrawalRules {
  return {
    ratePercent: settings.ratePercent,
    inflationAdjusted: settings.inflationAdjusted,
    inflationPercent: settings.inflationPercent,
    dynamicRatePercent: settings.dynamicRatePercent,
    ceilingPercent: settings.ceilingPercent,
    floorPercent: settings.floorPercent,
  }
}

/**
 * @param withdrawal   Annahmen der Seite samt Plan.
 * @param adjust       Schreibt geänderte Annahmen.
 * @param valuation    Aktuelle Bewertung des Depots.
 * @param baseCurrency Depotwährung.
 * @param client       Liefert die Kursverläufe für die Rückrechnung.
 */
export function useWithdrawalPlan(
  withdrawal: ComputedRef<WithdrawalSettings>,
  adjust: (changes: Partial<WithdrawalSettings>) => void,
  valuation: ComputedRef<RebalancingResult | null>,
  baseCurrency: ComputedRef<string>,
  client: StockInfoClient | null,
) {
  const portfolioStore = usePortfolioStore()
  const valueHistory = useValueHistoryStore()
  const backtest = usePortfolioBacktest(client, valuation)
  const currentYear = new Date().getFullYear()
  const total = computed(() => valuation.value?.total ?? 0)

  const plan = computed(() => withdrawal.value.plan)
  const rules = computed(() => plan.value?.rules ?? rulesOf(withdrawal.value))

  const years = computed<PlanYear[]>(() => {
    const source = plan.value ?? {
      portfolioId: null,
      startYear: currentYear,
      startAmount: total.value,
      rules: rules.value,
      years: [],
    }
    return planYears(source, currentYear)
  })
  const current = computed(() => years.value[years.value.length - 1] ?? null)
  const previous = computed(() => years.value[years.value.length - 2] ?? null)

  /** Ist ein anderes Depot gewählt als das, mit dem der Plan angelegt wurde? */
  const foreign = computed(
    () => !!plan.value && plan.value.portfolioId !== portfolioStore.portfolio?.id,
  )
  /** Name des Depots, zu dem der Plan gehört; `null`, wenn es das nicht mehr gibt. */
  const ownerName = computed(
    () => portfolioStore.all.find((entry) => entry.id === plan.value?.portfolioId)?.name ?? null,
  )

  /** Wovon die Januarwerte abhängen; leer, solange keine gebraucht werden. */
  const januaryKey = computed(() => {
    const portfolio = portfolioStore.portfolio
    const open = years.value.some((row) => row.value === null)
    if (!portfolio || !open || foreign.value) return ''
    const papers = portfolioStore.positions.map((position) => position.isin ?? position.symbol)
    return [portfolio.id, baseCurrency.value, ...papers].join('|')
  })
  /** Schlüssel, für den Tageswerte und Kursverläufe vorliegen. */
  const preparedKey = ref('')
  /** Schlüssel, für den das Laden scheiterte; dann wird nichts festgehalten. */
  const failedKey = ref('')
  const prepared = computed(
    () => januaryKey.value !== '' && preparedKey.value === januaryKey.value && valueHistory.loaded,
  )

  watch(
    januaryKey,
    async (key) => {
      const id = portfolioStore.portfolio?.id
      if (!key || !id) return
      try {
        // Beides abwarten: Festgehalten wird einmal, und Aufgezeichnetes geht vor.
        await Promise.all([valueHistory.ensure(id, baseCurrency.value), backtest.loadHistories()])
        preparedKey.value = key
      } catch (cause) {
        failedKey.value = key
        consola.warn('withdrawalPlan: Januarwerte nicht ermittelt', { cause })
      }
    },
    { immediate: true },
  )

  const missingJanuary = computed(() => {
    if (!plan.value || !prepared.value) return null
    const computedValues = backtest.historiesComplete.value
      ? januaryValues(buildBacktest(backtest.inputs.value))
      : new Map<number, number>()
    const recordedValues = januaryValues(valueHistory.snapshotLine)
    return fillJanuaryValues(plan.value, currentYear, recordedValues, computedValues)
  })
  watch(
    missingJanuary,
    (filled) => {
      if (filled) change({ years: filled })
    },
    { immediate: true },
  )

  /** Warum das laufende Jahr noch keinen Depotwert hat; `null`, wenn es einen hat. */
  const openReason = computed<'loading' | 'missing' | null>(() => {
    if (foreign.value || !current.value || current.value.value !== null) return null
    if (failedKey.value === januaryKey.value) return 'missing'
    return prepared.value && valuation.value && !missingJanuary.value ? 'missing' : 'loading'
  })

  /** Weichen die Regeln des Plans von denen in „Durchspielen“ ab? */
  const rulesDiffer = computed(
    () =>
      !!plan.value &&
      JSON.stringify(rulesOf(plan.value.rules)) !== JSON.stringify(rulesOf(withdrawal.value)),
  )

  function change(changes: Partial<WithdrawalPlan>): void {
    if (plan.value) adjust({ plan: { ...plan.value, ...changes } })
  }

  function createPlan(): void {
    adjust({
      plan: {
        portfolioId: portfolioStore.portfolio?.id ?? null,
        startYear: currentYear,
        startAmount: Math.round(total.value),
        rules: rulesOf(withdrawal.value),
        years: [],
      },
    })
  }

  /**
   * Trägt Depotwert oder Entnahme eines Jahres ein.
   *
   * Ein geleerter Depotwert holt den vom Januar zurück, sofern er sich
   * ermitteln lässt.
   */
  function setYear(row: PlanYear, changes: Partial<WithdrawalPlanEntry>): void {
    if (!plan.value) return
    const stored = plan.value.years.find((entry) => entry.year === row.year)
    const entry: WithdrawalPlanEntry = {
      year: row.year,
      value: stored?.value ?? null,
      source: 'value' in changes ? null : (stored?.source ?? null),
      withdrawn: stored?.withdrawn ?? null,
      ...changes,
    }
    const others = plan.value.years.filter((item) => item.year !== row.year)
    const kept = entry.value === null && entry.withdrawn === null ? [] : [entry]
    change({ years: [...others, ...kept].sort((a, b) => a.year - b.year) })
  }

  return {
    currentYear,
    total,
    plan,
    rules,
    years,
    current,
    previous,
    rulesDiffer,
    foreign,
    ownerName,
    openReason,
    createPlan,
    changePlan: change,
    adoptRules: () => change({ rules: rulesOf(withdrawal.value) }),
    removePlan: () => adjust({ plan: null }),
    setYear,
  }
}
