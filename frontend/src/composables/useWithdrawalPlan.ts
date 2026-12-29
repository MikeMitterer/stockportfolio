/**
 * View-Model für „Dieses Jahr“ auf der Entnahmeseite (T-188).
 *
 * Ohne Plan zeigt es den Betrag, als begänne die Entnahme heute, mit den
 * Parametern aus „Simulation“. Mit Plan gelten dessen eigene Regeln.
 *
 * Hat die App im Januar einen Tageswert aufgezeichnet, hält sie ihn im Plan
 * fest. Sonst bietet sie eine Schätzung aus damaligen Kursen und heutigem
 * Bestand an; gerechnet wird damit erst, wenn der Nutzer sie übernimmt (T-200).
 * Beides nur aus dem Depot, mit dem der Plan angelegt wurde.
 */
import { consola } from 'consola'
import { computed, ref, watch, type ComputedRef, type ShallowUnwrapRef } from 'vue'
import type { StockInfoClient } from '@/api/stockinfo/client'
import { usePortfolioBacktest } from '@/composables/usePortfolioBacktest'
import { buildBacktest } from '@/domain/portfolioHistory'
import type { RebalancingResult } from '@/domain/rebalancing'
import {
  fillRecordedValues,
  januaryValues,
  planYears,
  withPlanEntry,
  withStartYear,
  type PlanYear,
} from '@/domain/withdrawalPlan'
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
 * @param incomplete   Fehlen im Depotwert Positionen? Dann hält ihn kein Plan fest.
 * @param baseCurrency Depotwährung.
 * @param client       Liefert die Kursverläufe für die Rückrechnung.
 */
export function useWithdrawalPlan(
  withdrawal: ComputedRef<WithdrawalSettings>,
  adjust: (changes: Partial<WithdrawalSettings>) => void,
  valuation: ComputedRef<RebalancingResult | null>,
  incomplete: ComputedRef<boolean>,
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
      rules: rules.value,
      years: withPlanEntry([], currentYear, { value: total.value }),
    }
    return planYears(source, currentYear)
  })
  /** Jahr mit dem Startbetrag. */
  const start = computed(() => years.value[0] ?? null)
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
  /** Schlüssel, für den das Laden scheiterte; dann gibt es weder Aufgezeichnetes noch Schätzungen. */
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
        // Beides abwarten: Aufgezeichnetes geht einer Schätzung vor.
        await Promise.all([valueHistory.ensure(id, baseCurrency.value), backtest.loadHistories()])
        // Ein überholter Abruf sagt nichts über den aktuellen Bestand.
        if (key === januaryKey.value) preparedKey.value = key
      } catch (cause) {
        if (key === januaryKey.value) failedKey.value = key
        consola.warn('withdrawalPlan: Januarwerte nicht ermittelt', { cause })
      }
    },
    { immediate: true },
  )

  const recordedYears = computed(() =>
    plan.value && prepared.value
      ? fillRecordedValues(plan.value, currentYear, januaryValues(valueHistory.snapshotLine))
      : null,
  )
  watch(
    recordedYears,
    (filled) => {
      if (filled) change({ years: filled })
    },
    { immediate: true },
  )

  /** Geschätzte Januarwerte je Jahr, solange sie gebraucht werden. */
  const estimates = computed<ReadonlyMap<number, number>>(() =>
    prepared.value && backtest.historiesComplete.value
      ? januaryValues(buildBacktest(backtest.inputs.value))
      : new Map(),
  )

  /** Werden fehlende Depotwerte gerade noch gesucht? */
  const searching = computed(
    () =>
      januaryKey.value !== '' &&
      failedKey.value !== januaryKey.value &&
      !(prepared.value && valuation.value && !recordedYears.value && !backtest.fxLoading.value),
  )

  function change(changes: Partial<WithdrawalPlan>): void {
    if (plan.value) adjust({ plan: { ...plan.value, ...changes } })
  }

  /** Ändert Werte des Plans; „Simulation“ bleibt davon unberührt. */
  function setRules(changes: Partial<WithdrawalRules>): void {
    if (plan.value) change({ rules: { ...plan.value.rules, ...changes } })
  }

  /**
   * Beginnt den Plan mit dem heutigen Depotwert. Ist der unvollständig, bleibt
   * der Startbetrag offen: Festgehalten gälte der Teilbetrag auch dann weiter,
   * wenn die Kurse wieder da sind (T-216).
   */
  function createPlan(): void {
    adjust({
      plan: {
        portfolioId: portfolioStore.portfolio?.id ?? null,
        startYear: currentYear,
        rules: rulesOf(withdrawal.value),
        years: incomplete.value
          ? []
          : withPlanEntry([], currentYear, {
              value: Math.round(total.value),
              source: 'created',
            }),
      },
    })
  }

  /**
   * Trägt Depotwert, Inflation oder Entnahme eines Jahres ein.
   *
   * Ein geleerter Depotwert holt den aufgezeichneten vom Januar zurück, sofern
   * es ihn gibt.
   */
  function setYear(year: number, changes: Partial<Omit<WithdrawalPlanEntry, 'year'>>): void {
    if (plan.value) change({ years: withPlanEntry(plan.value.years, year, changes) })
  }

  function setStartYear(year: number): void {
    if (plan.value) change(withStartYear(plan.value, year))
  }

  /** Übernimmt die Schätzung eines Jahres; ab dann rechnet der Plan damit. */
  function adoptEstimate(year: number): void {
    const value = estimates.value.get(year)
    if (value !== undefined) setYear(year, { value: Math.round(value), source: 'estimated' })
  }

  return {
    currentYear,
    total,
    plan,
    rules,
    years,
    current,
    previous,
    foreign,
    ownerName,
    start,
    estimates,
    searching,
    createPlan,
    setStartYear,
    adoptEstimate,
    setRules,
    removePlan: () => adjust({ plan: null }),
    setYear,
  }
}

/** Stand und Befehle des Plans, wie `proxyRefs` sie den Karten weitergibt. */
export type WithdrawalPlanState = ShallowUnwrapRef<ReturnType<typeof useWithdrawalPlan>>
