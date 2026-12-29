<script setup lang="ts">
/** Schwankung der Renditebasis: was gute und schlechte zwölf Monate brachten (T-188, T-215). */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import KpiCard from '@/components/KpiCard.vue'
import { percent, percentInt, percentSigned } from '@/domain/formatters'
import type { ReturnSpread } from '@/domain/montecarlo'

const props = defineProps<{
  spread: ReturnSpread
  basisName: string
  /** Kurswährung der Basis, wenn umgerechnet wird. */
  convertedFrom: string | null
  baseCurrency: string
  /** Zuschlag auf jede Jahresrendite in Prozent; 0 ohne. */
  dividendPercent: number
}>()

const { t } = useI18n()

/** Sagt, wessen Renditen hier schwanken, und was in ihnen steckt. */
const source = computed(() => {
  const sentences = [t('withdrawal.spreadSource', { name: props.basisName })]
  if (props.convertedFrom) {
    const currencies = { currency: props.convertedFrom, base: props.baseCurrency }
    sentences.push(t('withdrawal.conversionNote', currencies))
  }
  if (props.dividendPercent > 0) {
    sentences.push(t('withdrawal.dividendNote', { percent: percent(props.dividendPercent) }))
  }
  return sentences.join(' ')
})
</script>

<template>
  <div class="withdrawal__spread">
    <p class="withdrawal__spread-source">{{ source }}</p>
    <div class="withdrawal__spread-grid">
      <KpiCard
        plain
        :label="t('withdrawal.deviation')"
        :value="percent(spread.deviation * 100)"
        :hint="t('withdrawal.deviationHint')"
      />
      <KpiCard
        plain
        :label="t('withdrawal.worstYear')"
        :value="percentSigned(spread.worst * 100)"
      />
      <KpiCard plain :label="t('withdrawal.bestYear')" :value="percentSigned(spread.best * 100)" />
      <KpiCard
        plain
        :label="t('withdrawal.lossShare')"
        :value="percentInt(spread.lossShare * 100)"
        :hint="t('withdrawal.lossShareHint')"
      />
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/kpi-grid' as *;

.withdrawal__spread {
  container-type: inline-size;
}

.withdrawal__spread-source {
  margin: 0 0 var(--space-2);

  @include muted(var(--font-sm));
}

.withdrawal__spread-grid {
  @include kpi-grid-contained;
}
</style>
