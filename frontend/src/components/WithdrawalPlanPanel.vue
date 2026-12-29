<script setup lang="ts">
/**
 * „Dieses Jahr“ auf der Entnahmeseite (T-188): der mögliche Betrag je
 * Strategie, die Regeln des Plans, der Plan Jahr für Jahr und die Prognose. Ist eine Strategie
 * bevorzugt, steht nur sie da; die andere lässt sich einblenden (T-193).
 *
 * Fehlende Depotwerte nennt die Karte beim Jahr; aus Kursen geschätzte bietet
 * sie an, statt still damit zu rechnen (T-200).
 *
 * Braucht weder Lebensdaten noch eine Renditebasis: Gerechnet wird mit den
 * tatsächlichen Depotwerten, nicht mit einer Simulation. Der Plan hat eigene
 * Werte; in „Simulation“ kommen sie nur über den Knopf darunter (T-208).
 */
import { computed, inject, proxyRefs, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { STOCK_INFO_CLIENT, type StockInfoClient } from '@/api/stockinfo/client'
import WithdrawalCurrentYear from '@/components/WithdrawalCurrentYear.vue'
import WithdrawalPlanHistory from '@/components/WithdrawalPlanHistory.vue'
import WithdrawalPlanRules from '@/components/WithdrawalPlanRules.vue'
import WithdrawalValueNotice from '@/components/WithdrawalValueNotice.vue'
import { STRATEGIES, useStrategyNames } from '@/composables/useStrategyNames'
import { useWithdrawalPlan } from '@/composables/useWithdrawalPlan'
import type { RebalancingResult } from '@/domain/rebalancing'
import type { PositionResult } from '@/domain/rebalancingRows'
import type { PlanYear } from '@/domain/withdrawalPlan'
import type { WithdrawalRules, WithdrawalSettings, WithdrawalStrategyKey } from '@/types/portfolio'

const props = defineProps<{
  withdrawal: WithdrawalSettings
  valuation: RebalancingResult | null
  /** Aktive Positionen, die im heutigen Depotwert fehlen. */
  missing: PositionResult[]
  /** Wird davon gerade noch etwas geladen? */
  missingLoading: boolean
  currency: string
  formatMoney: (value: number) => string
}>()

const emit = defineEmits<{ (event: 'change', changes: Partial<WithdrawalSettings>): void }>()

/** Unter dem Plan: die Prognose (T-222). Sie kennt Renditebasis und Simulation, der Plan nicht. */
defineSlots<{
  forecast?: (state: {
    years: PlanYear[]
    rules: WithdrawalRules
    strategies: WithdrawalStrategyKey[]
    foreign: boolean
  }) => unknown
}>()

const { t } = useI18n()

const incomplete = computed(() => props.missing.length > 0)

/** Stand und Befehle des Plans; die Karten bekommen ihn als Ganzes. */
const state = proxyRefs(
  useWithdrawalPlan(
    computed(() => props.withdrawal),
    (changes) => emit('change', changes),
    computed(() => props.valuation),
    incomplete,
    computed(() => props.currency),
    inject<StockInfoClient | null>(STOCK_INFO_CLIENT, null),
  ),
)

const preferred = computed(() => props.withdrawal.preferredStrategy)
const { strategyName, markedName } = useStrategyNames(() => preferred.value)

const showsOther = ref(false)

/** Gezeigte Strategien, die bevorzugte zuerst; ohne Vorliebe beide. */
const strategies = computed<WithdrawalStrategyKey[]>(() => {
  const first = preferred.value
  if (!first) return STRATEGIES
  return showsOther.value ? [first, ...STRATEGIES.filter((key) => key !== first)] : [first]
})

/** Der Vermerk „bevorzugt“ hilft erst neben der anderen Strategie. */
const columnName = (strategy: WithdrawalStrategyKey) =>
  strategies.value.length > 1 ? markedName(strategy) : strategyName(strategy)

const amountText = (amount: number | null) =>
  amount === null ? t('withdrawal.unknown') : props.formatMoney(amount)

/** Ohne Inflationsanpassung und ohne Dynamic Spending wirkt die Inflation nicht. */
const showsInflation = computed(
  () => strategies.value.includes('dynamic') || state.rules.inflationAdjusted,
)
</script>

<template>
  <div :class="['plan', { 'plan--ruled': state.plan }]">
    <!-- Mit Plan zählen dessen Werte, nicht der heutige. -->
    <WithdrawalValueNotice
      v-if="!state.plan && incomplete && !missingLoading"
      :missing="missing"
      :amount="formatMoney(state.total)"
      :advice="t('withdrawal.partialAdvice')"
    />

    <WithdrawalCurrentYear
      v-model:shows-other="showsOther"
      :state="state"
      :strategies="strategies"
      :column-name="columnName"
      :amount-text="amountText"
      :format-money="formatMoney"
      :preferred="preferred"
      :info-links="withdrawal.infoLinks"
      :incomplete="incomplete"
      :value-loading="missingLoading"
    />

    <WithdrawalPlanRules
      v-if="state.plan"
      class="plan__own-rules"
      :rules="state.plan.rules"
      :strategies="strategies"
      :shows-inflation="showsInflation"
      @change="state.setRules"
      @copy="emit('change', $event)"
    />

    <WithdrawalPlanHistory
      :state="state"
      :strategies="strategies"
      :column-name="columnName"
      :amount-text="amountText"
      :format-money="formatMoney"
      :currency="currency"
      :shows-inflation="showsInflation"
      :incomplete="incomplete"
      :value-loading="missingLoading"
    />

    <div v-if="state.plan" class="plan__forecast">
      <slot
        name="forecast"
        :years="state.years"
        :rules="state.rules"
        :strategies="strategies"
        :foreign="state.foreign"
      />
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@mmit/ux-foundation/styles/shared' as *;

.plan {
  @include stack(var(--space-4));

  // Rechts oben neben Betrag und Tabelle; schmaler stehen die Werte dazwischen.
  &--ruled {
    @include up(xl) {
      display: grid;
      grid-template-rows: auto auto 1fr;
      grid-template-columns: minmax(0, 1fr) 21rem;
      align-items: start;
    }
  }

  &__own-rules {
    @include up(xl) {
      grid-row: 1 / span 3;
      grid-column: 2;
    }
  }
}
</style>
