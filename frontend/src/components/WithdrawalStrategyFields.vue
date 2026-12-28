<script setup lang="ts">
/**
 * Strategiewahl der Entnahmeseite samt ihren Annahmen (T-177, T-178, T-188).
 *
 * Gezeigt werden nur die Felder, die für die Auswahl zählen: eine Strategie
 * oder im Vergleich beide. Eine Spalte, weil die Annahmen auf breiten
 * Bildschirmen neben dem Ergebnis stehen. Die Inflation gilt für beide.
 */
import { computed, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import { NButton, NRadio, NRadioGroup, NSpace, NSwitch } from 'naive-ui'
import CollapsibleSection from '@/components/CollapsibleSection.vue'
import SliderField from '@/components/SliderField.vue'
import StrategyInfoLink from '@/components/StrategyInfoLink.vue'
import { useStrategyNames } from '@/composables/useStrategyNames'
import { defaultWithdrawal } from '@/stores/settings'
import type { WithdrawalSelection, WithdrawalSettings } from '@/types/portfolio'

const props = defineProps<{ settings: WithdrawalSettings }>()

const emit = defineEmits<{
  (event: 'change', changes: Partial<WithdrawalSettings>): void
}>()

const { t } = useI18n()
const { strategyName, markedName } = useStrategyNames(() => props.settings.preferredStrategy)

// NSwitch ist ein div mit role="switch"; der Text benennt ihn über die Kennung (T-167).
const inflationLabelId = useId()

const showsFixed = computed(() => props.settings.strategy !== 'dynamic')
const showsDynamic = computed(() => props.settings.strategy !== 'fixed')

function setStrategy(strategy: WithdrawalSelection): void {
  emit('change', { strategy })
}

function toggleInflation(): void {
  emit('change', { inflationAdjusted: !props.settings.inflationAdjusted })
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

      <SliderField
        class="strategy__inflation"
        :label="t('withdrawal.inflation')"
        :value="settings.inflationPercent"
        :min="0"
        :max="10"
        :input-min="-10"
        :input-max="50"
        :step="0.1"
        :precision="1"
        @update="emit('change', { inflationPercent: $event })"
      />
    </CollapsibleSection>

    <CollapsibleSection
      v-if="showsFixed"
      name="withdrawal.inputs.fixed"
      :title="strategyName('fixed')"
      :level="3"
    >
      <StrategyInfoLink :strategy="strategyName('fixed')" :url="settings.infoLinks.fixed" />
      <SliderField
        class="strategy__rate"
        :label="t('withdrawal.rate')"
        :hint="t('withdrawal.rateHint')"
        :value="settings.ratePercent"
        :min="0.1"
        :max="10"
        :input-max="100"
        :step="0.1"
        :precision="1"
        @update="emit('change', { ratePercent: $event })"
      />

      <div class="settings__field">
        <!-- Schalter vor der Bezeichnung; ein Klick auf sie schaltet ebenfalls (T-167). -->
        <div class="strategy__switch">
          <NSwitch
            :value="settings.inflationAdjusted"
            :aria-labelledby="inflationLabelId"
            @update:value="toggleInflation"
          />
          <span :id="inflationLabelId" class="strategy__switch-label" @click="toggleInflation">
            {{ t('withdrawal.inflationAdjusted') }}
          </span>
        </div>
        <span class="settings__hint">
          {{
            settings.inflationAdjusted
              ? t('withdrawal.inflationAdjustedOn')
              : t('withdrawal.inflationAdjustedOff')
          }}
        </span>
      </div>
    </CollapsibleSection>

    <CollapsibleSection
      v-if="showsDynamic"
      name="withdrawal.inputs.dynamic"
      :title="strategyName('dynamic')"
      :level="3"
    >
      <StrategyInfoLink :strategy="strategyName('dynamic')" :url="settings.infoLinks.dynamic" />
      <SliderField
        class="strategy__dynamic-rate"
        :label="t('withdrawal.dynamicRate')"
        :hint="t('withdrawal.dynamicRateHint')"
        :value="settings.dynamicRatePercent"
        :min="0.1"
        :max="10"
        :input-max="100"
        :step="0.1"
        :precision="1"
        @update="emit('change', { dynamicRatePercent: $event })"
      />
      <SliderField
        class="strategy__ceiling"
        :label="t('withdrawal.ceiling')"
        :value="settings.ceilingPercent"
        :min="0"
        :max="20"
        :input-max="100"
        :step="0.5"
        :precision="1"
        @update="emit('change', { ceilingPercent: $event })"
      />
      <SliderField
        class="strategy__floor"
        :label="t('withdrawal.floor')"
        :hint="t('withdrawal.limitsHint')"
        :value="settings.floorPercent"
        :min="0"
        :max="20"
        :input-max="100"
        :step="0.5"
        :precision="1"
        @update="emit('change', { floorPercent: $event })"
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

  &__switch {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  &__switch-label {
    cursor: pointer;
  }
}
</style>
