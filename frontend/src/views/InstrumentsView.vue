<script setup lang="ts">
import { computed, h, inject, onMounted, ref } from 'vue'
import { I18nT, useI18n } from 'vue-i18n'
import { NDataTable, NInput, NSelect, NSwitch, NTag, NSpin, type DataTableColumns } from 'naive-ui'
import { money, integer, percent } from '@/domain/formatters'
import { instrumentTypeLabelKey, terApplies } from '@/domain/instrumentDisplay'
import { useFieldsStore } from '@/stores/fields'
import { useApiStatusStore } from '@/stores/apiStatus'
import { isIndex } from '@/domain/indexInstrument'
import { useInstrumentsStore } from '@/stores/instruments'
import { useAppNotification } from '@/composables/useAppNotification'
import { usePortfolioStore } from '@/stores/portfolio'
import { STOCK_INFO_CLIENT, type StockInfoClient } from '@/api/stockinfo/client'
import type { InstrumentSummary } from '@/api/stockinfo/types'

const { t } = useI18n()

const client = inject<StockInfoClient>(STOCK_INFO_CLIENT)
if (!client) throw new Error('StockInfoClient wurde nicht bereitgestellt')

const instrumentsStore = useInstrumentsStore()
const apiStatus = useApiStatusStore()
const portfolioStore = usePortfolioStore()
const fieldsStore = useFieldsStore()

const search = ref<string>('')
const typeFilter = ref<string>('')

/** Gattung in der Landessprache; eine unbekannte bleibt als Rohwert sichtbar. */
function typeLabel(type: string): string {
  const key = instrumentTypeLabelKey(type)
  return key ? t(key) : type
}

/**
 * Filter aus den tatsächlich vorhandenen Gattungen, damit auch Anleihen oder
 * ETCs wählbar sind. `''` statt `null` — Naive UIs Select-Optionen lassen kein
 * null als Wert zu.
 */
const typeOptions = computed(() => [
  { label: t('instruments.allTypes'), value: '' },
  ...[...new Set(instrumentsStore.instruments.map((instrument) => instrument.type))]
    .filter((type): type is string => type !== null)
    .sort()
    .map((type) => ({ label: typeLabel(type), value: type })),
])

/** Schlüssel der Papiere, die schon im Depot liegen. */
const heldKeys = computed(
  () =>
    new Set(
      portfolioStore.positions
        .filter((position) => position.group !== 'cash')
        .map((position) => position.isin ?? position.symbol),
    ),
)

const filtered = computed<InstrumentSummary[]>(() => {
  const needle = search.value.trim().toLowerCase()
  return instrumentsStore.instruments.filter((instrument) => {
    if (typeFilter.value && instrument.type !== typeFilter.value) return false
    if (!needle) return true
    return [instrument.symbol, instrument.isin, instrument.name]
      .filter((field): field is string => typeof field === 'string')
      .some((field) => field.toLowerCase().includes(needle))
  })
})

const rowKey = (row: InstrumentSummary): string => row.listing_id

const columns = computed<DataTableColumns<InstrumentSummary>>(() => [
  {
    title: t('table.symbol'),
    key: 'symbol',
    width: 260,
    render: (row) =>
      h('div', { class: 'cell-stack' }, [
        h('div', { class: 'cell-row' }, [
          h('span', { class: 'cell-symbol' }, row.identity.kind === 'isin_only' ? '—' : row.symbol),
          heldKeys.value.has(instrumentsStore.keyOf(row))
            ? h(NTag, { size: 'tiny', type: 'success', bordered: false }, () =>
                t('instruments.inPortfolio'),
              )
            : null,
        ]),
        h('span', { class: 'cell-name' }, row.name ?? '—'),
      ]),
  },
  {
    title: 'ISIN',
    key: 'isin',
    width: 150,
    render: (row) => h('span', { class: 'cell-num cell-empty' }, row.isin ?? '—'),
  },
  {
    title: t('instruments.type'),
    key: 'type',
    width: 90,
    render: (row) =>
      h(NTag, { size: 'small', bordered: false }, () => (row.type ? typeLabel(row.type) : '—')),
  },
  {
    title: t('table.price'),
    key: 'latest_price',
    align: 'right',
    width: 110,
    sorter: (a, b) => (a.latest_price ?? 0) - (b.latest_price ?? 0),
    render: (row) =>
      row.latest_price !== null
        ? h(
            'span',
            { class: 'cell-num' },
            row.latest_currency ? money(row.latest_price, row.latest_currency, 2) : '—',
          )
        : h('span', { class: 'cell-num cell-num--muted cell-empty' }, t('instruments.noPrice')),
  },
  {
    title: 'TER',
    key: 'ter',
    align: 'right',
    width: 90,
    // Zwei Nachkommastellen: 0,03 % darf nicht als „0,0 %“ erscheinen.
    render: (row) =>
      row.ter !== null &&
      terApplies(row.type ?? '', row.identity.kind, fieldsStore.catalog?.definitions ?? null)
        ? h('span', { class: 'cell-num' }, percent(row.ter, 2))
        : h('span', { class: 'cell-empty' }, '—'),
  },
  {
    title: t('drilldown.volatility'),
    key: 'volatility',
    align: 'right',
    width: 110,
    sorter: (a, b) => (a.volatility ?? 0) - (b.volatility ?? 0),
    render: (row) =>
      row.volatility !== null
        ? h('span', { class: 'cell-num' }, percent(row.volatility))
        : h('span', { class: 'cell-empty' }, '—'),
  },
  {
    title: t('instruments.points'),
    key: 'history_count',
    align: 'right',
    width: 110,
    render: (row) => h('span', { class: 'cell-num cell-num--muted' }, integer(row.history_count)),
  },
  {
    title: t('instruments.inSelection'),
    key: 'allowed',
    align: 'center',
    width: 110,
    // Ein Index steht nie zur Auswahl; ein Schalter verspräche das Gegenteil.
    render: (row) =>
      isIndex(row)
        ? h('span', { class: 'cell-empty' }, '—')
        : h(NSwitch, {
            value: instrumentsStore.isAllowed(row),
            size: 'small',
            'onUpdate:value': () => void instrumentsStore.toggleAllowed(row),
          }),
  },
])

onMounted(async () => {
  if (!portfolioStore.loaded) await portfolioStore.load()
  if (!instrumentsStore.loaded) await instrumentsStore.load(client)
  // Der Feldkatalog entscheidet, für welche Gattungen die TER gilt.
  void fieldsStore.load(client)
})

// Meldung als Toast, wie überall sonst: Ein Kasten über der Tabelle schiebt
// sie beim Erscheinen nach unten.
const { notify } = useAppNotification()

notify(
  computed(() => instrumentsStore.error !== null),
  {
    title: t('notify.assetsFailedTitle'),
    type: 'error',
    content: () => instrumentsStore.error ?? '',
  },
)
</script>

<template>
  <div class="instruments">
    <div class="instruments__head">
      <h1 class="instruments__title">{{ t('views.instrumentsTitle') }}</h1>
      <span class="instruments__count tabular-nums">
        {{
          t('instruments.countLabel', {
            shown: filtered.length,
            total: instrumentsStore.instruments.length,
          })
        }}
      </span>
    </div>
    <p class="instruments__intro">
      <!-- Ohne bekannte Adresse bleibt der Name als Text stehen (T-187). -->
      <I18nT keypath="instruments.origin" scope="global">
        <template #source>
          <a
            v-if="apiStatus.dashboardTarget"
            :href="apiStatus.dashboardTarget"
            target="_blank"
            rel="noopener noreferrer"
            >{{ t('instruments.source') }}</a
          >
          <template v-else>{{ t('instruments.source') }}</template>
        </template>
      </I18nT>
      {{ t('instruments.hint') }}
    </p>

    <div class="instruments__filters">
      <NInput
        v-model:value="search"
        :placeholder="t('instruments.searchPlaceholder')"
        clearable
        class="instruments__search"
      />
      <NSelect
        v-model:value="typeFilter"
        :options="typeOptions"
        class="instruments__select"
        :placeholder="t('instruments.type')"
      />
    </div>

    <div v-if="instrumentsStore.loading" class="instruments__loading">
      <NSpin size="large" />
    </div>

    <NDataTable
      v-else
      :columns="columns"
      :data="filtered"
      :row-key="rowKey"
      :bordered="false"
      size="small"
    />
  </div>
</template>

<style scoped lang="scss">
.instruments {
  @include content-frame(var(--space-8));

  &__head {
    @include row(var(--space-3), baseline);
    margin-bottom: var(--space-1);
  }

  &__title {
    font-family: var(--font-display);
    font-size: 1.5rem;
    font-weight: 600;
  }

  &__count {
    @include muted(var(--font-xs));
  }

  &__intro {
    margin-bottom: 1.25rem;
    @include muted(var(--font-sm));

    a {
      color: token(--accent);
      text-decoration: underline;
    }
  }

  &__filters {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    margin-bottom: var(--space-4);
  }

  &__search {
    max-width: 20rem;
  }
  &__select {
    max-width: 10rem;
  }

  &__loading {
    display: flex;
    justify-content: center;
    padding: var(--space-8) 0;
  }
}
</style>
