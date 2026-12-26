<script setup lang="ts">
import { computed, inject, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { NButton, NInput, NSelect, NTag } from 'naive-ui'
import { UxConfirmDialog } from '@mmit/ux-foundation'
import { consola } from 'consola'
import { formatAge } from '@/composables/useRelativeTime'
import { integer } from '@/domain/formatters'
import { usePortfolioStore, type PortfolioSummary } from '@/stores/portfolio'
import { useSettingsStore } from '@/stores/settings'
import { ISO_CURRENCIES, fxKey } from '@/domain/fx'
import { STOCK_INFO_CLIENT } from '@/api/stockinfo/client'
import { useFxStore } from '@/stores/fx'
import type { FxRate } from '@/types/fx'

/**
 * Verwaltung mehrerer Depots.
 *
 * Nützlich, wenn man mehr als eine Aufteilung führt — etwa das eigene Depot
 * und eines für die Kinder, oder eine Variante zum Durchrechnen, bevor man
 * sie übernimmt.
 *
 * Welches Depot gerade gilt, steht in den Einstellungen (`activePortfolioId`)
 * und in der Statuszeile. Ohne diese Anzeige wäre jede Zahl der App
 * mehrdeutig, sobald es mehr als ein Depot gibt.
 */

const { t, locale } = useI18n()
const client = inject(STOCK_INFO_CLIENT, null)
const fx = useFxStore()
const pendingCurrency = ref<{ id: string; from: string; to: string; rate: FxRate | null } | null>(
  null,
)
const currencyDialog = ref(false)
const pendingDelete = ref<PortfolioSummary | null>(null)
const deleteDialog = ref(false)
const changeDescription = computed(() => {
  const pending = pendingCurrency.value
  if (!pending) return ''
  const description = t('fx.changeConfirm', { from: pending.from, to: pending.to })
  if (!pending.rate) return description
  const rate = pending.rate
  const time = new Intl.DateTimeFormat(locale.value, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(rate.quoteTime))
  return `${description} ${t('fx.changeRate', { from: rate.base, to: rate.quote, rate: rate.rate, time })}${rate.stale ? ` ${t('fx.stalePair', { pair: fxKey(rate.base, rate.quote), time })}` : ''}`
})

const portfolioStore = usePortfolioStore()
const settingsStore = useSettingsStore()

const newName = ref<string>('')
const newCurrency = ref('EUR')
const currencyOptions = ISO_CURRENCIES.map((value) => ({ value, label: value }))
const busy = ref<boolean>(false)
const error = ref<string | null>(null)

const activeId = computed(() => portfolioStore.portfolio?.id ?? null)

/** Das letzte Depot lässt sich nicht löschen — ohne Depot gäbe es nichts. */
const canDelete = computed(() => portfolioStore.all.length > 1)

async function create(): Promise<void> {
  busy.value = true
  error.value = null
  try {
    const id = await portfolioStore.createPortfolio(newName.value, newCurrency.value)
    await settingsStore.setActivePortfolio(id)
    newName.value = ''
  } catch (cause) {
    error.value = messageOf(cause)
    consola.error('portfolio: Anlegen fehlgeschlagen', { reason: error.value })
  } finally {
    busy.value = false
  }
}

async function activate(id: string): Promise<void> {
  if (id === activeId.value) return
  busy.value = true
  error.value = null
  try {
    await portfolioStore.switchTo(id)
    await settingsStore.setActivePortfolio(id)
  } catch (cause) {
    error.value = messageOf(cause)
  } finally {
    busy.value = false
  }
}

async function rename(id: string, name: string): Promise<void> {
  try {
    await portfolioStore.renamePortfolio(id, name)
  } catch (cause) {
    error.value = messageOf(cause)
  }
}

async function changeCurrency(id: string, currency: string): Promise<void> {
  const entry = portfolioStore.all.find((entry) => entry.id === id)
  if (!entry || entry.baseCurrency === currency) return
  busy.value = true
  error.value = null
  try {
    let rate: FxRate | null = null
    if (entry.hasCurrencyAmounts) {
      if (!client) throw new Error(t('fx.changeUnavailable'))
      await fx.load(client, entry.baseCurrency, currency)
      rate = fx.rates.get(fxKey(entry.baseCurrency, currency)) ?? null
      if (!rate) throw new Error(t('fx.changeUnavailable'))
    }
    pendingCurrency.value = { id, from: entry.baseCurrency, to: currency, rate }
    currencyDialog.value = true
  } catch (cause) {
    error.value = messageOf(cause)
  } finally {
    busy.value = false
  }
}

async function confirmCurrency(): Promise<void> {
  const pending = pendingCurrency.value
  if (!pending) return
  busy.value = true
  try {
    await portfolioStore.setBaseCurrency(pending.id, pending.to, pending.rate)
  } catch (cause) {
    error.value = messageOf(cause)
  } finally {
    // Auch nach einem Fehler: Er steht unter der Liste, hinter dem Dialog wäre er verdeckt.
    currencyDialog.value = false
    busy.value = false
  }
}

function askDelete(entry: PortfolioSummary): void {
  pendingDelete.value = entry
  deleteDialog.value = true
}

async function remove(): Promise<void> {
  if (!pendingDelete.value) return
  busy.value = true
  error.value = null
  try {
    const nextActive = await portfolioStore.deletePortfolio(pendingDelete.value.id)
    // Die Einstellungen dürfen nicht auf ein gelöschtes Depot zeigen.
    if (nextActive) await settingsStore.setActivePortfolio(nextActive)
  } catch (cause) {
    error.value = messageOf(cause)
  } finally {
    deleteDialog.value = false
    busy.value = false
  }
}

function messageOf(cause: unknown): string {
  return cause instanceof Error ? cause.message : String(cause)
}
</script>

<template>
  <div class="depots">
    <UxConfirmDialog
      v-model:show="currencyDialog"
      :title="t('fx.changeTitle')"
      :text="changeDescription"
      :confirm-label="t('fx.changeAction')"
      :cancel-label="t('actions.cancel')"
      :busy="busy"
      @confirm="confirmCurrency"
    />
    <!-- Der Umfang gehört in die Rückfrage: „Depot löschen?“ allein sagt nicht, wie viel verloren geht. -->
    <UxConfirmDialog
      v-model:show="deleteDialog"
      :title="t('portfolios.deleteTitle', { name: pendingDelete?.name ?? '' })"
      :text="
        t('portfolios.deleteText', {
          positions: t('units.positions', pendingDelete?.positionCount ?? 0, {
            named: { count: integer(pendingDelete?.positionCount ?? 0) },
          }),
        })
      "
      :confirm-label="t('actions.delete')"
      :cancel-label="t('actions.cancel')"
      danger
      :busy="busy"
      @confirm="remove"
    />
    <p class="depots__intro">
      {{ t('portfolios.intro') }}
    </p>

    <div class="depots__list">
      <div v-for="entry in portfolioStore.all" :key="entry.id" class="depots__row">
        <!--
          Der Name ist direkt editierbar, ohne Umschaltknopf: Umbenennen ist
          eine häufige Bearbeitung des Depots.
        -->
        <NInput
          :value="entry.name"
          size="small"
          class="depots__name"
          :placeholder="t('portfolios.namePlaceholder')"
          @update:value="(name: string) => rename(entry.id, name)"
        />

        <NTag v-if="entry.id === activeId" type="primary" size="small" :bordered="false">
          {{ t('portfolios.active') }}
        </NTag>

        <div class="depots__currency" :title="t('fx.baseCurrency')">
          <NSelect
            :value="entry.baseCurrency"
            :options="currencyOptions"
            filterable
            size="small"
            :disabled="busy"
            :input-props="{ 'aria-label': t('fx.baseCurrency') }"
            @update:value="(currency: string) => changeCurrency(entry.id, currency)"
          />
        </div>

        <span class="depots__meta tabular-nums">
          {{
            t('units.positions', entry.positionCount, {
              named: { count: integer(entry.positionCount) },
            })
          }}
        </span>

        <span class="depots__meta depots__meta--wide">
          {{ t('portfolios.changed', { age: formatAge(entry.updatedAt) }) }}
        </span>

        <div class="depots__actions">
          <NButton
            v-if="entry.id !== activeId"
            size="tiny"
            secondary
            :disabled="busy"
            @click="activate(entry.id)"
          >
            {{ t('portfolios.switch') }}
          </NButton>

          <NButton
            size="tiny"
            quaternary
            type="error"
            :disabled="!canDelete || busy"
            :title="canDelete ? undefined : t('portfolios.lastRemains')"
            @click="askDelete(entry)"
          >
            {{ t('actions.delete') }}
          </NButton>
        </div>
      </div>
    </div>

    <div class="depots__add">
      <NInput
        v-model:value="newName"
        size="small"
        class="depots__name"
        :placeholder="t('portfolios.newPlaceholder')"
        @keydown.enter="create"
      />
      <NButton size="small" secondary :loading="busy" @click="create">
        {{ t('portfolios.create') }}
      </NButton>
      <div class="depots__currency">
        <NSelect
          v-model:value="newCurrency"
          :options="currencyOptions"
          filterable
          size="small"
          :input-props="{ 'aria-label': t('fx.baseCurrency') }"
        />
      </div>
    </div>

    <p class="depots__meta">{{ t('fx.changeHint') }}</p>

    <p v-if="error" class="depots__error">{{ error }}</p>
  </div>
</template>

<style scoped lang="scss">
.depots {
  @include stack(var(--space-4));

  &__intro {
    font-size: var(--font-sm);
    line-height: 1.625;
    color: token(--text-secondary);
  }

  &__list {
    display: flex;
    flex-direction: column;
    border-top: 1px solid token(--border-default);
    border-bottom: 1px solid token(--border-default);
  }

  &__row {
    @include row(var(--space-3));
    flex-wrap: wrap;
    padding: var(--space-2) 0;

    & + & {
      border-top: 1px solid token(--border-default);
    }
  }

  &__name {
    max-width: 18rem;
  }
  &__currency {
    width: 7rem;
    flex-shrink: 0;
  }

  &__meta {
    @include muted(var(--font-xs));
    flex-shrink: 0;

    &--wide {
      display: none;

      @include up(sm) {
        display: inline;
      }
    }
  }

  &__actions {
    @include row(var(--space-2));
    margin-left: auto;
  }

  &__row > &__meta {
    white-space: nowrap;
  }

  &__row > &__name {
    flex-basis: 100%;
    max-width: none;
    @include up(md) {
      flex-basis: auto;
      max-width: 18rem;
    }
  }

  &__add {
    @include row(var(--space-2));
    flex-wrap: wrap;
  }

  &__error {
    font-size: var(--font-sm);
    color: token(--status-out);
  }
}
</style>
