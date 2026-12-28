/**
 * View-Model für „Dieses Jahr“ auf der Entnahmeseite (T-188).
 *
 * Ohne Plan zeigt es den Betrag, als begänne die Entnahme heute, mit den
 * Annahmen aus „Durchspielen“. Mit Plan gelten dessen eigene Regeln.
 *
 * Den Depotwert zu Jahresbeginn kennt die App auch, wenn sie im Januar nicht
 * offen war: Dann rechnet sie ihn aus Kursverlauf und heutigem Bestand zurück.
 * Jeder Januarwert wird einmal ermittelt und im Plan festgehalten.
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

  /** Ein Plan, der heuer beginnt, braucht keinen Januarwert. */
  const needsJanuary = computed(() => !!plan.value && plan.value.startYear < currentYear)

  /** Name des Depots, zu dem der Plan gehört, solange ein anderes gewählt ist. */
  const otherPortfolio = computed(() => {
    const owner = plan.value?.portfolioId
    if (!owner || owner === portfolioStore.portfolio?.id) return null
    return portfolioStore.all.find((entry) => entry.id === owner)?.name ?? null
  })

  /** Wovon die Januarwerte abhängen; leer, solange keine gebraucht werden. */
  const januaryKey = computed(() => {
    const portfolio = portfolioStore.portfolio
    if (!portfolio || !needsJanuary.value || otherPortfolio.value) return ''
    const papers = portfolioStore.positions.map((position) => position.isin ?? position.symbol)
    return [portfolio.id, baseCurrency.value, ...papers].join('|')
  })
  /** Schlüssel, für den Tageswerte und Kursverläufe vorliegen. */
  const preparedKey = ref('')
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
      if (filled) change({ years: filled, portfolioId: portfolioStore.portfolio?.id ?? null })
    },
    { immediate: true },
  )

  const years = computed<PlanYear[]>(() => {
    const source = plan.value ?? {
      portfolioId: null,
      startYear: currentYear,
      startAmount: total.value,
      rules: rules.value,
      years: [],
    }
    return planYears(source, currentYear, total.value)
  })

  const current = computed(() => years.value[years.value.length - 1] ?? null)
  const previous = computed(() => years.value[years.value.length - 2] ?? null)

  /** Rechnet das laufende Jahr mit dem heutigen Wert, weil der vom Januar fehlt? */
  const januaryMissing = computed(
    () =>
      prepared.value &&
      backtest.completeValuation.value &&
      !missingJanuary.value &&
      !plan.value?.years.some((entry) => entry.year === currentYear && entry.value !== null),
  )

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
   * Wer die Entnahme einträgt, hält den gezeigten Depotwert mit fest: Danach
   * ist das Geld aus dem Depot, und der heutige Wert wäre nicht mehr der Stand
   * vor der Entnahme. Ein geleerter Depotwert holt den vom Januar zurück.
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
    if (entry.withdrawn !== null && entry.value === null && row.value !== null)
      entry.value = Math.round(row.value)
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
    otherPortfolio,
    januaryMissing,
    createPlan,
    changePlan: change,
    adoptRules: () => change({ rules: rulesOf(withdrawal.value) }),
    removePlan: () => adjust({ plan: null }),
    setYear,
  }
}
