<script setup lang="ts">
/** Muster einer Strategie im einzelnen Verlauf, für Legende und Tooltip dasselbe (T-214). */
import type { BandTone } from '@/components/WithdrawalBandChart.vue'

defineProps<{ tone: BandTone; shape: 'area' | 'line' }>()
</script>

<template>
  <span :class="['course-swatch', `course-swatch--${shape}`, `course-swatch--${tone}`]" />
</template>

<style scoped lang="scss">
.course-swatch {
  flex-shrink: 0;
  width: 1.25rem;

  &--line {
    border-top: 2px solid token(--accent);

    &.course-swatch--secondary {
      border-top: 2px dashed token(--text-secondary);
    }
  }

  &--area {
    height: 0.625rem;
    border-top: 1px solid token(--accent, 0.45);
    background-color: token(--accent, 0.18);

    &.course-swatch--secondary {
      border-top-color: token(--text-secondary, 0.45);
      background: repeating-linear-gradient(
        -45deg,
        token(--text-secondary, 0.35) 0 1.5px,
        token(--text-secondary, 0.1) 1.5px 6px
      );
    }
  }
}
</style>
