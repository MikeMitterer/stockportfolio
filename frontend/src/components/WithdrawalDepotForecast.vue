<script setup lang="ts">
/**
 * Prognose mit den Schwankungen des eigenen Depots (T-223): Der Schalter steht
 * bei der Datenbasis und nennt Index, gemeinsamen Zeitraum und Verhältnis.
 */
import { computed, inject } from 'vue'
import { useI18n } from 'vue-i18n'
import { STOCK_INFO_CLIENT } from '@/api/stockinfo/client'
import SwitchField from '@/components/SwitchField.vue'
import WithdrawalForecast from '@/components/WithdrawalForecast.vue'
import { useDepotVolatility, type VolatilityInput } from '@/composables/useDepotVolatility'
import type { ForecastInput } from '@/composables/useWithdrawalForecast'
import { MIN_COMMON_MONTHS } from '@/domain/depotVolatility'
import { percentInt, shortDate } from '@/domain/formatters'

const props = defineProps<
  Omit<ForecastInput, 'annualReturns'> &
    VolatilityInput & {
      /** Name des Index oder Wertpapiers, aus dem die Renditen stammen. */
      basisName: string
      formatMoney: (value: number) => string
    }
>()
const emit = defineEmits<{ toggle: [enabled: boolean] }>()

const { t } = useI18n()
const { state, annualReturns } = useDepotVolatility(props, inject(STOCK_INFO_CLIENT, null))

const note = computed(
  () => props.basisNote ?? (state.value.kind === 'loading' ? t('withdrawal.loading') : null),
)

const hint = computed(() => {
  const current = state.value
  const name = props.basisName
  if (current.kind === 'short')
    return t('withdrawal.volatilityShort', {
      name,
      needed: MIN_COMMON_MONTHS,
      count: current.months,
    })
  if (!('ratio' in current)) return t('withdrawal.volatilityOff', { name })
  const { factor, from, to } = current.ratio
  const share = Math.round(factor * 100)
  const sentences = [
    t('withdrawal.volatilityOn', {
      name,
      from: shortDate(from),
      to: shortDate(to),
      share: percentInt(share),
    }),
    t(
      current.kind === 'measured'
        ? 'withdrawal.volatilityMeasured'
        : 'withdrawal.volatilityEstimated',
    ),
  ]
  // Weniger Risiko bei gleicher Rendite gibt es selten; das Ergebnis sieht dann zu gut aus.
  if (share < 100) sentences.push(t('withdrawal.volatilityCalmer', { name }))
  return sentences.join(' ')
})
</script>

<template>
  <WithdrawalForecast
    :years="years"
    :rules="rules"
    :strategies="strategies"
    :foreign="foreign"
    :total="total"
    :incomplete="incomplete"
    :value-loading="valueLoading"
    :annual-returns="annualReturns"
    :basis-note="note"
    :currency="baseCurrency"
    :format-money="formatMoney"
  >
    <template #basis>
      <slot name="basis" />
      <SwitchField
        class="withdrawal__volatility"
        :label="t('withdrawal.volatility')"
        :hint="hint"
        :model-value="enabled"
        @update:model-value="emit('toggle', $event)"
      />
    </template>
  </WithdrawalForecast>
</template>
