<script setup lang="ts">
/** Tooltip zum einzelnen Verlauf: ein Block je Strategie mit beschrifteten Zahlen (T-214). */
import WithdrawalCourseSwatch from '@/components/WithdrawalCourseSwatch.vue'
import type { CourseDetails } from '@/composables/useCourseDetails'

defineProps<{ details: CourseDetails }>()
</script>

<template>
  <div class="course-tip tabular-nums">
    <div>
      <strong>{{ details.heading }}</strong> · {{ details.market }}
    </div>
    <section v-for="block in details.blocks" :key="block.label" class="course-tip__block">
      <div class="course-tip__strategy">
        <WithdrawalCourseSwatch :tone="block.tone" shape="line" />
        {{ block.label }}
      </div>
      <div
        v-for="row in block.rows"
        :key="row.id"
        :class="['course-tip__row', `course-tip__row--${row.id}`]"
      >
        <span>{{ row.label }}</span>
        <span class="course-tip__amount">{{ row.amount }}</span>
        <span class="course-tip__note">{{ row.note }}</span>
      </div>
      <div v-if="block.reason" class="course-tip__reason">{{ block.reason }}</div>
    </section>
  </div>
</template>

<style scoped lang="scss">
.course-tip {
  @include stack(var(--space-2));

  font-size: 0.6875rem;
  line-height: 1.4;

  &__block {
    display: grid;
    grid-template-columns: 1fr auto auto;
    column-gap: var(--space-2);
  }

  &__strategy,
  &__reason {
    grid-column: 1 / -1;
  }

  &__strategy {
    @include row(var(--space-1));

    font-weight: 600;
  }

  // Die Zellen gehören zum Raster des Blocks, damit die Beträge untereinander stehen.
  &__row {
    display: contents;

    &--withdrawal {
      font-weight: 600;
    }
  }

  &__amount {
    text-align: right;
    white-space: nowrap;
  }

  &__note {
    white-space: nowrap;
    font-weight: 400;
    color: token(--text-secondary);
  }

  &__reason {
    color: token(--text-secondary);
  }
}
</style>
