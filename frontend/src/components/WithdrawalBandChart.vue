<script setup lang="ts">
/**
 * Banddiagramm der Entnahmeseite (T-177): je Alter eine Fläche vom 10. bis
 * zum 90. Perzentil und eine Linie für den Median.
 *
 * Eigenes SVG wie das Gesamtwert-Diagramm: Achsen und Schritte kommen aus
 * `@/domain/chart`, hier steht nur das Zeichnen. Mehrere Reihen sind
 * vorgesehen, damit sich Strategien im selben Diagramm vergleichen lassen;
 * jede bekommt ihren eigenen Ton.
 */
import { computed, onMounted, onUnmounted, ref, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { indexAtRatio, niceTicks, tickIndices } from '@/domain/chart'
import { money } from '@/domain/formatters'
import type { Band } from '@/domain/montecarlo'

/** Ein Punkt der Reihe: Alter und Band. */
export interface BandPoint {
  age: number
  band: Band
}

/** Eine Reihe; `label` steht in der Legende, sobald es mehr als eine gibt. */
export interface BandSeries {
  key: string
  label: string
  points: BandPoint[]
}

const props = defineProps<{
  title: string
  series: BandSeries[]
  currency: string
}>()

const { t } = useI18n()

const HEIGHT = 220

/** Rand um die Zeichenfläche; links trägt er Beträge bis `€ 1.234.567`. */
const MARGIN = { top: 12, right: 16, bottom: 26, left: 84 }

/** Abstand der Betragsbeschriftung zur senkrechten Achse. */
const LABEL_GAP = 10

const container = useTemplateRef<HTMLElement>('container')
const width = ref<number>(720)

let observer: ResizeObserver | null = null

onMounted(() => {
  if (!container.value) return
  observer = new ResizeObserver((entries) => {
    const measured = entries[0]?.contentRect.width ?? 0
    if (measured > 0) width.value = Math.round(measured)
  })
  observer.observe(container.value)
})

onUnmounted(() => observer?.disconnect())

const plotWidth = computed(() => Math.max(1, width.value - MARGIN.left - MARGIN.right))
const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom

/** Alter auf der Zeitachse — aus der längsten Reihe. */
const ages = computed(() => {
  const longest = props.series.reduce<BandPoint[]>(
    (current, entry) => (entry.points.length > current.length ? entry.points : current),
    [],
  )
  return longest.map((point) => point.age)
})

const ticks = computed(() => {
  const values = props.series.flatMap((entry) =>
    entry.points.flatMap((point) => [point.band.p10, point.band.p90]),
  )
  if (values.length === 0) return []
  return niceTicks(Math.min(0, ...values), Math.max(...values), 4)
})

function y(value: number): number {
  const list = ticks.value
  if (list.length === 0) return MARGIN.top + plotHeight / 2
  const min = list[0]!
  const max = list[list.length - 1]!
  return MARGIN.top + plotHeight - ((value - min) / (max - min || 1)) * plotHeight
}

function x(age: number): number {
  const list = ages.value
  if (list.length <= 1) return MARGIN.left
  const first = list[0]!
  const last = list[list.length - 1]!
  return MARGIN.left + ((age - first) / (last - first || 1)) * plotWidth.value
}

function line(points: BandPoint[], pick: (band: Band) => number): string {
  return points
    .map(
      (point, index) =>
        `${index === 0 ? 'M' : 'L'}${x(point.age).toFixed(1)} ${y(pick(point.band)).toFixed(1)}`,
    )
    .join(' ')
}

/** Fläche: oben am 90. Perzentil entlang, unten am 10. zurück. */
function area(points: BandPoint[]): string {
  if (points.length === 0) return ''
  const upper = points.map((point) => `${x(point.age).toFixed(1)} ${y(point.band.p90).toFixed(1)}`)
  const lower = points
    .slice()
    .reverse()
    .map((point) => `${x(point.age).toFixed(1)} ${y(point.band.p10).toFixed(1)}`)
  return `M${upper.join(' L')} L${lower.join(' L')} Z`
}

const drawn = computed(() =>
  props.series.map((entry, index) => ({
    key: entry.key,
    label: entry.label,
    tone: index === 0 ? 'primary' : 'secondary',
    area: area(entry.points),
    median: line(entry.points, (band) => band.p50),
  })),
)

const timeTicks = computed(() =>
  // Auf schmalen Bildschirmen stießen sechs Altersangaben aneinander.
  tickIndices(ages.value.length, width.value < 520 ? 4 : 6).map((index) => ages.value[index]!),
)

function timeAnchor(index: number, count: number): 'start' | 'middle' | 'end' {
  if (index === 0) return 'start'
  if (index === count - 1) return 'end'
  return 'middle'
}

const formatMoney = (value: number) => money(value, props.currency)

// ─── Zeiger ─────────────────────────────────────────────────────────────────

const hovered = ref<number | null>(null)

const hoveredAge = computed(() =>
  hovered.value === null ? null : (ages.value[hovered.value] ?? null),
)

const hoveredRows = computed(() => {
  const age = hoveredAge.value
  if (age === null) return []
  return props.series
    .map((entry) => ({
      label: entry.label,
      band: entry.points.find((point) => point.age === age)?.band,
    }))
    .filter((row): row is { label: string; band: Band } => !!row.band)
})

function onMove(event: MouseEvent): void {
  const box = (event.currentTarget as SVGElement).getBoundingClientRect()
  const ratio = (event.clientX - box.left - MARGIN.left) / plotWidth.value
  hovered.value = indexAtRatio(ratio, ages.value.length)
}

const tooltipStyle = computed(() => {
  if (hoveredAge.value === null) return {}
  const left = x(hoveredAge.value)
  const flip = left > width.value - 180
  return {
    left: `${flip ? left - 12 : left + 12}px`,
    top: '8px',
    transform: flip ? 'translateX(-100%)' : '',
  }
})
</script>

<template>
  <figure class="band-chart">
    <figcaption class="band-chart__title">{{ title }}</figcaption>

    <div ref="container" class="band-chart__canvas">
      <svg
        :width="width"
        :height="HEIGHT"
        class="band-chart__svg"
        role="img"
        :aria-label="title"
        @mousemove="onMove"
        @mouseleave="hovered = null"
      >
        <g v-for="tick in ticks" :key="tick">
          <line
            :x1="MARGIN.left"
            :x2="MARGIN.left + plotWidth"
            :y1="y(tick)"
            :y2="y(tick)"
            class="band-chart__grid"
          />
          <text
            :x="MARGIN.left - LABEL_GAP"
            :y="y(tick) + 3"
            text-anchor="end"
            class="band-chart__axis"
          >
            {{ formatMoney(tick) }}
          </text>
        </g>

        <text
          v-for="(age, index) in timeTicks"
          :key="age"
          :x="x(age)"
          :y="HEIGHT - 8"
          :text-anchor="timeAnchor(index, timeTicks.length)"
          class="band-chart__axis"
        >
          {{ t('withdrawal.ageAxis', { age }) }}
        </text>

        <g v-for="entry in drawn" :key="entry.key">
          <path :d="entry.area" :class="['band-chart__area', `band-chart__area--${entry.tone}`]" />
          <path
            :d="entry.median"
            :class="['band-chart__median', `band-chart__median--${entry.tone}`]"
          />
        </g>

        <line
          v-if="hoveredAge !== null"
          :x1="x(hoveredAge)"
          :x2="x(hoveredAge)"
          :y1="MARGIN.top"
          :y2="MARGIN.top + plotHeight"
          class="band-chart__cursor"
        />
      </svg>

      <div v-if="hoveredAge !== null" class="band-chart__tip" :style="tooltipStyle">
        <div class="band-chart__tip-age">{{ t('withdrawal.tipAge', { age: hoveredAge }) }}</div>
        <div v-for="row in hoveredRows" :key="row.label" class="band-chart__tip-row tabular-nums">
          <span v-if="series.length > 1" class="band-chart__tip-label">{{ row.label }}</span>
          <span class="band-chart__tip-median">
            {{ t('withdrawal.tipMedian', { amount: formatMoney(row.band.p50) }) }}
          </span>
          <span class="band-chart__tip-band">
            {{
              t('withdrawal.tipBand', {
                low: formatMoney(row.band.p10),
                high: formatMoney(row.band.p90),
              })
            }}
          </span>
        </div>
      </div>
    </div>

    <ul class="band-chart__legend">
      <template v-for="entry in drawn" :key="entry.key">
        <li class="band-chart__legend-item">
          <span :class="['band-chart__swatch', `band-chart__swatch--${entry.tone}`]" />
          {{
            series.length > 1
              ? `${entry.label}: ${t('withdrawal.legendMedian')}`
              : t('withdrawal.legendMedian')
          }}
        </li>
        <li class="band-chart__legend-item">
          <span :class="['band-chart__patch', `band-chart__patch--${entry.tone}`]" />
          {{ t('withdrawal.legendBand') }}
        </li>
      </template>
    </ul>
  </figure>
</template>

<style scoped lang="scss">
.band-chart {
  @include stack(var(--space-2));

  margin: 0;

  &__title {
    font-size: var(--font-sm);
    font-weight: 500;
  }

  &__canvas {
    position: relative;
    width: 100%;
    border-radius: var(--radius-sm);
    background-color: token(--surface-sunken);
  }

  &__svg {
    display: block;
    user-select: none;
  }

  &__grid {
    stroke: token(--border-subtle);
    stroke-width: 1;
  }

  &__axis {
    fill: token(--text-muted);
    font-size: 10px;
  }

  &__area {
    stroke: none;

    &--primary {
      fill: token(--accent, 0.18);
    }

    &--secondary {
      fill: token(--text-secondary, 0.14);
    }
  }

  &__median {
    fill: none;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;

    &--primary {
      stroke: token(--accent);
    }

    &--secondary {
      stroke: token(--text-secondary);
    }
  }

  &__cursor {
    stroke: token(--text-muted, 0.5);
    stroke-width: 1;
  }

  &__legend {
    @include row(var(--space-4));

    flex-wrap: wrap;
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: 0.6875rem;
  }

  &__legend-item {
    @include row(var(--space-1));
  }

  &__swatch {
    width: 1.25rem;
    height: 0;
    border-top: 2px solid token(--accent);

    &--secondary {
      border-top-color: token(--text-secondary);
    }
  }

  &__patch {
    width: 1.25rem;
    height: 0.625rem;
    border-radius: 2px;
    background-color: token(--accent, 0.18);

    &--secondary {
      background-color: token(--text-secondary, 0.14);
    }
  }

  &__tip {
    position: absolute;
    z-index: 10;
    padding: 0.375rem 0.625rem;
    border: 1px solid token(--border-default);
    border-radius: var(--radius-sm);
    background-color: token(--surface-card);
    white-space: nowrap;
    pointer-events: none;
  }

  &__tip-age {
    font-size: 0.6875rem;

    @include muted(null);
  }

  &__tip-row {
    display: flex;
    flex-direction: column;
  }

  &__tip-label,
  &__tip-band {
    font-size: 0.6875rem;
  }

  &__tip-median {
    font-size: var(--font-sm);
    font-weight: 500;
  }
}
</style>
