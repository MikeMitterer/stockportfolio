<script setup lang="ts">
/**
 * Ein einzelner Verlauf (T-188): was gute und schlechte Börsenjahre mit der Entnahme jeder Strategie machen.
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { NAlert, NButton, NRadio, NRadioGroup, NSpace } from 'naive-ui'
import { UxIcon } from '@mmit/ux-foundation'
import WithdrawalCourseChart, { type CourseSeries } from '@/components/WithdrawalCourseChart.vue'
import { RUNS, type CourseKey } from '@/composables/useWithdrawalSimulation'
import { integer, percent, percentInt, percentSigned } from '@/domain/formatters'
import { BLOCK_YEARS } from '@/domain/montecarlo'
import { withdrawalShare, type AmountLimit } from '@/domain/withdrawal'
import { numberRanges } from '@/domain/withdrawalPlan'
import type { WithdrawalRules } from '@/types/portfolio'

const props = defineProps<{
  series: CourseSeries[]
  /** Anteil der Durchläufe, die weniger tragen, wenn er sich merklich verschoben hat. */
  shift: number | null
  /** Regeln, mit denen der Verlauf gerechnet ist. */
  rules: WithdrawalRules
  currency: string
  formatMoney: (value: number) => string
}>()

/** Neue Durchläufe für die ganze Simulation, nicht nur für diesen Verlauf. */
const emit = defineEmits<{ redraw: [] }>()

const course = defineModel<CourseKey>('course', { required: true })

const { t } = useI18n()

/** Zur Wahl stehende Verläufe und was sie zeigen (T-210). */
const kinds: Record<CourseKey, { label: string; meaning: string }> = {
  poor: { label: 'withdrawal.coursePoor', meaning: 'withdrawal.coursePoorMeans' },
  middle: { label: 'withdrawal.courseMiddle', meaning: 'withdrawal.courseMiddleMeans' },
  good: { label: 'withdrawal.courseGood', meaning: 'withdrawal.courseGoodMeans' },
}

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
  <div class="withdrawal__course">
    <p class="course__note withdrawal__method">
      {{ t('withdrawal.method', { block: BLOCK_YEARS, runs: integer(RUNS) }) }}
    </p>
    <ul class="course__note course__kinds">
      <li v-for="(texts, key) in kinds" :key="key">
        <strong>{{ t(texts.label) }}:</strong> {{ t(texts.meaning) }}
      </li>
    </ul>
    <NAlert v-if="shift !== null" class="course__shift" type="info" :bordered="false">
      {{ t('withdrawal.courseShift', { share: percentInt(shift * 100) }) }}
    </NAlert>
    <div class="course__choice">
      <NRadioGroup v-model:value="course" :aria-label="t('withdrawal.courseHeading')">
        <NSpace>
          <NRadio v-for="(texts, key) in kinds" :key="key" :value="key">
            {{ t(texts.label) }}
          </NRadio>
        </NSpace>
      </NRadioGroup>
      <NButton
        size="small"
        quaternary
        circle
        :aria-label="t('withdrawal.courseRedraw')"
        :title="t('withdrawal.courseRedraw')"
        @click="emit('redraw')"
      >
        <template #icon><UxIcon name="refresh" /></template>
      </NButton>
    </div>
    <WithdrawalCourseChart
      :title="t('withdrawal.courseChart')"
      :series="series"
      :currency="currency"
    />
    <ul class="withdrawal__course-notes">
      <li v-for="note in courseNotes" :key="note">{{ note }}</li>
    </ul>
    <p v-if="floorReason" class="course__note withdrawal__floor-reason">{{ floorReason }}</p>
  </div>
</template>

<style scoped lang="scss">
.course__note {
  margin: 0;

  @include muted(var(--font-sm));
}

.course__kinds {
  padding: 0;
  list-style: none;
}

.course__choice {
  @include row(var(--space-4));

  flex-wrap: wrap;
}

.withdrawal {
  &__course {
    @include stack(var(--space-3));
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
