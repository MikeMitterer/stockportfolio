<script setup lang="ts">
/**
 * Ein einzelner Verlauf und die Schwankung der Renditebasis (T-188): was gute
 * und schlechte Börsenjahre mit der Entnahme jeder Strategie machen.
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { NRadio, NRadioGroup, NSpace } from 'naive-ui'
import KpiCard from '@/components/KpiCard.vue'
import WithdrawalCourseChart, { type CourseSeries } from '@/components/WithdrawalCourseChart.vue'
import type { CourseKey } from '@/composables/useWithdrawalSimulation'
import { percent, percentInt, percentSigned } from '@/domain/formatters'
import type { ReturnSpread } from '@/domain/montecarlo'

const props = defineProps<{
  series: CourseSeries[]
  spread: ReturnSpread | null
  currency: string
  formatMoney: (value: number) => string
}>()

const course = defineModel<CourseKey>('course', { required: true })

const { t } = useI18n()

/** Was der gezeigte Verlauf für jede Strategie bedeutet, als Satz. */
const courseNotes = computed(() =>
  props.series.map(({ label, years }) => {
    const amounts = years.map((year) => year.withdrawal)
    return t('withdrawal.courseNote', {
      strategy: label,
      low: props.formatMoney(Math.min(...amounts)),
      high: props.formatMoney(Math.max(...amounts)),
    })
  }),
)
</script>

<template>
  <section class="withdrawal__course">
    <h2 class="settings__card-title course__heading">
      {{ t('withdrawal.courseHeading') }}
    </h2>
    <p class="course__note">{{ t('withdrawal.courseIntro') }}</p>
    <NRadioGroup v-model:value="course" :aria-label="t('withdrawal.courseHeading')">
      <NSpace>
        <NRadio value="poor">{{ t('withdrawal.coursePoor') }}</NRadio>
        <NRadio value="middle">{{ t('withdrawal.courseMiddle') }}</NRadio>
        <NRadio value="good">{{ t('withdrawal.courseGood') }}</NRadio>
      </NSpace>
    </NRadioGroup>
    <WithdrawalCourseChart
      :title="t('withdrawal.courseChart')"
      :series="series"
      :currency="currency"
    />
    <ul class="withdrawal__course-notes">
      <li v-for="note in courseNotes" :key="note">{{ note }}</li>
    </ul>
  </section>

  <section v-if="spread" class="withdrawal__spread">
    <h2 class="settings__card-title course__heading">
      {{ t('withdrawal.spreadHeading') }}
    </h2>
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
  </section>
</template>

<style scoped lang="scss">
@use '@/assets/kpi-grid' as *;
@use '@/assets/settings-form' as *;

@include settings-form;

.course__heading,
.course__note {
  margin: 0;
}

.course__heading {
  font-family: inherit;
}

.course__note {
  @include muted(var(--font-sm));
}

.withdrawal {
  &__course,
  &__spread {
    @include stack(var(--space-3));
  }

  &__spread {
    container-type: inline-size;
  }

  &__spread-grid {
    @include kpi-grid-contained;
  }

  &__course-notes {
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: var(--font-sm);
    line-height: 1.5;
  }
}
</style>
