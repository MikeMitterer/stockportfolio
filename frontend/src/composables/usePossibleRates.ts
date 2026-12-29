/**
 * Mögliche Entnahmequote je Strategie (T-219): die höchste, mit der genug
 * Durchläufe das gewählte Ziel erreichen.
 *
 * Gesucht wird über dieselben Durchläufe, die das Ergebnis zeigen. Die Suche
 * hängt nicht an der eingestellten Quote; deren Regler löst sie deshalb nicht
 * aus. Damit Vue das erkennt, steht jede Annahme als einzelner Wert da und
 * nicht als gemeinsames Objekt.
 */
import { computed, type ComputedRef } from 'vue'
import { highestRate, strategyFrom } from '@/domain/withdrawal'
import type { WithdrawalSettings, WithdrawalStrategyKey } from '@/types/portfolio'

/** Gefundene Quote; `ratePercent` ist `null`, wenn keine das Ziel erreicht. */
export interface PossibleRate {
  ratePercent: number | null
  /** Entnahme im ersten Jahr mit dieser Quote. */
  amount: number
}

export function usePossibleRates(
  withdrawal: ComputedRef<WithdrawalSettings>,
  paths: ComputedRef<number[][]>,
  baseAmount: ComputedRef<number>,
) {
  const goal = computed(() => withdrawal.value.goal)
  const certainty = computed(() => withdrawal.value.certaintyPercent)
  const inflationPercent = computed(() => withdrawal.value.inflationPercent)
  const inflationAdjusted = computed(() => withdrawal.value.inflationAdjusted)
  const ceilingPercent = computed(() => withdrawal.value.ceilingPercent)
  const floorPercent = computed(() => withdrawal.value.floorPercent)

  function search(key: WithdrawalStrategyKey): PossibleRate {
    const rules = {
      ratePercent: 0,
      dynamicRatePercent: 0,
      inflationPercent: inflationPercent.value,
      inflationAdjusted: inflationAdjusted.value,
      ceilingPercent: ceilingPercent.value,
      floorPercent: floorPercent.value,
    }
    const ratePercent = highestRate(
      paths.value,
      (rate) => strategyFrom(key, rules, rate),
      goal.value,
      certainty.value,
      baseAmount.value,
      inflationPercent.value / 100,
    )
    return { ratePercent, amount: (baseAmount.value * (ratePercent ?? 0)) / 100 }
  }

  // Erst beim Lesen gerechnet: Eine ausgeblendete Strategie kostet nichts.
  const fixed = computed(() => search('fixed'))
  const dynamic = computed(() => search('dynamic'))

  return { fixed, dynamic }
}
