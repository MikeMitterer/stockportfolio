<script setup lang="ts">
/**
 * Woraus die Simulation rechnet und was dabei zu beachten ist (T-177, T-189):
 * Datenbasis mit Zeitraum, Dividendenzuschlag, Lücken, Alter und Währung.
 */
import { useI18n } from 'vue-i18n'
import { NAlert } from 'naive-ui'
import { RUNS } from '@/composables/useWithdrawalSimulation'
import { integer, percent, shortDate } from '@/domain/formatters'
import { majorCurrency } from '@/domain/fx'
import { SOLID_HISTORY_YEARS, type ReturnHistory } from '@/domain/montecarlo'
import type { InstrumentRef } from '@/types/portfolio'

defineProps<{
  basis: InstrumentRef
  history: ReturnHistory
  /** Zuschlag auf jede Jahresrendite in Prozent; 0 bei einem Wertpapier. */
  dividendPercent: number
  /** Letzter Kurs eines veralteten Index. */
  outdatedSince: string | null
  currencyMismatch: boolean
  baseCurrency: string
}>()

const { t } = useI18n()
</script>

<template>
  <p class="withdrawal__basis-line">
    {{
      t('withdrawal.basisLine', {
        name: basis.name,
        from: shortDate(history.from),
        to: shortDate(history.to),
        years: integer(history.years),
        runs: integer(RUNS),
      })
    }}
    <template v-if="dividendPercent > 0">
      {{ t('withdrawal.dividendNote', { percent: percent(dividendPercent) }) }}
    </template>
  </p>
  <NAlert v-if="outdatedSince" class="withdrawal__outdated" type="warning" :bordered="false">
    {{ t('withdrawal.indexOutdated', { name: basis.name, date: shortDate(outdatedSince) }) }}
  </NAlert>
  <NAlert v-if="history.missingMonths > 0" class="withdrawal__gaps" type="info" :bordered="false">
    {{ t('withdrawal.historyGaps', { count: history.missingMonths }, history.missingMonths) }}
  </NAlert>
  <NAlert v-if="!history.solid" type="warning" :bordered="false">
    {{ t('withdrawal.shortHistory', { solid: SOLID_HISTORY_YEARS }) }}
  </NAlert>
  <NAlert v-if="currencyMismatch" type="info" :bordered="false">
    {{
      t('withdrawal.currencyNote', {
        name: basis.name,
        currency: majorCurrency(basis.currency),
        base: baseCurrency,
      })
    }}
  </NAlert>
</template>

<style scoped lang="scss">
.withdrawal__basis-line {
  margin: 0;

  @include muted(var(--font-sm));
}
</style>
