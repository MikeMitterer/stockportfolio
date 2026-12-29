<script setup lang="ts">
/**
 * Banddiagramm der Entnahmeseite (T-177): je Alter eine Fläche vom 10. bis
 * zum 90. Perzentil und eine Linie für den Median.
 *
 * Eigenes SVG wie das Gesamtwert-Diagramm: Achsen und Schritte kommen aus
 * `@/domain/chart`, hier steht nur das Zeichnen. Mehrere Reihen liegen im
 * selben Diagramm übereinander, damit sich Strategien vergleichen lassen. Jede
 * bringt ihren Ton mit; die zweite Linie ist zusätzlich gestrichelt, weil
 * Farbe allein nicht in jedem Theme und nicht für jedes Auge trennt.
 */
import { computed, ref, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { useElementWidth } from '@/composables/useElementWidth'
import { edgeAnchor, indexAtRatio, niceTicks, tickIndices } from '@/domain/chart'
import { money } from '@/domain/formatters'
import type { Band } from '@/domain/montecarlo'

/** Ein Punkt der Reihe: Alter und Band. */
export interface BandPoint {
  age: number
  band: Band
}

/** Darstellung einer Reihe: durchgezogen in Akzentfarbe oder gestrichelt und neutral. */
export type BandTone = 'primary' | 'secondary'

/** Eine Reihe; `label` steht in der Legende, sobald es mehr als eine gibt. */
export interface BandSeries {
  key: string
  label: string
  tone: BandTone
  points: BandPoint[]
}

const props = defineProps<{
  /** Name fürs Vorlesen; sichtbar steht er im Kopf der Karte. */
  title: string
  /** Was das Diagramm zeigt, in Alltagssprache; steht unter der Legende (T-210). */
  explanation: string
  series: BandSeries[]
  currency: string
  /** Vergleichslinie je Alter, etwa der Wert, der erhalten bleiben soll (T-217). */
  target?: { label: string; points: { age: number; value: number }[] } | null
}>()

const { t } = useI18n()

const HEIGHT = 220

/** Rand um die Zeichenfläche; links trägt er Beträge bis `€ 1.234.567`. */
const MARGIN = { top: 12, right: 16, bottom: 26, left: 84 }

/** Abstand der Betragsbeschriftung zur senkrechten Achse. */
const LABEL_GAP = 10

const container = useTemplateRef<HTMLElement>('container')
const width = useElementWidth(container)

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
  values.push(...(props.target?.points.map((point) => point.value) ?? []))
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

function line(points: { age: number; value: number }[]): string {
  return points
    .map(
      ({ age, value }, index) =>
        `${index === 0 ? 'M' : 'L'}${x(age).toFixed(1)} ${y(value).toFixed(1)}`,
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
  props.series.map((entry) => ({
    key: entry.key,
    label: entry.label,
    tone: entry.tone,
    area: area(entry.points),
    median: line(entry.points.map(({ age, band }) => ({ age, value: band.p50 }))),
  })),
)

/** Im Vergleich steht vor jedem Legendeneintrag der Name der Reihe. */
function legendText(label: string, text: string): string {
  return props.series.length > 1 ? `${label}: ${text}` : text
}

const timeTicks = computed(() =>
  // Auf schmalen Bildschirmen stießen sechs Altersangaben aneinander.
  tickIndices(ages.value.length, width.value < 520 ? 4 : 6).map((index) => ages.value[index]!),
)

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

const hoveredTarget = computed(
  () => props.target?.points.find((point) => point.age === hoveredAge.value)?.value ?? null,
)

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
          :text-anchor="edgeAnchor(index, timeTicks.length)"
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

        <path v-if="target" :d="line(target.points)" class="band-chart__target" />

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
        <div v-if="target && hoveredTarget !== null" class="band-chart__tip-row tabular-nums">
          <span class="band-chart__tip-label">{{ target.label }}</span>
          <span>{{ formatMoney(hoveredTarget) }}</span>
        </div>
      </div>
    </div>

    <ul class="band-chart__legend">
      <template v-for="entry in drawn" :key="entry.key">
        <li class="band-chart__legend-item">
          <span :class="['band-chart__swatch', `band-chart__swatch--${entry.tone}`]" />
          {{ legendText(entry.label, t('withdrawal.legendMedian')) }}
        </li>
        <li class="band-chart__legend-item">
          <span :class="['band-chart__patch', `band-chart__patch--${entry.tone}`]" />
          {{ legendText(entry.label, t('withdrawal.legendBand')) }}
        </li>
      </template>
      <li v-if="target" class="band-chart__legend-item">
        <span class="band-chart__swatch band-chart__swatch--target" />
        {{ target.label }}
      </li>
    </ul>
    <p class="band-chart__explanation">{{ explanation }}</p>
  </figure>
</template>

<style scoped lang="scss">
@use '@/assets/chart' as *;

.band-chart {
  @include stack(var(--space-2));
  @include chart-parts;

  margin: 0;

  &__explanation {
    max-width: 72ch;
    margin: 0;

    @include muted(var(--font-sm));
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
      stroke-dasharray: 6 4;
    }
  }

  // Gepunktet: durchgezogen und gestrichelt gehören den Strategien.
  &__target {
    fill: none;
    stroke: token(--text-primary);
    stroke-width: 2;
    stroke-linecap: round;
    stroke-dasharray: 0.1 5;
  }

  &__swatch {
    flex-shrink: 0;
    width: 1.25rem;
    height: 0;
    border-top: 2px solid token(--accent);

    &--secondary {
      border-top-color: token(--text-secondary);
      border-top-style: dashed;
    }

    &--target {
      border-top-color: token(--text-primary);
      border-top-style: dotted;
    }
  }

  &__patch {
    flex-shrink: 0;
    width: 1.25rem;
    height: 0.625rem;
    border-radius: 2px;
    background-color: token(--accent, 0.18);

    &--secondary {
      background-color: token(--text-secondary, 0.14);
    }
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
