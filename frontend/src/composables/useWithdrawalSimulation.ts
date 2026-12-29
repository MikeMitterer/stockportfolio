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
 *
 * Aus demselben Grund merkt sich die Seite, welche Durchläufe sie als schlecht,
 * mittel und gut zeigt: Zuschlag und Inflation ordnen die Durchläufe neu, und
 * an derselben Stelle stünde sonst einer mit ganz anderen Börsenjahren (T-213).
 */
import { computed, ref, watch, type ComputedRef } from 'vue'
import type { StockInfoClient } from '@/api/stockinfo/client'
import { useWithdrawalBasis } from '@/composables/useWithdrawalBasis'
import { returnSpread, sampleReturnPaths, seededRandom } from '@/domain/montecarlo'
import {
  ageOn,
  dynamicSpendingStrategy,
  evaluateStrategy,
  fixedPercentStrategy,
  rankPaths,
  sameValueLater,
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

/** Ab diesem Abstand zu seinem Rang gilt ein festgehaltener Verlauf als verschoben. */
const COURSE_DRIFT = 0.05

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

  /**
   * Woran die Börsenjahre der Durchläufe hängen; `null`, solange es keine gibt.
   *
   * Von den Renditen zählt nur, wo sie Lücken haben: Der Zuschlag ändert ihre
   * Höhe, aber nicht, welche Zeiträume gezogen werden.
   */
  const drawKey = computed(() => {
    if (!history.value || paths.value.length === 0) return null
    const gaps = history.value.annualReturns.map((value) => (value === null ? '-' : '+')).join('')
    const converted = returnBasis.conversion.value !== null
    return [seed.value, horizon.value, returnBasis.basis.value?.symbol, converted, gaps].join('|')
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

  /**
   * Depotwert je Alter, der die Kaufkraft des Basisbetrags erhält; `null` beim
   * Depotverzehr. Der letzte Punkt entscheidet, ob ein Durchlauf gelungen ist.
   */
  const preserveLine = computed<{ age: number; value: number }[] | null>(() => {
    const age = startAge.value
    if (withdrawal.value.goal !== 'preserve' || age === null) return null
    const inflation = withdrawal.value.inflationPercent / 100
    return Array.from({ length: horizon.value + 1 }, (_, year) => ({
      age: age + year,
      value: sameValueLater(baseAmount.value, inflation, year),
    }))
  })

  /** Vorgabe ist der schlechte Verlauf: An ihm zeigt sich, was eine Strategie aushält. */
  const course = ref<CourseKey>('poor')

  /** Durchläufe vom schlechtesten zum besten, mit den Annahmen von jetzt. */
  const ranking = computed(() => rankPaths(paths.value, withdrawal.value.inflationPercent / 100))

  /** Gezeigte Durchläufe, gewählt beim Auslosen; danach bleiben sie stehen. */
  const picked = ref<Record<CourseKey, number> | null>(null)
  let pickedFor: string | null = null

  watch(
    drawKey,
    (key) => {
      // Während die Kurse neu laden, gibt es kurz keine Durchläufe.
      if (key === null || key === pickedFor) return
      pickedFor = key
      const at = (rank: number) => ranking.value[Math.round((ranking.value.length - 1) * rank)]!
      picked.value = {
        poor: at(COURSE_RANKS.poor),
        middle: at(COURSE_RANKS.middle),
        good: at(COURSE_RANKS.good),
      }
    },
    { immediate: true },
  )

  /**
   * Anteil der Durchläufe, die weniger tragen als der gezeigte (0 bis 1);
   * `null`, solange er ungefähr dort liegt, wo er gewählt wurde.
   */
  const courseShift = computed<number | null>(() => {
    if (!picked.value || ranking.value.length < 2) return null
    const share = ranking.value.indexOf(picked.value[course.value]) / (ranking.value.length - 1)
    return Math.abs(share - COURSE_RANKS[course.value]) >= COURSE_DRIFT ? share : null
  })

  const courses = computed<StrategyCourse[]>(() => {
    const age = startAge.value
    if (outcomes.value.length === 0 || age === null) return []
    const inflation = withdrawal.value.inflationPercent / 100
    const path = picked.value && paths.value[picked.value[course.value]]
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
    preserveLine,
    spread,
    course,
    courses,
    courseShift,
    redraw,
  }
}
