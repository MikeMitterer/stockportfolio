/**
 * Namen der Entnahmestrategien, auf Wunsch mit dem Vermerk „bevorzugt“ (T-193).
 */
import { useI18n } from 'vue-i18n'
import type { WithdrawalStrategyKey } from '@/types/portfolio'

/** Reihenfolge ohne Vorliebe. */
export const STRATEGIES: WithdrawalStrategyKey[] = ['fixed', 'dynamic']

const nameKeys = {
  fixed: 'withdrawal.strategyFixed',
  dynamic: 'withdrawal.strategyDynamic',
} as const

/** @param preferred Liefert die bevorzugte Strategie; `null` heißt: keine festgelegt. */
export function useStrategyNames(preferred: () => WithdrawalStrategyKey | null) {
  const { t } = useI18n()

  const strategyName = (strategy: WithdrawalStrategyKey) => t(nameKeys[strategy])

  /** Name samt Vermerk; nur sinnvoll, wo beide Strategien nebeneinanderstehen. */
  const markedName = (strategy: WithdrawalStrategyKey) =>
    strategy === preferred()
      ? t('withdrawal.preferredName', { strategy: strategyName(strategy) })
      : strategyName(strategy)

  return { strategyName, markedName }
}
