/**
 * View-Model für „Dieses Jahr“ auf der Entnahmeseite (T-188).
 *
 * Ohne Plan zeigt es den Betrag, als begänne die Entnahme heute, mit den
 * Annahmen aus „Durchspielen“. Mit Plan gelten dessen eigene Regeln.
 */
import { computed, watch, type ComputedRef } from 'vue'
import { januaryValues, planYears, type PlanYear } from '@/domain/withdrawalPlan'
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
 * @param total        Aktueller Depotwert in Depotwährung.
 * @param baseCurrency Depotwährung.
 */
export function useWithdrawalPlan(
  withdrawal: ComputedRef<WithdrawalSettings>,
  adjust: (changes: Partial<WithdrawalSettings>) => void,
  total: ComputedRef<number>,
  baseCurrency: ComputedRef<string>,
) {
  const portfolioStore = usePortfolioStore()
  const valueHistory = useValueHistoryStore()
  const currentYear = new Date().getFullYear()

  const plan = computed(() => withdrawal.value.plan)
  const rules = computed(() => plan.value?.rules ?? rulesOf(withdrawal.value))

  watch(
    () => [portfolioStore.portfolio?.id, baseCurrency.value] as const,
    ([id, currency]) => {
      if (id) void valueHistory.ensure(id, currency)
    },
    { immediate: true },
  )

  const years = computed<PlanYear[]>(() => {
    const source = plan.value ?? {
      startYear: currentYear,
      startAmount: total.value,
      rules: rules.value,
      years: [],
    }
    return planYears(source, currentYear, total.value, januaryValues(valueHistory.snapshotLine))
  })

  const current = computed(() => years.value[years.value.length - 1] ?? null)
  const previous = computed(() => years.value[years.value.length - 2] ?? null)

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
   * vor der Entnahme.
   */
  function setYear(row: PlanYear, changes: Partial<WithdrawalPlanEntry>): void {
    if (!plan.value) return
    const stored = plan.value.years.find((entry) => entry.year === row.year)
    const entry: WithdrawalPlanEntry = {
      year: row.year,
      value: stored?.value ?? null,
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
    plan,
    rules,
    years,
    current,
    previous,
    rulesDiffer,
    createPlan,
    changePlan: change,
    adoptRules: () => change({ rules: rulesOf(withdrawal.value) }),
    removePlan: () => adjust({ plan: null }),
    setYear,
  }
}
