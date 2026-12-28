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
import { withdrawalShare, type AmountLimit } from '@/domain/withdrawal'
import { numberRanges } from '@/domain/withdrawalPlan'
import type { WithdrawalRules } from '@/types/portfolio'

const props = defineProps<{
  series: CourseSeries[]
  spread: ReturnSpread | null
  /** Regeln, mit denen der Verlauf gerechnet ist. */
  rules: WithdrawalRules
  currency: string
  formatMoney: (value: number) => string
}>()

const course = defineModel<CourseKey>('course', { required: true })

const { t } = useI18n()

const limitNotes = {
  ceiling: 'withdrawal.courseCeiling',
  floor: 'withdrawal.courseFloor',
  value: 'withdrawal.courseShort',
} as const

/** Wann welche Grenze griff; dasselbe wie die Dreiecke im Diagramm, zum Lesen. */
const limitSentences = (years: CourseSeries['years']): string[] =>
  (Object.keys(limitNotes) as AmountLimit[]).flatMap((limit) => {
    const ages = years.filter((year) => year.limit === limit).map((year) => year.age)
    return ages.length > 0 ? [t(limitNotes[limit], { ages: numberRanges(ages) })] : []
  })

/** Jahr an der Untergrenze, in dem der größte Anteil des Depots entnommen wird. */
const highestShare = computed(() =>
  props.series
    .flatMap(({ years }) => years.filter((year) => year.limit === 'floor'))
    .map((year) => ({ age: year.age, share: withdrawalShare(year) ?? 0 }))
    .reduce<{ age: number; share: number } | null>(
      (highest, year) => (highest && highest.share >= year.share ? highest : year),
      null,
    ),
)

/** Weshalb die Entnahme an der Untergrenze auch in guten Börsenjahren weiter sinken kann. */
const floorReason = computed(() => {
  if (!highestShare.value) return ''
  const { floorPercent, inflationPercent, dynamicRatePercent } = props.rules
  const nominal = (1 + inflationPercent / 100) * (1 - floorPercent / 100) - 1
  const why = t('withdrawal.courseFloorWhy', {
    floor: percent(floorPercent),
    inflation: percent(inflationPercent),
    nominal: percentSigned(nominal * 100, 2),
    rate: percent(dynamicRatePercent),
  })
  const highest = t('withdrawal.courseFloorShare', {
    share: percent(highestShare.value.share),
    age: highestShare.value.age,
    target: percent(dynamicRatePercent),
  })
  return `${why} ${highest}`
})

/** Was der gezeigte Verlauf für jede Strategie bedeutet, als Satz. */
const courseNotes = computed(() =>
  props.series.map(({ label, years }) => {
    const amounts = years.map((year) => year.withdrawal)
    const range = t('withdrawal.courseNote', {
      strategy: label,
      low: props.formatMoney(Math.min(...amounts)),
      high: props.formatMoney(Math.max(...amounts)),
    })
    return [range, ...limitSentences(years)].join(' ')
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
    <p v-if="floorReason" class="course__note withdrawal__floor-reason">{{ floorReason }}</p>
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
