<script setup lang="ts">
/**
 * Mögliche Entnahmequote einer Strategie (T-219): die höchste, mit der genug
 * Durchläufe das gewählte Ziel erreichen, samt Übernahme in die Parameter.
 */
import { useI18n } from 'vue-i18n'
import { NButton } from 'naive-ui'
import type { PossibleRate } from '@/composables/usePossibleRates'
import { percent } from '@/domain/formatters'

defineProps<{
  possible: PossibleRate
  /** Eingestellte Quote; stimmt sie schon, gibt es nichts zu übernehmen. */
  current: number
  certaintyPercent: number
  formatMoney: (value: number) => string
}>()

const emit = defineEmits<{ (event: 'adopt', ratePercent: number): void }>()

const { t } = useI18n()
</script>

<template>
  <div class="possible-rate">
    <span v-if="possible.ratePercent === null">
      {{ t('withdrawal.possibleNone', { certainty: certaintyPercent }) }}
    </span>
    <template v-else>
      <span>
        {{
          t('withdrawal.possibleRate', {
            certainty: certaintyPercent,
            rate: percent(possible.ratePercent),
            amount: formatMoney(possible.amount),
          })
        }}
        <template v-if="possible.ratePercent === current">
          {{ t('withdrawal.possibleCurrent') }}
        </template>
      </span>
      <NButton
        v-if="possible.ratePercent !== current"
        size="small"
        secondary
        @click="emit('adopt', possible.ratePercent)"
      >
        {{ t('withdrawal.possibleAdopt') }}
      </NButton>
    </template>
  </div>
</template>

<style scoped lang="scss">
@use '@mmit/ux-foundation/styles/shared' as *;

.possible-rate {
  @include row(var(--space-2));

  flex-wrap: wrap;
  margin-bottom: var(--space-2);
  font-size: var(--font-sm);
}
</style>
