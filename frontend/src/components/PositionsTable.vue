<script setup lang="ts">
import { usePortfolioCurrency } from '@/composables/usePortfolioCurrency'
import { computed, h, inject, ref, watch, type ComputedRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { NDataTable, type DataTableColumns } from 'naive-ui'
import DeltaBar from '@/components/DeltaBar.vue'
import InfoHint from '@/components/InfoHint.vue'
import { useStatusHint } from '@/composables/useStatusHint'
import { useStatusLabels } from '@/composables/useStatusLabels'
import PriceSparkline from '@/components/PriceSparkline.vue'
import SuggestionBadge from '@/components/SuggestionBadge.vue'
import PositionDrilldown from '@/components/PositionDrilldown.vue'
import PositionGroupHeader from '@/components/PositionGroupHeader.vue'
import { UxCaret, UxInlineNumber } from '@mmit/ux-foundation'
import PositionIdentityCell from '@/components/PositionIdentityCell.vue'
import { useCollapsedGroups } from '@/composables/useCollapsedGroups'
import { usePositionSparklines } from '@/composables/usePositionSparklines'
import { useFieldsStore } from '@/stores/fields'
import { projectDetailFields } from '@/domain/detailFields'
import { integer, money, percent } from '@/domain/formatters'
import { rowsByGroup } from '@/domain/positionGroups'
import type { GroupResult, PositionResult } from '@/domain/rebalancing'
import type { ExternalLink, Position } from '@/types/portfolio'
import { STOCK_INFO_CLIENT, type StockInfoClient } from '@/api/stockinfo/client'

type RowKey = string | number
type PositionColumn = DataTableColumns<PositionResult>[number] & {
  /** Genau die in dieser Spalte für diese Zeile dargestellten API-Felder. */
  stockInfoFields?: (row: PositionResult) => string[]
}

const props = defineProps<{
  rows: PositionResult[]
  groups: GroupResult[]
  total: number
  /** Summe der Ziel-Anteile über 100 % — färbt die Ziel-Spalte ein. */
  targetsExceeded: boolean
  /** Konfigurierte externe Verweise (fürs Drilldown). */
  links: ExternalLink[]
  /** IDs der Positionen, deren Kurs gerade einzeln geholt wird. */
  refreshingIds?: Set<string>
  /** Programmatische Spaltenkonfiguration; kein zusätzlicher Benutzereditor. */
  detailColumns?: readonly string[]
}>()

const emit = defineEmits<{
  (event: 'update', id: string, changes: Partial<Position>): void
  (event: 'remove', id: string): void
  (event: 'refresh', id: string): void
}>()

const { t, locale } = useI18n()
const statusHint = useStatusHint()
const { extraRem: statusExtraRem } = useStatusLabels()
const fieldsStore = useFieldsStore()

const client = inject<StockInfoClient>(STOCK_INFO_CLIENT) ?? null
const { periodLabel, pointsFor } = usePositionSparklines(() => props.rows)

const expandedRowKeys = ref<RowKey[]>([])
const historyRequests = ref<Record<string, number>>({})
const hoveredRowKey = ref<RowKey | null>(null)
const tableThemeOverrides = { tdColorHover: 'transparent' }

function setHoveredRow(key: RowKey | null): void {
  hoveredRowKey.value = key
}

const rowKey = (row: PositionResult): RowKey => row.position.id

/**
 * Klappt eine Zeile auf oder zu.
 *
 * Hängt am Symbol und am Namen, nicht nur am Pfeil links: Wer Näheres zu einem
 * Papier sucht, klickt es an — nicht ein Bedienelement daneben.
 */
function toggleRow(id: RowKey): void {
  const open = expandedRowKeys.value
  expandedRowKeys.value = open.includes(id) ? open.filter((key) => key !== id) : [...open, id]
}

// ─── Gruppierung ────────────────────────────────────────────────────────────

const renderedGroups = computed(() =>
  rowsByGroup(props.groups, props.rows, (row) => row.position.group),
)

const { isCollapsed, collapseAllGroups, openAllGroups, toggleGroup, headedGroup } =
  useCollapsedGroups(renderedGroups)

defineExpose({ collapseAllGroups, openAllGroups })

/**
 * Aufklapp-Pfeil der Zeile — derselbe Pfeil wie am Gruppenkopf.
 *
 * Naive bringt einen eigenen mit (16 px), der Gruppenkopf trug `UxCaret` in
 * `sm` (12 px): zwei Quellen, und ausgerechnet die äußere Ebene war die
 * kleinere. Über `render-expand-icon` kommt auch dieser Pfeil aus dem
 * Fundament, damit ist die Größe eine Entscheidung und kein Nebeneffekt.
 *
 * `turn` wie oben: eingeklappt zur Seite, offen nach unten — „hier hängt
 * etwas darunter". Die Zeile verschwindet ja nicht, sie bekommt Beiwerk.
 */
function renderExpandIcon({ expanded }: { expanded: boolean }) {
  return h(UxCaret, { open: expanded, motion: 'turn', size: 'sm' })
}

// ─── Spalten ────────────────────────────────────────────────────────────────

const dynamicColumns = computed<PositionColumn[]>(() =>
  [...new Set(props.detailColumns ?? [])].map((key) => {
    const fieldFor = (row: PositionResult) =>
      projectDetailFields(row.quote, fieldsStore.catalog?.definitions ?? [], [], locale.value).find(
        (field) => field.key === key,
      )
    return {
      key: `detail:${key}`,
      title: props.rows.map(fieldFor).find((field) => field)?.label ?? key,
      width: 160,
      stockInfoFields: (row) => (fieldFor(row) ? [key] : []),
      render: (row) => {
        const field = fieldFor(row)
        return field ? h('span', { 'data-main-field': key }, field.value) : '—'
      },
    }
  }),
)

watch(
  () => props.detailColumns,
  (keys) => {
    if (keys?.length && client) void fieldsStore.load(client)
  },
  { immediate: true, deep: true },
)

const columns: ComputedRef<PositionColumn[]> = computed(() => [
  {
    type: 'expand',
    expandable: () => true,
    renderExpand: (row) =>
      h(PositionDrilldown, {
        row,
        total: props.total,
        links: props.links,
        visibleStockInfoFields: columns.value.flatMap(
          (column) => column.stockInfoFields?.(row) ?? [],
        ),
        historyRequest: historyRequests.value[row.position.id] ?? 0,
        refreshing: props.refreshingIds?.has(row.position.id) ?? false,
        onUpdate: (id: string, changes: Partial<Position>) => emit('update', id, changes),
        onRemove: (id: string) => emit('remove', id),
        onRefresh: (id: string) => emit('refresh', id),
      }),
  },
  {
    title: t('table.position'),
    key: 'symbol',
    stockInfoFields: (row) =>
      row.position.group === 'cash'
        ? []
        : ['symbol', ...(row.position.displayName === row.quote?.name ? ['name'] : [])],
    // Nur Mindestbreite: Diese Spalte nimmt übrigen Platz auf. Die übrigen
    // Spalten behalten ihre Breite, und die Status-Spalte liegt damit genau
    // unter dem Statusfeld des Gruppenkopfs.
    minWidth: 280,
    render: (row) =>
      h(PositionIdentityCell, {
        row,
        links: props.links,
        expanded: expandedRowKeys.value.includes(row.position.id),
        onToggle: () => toggleRow(row.position.id),
      }),
  },
  {
    title: t('table.units'),
    key: 'units',
    align: 'right',
    width: 110,
    render: (row) =>
      h(UxInlineNumber, {
        editLabel: t('common.edit'),
        clearLabel: t('common.clear'),
        value: row.position.units,
        display:
          row.position.group === 'cash'
            ? formatMoney(row.position.units)
            : integer(row.position.units),
        precision: row.position.group === 'cash' ? 2 : 0,
        min: 0,
        onCommit: (units: number | null) =>
          units !== null && emit('update', row.position.id, { units }),
      }),
  },
  {
    title: t('table.price'),
    key: 'price',
    stockInfoFields: (row) => (row.quote ? ['price', 'currency'] : []),
    align: 'right',
    width: 100,
    render: (row) =>
      row.quote
        ? h(
            'span',
            { class: 'cell-num' },
            // Fremde Währung mit ihrem eigenen Zeichen: „628,20 €" für einen
            // USD-Kurs wäre schlicht falsch.
            money(row.quote.price, row.quote.currency, 2),
          )
        : row.position.group === 'cash'
          ? h('span', { class: 'cell-num cell-num--muted' }, '—')
          : h('span', { class: 'cell-num cell-num--missing' }, t('table.quoteMissing')),
  },
  {
    // Der Zeitraum gehört in den Kopf, nicht in jede Zeile: einmal genannt,
    // kostet er keinen Platz in den Zeilen.
    // Der Zeitraum steht in den Einstellungen — ohne Verweis sucht man ihn
    // dort, wo die Spalte ist.
    title: () =>
      h('span', { class: 'cell-head' }, [
        t('history.columnTitle', { period: periodLabel.value }),
        h(InfoHint, { text: t('hints.historyPeriod'), settingsTab: 'data' }),
      ]),
    key: 'history',
    // Schmal gehalten: Die Spalte ist eine Zugabe, keine Hauptzahl — sie darf
    // dem Delta und dem Status keinen Platz wegnehmen.
    width: 130,
    render: (row) => {
      if (row.position.group === 'cash') {
        return h('span', { class: 'cell-empty' }, '—')
      }
      const series = pointsFor(row.position)
      return h(
        'button',
        {
          type: 'button',
          class: 'cell-openable',
          'data-open-history': row.position.id,
          'aria-label': `${t('drilldown.sectionHistory')}: ${row.position.displayName}`,
          'aria-expanded': expandedRowKeys.value.includes(row.position.id),
          onClick: (event: MouseEvent) => {
            event.stopPropagation()
            toggleRow(row.position.id)
            if (expandedRowKeys.value.includes(row.position.id)) {
              historyRequests.value[row.position.id] =
                (historyRequests.value[row.position.id] ?? 0) + 1
            }
          },
        },
        [
          h(PriceSparkline, {
            points: series.points,
            loading: series.loading,
            width: 62,
            periodLabel: periodLabel.value,
          }),
        ],
      )
    },
  },
  {
    title: t('table.marketValue'),
    key: 'marketValue',
    align: 'right',
    width: 130,
    sorter: (a, b) => a.marketValue - b.marketValue,
    render: (row) =>
      h(
        'span',
        { class: 'cell-num cell-num--strong' },
        row.quote
          ? row.basePrice !== null
            ? money(row.marketValue, row.baseCurrency)
            : money(row.originalMarketValue, row.quote.currency)
          : row.position.group === 'cash'
            ? formatMoney(row.marketValue)
            : '—',
      ),
  },
  {
    title: () => h('span', { class: 'cell-head-label' }, t('table.targetPercent')),
    key: 'targetPercent',
    align: 'right',
    width: 110,
    render: (row) =>
      h(UxInlineNumber, {
        editLabel: t('common.edit'),
        clearLabel: t('common.clear'),
        value: row.position.targetPercent,
        display: percent(row.position.targetPercent),
        precision: 2,
        min: 0,
        max: 100,
        // Bei überzogener Ziel-Summe alle Ziel-Zellen einfärben — der Fehler
        // liegt in der Summe, nicht in einer einzelnen Zeile.
        invalid: props.targetsExceeded,
        onCommit: (targetPercent: number | null) =>
          targetPercent !== null && emit('update', row.position.id, { targetPercent }),
      }),
  },
  {
    title: () => h('span', { class: 'cell-head-label' }, t('table.actualPercent')),
    key: 'actualPercent',
    align: 'right',
    width: 110,
    sorter: (a, b) => a.actualPercent - b.actualPercent,
    render: (row) =>
      row.isActive
        ? h('span', { class: 'cell-num' }, percent(row.actualPercent))
        : h('span', { class: 'cell-num cell-num--muted' }, '—'),
  },
  {
    // Der Begriff ist erklärungsbedürftig: „relativ zum Ziel" ist etwas
    // anderes als „Prozentpunkte", und die Verwechslung ist naheliegend.
    title: () =>
      h('span', { class: 'cell-head' }, [
        t('table.delta'),
        h(InfoHint, { text: t('hints.delta'), anchor: 'bands', settingsTab: 'calc' }),
      ]),
    key: 'delta',
    width: 150,
    render: (row) =>
      row.isActive
        ? h(DeltaBar, {
            relativePercent: row.relativeDeltaPercent,
            suggestion: row.suggestion,
            near: row.isNearBand,
            rebalancingOff: !row.rebalancingEnabled,
          })
        : h('span', { class: 'cell-empty' }, '—'),
  },
  {
    // Die Badges zeigen nur Symbole; ihre Bedeutung erklärt das Fragezeichen.
    title: () =>
      h('span', { class: 'cell-head' }, [
        t('table.status'),
        h(InfoHint, { text: statusHint.value, anchor: 'bands', settingsTab: 'calc' }),
      ]),
    key: 'status',
    // Zentriert ist wieder möglich, seit das Badge eine feste Breite hat.
    // Vorher wanderte es bei wechselnden Beschriftungen von Zeile zu Zeile.
    align: 'center',
    // Pille (2,75 rem), „min“-Zeichen daneben und Kopf mit Fragezeichen.
    // Der Gruppenkopf (PositionGroupHeader) nutzt dieselbe Breite. Eigene
    // Badge-Texte verbreitern beide um dasselbe Maß (T-161; 1 rem = 16 px).
    width: 110 + Math.ceil(statusExtraRem.value * 16),
    render: (row) => {
      if (row.isActive) {
        return h(SuggestionBadge, {
          suggestion: row.suggestion,
          near: row.isNearBand,
          belowMinTrade: row.belowMinTrade,
          rebalancingOff: !row.rebalancingEnabled,
        })
      }
      return h(
        'span',
        {
          class:
            row.excludedReason === 'currency'
              ? 'cell-excluded cell-excluded--currency'
              : 'cell-excluded',
        },
        row.excludedReason === 'currency'
          ? t('currency.statusForeign')
          : row.excludedReason === 'missing-quote'
            ? t('currency.missingQuote')
            : t('currency.notCounted'),
      )
    },
  },
  ...dynamicColumns.value,
])
const displayedColumns = computed<PositionColumn[]>(() =>
  columns.value.map((column) => ({
    ...column,
    cellProps: (row) => ({
      style: {
        backgroundColor:
          hoveredRowKey.value === row.position.id &&
          !expandedRowKeys.value.includes(row.position.id)
            ? 'rgb(var(--surface-raised))'
            : 'transparent',
      },
    }),
  })),
)
const { formatMoney } = usePortfolioCurrency()
</script>

<template>
  <div class="postable">
    <template v-for="entry in renderedGroups" :key="entry.group.group">
      <PositionGroupHeader
        :group="entry.group"
        :position-count="entry.rows.length"
        :collapsed="isCollapsed(entry.group.group)"
        @toggle="toggleGroup(entry.group.group)"
      />

      <NDataTable
        v-show="!isCollapsed(entry.group.group)"
        class="postable__table"
        :class="{ 'postable__table--headless': entry.group.group !== headedGroup }"
        v-model:expanded-row-keys="expandedRowKeys"
        :columns="displayedColumns"
        :data="entry.rows"
        :row-key="rowKey"
        :bordered="false"
        :single-line="false"
        :render-expand-icon="renderExpandIcon"
        :theme-overrides="tableThemeOverrides"
        size="small"
        :row-props="
          (row: PositionResult) => ({
            style: {
              cursor: 'pointer',
              opacity: row.isActive ? 1 : 0.55,
            },
            onMouseenter: () => setHoveredRow(row.position.id),
            onMouseleave: () => setHoveredRow(null),
          })
        "
      />
    </template>
  </div>
</template>

<style scoped>
/*
 * Zeilenpolster enger als Naives Vorgabe für `size="small"`.
 *
 * Die Tabelle ist die Hauptansicht und wird am Stück gelesen; jede Zeile
 * kostet Blickweg. Unter 6 px stoßen die einzeiligen Zellen an die Fläche der
 * Aufklapp-Schaltfläche daneben — deshalb hier die Grenze.
 */
:deep(.n-data-table-td) {
  padding-top: 6px;
  padding-bottom: 6px;
}

/*
 * Tabelle auf die Fläche des Containers legen.
 *
 * Naive UI gibt Zellen und Kopfzeile eine eigene Hintergrundfarbe. Die
 * Gruppen-Kopfzeilen liegen aber zwischen den Tabellen und zeigen daher die
 * Container-Farbe — sichtbar heller als die Zeilen. Mit transparenten Zellen
 * liegt alles auf derselben Fläche und der Unterschied verschwindet.
 */
:deep(.n-data-table),
:deep(.n-data-table-th),
:deep(.n-data-table-td),
:deep(.n-data-table-wrapper),
:deep(.n-data-table-base-table),
:deep(.n-data-table-table) {
  background-color: transparent;
}

/*
 * Kopfzeile nur einmal ganz oben zeigen — die Gruppen darunter erben sie
 * visuell.
 *
 * Welche Tabelle sie trägt, entscheidet `headedGroup` im Skript, nicht die
 * Stellung im Dokument: Eingeklappte Gruppen bleiben per `v-show` stehen, ein
 * `:first-of-type` hätte die Kopfzeile also einer unsichtbaren Tabelle
 * zugesprochen.
 */
.postable__table--headless :deep(.n-data-table-thead) {
  display: none;
}
</style>

<style scoped lang="scss">
.postable {
  @include stack(0);
}
</style>
