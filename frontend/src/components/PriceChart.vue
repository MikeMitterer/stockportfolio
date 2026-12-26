<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { NSpin } from 'naive-ui'
import {
  UxLineChart,
  UxRangeSelector,
  type ChartLine,
  type DateContext,
  type RangeOption,
} from '@mmit/ux-foundation/charts'
import { axisDigits, changeFrom, extent } from '@/domain/chart'
import { formatterLocale, money, percentSigned } from '@/domain/formatters'
import { useHistoryStore } from '@/stores/history'
import type { Period } from '@/api/stockinfo/types'
import type { StockInfoClient } from '@/api/stockinfo/client'
import type { Position } from '@/types/portfolio'

/**
 * Kursverlauf als Diagramm — für die aufgeklappte Detailansicht.
 *
 * Anders als die Linie in der Tabellenzeile hat es Achsen: links die Kurse,
 * rechts dieselbe Spanne als Veränderung seit Beginn des Zeitraums. Das sind
 * nicht zwei Datenreihen, sondern zwei Lesarten derselben — mancher denkt in
 * Kursen, mancher in Prozent, und beide sollen nicht rechnen müssen.
 *
 * Gezeichnet wird im Fundament. Von hier kommen Daten, Zeitraum und die
 * Schreibweise von Beträgen und Tagen.
 */
const props = defineProps<{
  position: Position
  client: StockInfoClient | null
  /** Währung für die Beschriftung — die des Kurses, nicht die Basiswährung. */
  currency: string
}>()

const { t } = useI18n()

const historyStore = useHistoryStore()

/**
 * Zeitraum, den die Detailansicht zeigt.
 *
 * 3 Monate als Vorgabe: kurz genug, um die aktuelle Bewegung zu sehen, lang
 * genug, dass ein einzelner Ausreißer nicht das ganze Bild bestimmt.
 */
const period = ref<Period>('3m')

const periodOptions = computed<RangeOption<Period>[]>(() => [
  { value: '1m', label: t('history.short.m1') },
  { value: '3m', label: t('history.short.m3') },
  { value: '1y', label: t('history.short.y1') },
  { value: 'max', label: t('history.short.max') },
])

const series = computed(() => historyStore.get(props.position, period.value))
const points = computed(() => series.value.points)

/** Ein einzelner Kurs ist noch kein Verlauf. */
const hasLine = computed(() => points.value.length > 1)

const lines = computed<ChartLine[]>(() => [
  {
    id: 'price',
    label: t('table.price'),
    points: points.value.map((point) => ({ x: Date.parse(point.date), y: point.close })),
  },
])

/** Veränderung vom ersten zum letzten Kurs des Zeitraums, in Prozent. */
const change = computed(() =>
  changeFrom(points.value.at(-1)?.close ?? 0, points.value[0]?.close ?? 0),
)

/** Betrag in der Währung des Papiers — nicht jedes notiert in Euro. */
function price(value: number): string {
  return money(value, props.currency, 2)
}

/** Spanne der gezeigten Kurse — sie bestimmt, wie genau die Achsen schreiben. */
const span = computed(() => {
  const range = extent(points.value)
  return range ? range.max - range.min : 0
})

/** Achsenbeschriftung: ohne Währung und nur so genau wie nötig, sonst wird die Achse breit. */
function axisPrice(value: number): string {
  return value.toLocaleString(formatterLocale(), { maximumFractionDigits: axisDigits(span.value) })
}

/** Veränderung in Prozent, bei kaum bewegten Kursen (Geldmarkt) mit mehr Stellen. */
function percentChange(value: number): string {
  const first = points.value[0]?.close ?? 0
  return percentSigned(value, Math.max(1, axisDigits(changeFrom(first + span.value, first))))
}

/** Ab so vielen Tagen liegen die Marken der Zeitachse mindestens einen Monat auseinander. */
const MONTH_LABELS_FROM_DAYS = 180

const DAY_MS = 86_400_000

/**
 * Tag eines Kurses, an der Achse gekürzt: Über viele Monate steht der Tag nur im
 * Weg, sonst ist der Monat allein zu grob. Es zählt, wie weit die Kurse reichen,
 * nicht der gewählte Zeitraum — ein junges Papier hat auch unter „Max“ nur Wochen.
 *
 * In UTC, weil ein Datum ohne Uhrzeit als Mitternacht UTC gelesen wird; in
 * Ortszeit stünde westlich davon der Vortag.
 */
function formatDate(time: number, context: DateContext): string {
  return new Date(time).toLocaleDateString(formatterLocale(), {
    timeZone: 'UTC',
    ...(context === 'axis' ? axisDateParts() : {}),
  })
}

function axisDateParts(): Intl.DateTimeFormatOptions {
  const from = Date.parse(points.value[0]?.date ?? '')
  const to = Date.parse(points.value.at(-1)?.date ?? '')
  const long = (to - from) / DAY_MS >= MONTH_LABELS_FROM_DAYS
  return long ? { month: 'short', year: '2-digit' } : { day: '2-digit', month: '2-digit' }
}

const startDate = computed(() => formatDate(Date.parse(points.value[0]?.date ?? ''), 'tooltip'))

// Beim Öffnen und bei jedem Wechsel des Zeitraums nachladen. Der Store
// entscheidet, ob das eine Anfrage kostet — meist liegt es schon da.
watch(
  [() => props.position.id, period],
  () => void historyStore.ensure(props.client, props.position, period.value),
  { immediate: true },
)
</script>

<template>
  <div class="chart">
    <div class="chart__head">
      <div class="chart__title-row">
        <span class="chart__title">{{ t('history.heading') }}</span>
        <span
          v-if="hasLine"
          class="chart__change tabular-nums"
          :class="change >= 0 ? 'chart__change--rising' : 'chart__change--falling'"
        >
          {{ percentSigned(change) }}
        </span>
      </div>

      <UxRangeSelector
        v-model="period"
        :options="periodOptions"
        :group-label="t('history.periodGroup')"
      />
    </div>

    <NSpin v-if="series.loading && points.length === 0" size="small" class="chart__spinner" />

    <UxLineChart
      v-else-if="hasLine"
      :lines="lines"
      :format-value="price"
      :format-axis-value="axisPrice"
      :format-date="formatDate"
      :format-percent="percentChange"
      percent-axis
      :change-label="t('history.sinceStart')"
      :chart-label="t('history.chartLabel', { change: percentSigned(change) })"
    />

    <p v-else class="chart__empty">
      {{ series.error ?? t('history.none') }}
    </p>

    <p v-if="hasLine" class="chart__caption">
      {{ t('history.axisHint', { date: startDate }) }}
    </p>
  </div>
</template>

<style scoped lang="scss">
.chart {
  @include stack(var(--space-2));

  &__head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-4);
  }

  &__title-row {
    @include row(var(--space-3), baseline);
  }

  &__title {
    font-size: var(--font-sm);
    font-weight: 500;
  }

  &__change {
    font-size: var(--font-sm);

    &--rising {
      color: token(--status-ok);
    }
    &--falling {
      color: token(--status-out);
    }
  }

  &__spinner {
    display: block;
    margin: var(--space-8) auto;
  }

  &__empty {
    padding: var(--space-8) 0;
    font-size: var(--font-xs);
    text-align: center;
    @include muted(null);
  }

  &__caption {
    @include muted(0.6875rem);
  }
}
</style>
