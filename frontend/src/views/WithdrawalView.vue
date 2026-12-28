<script setup lang="ts">
/**
 * Seite „Entnahme“ (T-177): Wie lange trägt das Depot eine regelmäßige
 * Entnahme?
 *
 * Zwei Bereiche (T-188): „Dieses Jahr“ nennt den möglichen Betrag und führt
 * den Entnahmeplan, „Durchspielen“ simuliert. Dort stehen die Annahmen in
 * einem nicht modalen Fenster rechts, damit jede Änderung sofort am Ergebnis
 * zu sehen ist. Gerechnet wird in den View-Models; hier wird nur angezeigt und
 * eingegeben.
 */
import { computed, inject, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import {
  NAlert,
  NButton,
  NCard,
  NInputNumber,
  NRadio,
  NRadioGroup,
  NSelect,
  NSpace,
  NTab,
  NTabs,
  NText,
} from 'naive-ui'
import KpiCard from '@/components/KpiCard.vue'
import SidePanel from '@/components/SidePanel.vue'
import SliderField from '@/components/SliderField.vue'
import WithdrawalBandChart, {
  type BandSeries,
  type BandTone,
} from '@/components/WithdrawalBandChart.vue'
import WithdrawalCourseChart, { type CourseSeries } from '@/components/WithdrawalCourseChart.vue'
import WithdrawalKpis from '@/components/WithdrawalKpis.vue'
import WithdrawalPlanPanel from '@/components/WithdrawalPlanPanel.vue'
import WithdrawalStrategyFields from '@/components/WithdrawalStrategyFields.vue'
import { STOCK_INFO_CLIENT, type StockInfoClient } from '@/api/stockinfo/client'
import { usePortfolioCurrency } from '@/composables/usePortfolioCurrency'
import { usePortfolioValuation } from '@/composables/usePortfolioValuation'
import { useWithdrawalSettings } from '@/composables/useWithdrawalSettings'
import { RUNS, useWithdrawalSimulation } from '@/composables/useWithdrawalSimulation'
import { integer, percent, percentInt, percentSigned, shortDate } from '@/domain/formatters'
import { majorCurrency } from '@/domain/fx'
import { BLOCK_YEARS, SOLID_HISTORY_YEARS } from '@/domain/montecarlo'
import { useInstrumentsStore } from '@/stores/instruments'
import { usePortfolioStore } from '@/stores/portfolio'
import { useQuotesStore } from '@/stores/quotes'
import { useSettingsStore } from '@/stores/settings'
import type { WithdrawalStrategyKey } from '@/types/portfolio'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const client = inject<StockInfoClient | null>(STOCK_INFO_CLIENT, null)

const portfolioStore = usePortfolioStore()
const settingsStore = useSettingsStore()
const quotesStore = useQuotesStore()
const instrumentsStore = useInstrumentsStore()

const { result: valuation } = usePortfolioValuation()
const { baseCurrency, formatMoney } = usePortfolioCurrency()
const total = computed(() => valuation.value?.total ?? 0)

const { withdrawal, adjust } = useWithdrawalSettings()
const simulation = useWithdrawalSimulation(withdrawal, adjust, client, total, baseCurrency)
const { lifeIssue, history, series, outcomes, startAge, endAge, spread, course, courses } =
  simulation

/** Bereich der Seite, aus der Adresse; Vorgabe ist die Antwort für dieses Jahr. */
type PageArea = 'current' | 'simulate'
const area = computed<PageArea>({
  get: () => (route.query.view === 'simulate' ? 'simulate' : 'current'),
  set: (view) => void router.replace({ path: '/withdrawal', query: { view } }),
})

/** Offen, sobald neben dem Fenster Platz fürs Ergebnis bleibt (Breite `md`). */
const panelOpen = ref(window.matchMedia('(min-width: 768px)').matches)

const lifeExpectancy = computed(() => settingsStore.settings.life.lifeExpectancy)
const endAgeHint = computed(() =>
  t(
    'withdrawal.endAgeHint',
    { count: simulation.horizon.value, expectancy: lifeExpectancy.value ?? '–' },
    simulation.horizon.value,
  ),
)

/** Obergrenze des durchgespielten Alters; älter wird eine Lebenserwartung kaum gewählt. */
const MAX_END_AGE = 110

/** Der Ton gehört zur Strategie, nicht zur Reihenfolge — einzeln wie im Vergleich. */
const STRATEGY_TONES: Record<WithdrawalStrategyKey, BandTone> = {
  fixed: 'primary',
  dynamic: 'secondary',
}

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

function setBaseAmount(value: number | null): void {
  adjust({ baseAmount: value })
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

function strategyLabel(strategy: WithdrawalStrategyKey): string {
  return strategy === 'fixed' ? t('withdrawal.strategyFixed') : t('withdrawal.strategyDynamic')
}

const valueSeries = computed<BandSeries[]>(() =>
  outcomes.value.map(({ strategy, outcome }) => ({
    key: strategy,
    label: strategyLabel(strategy),
    tone: STRATEGY_TONES[strategy],
    points: outcome.years.map((year) => ({ age: year.age, band: year.value })),
  })),
)

const withdrawalSeries = computed<BandSeries[]>(() =>
  outcomes.value.map(({ strategy, outcome }) => ({
    key: strategy,
    label: strategyLabel(strategy),
    tone: STRATEGY_TONES[strategy],
    points: outcome.years.flatMap((year) =>
      year.withdrawal ? [{ age: year.age, band: year.withdrawal }] : [],
    ),
  })),
)

const courseSeries = computed<CourseSeries[]>(() =>
  courses.value.map(({ strategy, years }) => ({
    key: strategy,
    label: strategyLabel(strategy),
    tone: STRATEGY_TONES[strategy],
    years,
  })),
)

/** Was der gezeigte Verlauf für jede Strategie bedeutet, als Satz. */
const courseNotes = computed(() =>
  courses.value.map(({ strategy, years }) => {
    const amounts = years.map((year) => year.withdrawal)
    return t('withdrawal.courseNote', {
      strategy: strategyLabel(strategy),
      low: formatMoney(Math.min(...amounts)),
      high: formatMoney(Math.max(...amounts)),
    })
  }),
)
</script>

<template>
  <div :class="['withdrawal', { 'withdrawal--beside': area === 'simulate' && panelOpen }]">
    <h1 class="withdrawal__title">{{ t('withdrawal.title') }}</h1>

    <NTabs v-model:value="area" type="line">
      <NTab name="current">{{ t('withdrawal.tabCurrent') }}</NTab>
      <NTab name="simulate">{{ t('withdrawal.tabSimulate') }}</NTab>
    </NTabs>

    <WithdrawalPlanPanel
      v-if="area === 'current'"
      :withdrawal="withdrawal"
      :total="total"
      :currency="baseCurrency"
      :format-money="formatMoney"
      @change="adjust"
    />

    <template v-else>
      <p class="withdrawal__intro">{{ t('withdrawal.intro') }}</p>
      <div class="withdrawal__toggle">
        <NButton
          secondary
          :aria-expanded="panelOpen"
          aria-controls="withdrawal-assumptions"
          @click="panelOpen = !panelOpen"
        >
          {{ panelOpen ? t('withdrawal.hideAssumptions') : t('withdrawal.showAssumptions') }}
        </NButton>
      </div>

      <NAlert v-if="lifeIssue" type="warning" :bordered="false">
        <template v-if="lifeIssue.kind === 'missing'">
          {{ t('withdrawal.lifeMissing') }}
          <ul class="withdrawal__missing">
            <li v-if="lifeIssue.birthDate">{{ t('withdrawal.missingBirthDate') }}</li>
            <li v-if="lifeIssue.lifeExpectancy">{{ t('withdrawal.missingLifeExpectancy') }}</li>
          </ul>
        </template>
        <template v-else>
          {{
            t('withdrawal.lifeReached', { age: lifeIssue.age, expectancy: lifeIssue.expectancy })
          }}
        </template>
        <div class="withdrawal__life-action">
          <NButton size="small" secondary @click="openLifeSettings">
            {{ t('withdrawal.openSettings') }}
          </NButton>
        </div>
      </NAlert>

      <NCard :bordered="false" class="settings__card withdrawal__result">
        <template #header>
          <span class="settings__card-title">{{ t('withdrawal.resultHeading') }}</span>
        </template>

        <p v-if="resultNote" class="withdrawal__note">{{ resultNote }}</p>

        <div v-else-if="outcomes.length > 0" class="withdrawal__outcome">
          <WithdrawalKpis
            v-for="{ strategy, outcome } in outcomes"
            :key="strategy"
            :class="`withdrawal__kpis--${strategy}`"
            :outcome="outcome"
            :format-money="formatMoney"
            :heading="outcomes.length > 1 ? strategyLabel(strategy) : undefined"
          />

          <p class="withdrawal__basis-line">{{ basisLine }}</p>
          <NAlert
            v-if="history && history.missingMonths > 0"
            class="withdrawal__gaps"
            type="info"
            :bordered="false"
          >
            {{
              t('withdrawal.historyGaps', { count: history.missingMonths }, history.missingMonths)
            }}
          </NAlert>
          <NAlert v-if="history && !history.solid" type="warning" :bordered="false">
            {{ t('withdrawal.shortHistory', { solid: SOLID_HISTORY_YEARS }) }}
          </NAlert>
          <NAlert v-if="currencyNote" type="info" :bordered="false">{{ currencyNote }}</NAlert>

          <section v-if="courseSeries.length > 0" class="withdrawal__course">
            <h2 class="settings__card-title withdrawal__heading">
              {{ t('withdrawal.courseHeading') }}
            </h2>
            <p class="withdrawal__note">{{ t('withdrawal.courseIntro') }}</p>
            <NRadioGroup v-model:value="course" :aria-label="t('withdrawal.courseHeading')">
              <NSpace>
                <NRadio value="poor">{{ t('withdrawal.coursePoor') }}</NRadio>
                <NRadio value="middle">{{ t('withdrawal.courseMiddle') }}</NRadio>
                <NRadio value="good">{{ t('withdrawal.courseGood') }}</NRadio>
              </NSpace>
            </NRadioGroup>
            <WithdrawalCourseChart
              :title="t('withdrawal.courseChart')"
              :series="courseSeries"
              :currency="baseCurrency"
            />
            <ul class="withdrawal__course-notes">
              <li v-for="note in courseNotes" :key="note">{{ note }}</li>
            </ul>
          </section>

          <section v-if="spread" class="withdrawal__spread">
            <h2 class="settings__card-title withdrawal__heading">
              {{ t('withdrawal.spreadHeading') }}
            </h2>
            <div class="withdrawal__spread-grid">
              <KpiCard
                plain
                :label="t('withdrawal.deviation')"
                :value="percent(spread.deviation * 100)"
                :hint="t('withdrawal.deviationHint')"
              />
              <KpiCard
                plain
                :label="t('withdrawal.worstYear')"
                :value="percentSigned(spread.worst * 100)"
              />
              <KpiCard
                plain
                :label="t('withdrawal.bestYear')"
                :value="percentSigned(spread.best * 100)"
              />
              <KpiCard
                plain
                :label="t('withdrawal.lossShare')"
                :value="percentInt(spread.lossShare * 100)"
                :hint="t('withdrawal.lossShareHint')"
              />
            </div>
          </section>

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

      <SidePanel
        v-if="panelOpen"
        id="withdrawal-assumptions"
        class="withdrawal__assumptions"
        :title="t('withdrawal.assumptionsHeading')"
        @close="panelOpen = false"
      >
        <div class="withdrawal__fields">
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
              <NButton
                v-if="simulation.baseOverridden.value"
                secondary
                @click="setBaseAmount(null)"
              >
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

          <div
            v-if="!lifeIssue && startAge !== null && endAge !== null"
            class="withdrawal__end-age"
          >
            <SliderField
              :label="t('withdrawal.endAge')"
              :hint="endAgeHint"
              :value="endAge"
              :min="startAge + 1"
              :max="Math.max(MAX_END_AGE, endAge)"
              :step="1"
              @update="adjust({ endAge: $event })"
            />
            <NButton
              v-if="withdrawal.endAge !== null && lifeExpectancy !== null"
              size="small"
              secondary
              @click="adjust({ endAge: null })"
            >
              {{ t('withdrawal.useLifeExpectancy') }}
            </NButton>
          </div>

          <WithdrawalStrategyFields :settings="withdrawal" @change="adjust" />
        </div>
      </SidePanel>
    </template>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/kpi-grid' as *;
@use '@/assets/settings-form' as *;
@use '@/assets/side-panel' as *;

@include settings-form;

.withdrawal {
  @include content-frame(var(--space-8));
  @include stack(var(--space-4));

  &--beside {
    @include side-panel-space;
  }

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

  &__outcome {
    @include stack(var(--space-4));
  }

  &__fields {
    @include stack(var(--space-6));
  }

  &__end-age,
  &__course,
  &__spread {
    @include stack(var(--space-3));
  }

  &__end-age {
    align-items: stretch;
  }

  &__heading {
    margin: 0;
    font-family: inherit;
  }

  &__course-notes {
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: var(--font-sm);
    line-height: 1.5;
  }

  &__spread {
    container-type: inline-size;
  }

  &__spread-grid {
    @include kpi-grid-contained;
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
