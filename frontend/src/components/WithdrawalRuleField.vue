<script setup lang="ts">
/**
 * Regler für eine Zahl aus den Entnahmeregeln (T-208).
 *
 * „Simulation“ und Entnahmeplan ändern dieselben Regeln an verschiedenen
 * Stellen; Beschriftung, Schritt und Grenzen stehen deshalb nur hier.
 */
import { useI18n } from 'vue-i18n'
import SliderField from '@/components/SliderField.vue'
import type { WithdrawalRules } from '@/types/portfolio'

type NumericRule = Exclude<keyof WithdrawalRules, 'inflationAdjusted'>

defineProps<{ rule: NumericRule; value: number; hint?: string }>()
const emit = defineEmits<{ (event: 'change', changes: Partial<WithdrawalRules>): void }>()

const { t } = useI18n()

const RATE = { min: 0.1, max: 10, inputMax: 100, step: 0.1 }
const LIMIT = { min: 0, max: 20, inputMax: 100, step: 0.5 }

const fields = {
  ratePercent: { label: 'withdrawal.rate', range: RATE },
  dynamicRatePercent: { label: 'withdrawal.dynamicRate', range: RATE },
  ceilingPercent: { label: 'withdrawal.ceiling', range: LIMIT },
  floorPercent: { label: 'withdrawal.floor', range: LIMIT },
  inflationPercent: {
    label: 'withdrawal.inflation',
    range: { min: 0, max: 10, inputMin: -10, inputMax: 50, step: 0.1 },
  },
} as const
</script>

<template>
  <SliderField
    v-bind="fields[rule].range"
    :label="t(fields[rule].label)"
    :hint="hint"
    :value="value"
    :precision="1"
    @update="emit('change', { [rule]: $event })"
  />
</template>
