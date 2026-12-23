/**
 * View-Model der Entnahmeseite (T-177).
 *
 * Bündelt, was die Seite aus den Stores braucht: Zeitraum aus den
 * Lebensdaten, Basisbetrag (Vorschlag oder überschrieben), Renditebasis und
 * deren Kursgeschichte — und rechnet daraus die Simulation. Die Seite zeigt
 * nur an und schreibt Eingaben über `settingsStore.setWithdrawal` zurück.
 *
 * Die Renditepfade hängen nur an Geschichte und Zeitraum, nicht an Quote oder
 * Inflation. Deshalb zwei Stufen: Wer die Quote ändert, bekommt dieselben
 * Pfade neu ausgewertet, statt neu gezogene — die Bänder bewegen sich dann
 * wegen der Quote, nicht wegen des Zufalls.
 */
import { computed, type ComputedRef } from 'vue'
import type { StockInfoClient } from '@/api/stockinfo/client'
import { majorCurrency } from '@/domain/fx'
import { returnHistory, sampleReturnPaths, seededRandom } from '@/domain/montecarlo'
import {
  ageOn,
  dynamicSpendingStrategy,
  evaluateStrategy,
  fixedPercentStrategy,
  type WithdrawalOutcome,
  type WithdrawalStrategy,
} from '@/domain/withdrawal'
import { useHistoryStore } from '@/stores/history'
import { useInstrumentsStore } from '@/stores/instruments'
import { usePortfolioStore } from '@/stores/portfolio'
import { useSettingsStore } from '@/stores/settings'
import type { InstrumentSummary } from '@/api/stockinfo/types'
import type { InstrumentRef, WithdrawalStrategyKey } from '@/types/portfolio'

/** Zahl der Durchläufe: genug für ruhige Perzentile, schnell genug für jede Eingabe. */
export const RUNS = 2000

/** Fester Startwert — dieselben Eingaben ergeben dasselbe Bild. */
const SEED = 177

/** Die Simulation braucht die ganze Geschichte. */
const HISTORY_PERIOD = 'max' as const

/** Was am Zeitraum fehlt oder nicht passt. */
export type LifeIssue =
  | { kind: 'missing'; birthDate: boolean; lifeExpectancy: boolean }
  | { kind: 'reached'; age: number; expectancy: number }

/** Eine wählbare Renditebasis aus dem Katalog. */
export interface BasisOption {
  value: string
  label: string
  held: boolean
  instrument: InstrumentRef
}

/** Ergebnis einer Strategie; im Vergleich gibt es zwei über dieselben Pfade. */
export interface StrategyOutcome {
  strategy: WithdrawalStrategyKey
  outcome: WithdrawalOutcome
}

/** Katalogeintrag als gewähltes Papier; ohne Währung nicht wählbar. */
function toInstrumentRef(entry: InstrumentSummary): InstrumentRef | null {
  if (!entry.currency) return null
  return {
    isin: entry.isin,
    symbol: entry.symbol,
    name: entry.name || entry.symbol,
    currency: entry.currency,
  }
}

/** Dasselbe Papier? ISIN, wenn beide eine haben, sonst das Symbol. */
function samePaper(a: InstrumentRef, b: InstrumentRef): boolean {
  if (a.isin && b.isin) return a.isin === b.isin
  return a.symbol === b.symbol
}

/**
 * @param client       StockInfo-Client; ohne ihn bleibt es beim Zwischenspeicher.
 * @param total        Aktueller Depotwert in Depotwährung — der Vorschlag.
 * @param baseCurrency Depotwährung.
 */
export function useWithdrawalSimulation(
  client: StockInfoClient | null,
  total: ComputedRef<number>,
  baseCurrency: ComputedRef<string>,
) {
  const settingsStore = useSettingsStore()
  const historyStore = useHistoryStore()
  const instrumentsStore = useInstrumentsStore()
  const portfolioStore = usePortfolioStore()

  const life = computed(() => settingsStore.settings.life)
  const withdrawal = computed(() => settingsStore.settings.withdrawal)

  const startAge = computed(() =>
    life.value.birthDate ? ageOn(life.value.birthDate, new Date()) : null,
  )

  const lifeIssue = computed<LifeIssue | null>(() => {
    const expectancy = life.value.lifeExpectancy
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

  /** Jahre vom heutigen Alter bis zur Lebenserwartung; 0, solange etwas fehlt. */
  const horizon = computed(() =>
    lifeIssue.value || startAge.value === null ? 0 : life.value.lifeExpectancy! - startAge.value,
  )

  const baseOverridden = computed(() => withdrawal.value.baseAmount !== null)
  const baseAmount = computed(() => withdrawal.value.baseAmount ?? total.value)

  /** Papiere im Depot zuerst — dort sucht man zuerst. */
  const basisOptions = computed<BasisOption[]>(() => {
    const heldKeys = new Set(
      portfolioStore.positions
        .filter((position) => position.group !== 'cash')
        .map((position) => position.isin ?? position.symbol),
    )
    return instrumentsStore.instruments
      .map((entry) => {
        const instrument = toInstrumentRef(entry)
        if (!instrument) return null
        return {
          value: entry.listing_id,
          label: `${instrument.name} · ${entry.symbol}`,
          held: heldKeys.has(entry.isin ?? entry.symbol),
          instrument,
        }
      })
      .filter((option): option is BasisOption => option !== null)
      .sort((a, b) => Number(b.held) - Number(a.held) || a.label.localeCompare(b.label))
  })

  /** Eintrag der Auswahlliste zur gespeicherten Basis. */
  const selectedOption = computed(() => {
    const basis = withdrawal.value.basis
    if (!basis) return null
    return (
      basisOptions.value.find(
        (option) =>
          option.instrument.symbol === basis.symbol && samePaper(option.instrument, basis),
      ) ??
      basisOptions.value.find((option) => samePaper(option.instrument, basis)) ??
      null
    )
  })

  const series = computed(() =>
    withdrawal.value.basis ? historyStore.get(withdrawal.value.basis, HISTORY_PERIOD) : null,
  )

  const history = computed(() => (series.value ? returnHistory(series.value.points) : null))

  /** Notiert die Basis in anderer Währung als das Depot? */
  const currencyMismatch = computed(() => {
    const basis = withdrawal.value.basis
    return !!basis && majorCurrency(basis.currency) !== baseCurrency.value
  })

  const paths = computed(() => {
    if (!history.value || horizon.value <= 0) return []
    return sampleReturnPaths(history.value.annualReturns, RUNS, horizon.value, seededRandom(SEED))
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

  /** Ergebnis je gewählter Strategie; leer, solange eine Angabe fehlt. */
  const outcomes = computed<StrategyOutcome[]>(() => {
    const age = startAge.value
    if (paths.value.length === 0 || age === null || baseAmount.value <= 0) return []
    const { strategy: selection, inflationPercent } = withdrawal.value
    const shown: WithdrawalStrategyKey[] =
      selection === 'compare' ? ['fixed', 'dynamic'] : [selection]
    return shown.map((strategy) => ({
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

  /** Lädt die Kursgeschichte der gewählten Basis. */
  async function loadHistory(): Promise<void> {
    const basis = withdrawal.value.basis
    if (!basis) return
    await historyStore.ensure(client, basis, HISTORY_PERIOD)
  }

  /** Wählt eine Basis aus der Liste und lädt ihre Geschichte. */
  async function chooseBasis(value: string | null): Promise<void> {
    const option = basisOptions.value.find((entry) => entry.value === value)
    await settingsStore.setWithdrawal({ basis: option?.instrument ?? null })
    await loadHistory()
  }

  return {
    life,
    withdrawal,
    startAge,
    lifeIssue,
    horizon,
    baseAmount,
    baseOverridden,
    basisOptions,
    selectedOption,
    series,
    history,
    currencyMismatch,
    outcomes,
    loadHistory,
    chooseBasis,
  }
}
