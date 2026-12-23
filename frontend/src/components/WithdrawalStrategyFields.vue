<script setup lang="ts">
/**
 * Strategiewahl der Entnahmeseite samt ihren Annahmen (T-177, T-178).
 *
 * Gezeigt werden nur die Felder, die für die Auswahl zählen: eine Strategie
 * oder im Vergleich beide nebeneinander. Die Inflation gilt für beide.
 */
import { computed, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import { NButton, NInputNumber, NRadio, NRadioGroup, NSpace, NSwitch } from 'naive-ui'
import { defaultWithdrawal } from '@/stores/settings'
import type { WithdrawalSelection, WithdrawalSettings } from '@/types/portfolio'

const props = defineProps<{ settings: WithdrawalSettings }>()

const emit = defineEmits<{
  (event: 'change', changes: Partial<WithdrawalSettings>): void
}>()

const { t } = useI18n()

// NSwitch ist ein div mit role="switch"; der Text benennt ihn über die Kennung (T-167).
const inflationLabelId = useId()

const showsFixed = computed(() => props.settings.strategy !== 'dynamic')
const showsDynamic = computed(() => props.settings.strategy !== 'fixed')

type NumberField =
  'ratePercent' | 'inflationPercent' | 'dynamicRatePercent' | 'ceilingPercent' | 'floorPercent'

/** Übernimmt ein Zahlenfeld; ein geleertes Feld behält den alten Wert. */
function setNumber(field: NumberField, value: number | null): void {
  if (value !== null) emit('change', { [field]: value })
}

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
    <div class="settings__pair">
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
            <NRadio value="fixed">{{ t('withdrawal.strategyFixed') }}</NRadio>
            <NRadio value="dynamic">{{ t('withdrawal.strategyDynamic') }}</NRadio>
          </NSpace>
        </NRadioGroup>
      </div>

      <label class="settings__field strategy__inflation">
        <span class="settings__label">{{ t('withdrawal.inflation') }}</span>
        <NInputNumber
          :value="settings.inflationPercent"
          :min="-10"
          :max="50"
          :step="0.1"
          :precision="1"
          @update:value="setNumber('inflationPercent', $event)"
        />
      </label>
    </div>

    <div class="settings__pair">
      <section v-if="showsFixed" class="strategy__block strategy__block--fixed">
        <h2 class="settings__card-title strategy__heading">{{ t('withdrawal.strategyFixed') }}</h2>
        <label class="settings__field strategy__rate">
          <span class="settings__label">{{ t('withdrawal.rate') }}</span>
          <NInputNumber
            :value="settings.ratePercent"
            :min="0.1"
            :max="100"
            :step="0.1"
            :precision="1"
            @update:value="setNumber('ratePercent', $event)"
          />
          <span class="settings__hint">{{ t('withdrawal.rateHint') }}</span>
        </label>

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
      </section>

      <section v-if="showsDynamic" class="strategy__block strategy__block--dynamic">
        <h2 class="settings__card-title strategy__heading">
          {{ t('withdrawal.strategyDynamic') }}
        </h2>
        <label class="settings__field strategy__dynamic-rate">
          <span class="settings__label">{{ t('withdrawal.dynamicRate') }}</span>
          <NInputNumber
            :value="settings.dynamicRatePercent"
            :min="0.1"
            :max="100"
            :step="0.1"
            :precision="1"
            @update:value="setNumber('dynamicRatePercent', $event)"
          />
          <span class="settings__hint">{{ t('withdrawal.dynamicRateHint') }}</span>
        </label>

        <div class="strategy__limits">
          <label class="settings__field strategy__ceiling">
            <span class="settings__label">{{ t('withdrawal.ceiling') }}</span>
            <NInputNumber
              :value="settings.ceilingPercent"
              :min="0"
              :max="100"
              :step="0.5"
              :precision="1"
              @update:value="setNumber('ceilingPercent', $event)"
            />
          </label>
          <label class="settings__field strategy__floor">
            <span class="settings__label">{{ t('withdrawal.floor') }}</span>
            <NInputNumber
              :value="settings.floorPercent"
              :min="0"
              :max="100"
              :step="0.5"
              :precision="1"
              @update:value="setNumber('floorPercent', $event)"
            />
          </label>
        </div>
        <span class="settings__hint">{{ t('withdrawal.limitsHint') }}</span>
        <div v-if="dynamicChanged">
          <NButton size="small" secondary @click="emit('change', dynamicDefaults())">
            {{ t('withdrawal.resetDynamic') }}
          </NButton>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/settings-form' as *;

@include settings-form;

.strategy {
  @include stack(var(--space-6));

  &__block {
    @include stack(var(--space-3));
  }

  &__heading {
    margin: 0;
    font-family: inherit;
  }

  &__switch {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  &__switch-label {
    cursor: pointer;
  }

  &__limits {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-3);
  }
}
</style>
