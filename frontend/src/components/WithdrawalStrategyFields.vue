<script setup lang="ts">
/**
 * Strategiewahl der Entnahmeseite samt ihren Annahmen (T-177, T-178, T-188).
 *
 * Gezeigt werden nur die Felder, die für die Auswahl zählen: eine Strategie
 * oder im Vergleich beide. Eine Spalte, weil die Annahmen auf breiten
 * Bildschirmen neben dem Ergebnis stehen. Die Inflation gilt für beide.
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { NButton, NRadio, NRadioGroup, NSpace } from 'naive-ui'
import CollapsibleSection from '@/components/CollapsibleSection.vue'
import InflationAdjustedField from '@/components/InflationAdjustedField.vue'
import StrategyInfoLink from '@/components/StrategyInfoLink.vue'
import WithdrawalRuleField from '@/components/WithdrawalRuleField.vue'
import { useStrategyNames } from '@/composables/useStrategyNames'
import { defaultWithdrawal } from '@/stores/settings'
import type { WithdrawalSelection, WithdrawalSettings } from '@/types/portfolio'

const props = defineProps<{ settings: WithdrawalSettings }>()

const emit = defineEmits<{
  (event: 'change', changes: Partial<WithdrawalSettings>): void
}>()

const { t } = useI18n()
const { strategyName, markedName } = useStrategyNames(() => props.settings.preferredStrategy)

const showsFixed = computed(() => props.settings.strategy !== 'dynamic')
const showsDynamic = computed(() => props.settings.strategy !== 'fixed')

function setStrategy(strategy: WithdrawalSelection): void {
  emit('change', { strategy })
}

/** Die Vorgaben von Dynamic Spending, aus derselben Quelle wie beim Erststart. */
function dynamicDefaults() {
  const { dynamicRatePercent, ceilingPercent, floorPercent } = defaultWithdrawal()
  return { dynamicRatePercent, ceilingPercent, floorPercent }
}

const dynamicChanged = computed(() => {
  const defaults = dynamicDefaults()
  return (
    props.settings.dynamicRatePercent !== defaults.dynamicRatePercent ||
    props.settings.ceilingPercent !== defaults.ceilingPercent ||
    props.settings.floorPercent !== defaults.floorPercent
  )
})
</script>

<template>
  <div class="strategy">
    <CollapsibleSection
      name="withdrawal.inputs.strategy"
      :title="t('withdrawal.groupStrategy')"
      :level="3"
    >
      <div class="settings__field strategy__choice">
        <span class="settings__label">{{ t('withdrawal.strategy') }}</span>
        <NRadioGroup
          :value="settings.strategy"
          :aria-label="t('withdrawal.strategy')"
          @update:value="setStrategy"
        >
          <!-- Einzelne Optionen brechen um; eine Knopfgruppe ragte auf dem Telefon hinaus. -->
          <NSpace>
            <NRadio value="compare">{{ t('withdrawal.strategyCompare') }}</NRadio>
            <NRadio value="fixed">{{ markedName('fixed') }}</NRadio>
            <NRadio value="dynamic">{{ markedName('dynamic') }}</NRadio>
          </NSpace>
        </NRadioGroup>
      </div>

      <WithdrawalRuleField
        class="strategy__inflation"
        rule="inflationPercent"
        :value="settings.inflationPercent"
        @change="emit('change', $event)"
      />
    </CollapsibleSection>

    <CollapsibleSection
      v-if="showsFixed"
      name="withdrawal.inputs.fixed"
      :title="strategyName('fixed')"
      :level="3"
    >
      <StrategyInfoLink :strategy="strategyName('fixed')" :url="settings.infoLinks.fixed" />
      <WithdrawalRuleField
        class="strategy__rate"
        rule="ratePercent"
        :value="settings.ratePercent"
        :hint="t('withdrawal.rateHint')"
        @change="emit('change', $event)"
      />

      <InflationAdjustedField
        :model-value="settings.inflationAdjusted"
        @update:model-value="emit('change', { inflationAdjusted: $event })"
      />
    </CollapsibleSection>

    <CollapsibleSection
      v-if="showsDynamic"
      name="withdrawal.inputs.dynamic"
      :title="strategyName('dynamic')"
      :level="3"
    >
      <StrategyInfoLink :strategy="strategyName('dynamic')" :url="settings.infoLinks.dynamic" />
      <WithdrawalRuleField
        class="strategy__dynamic-rate"
        rule="dynamicRatePercent"
        :value="settings.dynamicRatePercent"
        :hint="t('withdrawal.dynamicRateHint')"
        @change="emit('change', $event)"
      />
      <WithdrawalRuleField
        class="strategy__ceiling"
        rule="ceilingPercent"
        :value="settings.ceilingPercent"
        @change="emit('change', $event)"
      />
      <WithdrawalRuleField
        class="strategy__floor"
        rule="floorPercent"
        :value="settings.floorPercent"
        :hint="t('withdrawal.limitsHint')"
        @change="emit('change', $event)"
      />
      <div v-if="dynamicChanged">
        <NButton size="small" secondary @click="emit('change', dynamicDefaults())">
          {{ t('withdrawal.resetDynamic') }}
        </NButton>
      </div>
    </CollapsibleSection>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/settings-form' as *;

@include settings-form;

.strategy {
  @include stack(var(--space-6));
}
</style>
