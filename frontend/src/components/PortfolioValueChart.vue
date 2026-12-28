<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { NButton, NTooltip } from 'naive-ui'
import { useIsCompact } from '@mmit/ux-foundation'
import {
  UxLineChart,
  UxRangeSelector,
  type ChartLine,
  type RangeOption,
} from '@mmit/ux-foundation/charts'
import { toChartPoints, useChartFormats } from '@/composables/useChartFormats'
import type { ChartReference } from '@/composables/useReferenceIndex'
import { changeFrom } from '@/domain/chart'
import type { RateCut } from '@/domain/fxHistory'
import { money, percentSigned, shortDate } from '@/domain/formatters'
import { referenceLine, withinDays } from '@/domain/portfolioHistory'
import type { HistoryPoint } from '@/domain/sparkline'

/**
 * Wertverlauf des Depots — die ausführliche Ansicht.
 *
 * Zwei Linien mit unterschiedlichem Gewicht: Die **Schnappschüsse** sind das,
 * was tatsächlich dastand, und stehen kräftig; der **Rückblick** rechnet den
 * heutigen Bestand gegen alte Kurse und steht blass dahinter. Ohne diesen
 * Unterschied sähe eine gerechnete Kurve so verlässlich aus wie eine gemessene.
 *
 * Ist ein Referenzindex gesetzt, kommt eine dritte Linie dazu (T-143): der
 * Index, am ersten gezeigten Tag auf den Depotwert normiert. Nur dann gibt es
 * eine Legende; sonst erklärt die Bildunterschrift die beiden Depotlinien.
 *
 * Gezeichnet wird im Fundament. Von hier kommen die Linien und ihr Gewicht.
 */
const props = defineProps<{
  currency?: string
  /** Gerechnet aus heutigem Bestand und alten Kursen. */
  backtest: HistoryPoint[]
  /** Zeitraum, auf den fehlende Wechselkurse den Rückblick kürzen. */
  backtestCut?: RateCut | null
  /** Tatsächlich festgehaltene Tageswerte. */
  snapshots: HistoryPoint[]
  /** Ab wann die Angabe echt ist, ISO-Datum. */
  truthFrom: string | null
  /** Solange die Kurse geholt werden — „lädt" ist nicht „gibt es nicht". */
  loading?: boolean
  /** Referenzindex mit Verlauf in Depotwährung; fehlt er, gibt es keine Vergleichslinie. */
  reference?: ChartReference | null
  /** Warum keine Vergleichslinie entsteht, etwa weil Wechselkurse fehlen. */
  referenceNote?: string | null
}>()

const { t } = useI18n()

/** Auf dem Telefon gibt es kein Überfahren — dort öffnet die Erklärung per Tipp. */
const isCompact = useIsCompact()

type PeriodId = 'm1' | 'm3' | 'y1' | 'max' | 'real'

/** Länge des Ausschnitts in Tagen; 0 heißt „alles, was da ist". */
const PERIOD_DAYS: Record<PeriodId, number> = { m1: 30, m3: 90, y1: 365, max: 0, real: 0 }

/**
 * Die vier Längen der Reihe nach. „Echt" steht nicht darin: Es ist kein
 * Längenmaß, sondern eine Auswahl der Quelle, und steht deshalb abgesetzt
 * hinter der Gruppe.
 */
const periodOptions = computed<RangeOption<PeriodId>[]>(() => [
  { value: 'm1', label: t('history.short.m1') },
  { value: 'm3', label: t('history.short.m3') },
  { value: 'y1', label: t('history.short.y1') },
  { value: 'max', label: t('history.short.max') },
])

const selected = ref<PeriodId>('m3')

const days = computed(() => PERIOD_DAYS[selected.value])

/**
 * Nur die gemessene Reihe — der gerechnete Rückblick bleibt außen vor.
 *
 * Genau darum geht es in diesem Ausschnitt: zu sehen, was tatsächlich dastand.
 * Die blasse Linie daneben rechnet den *heutigen* Bestand gegen alte
 * Kurse und würde die Frage wieder verwässern.
 */
const onlyMeasured = computed(() => selected.value === 'real')

/**
 * Aus einem einzigen Tageswert entsteht keine Linie — dann bleibt der Knopf
 * gesperrt und sagt beim Überfahren, warum.
 */
const realAvailable = computed(() => props.snapshots.length >= 2)

const shownBacktest = computed(() =>
  onlyMeasured.value ? [] : withinDays(props.backtest, days.value, new Date()),
)
const shownSnapshots = computed(() => withinDays(props.snapshots, days.value, new Date()))

/** Die Achse folgt der längeren Reihe — meist dem Rückblick. */
const axisPoints = computed(() =>
  shownBacktest.value.length >= shownSnapshots.value.length
    ? shownBacktest.value
    : shownSnapshots.value,
)

/**
 * Vergleichslinie, normiert auf die Linie, die die Achse trägt.
 *
 * Deren erster Tag ist der erste sichtbare Tag des Ausschnitts; wechselt der
 * Zeitraum, beginnt der Vergleich neu.
 */
const shownReference = computed(() =>
  props.reference ? referenceLine(axisPoints.value, props.reference.points) : [],
)

/**
 * Hinweis statt Vergleichslinie.
 *
 * Neben dem Grund von außen (Wechselkurse, kein Verlauf) gibt es zwei, die nur
 * das Diagramm kennt: Der Index hat keinen Verlauf im gezeigten Zeitraum, oder
 * dort fehlen für einen Teil die Wechselkurse.
 */
const referenceHint = computed(() => {
  if (props.referenceNote) return props.referenceNote
  if (!props.reference || props.reference.points.length === 0 || axisPoints.value.length === 0)
    return null
  const { name, points, cut } = props.reference
  const missesStart = !!cut?.from && cut.from > axisPoints.value[0]!.date
  const missesEnd = !!cut?.to && cut.to < axisPoints.value.at(-1)!.date
  if (missesStart || missesEnd)
    return t('referenceIndex.partialRates', {
      name,
      from: shortDate(points[0]!.date),
      to: shortDate(points.at(-1)!.date),
    })
  return shownReference.value.length === 0 ? t('referenceIndex.noOverlap', { name }) : null
})

/** Kürzen fehlende Wechselkurse den Rückblick im gezeigten Zeitraum? */
const backtestHint = computed(() => {
  const { backtest, backtestCut: cut } = props
  if (!cut || onlyMeasured.value || backtest.length === 0) return null
  const startsAtCut = !!cut.from && shownBacktest.value[0]?.date === cut.from
  if (!startsAtCut && !cut.to) return null
  return t('valueHistory.partialRates', {
    from: shortDate(backtest[0]!.date),
    to: shortDate(backtest.at(-1)!.date),
  })
})

/**
 * Die Linien in der Reihenfolge des Diagramms.
 *
 * Zuerst die, die die Achse trägt: Auf ihren ersten Wert ist der Index
 * normiert, und er wäre der Bezug einer Prozentachse.
 */
const lines = computed<ChartLine[]>(() => {
  const snapshots: ChartLine = {
    id: 'snapshots',
    label: t('referenceIndex.legendSnapshots'),
    points: toChartPoints(shownSnapshots.value),
  }
  const backtest: ChartLine = {
    id: 'backtest',
    label: t('referenceIndex.legendBacktest'),
    points: toChartPoints(shownBacktest.value),
    emphasis: 'muted',
  }
  const reference: ChartLine = {
    id: 'reference',
    label: t('referenceIndex.legendReference', { name: props.reference?.name }),
    points: toChartPoints(shownReference.value),
    emphasis: 'dashed',
  }
  const depot =
    axisPoints.value === shownBacktest.value ? [backtest, snapshots] : [snapshots, backtest]
  // Leere Linien stünden sonst in der Legende.
  return [...depot, reference].filter((line) => line.points.length > 0)
})

/**
 * Eine Prozentachse gibt es nur, wenn alle Linien beim selben Wert beginnen.
 *
 * Sie kennt einen einzigen Bezug, der Tooltip rechnet je Linie ab deren eigenem
 * Anfang. Rückblick und Tageswerte beginnen meist verschieden: Derselbe Punkt
 * stünde rechts im Plus und im Tooltip im Minus. Die Veränderung über dem
 * Diagramm bleibt davon unberührt.
 */
const sharedStart = computed(() => {
  const [first, ...others] = lines.value.map((line) => line.points[0]!.y)
  // Der normierte Index trifft den Depotwert nur bis auf Rundungsreste.
  return (
    first !== undefined &&
    others.every((start) => Math.abs(start - first) <= Math.abs(first) * 1e-9)
  )
})

const { formatAxisValue, formatPercent, formatDate } = useChartFormats(() => [
  axisPoints.value,
  shownBacktest.value,
  shownSnapshots.value,
  shownReference.value,
])

const formatMoney = (value: number) => money(value, props.currency ?? 'EUR')

/** Veränderung über den gezeigten Zeitraum — die Zahl über dem Diagramm. */
const change = computed(() => {
  const list = shownSnapshots.value.length > 1 ? shownSnapshots.value : shownBacktest.value
  if (list.length < 2) return null
  return changeFrom(list[list.length - 1]!.close, list[0]!.close)
})

/**
 * Die Bildunterschrift erklärt, was zu sehen ist — also je Ausschnitt anders.
 *
 * Sonst stünde unter „Echt" eine Erklärung für zwei Linien, von denen dort nur
 * eine steht. Das Datum kommt aus `truthFrom`; fehlt es, tut es der erste
 * gezeigte Tageswert.
 */
const caption = computed(() => {
  if (onlyMeasured.value) {
    const from = props.truthFrom ?? shownSnapshots.value[0]?.date ?? null
    return t('valueHistory.captionReal', { date: shortDate(from) })
  }
  return props.truthFrom
    ? t('valueHistory.captionFrom', { date: shortDate(props.truthFrom) })
    : t('valueHistory.captionBacktestOnly')
})

/** Ein Canvas ist für Hilfstechnik stumm; der Name nennt, was zu sehen ist. */
const chartLabel = computed(() =>
  change.value === null
    ? t('valueHistory.heading')
    : t('valueHistory.chartLabel', { change: percentSigned(change.value) }),
)
</script>

<template>
  <div class="value-chart">
    <div class="value-chart__head">
      <span
        v-if="change !== null"
        class="value-chart__change tabular-nums"
        :class="change >= 0 ? 'value-chart__change--rising' : 'value-chart__change--falling'"
      >
        {{ percentSigned(change) }}
      </span>

      <UxRangeSelector
        v-model="selected"
        :options="periodOptions"
        :group-label="t('history.periodGroup')"
      >
        <!--
          Abgesetzt von der Gruppe: „Echt" wählt die Quelle, nicht die Länge. Der
          gesperrte Fall braucht zudem einen Rahmen um den Knopf — ein `disabled`
          nimmt keine Mausereignisse an, das Popup hinge sonst an nichts.
        -->
        <span class="value-chart__real">
          <NTooltip v-if="!realAvailable" :trigger="isCompact ? 'click' : 'hover'">
            <template #trigger>
              <span class="value-chart__lock" tabindex="0">
                <NButton size="small" disabled>
                  {{ t('valueHistory.periodReal') }}
                </NButton>
              </span>
            </template>
            {{ t('valueHistory.periodRealDisabled') }}
          </NTooltip>

          <NButton
            v-else
            size="small"
            :type="onlyMeasured ? 'primary' : 'default'"
            :aria-pressed="onlyMeasured"
            @click="selected = 'real'"
          >
            {{ t('valueHistory.periodReal') }}
          </NButton>
        </span>
      </UxRangeSelector>
    </div>

    <UxLineChart
      :lines="lines"
      :format-value="formatMoney"
      :format-axis-value="formatAxisValue"
      :format-date="formatDate"
      :format-percent="formatPercent"
      :percent-axis="sharedStart"
      :change-label="t('history.sinceStart')"
      :legend="shownReference.length > 0"
      :chart-label="chartLabel"
      :empty-text="loading ? t('status.quotesLoading') : t('valueHistory.empty')"
    />

    <p v-if="backtestHint" class="value-chart__note">{{ backtestHint }}</p>
    <p v-if="referenceHint" class="value-chart__note">{{ referenceHint }}</p>

    <p class="value-chart__caption">{{ caption }}</p>
  </div>
</template>

<style scoped lang="scss">
.value-chart {
  @include stack;

  &__head {
    @include row(var(--space-3));

    flex-wrap: wrap;
    justify-content: flex-end;
  }

  /* Nur Lage: Der Rahmen um den gesperrten Knopf soll ihn nicht umbrechen. */
  &__real,
  &__lock {
    display: inline-flex;
  }

  /* Ein gesperrter Knopf schluckt den Tipp; so erreicht er den Rahmen darum. */
  &__lock :deep(button) {
    pointer-events: none;
  }

  &__change {
    margin-right: auto;
    font-size: var(--font-sm);

    @include trend;
  }

  &__note {
    font-size: 0.6875rem;
  }

  &__caption {
    @include muted(0.6875rem);
  }
}
</style>
