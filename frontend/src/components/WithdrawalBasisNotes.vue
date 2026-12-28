<script setup lang="ts">
/**
 * Woraus die Simulation rechnet und was dabei zu beachten ist (T-177, T-189, T-201, T-209):
 * Datenbasis mit Zeitraum, Dividendenzuschlag, Lücken, Alter und Währung.
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { NAlert } from 'naive-ui'
import type { Unconverted } from '@/composables/useWithdrawalBasis'
import { RUNS } from '@/composables/useWithdrawalSimulation'
import { integer, percent, shortDate } from '@/domain/formatters'
import type { Conversion } from '@/domain/fxHistory'
import { SOLID_HISTORY_YEARS, type ReturnHistory } from '@/domain/montecarlo'
import type { InstrumentRef } from '@/types/portfolio'

const props = defineProps<{
  basis: InstrumentRef
  history: ReturnHistory
  /** Zuschlag auf jede Jahresrendite in Prozent; 0 bei einem Wertpapier. */
  dividendPercent: number
  /** Letzter Kurs eines veralteten Index. */
  outdatedSince: string | null
  /** Währung der Basis, wenn der Nutzer die Umrechnung abgeschaltet hat. */
  ownCurrency: string | null
  /** Angaben zur Umrechnung; `null` ohne Umrechnung. */
  conversion: Conversion | null
  unconverted: Unconverted | null
  baseCurrency: string
}>()

const { t, te } = useI18n()

/**
 * Ausgeschriebener Name aus dem Katalog; ein Kürzel wie DEM kennt nicht jeder.
 * `Intl.DisplayNames` hilft nicht: Chrome führt abgelöste Währungen nicht.
 */
function predecessorName(code: string): string {
  const key = `withdrawal.predecessorCurrency.${code}`
  return te(key) ? t(key) : code
}

/** Sätze zur Datenbasis; als Liste, damit zwischen ihnen immer ein Leerzeichen steht. */
const basisLine = computed(() => {
  const { basis, history, conversion, dividendPercent, ownCurrency } = props
  const sentences = [
    t('withdrawal.basisLine', {
      name: basis.name,
      from: shortDate(history.from),
      to: shortDate(history.to),
      years: integer(history.years),
      runs: integer(RUNS),
    }),
  ]
  if (conversion) {
    const { currency, priceSpan, substituteCurrency } = conversion
    sentences.push(t('withdrawal.conversionNote', { currency, base: props.baseCurrency }))
    if (priceSpan) {
      const from = shortDate(priceSpan.from)
      sentences.push(t('withdrawal.conversionShortened', { from, to: shortDate(priceSpan.to) }))
    }
    if (substituteCurrency) {
      sentences.push(t('withdrawal.beforeEuro', { currency: predecessorName(substituteCurrency) }))
    }
  }
  if (ownCurrency) {
    sentences.push(t('withdrawal.ownCurrencyNote', { currency: ownCurrency }))
  }
  if (dividendPercent > 0) {
    sentences.push(t('withdrawal.dividendNote', { percent: percent(dividendPercent) }))
  }
  return sentences.join(' ')
})
</script>

<template>
  <p class="withdrawal__basis-line">{{ basisLine }}</p>
  <NAlert v-if="outdatedSince" class="withdrawal__outdated" type="warning" :bordered="false">
    {{ t('withdrawal.indexOutdated', { name: basis.name, date: shortDate(outdatedSince) }) }}
  </NAlert>
  <NAlert v-if="history.missingMonths > 0" class="withdrawal__gaps" type="info" :bordered="false">
    {{
      t(
        conversion ? 'withdrawal.historyGapsConverted' : 'withdrawal.historyGaps',
        { count: history.missingMonths },
        history.missingMonths,
      )
    }}
  </NAlert>
  <NAlert v-if="!history.solid" type="warning" :bordered="false">
    {{ t('withdrawal.shortHistory', { solid: SOLID_HISTORY_YEARS }) }}
  </NAlert>
  <NAlert v-if="unconverted" class="withdrawal__unconverted" type="info" :bordered="false">
    {{
      t('withdrawal.currencyNote', {
        name: basis.name,
        currency: unconverted.currency,
        base: baseCurrency,
      })
    }}
    <template v-if="unconverted.reason">{{ unconverted.reason }}</template>
  </NAlert>
</template>

<style scoped lang="scss">
.withdrawal__basis-line {
  margin: 0;

  @include muted(var(--font-sm));
}
</style>
