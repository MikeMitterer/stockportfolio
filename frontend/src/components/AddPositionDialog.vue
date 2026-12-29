<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  NModal,
  NCard,
  NSelect,
  NInputNumber,
  NButton,
  NAlert,
  NTag,
  NRadioGroup,
  NRadioButton,
} from 'naive-ui'
import { usePortfolioCurrency } from '@/composables/usePortfolioCurrency'
import { suggestAssetGroup } from '@/domain/assetGroup'
import { describeFailure } from '@/api/stockinfo/errors'
import { money, numberInput, percent } from '@/domain/formatters'
import type { InstrumentSummary } from '@/api/stockinfo/types'
import type { AssetGroup } from '@/types/portfolio'
import { ASSET_GROUPS } from '@/types/portfolio'

const props = defineProps<{
  show: boolean
  /** Cash nur anbieten, wenn das Depot noch kein Verrechnungskonto enthält. */
  allowCash?: boolean
  /** Bereits freigegebene Instrumente (Whitelist angewandt). */
  available: InstrumentSummary[]
  /** Schlüssel der Papiere, die schon im Depot liegen. */
  existingKeys: string[]
  /** Noch nicht vergebener Ziel-Anteil in Prozent. */
  remainingTargetPercent: number
  /** Muss vor jeder Aufnahme einen eindeutig abrufbaren, gültigen Kurs prüfen. */
  validateInstrument: (instrument: InstrumentSummary) => Promise<void>
}>()

const emit = defineEmits<{
  (event: 'update:show', value: boolean): void
  (event: 'add-cash', payload: { units: number; targetPercent: number }): void
  (
    event: 'add',
    payload: {
      instrument: InstrumentSummary
      units: number
      targetPercent: number
      group: AssetGroup
    },
  ): void
}>()

const { t } = useI18n()
const { baseCurrency } = usePortfolioCurrency()
const category = ref<'security' | 'cash'>('security')
const isCash = computed(() => props.allowCash && category.value === 'cash')

const selectedKey = ref<string | null>(null)
const units = ref<number>(0)
const targetPercent = ref<number>(0)
const group = ref<AssetGroup>('stocks')
const submitting = ref(false)
const admissionError = ref<string | null>(null)

/** Instrumente, die noch nicht im Depot liegen. */
const selectable = computed(() =>
  props.available.filter(
    (instrument) => !props.existingKeys.includes(instrument.isin ?? instrument.symbol),
  ),
)

const options = computed(() =>
  selectable.value.map((instrument) => ({
    label: `${instrument.symbol}${instrument.identity.kind === 'listed' ? ` (${instrument.identity.mic})` : ''} — ${instrument.name}`,
    value: instrument.listing_id,
  })),
)

const selected = computed<InstrumentSummary | null>(
  () => selectable.value.find((instrument) => instrument.listing_id === selectedKey.value) ?? null,
)

const groupOptions = computed<{ label: string; value: AssetGroup }[]>(() =>
  ASSET_GROUPS.filter((value) => value !== 'cash').map((value) => ({
    label: t(`groups.${value}`),
    value,
  })),
)

// Bei Auswahl eines Papiers die Gruppe vorschlagen — überschreibbar.
watch(selected, (instrument) => {
  admissionError.value = null
  if (!instrument) return
  group.value = suggestAssetGroup(instrument.name, instrument.type)
})

const canSubmit = computed(
  () =>
    Number.isFinite(units.value) &&
    Number.isFinite(targetPercent.value) &&
    targetPercent.value >= 0 &&
    targetPercent.value <= 100 &&
    (isCash.value ? units.value >= 0 : selected.value !== null && units.value > 0),
)

/** Warnt, wenn die Summe der Ziel-Anteile über 100 % laufen würde. */
const exceedsTarget = computed(() => targetPercent.value > props.remainingTargetPercent)

function close(): void {
  emit('update:show', false)
}

function reset(): void {
  category.value = 'security'
  selectedKey.value = null
  units.value = 0
  targetPercent.value = 0
  group.value = 'stocks'
  admissionError.value = null
}

async function submit(): Promise<void> {
  if (!canSubmit.value || submitting.value) return
  if (isCash.value) {
    emit('add-cash', { units: units.value, targetPercent: targetPercent.value })
    reset()
    close()
    return
  }
  const instrument = selected.value
  if (!instrument) return

  const payload = {
    instrument,
    units: units.value,
    targetPercent: targetPercent.value,
    group: group.value,
  }
  submitting.value = true
  admissionError.value = null
  try {
    await props.validateInstrument(instrument)
    emit('add', payload)
    reset()
    close()
  } catch (cause) {
    admissionError.value = describeFailure(cause)
  } finally {
    submitting.value = false
  }
}

// Beim Schließen aufräumen, damit der Dialog nicht mit Altwerten aufgeht.
watch(
  () => props.show,
  (open) => {
    if (!open) reset()
  },
)
</script>

<template>
  <NModal
    :show="show"
    :mask-closable="!submitting"
    :close-on-esc="!submitting"
    @update:show="emit('update:show', $event)"
  >
    <NCard
      class="addpos__card"
      :bordered="false"
      role="dialog"
      aria-modal="true"
      :title="t('actions.addPosition')"
    >
      <div class="addpos">
        <NAlert v-if="admissionError" type="error" :bordered="false">{{ admissionError }}</NAlert>
        <NRadioGroup
          v-if="allowCash"
          v-model:value="category"
          :disabled="submitting"
          :aria-label="t('addPosition.heading')"
          size="small"
        >
          <NRadioButton value="security">{{ t('addPosition.instrument') }}</NRadioButton>
          <NRadioButton value="cash">{{ t('seed.cashAccount') }}</NRadioButton>
        </NRadioGroup>
        <NAlert v-if="!isCash && selectable.length === 0" type="info" :bordered="false">
          {{ t('addPosition.allInPortfolio') }}
        </NAlert>

        <template v-else>
          <label v-if="!isCash" class="addpos__field">
            <span class="addpos__label">{{ t('addPosition.instrument') }}</span>
            <NSelect
              v-model:value="selectedKey"
              :disabled="submitting"
              :options="options"
              filterable
              :placeholder="t('addPosition.searchPlaceholder')"
            />
          </label>

          <!-- Kontext zum gewählten Papier, damit die Eingabe nicht blind erfolgt -->
          <div v-if="selected && !isCash" class="addpos__facts">
            <div>
              <div class="addpos__label">ISIN</div>
              <div class="tabular-nums">{{ selected.isin ?? '—' }}</div>
            </div>
            <div>
              <div class="addpos__label">{{ t('table.price') }}</div>
              <div class="tabular-nums">
                {{
                  selected.latest_price !== null && selected.latest_currency
                    ? money(selected.latest_price, selected.latest_currency, 2)
                    : t('currency.missingQuote')
                }}
              </div>
            </div>
            <div v-if="selected.ter !== null">
              <div class="addpos__label">TER</div>
              <div class="tabular-nums">{{ percent(selected.ter) }}</div>
            </div>
            <div v-if="selected.volatility !== null">
              <div class="addpos__label">{{ t('addPosition.volatility') }}</div>
              <div class="tabular-nums">{{ percent(selected.volatility) }}</div>
            </div>
            <div class="addpos__tags">
              <NTag size="small" :bordered="false">{{
                selected.type ?? t('instruments.unknownType')
              }}</NTag>
              <NTag v-if="selected.provider" size="small" :bordered="false" class="addpos__tag">
                {{ selected.provider }}
              </NTag>
            </div>
          </div>

          <div class="addpos__pair">
            <label class="addpos__field">
              <span class="addpos__label">{{
                isCash ? t('dashboard.amountEuro', { currency: baseCurrency }) : t('table.units')
              }}</span>
              <NInputNumber
                v-model:value="units"
                :disabled="submitting"
                :min="0"
                v-bind="numberInput(isCash ? 2 : 0, { grouped: true })"
                :step="isCash ? 100 : 1"
              />
            </label>

            <label class="addpos__field">
              <span class="addpos__label">{{ t('table.targetPercent') }}</span>
              <NInputNumber
                v-model:value="targetPercent"
                :disabled="submitting"
                :min="0"
                :max="100"
                v-bind="numberInput(2)"
                :step="0.5"
              />
              <span class="addpos__hint">
                {{ t('addPosition.remaining', { value: percent(remainingTargetPercent) }) }}
              </span>
            </label>
          </div>

          <label v-if="!isCash" class="addpos__field">
            <span class="addpos__label">{{ t('drilldown.group') }}</span>
            <NSelect v-model:value="group" :disabled="submitting" :options="groupOptions" />
            <span class="addpos__hint">
              {{ t('addPosition.groupHint') }}
            </span>
          </label>

          <NAlert v-if="exceedsTarget" type="warning" :bordered="false">
            {{ t('addPosition.targetExceeds') }}
          </NAlert>
        </template>
      </div>

      <template #footer>
        <div class="addpos__footer">
          <NButton size="small" quaternary :disabled="submitting" @click="close">{{
            t('actions.cancel')
          }}</NButton>
          <NButton
            v-if="isCash || selectable.length > 0"
            size="small"
            type="primary"
            :disabled="!canSubmit"
            :loading="submitting"
            @click="submit"
          >
            {{ t('actions.addPosition') }}
          </NButton>
        </div>
      </template>
    </NCard>
  </NModal>
</template>

<style scoped lang="scss">
.addpos {
  @include stack(var(--space-4));

  &__card {
    max-width: min(32rem, calc(100vw - 2 * var(--space-4)));
  }

  &__field {
    @include stack(var(--space-1));
    font-size: var(--font-sm);
  }

  &__label {
    @include muted(null);
  }

  &__hint {
    @include muted(var(--font-xs));
  }

  /* Kontext zum gewählten Papier, damit die Eingabe nicht blind erfolgt. */
  &__facts {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-2) var(--space-6);
    padding: var(--space-3);
    border-radius: var(--radius-sm);
    background-color: token(--surface-sunken);
    font-size: var(--font-xs);
  }

  &__tags {
    grid-column: span 2;
  }

  &__tag {
    margin-left: var(--space-2);
  }

  &__pair {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-4);
  }

  &__footer {
    display: flex;
    justify-content: flex-end;
    gap: var(--space-2);
  }
}
</style>
