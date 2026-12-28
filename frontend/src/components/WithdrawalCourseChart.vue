<script setup lang="ts">
/**
 * Ein einzelner Verlauf der Entnahme (T-188): oben die Börsenrendite jedes
 * Jahres als Säule, darunter je Strategie der Depotwert als Fläche und die
 * Entnahme als Linie darüber. Erst der Depotwert erklärt, warum eine Grenze
 * jahrelang greift (T-202). Beide haben eine eigene Achse ab null: links der
 * Depotwert, rechts die Entnahme, die sonst am Boden klebte (T-210).
 *
 * Die Banddiagramme zeigen Perzentile über alle Durchläufe; die Schwankung
 * einzelner Jahre mittelt sich darin weg. Hier ist sie zu sehen, samt dem, was
 * eine Strategie daraus macht. Farbe trennt nie allein: Verluste hängen unter
 * der Nulllinie, die zweite Strategie ist gestrichelt und ihre Fläche schraffiert. Dreiecke auf der Linie
 * zeigen Jahre, in denen eine Grenze den Betrag bestimmt hat (T-200).
 *
 * Bedienbar wie ein Schieberegler über die Jahre: Die Pfeiltasten wählen das
 * Jahr, und ein Screenreader liest dieselben Angaben wie im Tooltip.
 */
import { computed, ref, useId, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'
import type { BandTone } from '@/components/WithdrawalBandChart.vue'
import { useElementWidth } from '@/composables/useElementWidth'
import { alignedTicks, edgeAnchor, indexAtRatio, niceTicks, tickIndices } from '@/domain/chart'
import { integer, money, percent, percentInt, percentSigned } from '@/domain/formatters'
import { withdrawalShare, type SpendingLimit, type TracedYear } from '@/domain/withdrawal'

/** Verlauf einer Strategie. */
export interface CourseSeries {
  key: string
  label: string
  tone: BandTone
  /** Angestrebter Anteil am Depotwert in Prozent; `null`, wenn die Strategie keinen kennt. */
  targetPercent: number | null
  years: TracedYear[]
}

const props = defineProps<{ title: string; series: CourseSeries[]; currency: string }>()

const { t } = useI18n()

const RETURNS = { top: 22, height: 90 }
const AMOUNTS = { top: 148, height: 220 }
const HEIGHT = AMOUNTS.top + AMOUNTS.height + 26
const WIDE_MARGIN = { left: 84, right: 72 }
/** Schmal stehen die Beträge ohne Währung da; sie steht dann bei der Achse. */
const NARROW_MARGIN = { left: 60, right: 48 }
const LABEL_GAP = 10
/** Abstand der Überschrift einer Fläche von deren Oberkante. */
const CAPTION_GAP = 10
/** Halbe Breite der Dreiecke auf der Linie. */
const MARK_SIZE = 4
/** Darunter gilt das Diagramm als schmal, etwa am Telefon. */
const NARROW_WIDTH = 520

const container = useTemplateRef<HTMLElement>('container')
const width = useElementWidth(container)
const narrow = computed(() => width.value < NARROW_WIDTH)
const margin = computed(() => (narrow.value ? NARROW_MARGIN : WIDE_MARGIN))
const plotWidth = computed(() => Math.max(1, width.value - margin.value.left - margin.value.right))

/** Die Börsenjahre sind für alle Strategien dieselben. */
const years = computed(() => props.series[0]?.years ?? [])
const slot = computed(() => plotWidth.value / Math.max(1, years.value.length))

/** Mitte der Spalte eines Jahres. */
const x = (index: number): number => margin.value.left + (index + 0.5) * slot.value

function scale(ticks: number[], area: { top: number; height: number }) {
  const min = ticks[0] ?? 0
  const max = ticks[ticks.length - 1] ?? 1
  return (value: number) =>
    area.top + area.height - ((value - min) / (max - min || 1)) * area.height
}

const returnTicks = computed(() => {
  const values = years.value.map((year) => year.annualReturn * 100)
  return niceTicks(Math.min(0, ...values), Math.max(0, ...values), 3)
})
const returnY = computed(() => scale(returnTicks.value, RETURNS))

const bars = computed(() =>
  years.value.map((year, index) => {
    const zero = returnY.value(0)
    const end = returnY.value(year.annualReturn * 100)
    const barWidth = Math.max(2, slot.value * 0.7)
    return {
      age: year.age,
      loss: year.annualReturn < 0,
      x: x(index) - barWidth / 2,
      y: Math.min(zero, end),
      width: barWidth,
      height: Math.max(1, Math.abs(end - zero)),
    }
  }),
)

const highest = (field: 'value' | 'withdrawal') =>
  Math.max(1, ...props.series.flatMap((entry) => entry.years.map((year) => year[field])))

const valueTicks = computed(() => niceTicks(0, highest('value'), 4))
const amountTicks = computed(() => alignedTicks(highest('withdrawal'), valueTicks.value.length - 1))
const valueY = computed(() => scale(valueTicks.value, AMOUNTS))
const amountY = computed(() => scale(amountTicks.value, AMOUNTS))

const curves = computed(() =>
  props.series.map(({ tone, years: traced }) => {
    const path = (y: (year: TracedYear) => number) =>
      `M${traced.map((year, index) => `${x(index).toFixed(1)} ${y(year).toFixed(1)}`).join(' L')}`
    const edge = path((year) => valueY.value(year.value))
    const bottom = AMOUNTS.top + AMOUNTS.height
    return {
      tone,
      edge,
      area: `${edge} L${x(traced.length - 1).toFixed(1)} ${bottom} L${x(0).toFixed(1)} ${bottom} Z`,
      line: path((year) => amountY.value(year.withdrawal)),
    }
  }),
)
const hatchId = useId()

/** Dreieck mit der Spitze zur Grenze: nach oben Obergrenze, nach unten Untergrenze. */
function limitMark(limit: SpendingLimit, centerX: number, centerY: number): string {
  const tip = limit === 'ceiling' ? -MARK_SIZE : MARK_SIZE
  return `M${centerX} ${centerY + tip}l${MARK_SIZE} ${-1.75 * tip}h${-2 * MARK_SIZE}z`
}

const marks = computed(() =>
  props.series.flatMap((entry) =>
    entry.years.flatMap(({ age, limit, withdrawal }, index) =>
      limit === 'ceiling' || limit === 'floor'
        ? [
            {
              id: `${entry.tone}-${age}`,
              limit,
              path: limitMark(limit, x(index), amountY.value(withdrawal)),
            },
          ]
        : [],
    ),
  ),
)
/** Nur Grenzen, die im gezeigten Verlauf vorkommen, stehen in der Legende. */
const shownLimits = computed(() =>
  (['ceiling', 'floor'] as const).filter((limit) =>
    marks.value.some((mark) => mark.limit === limit),
  ),
)
const legendLabels = {
  ceiling: 'withdrawal.legendCeiling',
  floor: 'withdrawal.legendFloor',
} as const
const limitTags = {
  ceiling: 'withdrawal.tagCeiling',
  floor: 'withdrawal.tagFloor',
  value: 'withdrawal.tagValue',
} as const

const timeTicks = computed(() => tickIndices(years.value.length, narrow.value ? 4 : 6))
const formatMoney = (value: number) => money(value, props.currency)
const axisAmount = (value: number) => (narrow.value ? integer(value) : formatMoney(value))
const axisTitle = (key: string) => (narrow.value ? `${t(key)} (${props.currency})` : t(key))

/** Gezeigtes Jahr, über Zeiger oder Tastatur gewählt. */
const selected = ref<number | null>(null)

function onMove(event: PointerEvent): void {
  const box = (event.currentTarget as SVGElement).getBoundingClientRect()
  const span = Math.max(1, plotWidth.value - slot.value)
  const ratio = (event.clientX - box.left - margin.value.left - slot.value / 2) / span
  selected.value = indexAtRatio(ratio, years.value.length)
}

/**
 * Nur die Maus verlässt das Diagramm wirklich. Ein Finger meldet dasselbe beim
 * Loslassen; das angetippte Jahr bleibt dann stehen, bis der Fokus weggeht.
 */
function onLeave(event: PointerEvent): void {
  if (event.pointerType !== 'touch') selected.value = null
}

function select(index: number): void {
  selected.value = Math.min(years.value.length - 1, Math.max(0, index))
}
const step = (by: number) => select((selected.value ?? 0) + by)

/** Anteil am Depotwert, bei Dynamic Spending mit dem Ziel daneben. */
function shareText(year: TracedYear, target: number | null): string {
  const share = withdrawalShare(year)
  if (share === null) return t('withdrawal.tipDepleted')
  const params = { share: percent(share), value: formatMoney(year.value) }
  return target === null
    ? t('withdrawal.tipShare', params)
    : t('withdrawal.tipShareTarget', { ...params, target: percent(target) })
}

/** Angaben zu einem Jahr, für Tooltip und Screenreader dieselben. */
const details = computed(() => {
  const index = Math.min(selected.value ?? 0, years.value.length - 1)
  const market = years.value[index]
  if (!market) return null
  return {
    age: market.age,
    heading: t('withdrawal.tipAge', { age: market.age }),
    market: t('withdrawal.tipReturn', { value: percentSigned(market.annualReturn * 100) }),
    strategies: props.series.map(({ label, targetPercent, years: traced }) => {
      const year = traced[index]!
      const tag = year.limit && year.value > 0 ? ` · ${t(limitTags[year.limit])}` : ''
      return {
        label,
        amount: `${label}: ${formatMoney(year.withdrawal)}${tag}`,
        share: shareText(year, targetPercent),
      }
    }),
  }
})
const spokenDetails = computed(() => {
  if (!details.value) return ''
  const { heading, market, strategies } = details.value
  return [heading, market, ...strategies.flatMap(({ amount, share }) => [amount, share])].join('. ')
})

const tooltipStyle = computed(() => {
  if (selected.value === null) return {}
  // Schmal hätte das Tooltip neben dem Zeiger keinen Platz.
  if (narrow.value) return { left: '8px', top: '8px' }
  const left = x(selected.value)
  const flip = left > width.value / 2
  return {
    left: `${flip ? left - 12 : left + 12}px`,
    top: '8px',
    transform: flip ? 'translateX(-100%)' : '',
  }
})
</script>

<template>
  <figure class="course-chart">
    <figcaption class="course-chart__title">{{ title }}</figcaption>
    <div
      ref="container"
      class="course-chart__canvas"
      role="slider"
      tabindex="0"
      :aria-label="title"
      :aria-valuemin="years[0]?.age"
      :aria-valuemax="years[years.length - 1]?.age"
      :aria-valuenow="details?.age"
      :aria-valuetext="spokenDetails"
      @keydown.right.prevent="step(1)"
      @keydown.up.prevent="step(1)"
      @keydown.left.prevent="step(-1)"
      @keydown.down.prevent="step(-1)"
      @keydown.home.prevent="select(0)"
      @keydown.end.prevent="select(years.length - 1)"
      @focus="selected ??= 0"
      @blur="selected = null"
    >
      <svg
        :width="width"
        :height="HEIGHT"
        class="course-chart__svg"
        aria-hidden="true"
        @pointermove="onMove"
        @pointerdown="onMove"
        @pointerleave="onLeave"
        @pointercancel="selected = null"
      >
        <text :x="margin.left" :y="RETURNS.top - CAPTION_GAP" class="course-chart__axis">
          {{ t('withdrawal.chartReturn') }}
        </text>
        <g v-for="tick in returnTicks" :key="`return-${tick}`">
          <line
            :x1="margin.left"
            :x2="margin.left + plotWidth"
            :y1="returnY(tick)"
            :y2="returnY(tick)"
            :class="['course-chart__grid', { 'course-chart__grid--zero': tick === 0 }]"
          />
          <text
            :x="margin.left - LABEL_GAP"
            :y="returnY(tick) + 3"
            text-anchor="end"
            class="course-chart__axis"
          >
            {{ percentInt(tick) }}
          </text>
        </g>
        <rect
          v-for="bar in bars"
          :key="bar.age"
          :x="bar.x"
          :y="bar.y"
          :width="bar.width"
          :height="bar.height"
          :class="['course-chart__bar', { 'course-chart__bar--loss': bar.loss }]"
        />

        <defs>
          <pattern
            :id="hatchId"
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <line x1="0" x2="0" y1="0" y2="6" class="course-chart__hatch" />
          </pattern>
        </defs>
        <text
          :x="narrow ? LABEL_GAP : margin.left"
          :y="AMOUNTS.top - CAPTION_GAP"
          class="course-chart__axis"
        >
          {{ axisTitle('withdrawal.axisValue') }}
        </text>
        <text
          :x="narrow ? width - LABEL_GAP : margin.left + plotWidth"
          :y="AMOUNTS.top - CAPTION_GAP"
          text-anchor="end"
          class="course-chart__axis"
        >
          {{ axisTitle('withdrawal.axisWithdrawal') }}
        </text>
        <g v-for="(tick, index) in valueTicks" :key="`value-${tick}`">
          <line
            :x1="margin.left"
            :x2="margin.left + plotWidth"
            :y1="valueY(tick)"
            :y2="valueY(tick)"
            class="course-chart__grid"
          />
          <text
            :x="margin.left - LABEL_GAP"
            :y="valueY(tick) + 3"
            text-anchor="end"
            class="course-chart__axis"
          >
            {{ axisAmount(tick) }}
          </text>
          <text
            :x="margin.left + plotWidth + LABEL_GAP"
            :y="valueY(tick) + 3"
            class="course-chart__axis"
          >
            {{ axisAmount(amountTicks[index]!) }}
          </text>
        </g>
        <!-- Erst alle Flächen, dann alle Linien: Keine Fläche verdeckt eine Entnahme. -->
        <g v-for="curve in curves" :key="`area-${curve.tone}`">
          <path
            :d="curve.area"
            :class="['course-chart__area', `course-chart__area--${curve.tone}`]"
          />
          <path v-if="curve.tone === 'secondary'" :d="curve.area" :fill="`url(#${hatchId})`" />
          <path
            :d="curve.edge"
            :class="['course-chart__edge', `course-chart__edge--${curve.tone}`]"
          />
        </g>
        <path
          v-for="curve in curves"
          :key="`line-${curve.tone}`"
          :d="curve.line"
          :class="['course-chart__line', `course-chart__line--${curve.tone}`]"
        />
        <path
          v-for="mark in marks"
          :key="mark.id"
          :d="mark.path"
          :class="['course-chart__mark', `course-chart__mark--${mark.limit}`]"
        />

        <text
          v-for="(index, position) in timeTicks"
          :key="index"
          :x="x(index)"
          :y="HEIGHT - 8"
          :text-anchor="edgeAnchor(position, timeTicks.length)"
          class="course-chart__axis"
        >
          {{ t('withdrawal.ageAxis', { age: years[index]!.age }) }}
        </text>
        <line
          v-if="selected !== null"
          :x1="x(selected)"
          :x2="x(selected)"
          :y1="RETURNS.top"
          :y2="AMOUNTS.top + AMOUNTS.height"
          class="course-chart__cursor"
        />
      </svg>

      <div
        v-if="selected !== null && details"
        class="course-chart__tip"
        :style="tooltipStyle"
        aria-hidden="true"
      >
        <div>{{ details.heading }}</div>
        <div class="tabular-nums">{{ details.market }}</div>
        <div v-for="entry in details.strategies" :key="entry.label" class="tabular-nums">
          <div>{{ entry.amount }}</div>
          <div class="course-chart__share">{{ entry.share }}</div>
        </div>
      </div>
    </div>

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
      <li v-for="limit in shownLimits" :key="limit" class="course-chart__legend-item">
        <svg width="10" height="10" aria-hidden="true">
          <path
            :d="limitMark(limit, 5, limit === 'ceiling' ? 5.5 : 4.5)"
            :class="['course-chart__mark', `course-chart__mark--${limit}`]"
          />
        </svg>
        {{ t(legendLabels[limit]) }}
      </li>
    </ul>
  </figure>
</template>

<style scoped lang="scss">
@use '@/assets/chart' as *;

.course-chart {
  @include stack(var(--space-2));
  @include chart-parts;

  margin: 0;

  &__title {
    font-size: var(--font-sm);
    font-weight: 500;
  }

  &__grid--zero {
    stroke: token(--text-muted);
  }

  &__bar {
    fill: token(--status-ok);

    &--loss {
      fill: token(--status-out);
    }
  }

  &__area {
    &--primary {
      fill: token(--accent, 0.18);
    }

    &--secondary {
      fill: token(--text-secondary, 0.1);
    }
  }

  &__hatch {
    stroke: token(--text-secondary, 0.35);
    stroke-width: 1.5;
  }

  &__edge {
    fill: none;
    stroke-width: 1;

    &--primary {
      stroke: token(--accent, 0.45);
    }

    &--secondary {
      stroke: token(--text-secondary, 0.45);
    }
  }

  &__line {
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

  &__tip {
    font-size: 0.6875rem;
  }

  &__share {
    color: token(--text-secondary);
  }
}
</style>
