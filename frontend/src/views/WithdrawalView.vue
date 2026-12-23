<script setup lang="ts">
/**
 * Seite „Entnahme“ (T-177): Wie lange trägt das Depot eine regelmäßige
 * Entnahme?
 *
 * Oben die Annahmen (Basisbetrag, Renditebasis, Quote, Inflation), darunter
 * das Ergebnis der Simulation: Kennzahlen, Datenbasis und zwei Banddiagramme.
 * Gerechnet wird im View-Model `useWithdrawalSimulation`; hier wird nur
 * angezeigt und eingegeben.
 */
import { computed, inject, onMounted, useId, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { NAlert, NButton, NCard, NInputNumber, NSelect, NSwitch, NText } from 'naive-ui'
import KpiCard from '@/components/KpiCard.vue'
import WithdrawalBandChart, { type BandSeries } from '@/components/WithdrawalBandChart.vue'
import { STOCK_INFO_CLIENT, type StockInfoClient } from '@/api/stockinfo/client'
import { usePortfolioCurrency } from '@/composables/usePortfolioCurrency'
import { usePortfolioValuation } from '@/composables/usePortfolioValuation'
import { RUNS, useWithdrawalSimulation } from '@/composables/useWithdrawalSimulation'
import { integer, percentInt, shortDate } from '@/domain/formatters'
import { majorCurrency } from '@/domain/fx'
import { BLOCK_YEARS, SOLID_HISTORY_YEARS } from '@/domain/montecarlo'
import { useInstrumentsStore } from '@/stores/instruments'
import { usePortfolioStore } from '@/stores/portfolio'
import { useQuotesStore } from '@/stores/quotes'
import { useSettingsStore } from '@/stores/settings'
import type { WithdrawalSettings } from '@/types/portfolio'

const { t } = useI18n()
const router = useRouter()
const client = inject<StockInfoClient | null>(STOCK_INFO_CLIENT, null)

const portfolioStore = usePortfolioStore()
const settingsStore = useSettingsStore()
const quotesStore = useQuotesStore()
const instrumentsStore = useInstrumentsStore()

const { result: valuation } = usePortfolioValuation()
const { baseCurrency, formatMoney } = usePortfolioCurrency()
const total = computed(() => valuation.value?.total ?? 0)

const simulation = useWithdrawalSimulation(client, total, baseCurrency)
const { withdrawal, lifeIssue, history, series, outcome } = simulation

// NSwitch ist ein div mit role="switch"; der Text benennt ihn über die Kennung (T-167).
const inflationLabelId = useId()

onMounted(async () => {
  if (!portfolioStore.loaded) await portfolioStore.load()
  if (!settingsStore.loaded) await settingsStore.load(portfolioStore.portfolio?.id ?? '')
  await quotesStore.hydrate()
  if (client && !instrumentsStore.loaded) await instrumentsStore.load(client)
  await simulation.loadHistory()
})

// Eine fremde Änderung der Basis (zweites Fenster) lädt deren Geschichte nach.
watch(
  () => withdrawal.value.basis?.symbol,
  () => void simulation.loadHistory(),
)

async function update(changes: Partial<WithdrawalSettings>): Promise<void> {
  await settingsStore.setWithdrawal(changes)
}

async function setBaseAmount(value: number | null): Promise<void> {
  await update({ baseAmount: value })
}

async function setRate(value: number | null): Promise<void> {
  if (value !== null) await update({ ratePercent: value })
}

async function setInflation(value: number | null): Promise<void> {
  if (value !== null) await update({ inflationPercent: value })
}

async function toggleInflation(): Promise<void> {
  await update({ inflationAdjusted: !withdrawal.value.inflationAdjusted })
}

function openLifeSettings(): void {
  void router.push({ path: '/settings', query: { tab: 'life' } })
}

/** Im Depot zuerst, dann der übrige Katalog — als Gruppen der Auswahlliste. */
const basisGroups = computed(() => {
  const held = simulation.basisOptions.value.filter((option) => option.held)
  const other = simulation.basisOptions.value.filter((option) => !option.held)
  const group = (key: string, label: string, options: typeof held) => ({
    type: 'group' as const,
    key,
    label,
    children: options.map((option) => ({ label: option.label, value: option.value })),
  })
  return [
    ...(held.length ? [group('held', t('withdrawal.basisHeld'), held)] : []),
    ...(other.length ? [group('other', t('withdrawal.basisOther'), other)] : []),
  ]
})

/** Was im Ergebnisbereich statt der Diagramme steht — oder `null`. */
const resultNote = computed<string | null>(() => {
  if (lifeIssue.value) return t('withdrawal.needsLife')
  if (simulation.baseAmount.value <= 0) return t('withdrawal.needsBase')
  const basis = withdrawal.value.basis
  if (!basis) return t('withdrawal.basisMissing')
  if (!series.value || series.value.loading) return t('withdrawal.loading')
  if (series.value.error && series.value.points.length === 0) {
    return t('withdrawal.historyFailed', { name: basis.name, reason: series.value.error })
  }
  if (!history.value) return t('withdrawal.historyTooShort', { name: basis.name })
  return null
})

const basisLine = computed(() => {
  const basis = withdrawal.value.basis
  if (!basis || !history.value) return ''
  return t('withdrawal.basisLine', {
    name: basis.name,
    from: shortDate(history.value.from),
    to: shortDate(history.value.to),
    years: integer(history.value.years),
    runs: integer(RUNS),
  })
})

const currencyNote = computed(() => {
  const basis = withdrawal.value.basis
  if (!basis || !simulation.currencyMismatch.value) return null
  return t('withdrawal.currencyNote', {
    name: basis.name,
    currency: majorCurrency(basis.currency),
    base: baseCurrency.value,
  })
})

const endYear = computed(() => outcome.value?.years[outcome.value.years.length - 1] ?? null)

const successTone = computed(() => {
  const rate = outcome.value?.successRate ?? 0
  if (rate >= 0.9) return 'positive'
  return rate >= 0.75 ? 'warning' : 'danger'
})

const valueSeries = computed<BandSeries[]>(() =>
  outcome.value
    ? [
        {
          key: 'fixed',
          label: t('withdrawal.strategyHeading'),
          points: outcome.value.years.map((year) => ({ age: year.age, band: year.value })),
        },
      ]
    : [],
)

const withdrawalSeries = computed<BandSeries[]>(() =>
  outcome.value
    ? [
        {
          key: 'fixed',
          label: t('withdrawal.strategyHeading'),
          points: outcome.value.years
            .filter((year) => year.withdrawal !== null)
            .map((year) => ({ age: year.age, band: year.withdrawal! })),
        },
      ]
    : [],
)
</script>

<template>
  <div class="withdrawal">
    <h1 class="withdrawal__title">{{ t('withdrawal.title') }}</h1>
    <p class="withdrawal__intro">{{ t('withdrawal.intro') }}</p>

    <NAlert v-if="lifeIssue" type="warning" :bordered="false">
      <template v-if="lifeIssue.kind === 'missing'">
        {{ t('withdrawal.lifeMissing') }}
        <ul class="withdrawal__missing">
          <li v-if="lifeIssue.birthDate">{{ t('withdrawal.missingBirthDate') }}</li>
          <li v-if="lifeIssue.lifeExpectancy">{{ t('withdrawal.missingLifeExpectancy') }}</li>
        </ul>
      </template>
      <template v-else>
        {{ t('withdrawal.lifeReached', { age: lifeIssue.age, expectancy: lifeIssue.expectancy }) }}
      </template>
      <div class="withdrawal__life-action">
        <NButton size="small" secondary @click="openLifeSettings">
          {{ t('withdrawal.openSettings') }}
        </NButton>
      </div>
    </NAlert>

    <NCard :bordered="false" class="settings__card withdrawal__assumptions">
      <template #header>
        <span class="settings__card-title">{{ t('withdrawal.assumptionsHeading') }}</span>
      </template>

      <div class="settings__pair">
        <div class="settings__field withdrawal__base">
          <span class="settings__label">{{ t('withdrawal.baseAmount') }}</span>
          <!-- Umbrechend: Auf dem Telefon bliebe neben dem Knopf kaum Platz für den Betrag. -->
          <div class="withdrawal__base-row">
            <div class="withdrawal__base-input">
              <NInputNumber
                :value="simulation.baseAmount.value"
                :min="0"
                :step="1000"
                :precision="0"
                :aria-label="t('withdrawal.baseAmount')"
                @update:value="setBaseAmount"
              >
                <template #suffix>{{ baseCurrency }}</template>
              </NInputNumber>
            </div>
            <NButton v-if="simulation.baseOverridden.value" secondary @click="setBaseAmount(null)">
              {{ t('withdrawal.useSuggestion') }}
            </NButton>
          </div>
          <span class="settings__hint">
            {{
              simulation.baseOverridden.value
                ? t('withdrawal.baseAmountOverridden', { amount: formatMoney(total) })
                : t('withdrawal.baseAmountSuggested')
            }}
          </span>
        </div>

        <label class="settings__field withdrawal__basis">
          <span class="settings__label">{{ t('withdrawal.basis') }}</span>
          <NSelect
            filterable
            clearable
            :value="simulation.selectedOption.value?.value ?? null"
            :options="basisGroups"
            :placeholder="t('withdrawal.basisPlaceholder')"
            :loading="instrumentsStore.loading"
            @update:value="simulation.chooseBasis"
          />
          <NText v-if="instrumentsStore.error" type="error">
            {{ t('withdrawal.catalogueFailed', { reason: instrumentsStore.error }) }}
          </NText>
          <span class="settings__hint">{{ t('withdrawal.basisHint') }}</span>
        </label>
      </div>

      <div class="settings__below">
        <span class="settings__card-title">{{ t('withdrawal.strategyHeading') }}</span>
        <div class="settings__pair withdrawal__strategy">
          <label class="settings__field withdrawal__rate">
            <span class="settings__label">{{ t('withdrawal.rate') }}</span>
            <NInputNumber
              :value="withdrawal.ratePercent"
              :min="0.1"
              :max="100"
              :step="0.1"
              :precision="1"
              @update:value="setRate"
            />
            <span class="settings__hint">{{ t('withdrawal.rateHint') }}</span>
          </label>

          <div class="settings__field">
            <!-- Schalter vor der Bezeichnung; ein Klick auf sie schaltet ebenfalls (T-167). -->
            <div class="withdrawal__switch">
              <NSwitch
                :value="withdrawal.inflationAdjusted"
                :aria-labelledby="inflationLabelId"
                @update:value="toggleInflation"
              />
              <span
                :id="inflationLabelId"
                class="withdrawal__switch-label"
                @click="toggleInflation"
              >
                {{ t('withdrawal.inflationAdjusted') }}
              </span>
            </div>
            <span class="settings__hint">
              {{
                withdrawal.inflationAdjusted
                  ? t('withdrawal.inflationAdjustedOn')
                  : t('withdrawal.inflationAdjustedOff')
              }}
            </span>
            <label class="settings__field withdrawal__inflation">
              <span class="settings__label">{{ t('withdrawal.inflation') }}</span>
              <NInputNumber
                :value="withdrawal.inflationPercent"
                :min="-10"
                :max="50"
                :step="0.1"
                :precision="1"
                @update:value="setInflation"
              />
            </label>
          </div>
        </div>
      </div>
    </NCard>

    <NCard :bordered="false" class="settings__card withdrawal__result">
      <template #header>
        <span class="settings__card-title">{{ t('withdrawal.resultHeading') }}</span>
      </template>

      <p v-if="resultNote" class="withdrawal__note">{{ resultNote }}</p>

      <div v-else-if="outcome && endYear" class="withdrawal__outcome">
        <section class="withdrawal__kpis">
          <KpiCard
            :label="t('withdrawal.kpiSuccess', { age: endYear.age })"
            :value="percentInt(outcome.successRate * 100)"
            :hint="
              t('withdrawal.kpiSuccessHint', {
                count: integer(Math.round(outcome.successRate * RUNS)),
                runs: integer(RUNS),
              })
            "
            :tone="successTone"
          />
          <KpiCard
            :label="t('withdrawal.kpiFirst')"
            :value="formatMoney(outcome.firstWithdrawal)"
            :hint="
              t('withdrawal.kpiFirstHint', { amount: formatMoney(outcome.firstWithdrawal / 12) })
            "
          />
          <KpiCard
            :label="t('withdrawal.kpiEnd', { age: endYear.age })"
            :value="formatMoney(endYear.value.p50)"
            :hint="
              endYear.value.p10 > 0
                ? t('withdrawal.kpiEndHint', { amount: formatMoney(endYear.value.p10) })
                : t('withdrawal.kpiEndHintDepleted')
            "
          />
        </section>

        <p class="withdrawal__basis-line">{{ basisLine }}</p>
        <NAlert
          v-if="history && history.missingMonths > 0"
          class="withdrawal__gaps"
          type="info"
          :bordered="false"
        >
          {{ t('withdrawal.historyGaps', { count: history.missingMonths }, history.missingMonths) }}
        </NAlert>
        <NAlert v-if="history && !history.solid" type="warning" :bordered="false">
          {{ t('withdrawal.shortHistory', { solid: SOLID_HISTORY_YEARS }) }}
        </NAlert>
        <NAlert v-if="currencyNote" type="info" :bordered="false">{{ currencyNote }}</NAlert>

        <WithdrawalBandChart
          class="withdrawal__chart withdrawal__chart--value"
          :title="t('withdrawal.chartValue')"
          :series="valueSeries"
          :currency="baseCurrency"
        />
        <WithdrawalBandChart
          class="withdrawal__chart withdrawal__chart--withdrawal"
          :title="t('withdrawal.chartWithdrawal')"
          :series="withdrawalSeries"
          :currency="baseCurrency"
        />

        <p class="withdrawal__caption">{{ t('withdrawal.caption') }}</p>
        <p class="withdrawal__caption">{{ t('withdrawal.method', { block: BLOCK_YEARS }) }}</p>
      </div>
    </NCard>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/settings-form' as *;
@use '@/assets/kpi-grid' as *;

@include settings-form;

.withdrawal {
  @include content-frame(var(--space-8));
  @include stack(var(--space-4));

  &__title {
    margin: 0;
    font-family: var(--font-display);
    font-size: 1.5rem;
  }

  &__intro {
    max-width: 42rem;
    margin: 0;
    line-height: 1.625;

    @include muted(var(--font-sm));
  }

  &__missing {
    margin: var(--space-1) 0 0;
    padding-left: var(--space-6);
  }

  &__life-action {
    margin-top: var(--space-2);
  }

  &__base-row {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  &__base-input {
    flex: 1 1 12rem;
  }

  &__switch {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  &__switch-label {
    cursor: pointer;
  }

  &__inflation {
    margin-top: var(--space-3);
  }

  &__strategy {
    margin-top: var(--space-3);
  }

  &__outcome {
    @include stack(var(--space-4));
  }

  &__kpis {
    @include kpi-grid;
  }

  &__note,
  &__basis-line,
  &__caption {
    margin: 0;

    @include muted(var(--font-sm));
  }

  &__caption {
    font-size: 0.6875rem;
  }
}
</style>
