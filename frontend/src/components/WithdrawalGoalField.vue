<script setup lang="ts">
/**
 * Ziel der Entnahme-Simulation (T-217): Depotverzehr oder Depoterhalt.
 *
 * Beide Ziele stehen mit ihrer Erklärung untereinander, damit die Wahl ohne
 * Umschalten zu verstehen ist. Die verlangte Sicherheit gehört dazu: An beiden
 * misst die Seite die mögliche Entnahmequote (T-219).
 */
import { useI18n } from 'vue-i18n'
import { NRadio, NRadioGroup } from 'naive-ui'
import SliderField from '@/components/SliderField.vue'
import { CERTAINTY_RANGE } from '@/stores/settings'
import type { WithdrawalGoal, WithdrawalSettings } from '@/types/portfolio'

defineProps<{ goal: WithdrawalGoal; certaintyPercent: number }>()

const emit = defineEmits<{ (event: 'change', changes: Partial<WithdrawalSettings>): void }>()

const { t } = useI18n()

const OPTIONS = [
  { value: 'deplete', label: 'withdrawal.goalDeplete', hint: 'withdrawal.goalDepleteHint' },
  { value: 'preserve', label: 'withdrawal.goalPreserve', hint: 'withdrawal.goalPreserveHint' },
] as const
</script>

<template>
  <div class="settings__field goal">
    <span class="settings__label">{{ t('withdrawal.goal') }}</span>
    <NRadioGroup
      :value="goal"
      :aria-label="t('withdrawal.goal')"
      @update:value="emit('change', { goal: $event })"
    >
      <div v-for="option in OPTIONS" :key="option.value" class="goal__option">
        <NRadio :value="option.value">{{ t(option.label) }}</NRadio>
        <span class="settings__hint">{{ t(option.hint) }}</span>
      </div>
    </NRadioGroup>
  </div>
  <SliderField
    class="certainty"
    v-bind="CERTAINTY_RANGE"
    :label="t('withdrawal.certainty')"
    :hint="t('withdrawal.certaintyHint')"
    :value="certaintyPercent"
    :step="1"
    @update="emit('change', { certaintyPercent: $event })"
  />
</template>

<style scoped lang="scss">
@use '@/assets/settings-form' as *;

@include settings-form;

.goal__option {
  @include stack(0);

  & + & {
    margin-top: var(--space-2);
  }
}
</style>
