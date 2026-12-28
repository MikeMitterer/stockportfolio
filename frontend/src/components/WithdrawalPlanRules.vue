<script setup lang="ts">
/**
 * Werte, mit denen der Entnahmeplan rechnet, zum Ändern (T-208).
 *
 * Gezeigt wird nur, was für die angezeigten Strategien zählt. Der Knopf
 * kopiert genau diese Werte in „Simulation“; danach sind beide wieder
 * unabhängig, und der Weg zurück fehlt mit Absicht.
 */
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { NButton, NCard } from 'naive-ui'
import InflationAdjustedField from '@/components/InflationAdjustedField.vue'
import WithdrawalRuleField from '@/components/WithdrawalRuleField.vue'
import { useStrategyNames } from '@/composables/useStrategyNames'
import type { WithdrawalRules, WithdrawalStrategyKey } from '@/types/portfolio'

const props = defineProps<{
  rules: WithdrawalRules
  /** Angezeigte Strategien in ihrer Reihenfolge. */
  strategies: WithdrawalStrategyKey[]
  /** Wirkt die angenommene Inflation auf einen der gezeigten Beträge? */
  showsInflation: boolean
}>()

const emit = defineEmits<{
  (event: 'change', changes: Partial<WithdrawalRules>): void
  (event: 'copy', values: Partial<WithdrawalRules>): void
}>()

const { t } = useI18n()
const { strategyName } = useStrategyNames(() => null)

/** Die gezeigten Werte. */
const shown = computed<Partial<WithdrawalRules>>(() => {
  const { ratePercent, inflationAdjusted, inflationPercent } = props.rules
  const { dynamicRatePercent, ceilingPercent, floorPercent } = props.rules
  return {
    ...(props.showsInflation && { inflationPercent }),
    ...(props.strategies.includes('fixed') && { ratePercent, inflationAdjusted }),
    ...(props.strategies.includes('dynamic') && {
      dynamicRatePercent,
      ceilingPercent,
      floorPercent,
    }),
  }
})

/** Bestätigung am Knopf; sie gilt, bis sich ein gezeigter Wert ändert. */
const copied = ref(false)
watch(
  () => JSON.stringify(shown.value),
  () => {
    copied.value = false
  },
)

function copy(): void {
  emit('copy', shown.value)
  copied.value = true
}
</script>

<template>
  <NCard :bordered="false" class="settings__card">
    <template #header>
      <span class="settings__card-title">{{ t('withdrawal.planRules') }}</span>
    </template>

    <div class="plan-rules">
      <section v-for="strategy in strategies" :key="strategy" class="plan-rules__group">
        <h3 class="plan-rules__heading">{{ strategyName(strategy) }}</h3>
        <template v-if="strategy === 'fixed'">
          <WithdrawalRuleField
            class="plan-rules__rate"
            rule="ratePercent"
            :value="rules.ratePercent"
            :hint="t('withdrawal.planRateHint')"
            @change="emit('change', $event)"
          />
          <InflationAdjustedField
            :model-value="rules.inflationAdjusted"
            @update:model-value="emit('change', { inflationAdjusted: $event })"
          />
        </template>
        <template v-else>
          <WithdrawalRuleField
            class="plan-rules__dynamic-rate"
            rule="dynamicRatePercent"
            :value="rules.dynamicRatePercent"
            @change="emit('change', $event)"
          />
          <WithdrawalRuleField
            class="plan-rules__ceiling"
            rule="ceilingPercent"
            :value="rules.ceilingPercent"
            @change="emit('change', $event)"
          />
          <WithdrawalRuleField
            class="plan-rules__floor"
            rule="floorPercent"
            :value="rules.floorPercent"
            :hint="t('withdrawal.limitsHint')"
            @change="emit('change', $event)"
          />
        </template>
      </section>

      <WithdrawalRuleField
        v-if="showsInflation"
        class="plan-rules__inflation"
        rule="inflationPercent"
        :value="rules.inflationPercent"
        :hint="t('withdrawal.planInflationHint')"
        @change="emit('change', $event)"
      />

      <div class="plan-rules__copy">
        <NButton size="small" secondary @click="copy">{{ t('withdrawal.planRulesCopy') }}</NButton>
        <span class="settings__hint" role="status">
          {{ copied ? t('withdrawal.planRulesCopied') : '' }}
        </span>
      </div>
    </div>
  </NCard>
</template>

<style scoped lang="scss">
@use '@/assets/settings-form' as *;

@include settings-form;

.plan-rules {
  @include stack(var(--space-6));

  &__group {
    @include stack(var(--space-4));
  }

  &__heading {
    margin: 0;
    font-family: inherit;
    font-size: var(--font-sm);
    font-weight: 500;
  }

  &__copy {
    @include stack(var(--space-2));

    align-items: flex-start;
  }
}
</style>
