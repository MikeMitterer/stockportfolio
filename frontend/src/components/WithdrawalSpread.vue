<script setup lang="ts">
/** Schwankung der Renditebasis: was gute und schlechte zwölf Monate brachten (T-188). */
import { useI18n } from 'vue-i18n'
import KpiCard from '@/components/KpiCard.vue'
import { percent, percentInt, percentSigned } from '@/domain/formatters'
import type { ReturnSpread } from '@/domain/montecarlo'

defineProps<{ spread: ReturnSpread }>()

const { t } = useI18n()
</script>

<template>
  <div class="withdrawal__spread">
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

.withdrawal__spread-grid {
  @include kpi-grid-contained;
}
</style>
