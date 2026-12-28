<script setup lang="ts">
/** Legende zum einzelnen Verlauf (T-188, T-210): Fläche und Linie je Strategie, dazu die Grenzen. */
import { useI18n } from 'vue-i18n'
import type { CourseSeries } from '@/components/WithdrawalCourseChart.vue'
import { limitMark } from '@/domain/chart'
import type { SpendingLimit } from '@/domain/withdrawal'

defineProps<{
  series: CourseSeries[]
  /** Nur Grenzen, die im gezeigten Verlauf vorkommen. */
  limits: SpendingLimit[]
}>()

const { t } = useI18n()

const legendLabels = {
  ceiling: 'withdrawal.legendCeiling',
  floor: 'withdrawal.legendFloor',
} as const
</script>

<template>
  <ul class="course-chart__legend">
    <li class="course-chart__legend-item">
      <span class="course-chart__patch" />
      {{ t('withdrawal.legendReturn') }}
    </li>
    <template v-for="entry in series" :key="entry.label">
      <li class="course-chart__legend-item">
        <span :class="['course-chart__sample', `course-chart__sample--${entry.tone}`]" />
        {{ t('withdrawal.legendValue', { strategy: entry.label }) }}
      </li>
      <li class="course-chart__legend-item">
        <span :class="['course-chart__swatch', `course-chart__swatch--${entry.tone}`]" />
        {{ t('withdrawal.legendWithdrawal', { strategy: entry.label }) }}
      </li>
    </template>
    <li v-for="limit in limits" :key="limit" class="course-chart__legend-item">
      <svg width="10" height="10" aria-hidden="true">
        <path
          :d="limitMark(limit, 5, limit === 'ceiling' ? 5.5 : 4.5)"
          :class="['course-chart__mark', `course-chart__mark--${limit}`]"
        />
      </svg>
      {{ t(legendLabels[limit]) }}
    </li>
  </ul>
</template>

<style scoped lang="scss">
@use '@/assets/chart' as *;

.course-chart {
  @include chart-parts;

  &__mark {
    fill: token(--status-ok);

    &--floor {
      fill: token(--status-out);
    }
  }

  &__swatch {
    width: 1.25rem;
    border-top: 2px solid token(--accent);

    &--secondary {
      border-top: 2px dashed token(--text-secondary);
    }
  }

  &__sample {
    width: 1.25rem;
    height: 0.625rem;
    border-top: 1px solid token(--accent, 0.45);
    background-color: token(--accent, 0.18);

    &--secondary {
      border-top-color: token(--text-secondary, 0.45);
      background: repeating-linear-gradient(
        -45deg,
        token(--text-secondary, 0.35) 0 1.5px,
        token(--text-secondary, 0.1) 1.5px 6px
      );
    }
  }

  &__patch {
    width: 0.625rem;
    height: 0.625rem;
    background: linear-gradient(token(--status-ok) 50%, token(--status-out) 50%);
  }
}
</style>
