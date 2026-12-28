/**
 * View-Model der Entnahmeseite (T-177).
 *
 * Bündelt, was die Seite aus den Stores braucht: Zeitraum aus den
 * Lebensdaten, Basisbetrag (Vorschlag oder überschrieben) und Renditebasis
 * (`useWithdrawalBasis`) — und rechnet daraus die Simulation. Die Seite zeigt
 * nur an und schreibt Eingaben über `useWithdrawalSettings` zurück.
 *
 * Die Renditepfade hängen nur an Geschichte und Zeitraum, nicht an Quote oder
 * Inflation. Deshalb zwei Stufen: Wer die Quote ändert, bekommt dieselben
 * Pfade neu ausgewertet, statt neu gezogene — die Bänder bewegen sich dann
 * wegen der Quote, nicht wegen des Zufalls. Neue Pfade zieht erst `redraw`.
 */
import { computed, ref, type ComputedRef } from 'vue'
import type { StockInfoClient } from '@/api/stockinfo/client'
import { useWithdrawalBasis } from '@/composables/useWithdrawalBasis'
import { returnSpread, sampleReturnPaths, seededRandom } from '@/domain/montecarlo'
import {
  ageOn,
  dynamicSpendingStrategy,
  evaluateStrategy,
  fixedPercentStrategy,
  pickPath,
  tracePath,
  type TracedYear,
  type WithdrawalOutcome,
  type WithdrawalStrategy,
} from '@/domain/withdrawal'
import { useSettingsStore } from '@/stores/settings'
import type { WithdrawalSettings, WithdrawalStrategyKey } from '@/types/portfolio'

/** Zahl der Durchläufe: genug für ruhige Perzentile, schnell genug für jede Eingabe. */
export const RUNS = 2000

/** Startwert der Ausgangsauslosung: Nach jedem Öffnen der Seite gilt dasselbe Bild. */
const SEED = 177

/** Was am Zeitraum fehlt oder nicht passt. */
export type LifeIssue =
  | { kind: 'missing'; birthDate: boolean; lifeExpectancy: boolean }
  | { kind: 'reached'; age: number; expectancy: number }

/** Ergebnis einer Strategie; im Vergleich gibt es zwei über dieselben Pfade. */
export interface StrategyOutcome {
  strategy: WithdrawalStrategyKey
  outcome: WithdrawalOutcome
}

/** Welcher einzelne Verlauf gezeigt wird. */
export type CourseKey = 'poor' | 'middle' | 'good'

/** Rang des Verlaufs unter allen Durchläufen, passend zu den Rändern der Bänder. */
const COURSE_RANKS: Record<CourseKey, number> = { poor: 0.1, middle: 0.5, good: 0.9 }

/** Ein einzelner Verlauf je Strategie, über dieselben Börsenjahre. */
export interface StrategyCourse {
  strategy: WithdrawalStrategyKey
  years: TracedYear[]
}

/**
 * @param withdrawal   Annahmen der Seite, auch noch ungespeicherte.
 * @param adjust       Schreibt geänderte Annahmen.
 * @param client       StockInfo-Client; ohne ihn bleibt es beim Zwischenspeicher.
 * @param total        Aktueller Depotwert in Depotwährung — der Vorschlag.
 * @param baseCurrency Depotwährung.
 */
export function useWithdrawalSimulation(
  withdrawal: ComputedRef<WithdrawalSettings>,
  adjust: (changes: Partial<WithdrawalSettings>) => void,
  client: StockInfoClient | null,
  total: ComputedRef<number>,
  baseCurrency: ComputedRef<string>,
) {
  const settingsStore = useSettingsStore()

  const life = computed(() => settingsStore.settings.life)

  const startAge = computed(() =>
    life.value.birthDate ? ageOn(life.value.birthDate, new Date()) : null,
  )

  /**
   * Durchgespieltes Endalter, sonst die Lebenserwartung; ein schon erreichtes
   * zählt nicht. Ohne Lebenserwartung bleibt es offen: Ein altes Endalter
   * verdeckte sonst, dass die Angabe fehlt.
   */
  const endAge = computed(() => {
    const chosen = withdrawal.value.endAge
    if (life.value.lifeExpectancy === null) return null
    return chosen !== null && chosen > (startAge.value ?? 0) ? chosen : life.value.lifeExpectancy
  })

  const lifeIssue = computed<LifeIssue | null>(() => {
    const expectancy = endAge.value
    if (startAge.value === null || expectancy === null) {
      return {
        kind: 'missing',
        birthDate: startAge.value === null,
        lifeExpectancy: expectancy === null,
      }
    }
    if (expectancy <= startAge.value) {
      return { kind: 'reached', age: startAge.value, expectancy }
    }
    return null
  })

  /** Jahre vom heutigen Alter bis zum Endalter; 0, solange etwas fehlt. */
  const horizon = computed(() =>
    lifeIssue.value || startAge.value === null ? 0 : endAge.value! - startAge.value,
  )

  const baseOverridden = computed(() => withdrawal.value.baseAmount !== null)
  const baseAmount = computed(() => withdrawal.value.baseAmount ?? total.value)

  const returnBasis = useWithdrawalBasis(withdrawal, adjust, client, baseCurrency)
  const { history } = returnBasis

  /** Startwert der gezeigten Auslosung; nur für diesen Seitenaufruf. */
  const seed = ref(SEED)

  /** Zieht neue Durchläufe; alle Ergebnisse rechnen danach mit ihnen. */
  function redraw(): void {
    seed.value = Math.floor(Math.random() * 2 ** 32)
  }

  const paths = computed(() => {
    if (!history.value || horizon.value <= 0) return []
    return sampleReturnPaths(
      history.value.annualReturns,
      RUNS,
      horizon.value,
      seededRandom(seed.value),
    )
  })

  /** Rechenregel je Strategie mit den Annahmen der Seite. */
  const rules = computed<Record<WithdrawalStrategyKey, WithdrawalStrategy>>(() => {
    const settings = withdrawal.value
    return {
      fixed: fixedPercentStrategy(settings.ratePercent, settings.inflationAdjusted),
      dynamic: dynamicSpendingStrategy(
        settings.dynamicRatePercent,
        settings.ceilingPercent,
        settings.floorPercent,
      ),
    }
  })

  const spread = computed(() => (history.value ? returnSpread(history.value.annualReturns) : null))

  const shown = computed<WithdrawalStrategyKey[]>(() => {
    const selection = withdrawal.value.strategy
    return selection === 'compare' ? ['fixed', 'dynamic'] : [selection]
  })

  /** Ergebnis je gewählter Strategie; leer, solange eine Angabe fehlt. */
  const outcomes = computed<StrategyOutcome[]>(() => {
    const age = startAge.value
    if (paths.value.length === 0 || age === null || baseAmount.value <= 0) return []
    const { inflationPercent } = withdrawal.value
    return shown.value.map((strategy) => ({
      strategy,
      outcome: evaluateStrategy(
        paths.value,
        rules.value[strategy],
        baseAmount.value,
        inflationPercent / 100,
        age,
      ),
    }))
  })

  /** Vorgabe ist der schlechte Verlauf: An ihm zeigt sich, was eine Strategie aushält. */
  const course = ref<CourseKey>('poor')

  const courses = computed<StrategyCourse[]>(() => {
    const age = startAge.value
    if (outcomes.value.length === 0 || age === null) return []
    const inflation = withdrawal.value.inflationPercent / 100
    const path = pickPath(paths.value, inflation, COURSE_RANKS[course.value])
    if (!path) return []
    return shown.value.map((strategy) => ({
      strategy,
      years: tracePath(path, rules.value[strategy], baseAmount.value, inflation, age),
    }))
  })

  return {
    ...returnBasis,
    startAge,
    endAge,
    lifeIssue,
    horizon,
    baseAmount,
    baseOverridden,
    outcomes,
    spread,
    course,
    courses,
    redraw,
  }
}
