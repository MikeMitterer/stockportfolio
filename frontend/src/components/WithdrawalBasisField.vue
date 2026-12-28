<script setup lang="ts">
/**
 * Wahl der Renditebasis (T-177, T-189): ein Index, solange StockInfo einen
 * führt, sonst ein Wertpapier. Zum Index gehört der Dividendenzuschlag, zu einer Basis
 * in fremder Währung der Schalter für die Umrechnung (T-209).
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { NButton, NSelect, NText } from 'naive-ui'
import SliderField from '@/components/SliderField.vue'
import SwitchField from '@/components/SwitchField.vue'
import type { BasisOption } from '@/composables/useWithdrawalBasis'
import { percent } from '@/domain/formatters'

const props = defineProps<{
  options: BasisOption[]
  selected: BasisOption | null
  usesIndex: boolean
  loading: boolean
  /** Grund, falls sich die Liste nicht laden ließ. */
  error: string | null
  dividendPercent: number
  suggestedDividend: number
  /** Währung der Basis, wenn sie von der Depotwährung abweicht. */
  foreignCurrency: string | null
  baseCurrency: string
  converts: boolean
}>()

const emit = defineEmits<{
  (event: 'choose', value: string | null): void
  (event: 'dividend', percent: number | null): void
  (event: 'convert', enabled: boolean): void
}>()

const { t } = useI18n()

/** Im Depot zuerst, dann der übrige Katalog; Indizes stehen ohne Gruppen da. */
const choices = computed(() => {
  const toChoice = (option: BasisOption) => ({ label: option.label, value: option.value })
  if (props.usesIndex) return props.options.map(toChoice)
  const group = (key: string, label: string, options: BasisOption[]) =>
    options.length ? [{ type: 'group' as const, key, label, children: options.map(toChoice) }] : []
  return [
    ...group(
      'held',
      t('withdrawal.basisHeld'),
      props.options.filter((option) => option.held),
    ),
    ...group(
      'other',
      t('withdrawal.basisOther'),
      props.options.filter((option) => !option.held),
    ),
  ]
})
</script>

<template>
  <label class="settings__field withdrawal__basis">
    <span class="settings__label">{{ t('withdrawal.basis') }}</span>
    <NSelect
      filterable
      :clearable="!usesIndex"
      :value="selected?.value ?? null"
      :options="choices"
      :placeholder="t('withdrawal.basisPlaceholder')"
      :loading="loading"
      @update:value="emit('choose', $event)"
    />
    <NText v-if="error" type="error">
      {{ t('withdrawal.catalogueFailed', { reason: error }) }}
    </NText>
    <span class="settings__hint">
      {{ usesIndex ? t('withdrawal.basisHintIndex') : t('withdrawal.basisHint') }}
    </span>
  </label>

  <SwitchField
    v-if="foreignCurrency"
    class="withdrawal__convert"
    :label="t('withdrawal.convertBasis', { base: baseCurrency })"
    :hint="
      t(converts ? 'withdrawal.convertBasisOn' : 'withdrawal.convertBasisOff', {
        currency: foreignCurrency,
        base: baseCurrency,
      })
    "
    :model-value="converts"
    @update:model-value="emit('convert', $event)"
  />

  <div v-if="usesIndex" class="withdrawal__dividend">
    <SliderField
      :label="t('withdrawal.dividend')"
      :hint="t('withdrawal.dividendHint', { suggested: percent(suggestedDividend) })"
      :value="dividendPercent"
      :min="0"
      :max="4"
      :input-max="10"
      :step="0.1"
      :precision="1"
      @update="emit('dividend', $event)"
    />
    <NButton
      v-if="dividendPercent !== suggestedDividend"
      size="small"
      secondary
      @click="emit('dividend', null)"
    >
      {{ t('withdrawal.useSuggestedDividend') }}
    </NButton>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/settings-form' as *;

@include settings-form;

.withdrawal__dividend {
  @include stack(var(--space-3));
}
</style>
