<script setup lang="ts">
import { usePortfolioCurrency } from '@/composables/usePortfolioCurrency'
import { computed, useId } from 'vue'
import { NInputNumber, NSelect } from 'naive-ui'
import { useI18n } from 'vue-i18n'
import InfoHint from '@/components/InfoHint.vue'
import { numberInput } from '@/domain/formatters'
import { convertAmount, resolveAmount } from '@/domain/amount'

import type { AmountSetting } from '@/types/portfolio'

/**
 * Eingabe für einen Betrag, der wahlweise in Basiswährung oder in Prozent gilt.
 *
 * Zwei Einstellungen brauchen genau dieses Feld — Sicherheitspuffer und
 * Mindest-Handelsvolumen. Beide mit derselben Umschaltung, derselben
 * Umrechnung beim Wechsel und derselben Kontrollzeile darunter; das gehört
 * an eine Stelle, nicht zweimal ins Formular.
 *
 * Reine Darstellung: Das Speichern macht die Ansicht, die Umrechnung die
 * Domäne.
 */
const props = defineProps<{
  /** Beschriftung des Feldes. */
  label: string
  /** Aktueller Wert. */
  setting: AmountSetting
  /** Gesamtvermögen — Bezugsgröße für Prozent und Kontrollzeile. */
  total: number
  /** Erklärungstext fürs Fragezeichen; ohne ihn erscheint keines. */
  hint?: string
  /** Sprungmarke auf der Methodenseite. */
  anchor?: string
  /** Kontrollzeile bei Wert 0 — was heißt „aus"? */
  zeroHint: string
  /** Schrittweite im Basiswährung-Modus; in Prozent ist es immer 1. */
  absoluteStep?: number
}>()

const emit = defineEmits<{
  (event: 'update', setting: AmountSetting): void
}>()

const { t } = useI18n()
const inputId = useId()
const hintId = useId()

const modeOptions = computed(() => [
  { label: t('settings.bufferPercent'), value: 'percent' as const },
  { label: t('fx.amountCurrency', { currency: baseCurrency.value }), value: 'absolute' as const },
])

/** Der eingestellte Betrag in Basiswährung — im Prozent-Modus die eigentliche Zahl. */
const resolvedValue = computed(() => resolveAmount(props.setting, props.total))

function setValue(value: number | null): void {
  if (value === null) return
  emit('update', { ...props.setting, value })
}

function setMode(mode: AmountSetting['mode']): void {
  emit('update', convertAmount(props.setting, mode, props.total))
}
const { formatMoney, baseCurrency } = usePortfolioCurrency()
</script>

<template>
  <div class="amount">
    <span class="amount__label">
      <label :for="inputId">{{ label }}</label>
      <InfoHint v-if="hint" :text="hint" :anchor="anchor" />
    </span>

    <div class="amount__row">
      <NInputNumber
        class="amount__value"
        :value="setting.value"
        :input-props="{ id: inputId, 'aria-describedby': hintId }"
        :min="0"
        :step="setting.mode === 'percent' ? 1 : (absoluteStep ?? 1000)"
        v-bind="numberInput(2, { grouped: setting.mode === 'absolute', minDigits: 0 })"
        @update:value="setValue"
      />
      <NSelect
        class="amount__mode"
        :value="setting.mode"
        role="group"
        :aria-label="t('settings.amountMode', { label })"
        :options="modeOptions"
        @update:value="setMode"
      />
    </div>

    <!--
      Der Basiswährung-Betrag als Kontrolle: Im Prozent-Modus sieht man sonst nicht,
      worüber man gerade entscheidet.
    -->
    <span :id="hintId" class="amount__hint">
      <template v-if="setting.value === 0">{{ zeroHint }}</template>
      <template v-else>{{
        t('settings.bufferEquals', { amount: formatMoney(resolvedValue) })
      }}</template>
    </span>
  </div>
</template>

<style scoped lang="scss">
.amount {
  @include stack(var(--space-1));
  font-size: var(--font-sm);

  &__label {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    @include muted(null);
  }

  &__row {
    display: flex;
    gap: var(--space-2);
  }

  &__value {
    flex: 1;
  }

  &__mode {
    flex-shrink: 0;
    width: 11rem;
  }

  &__hint {
    @include muted(var(--font-xs));
  }
}
</style>
