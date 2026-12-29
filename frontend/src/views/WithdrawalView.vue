<script setup lang="ts">
/**
 * Seite „Entnahme“ (T-177): Wie lange trägt das Depot eine regelmäßige
 * Entnahme?
 *
 * Zwei Bereiche (T-188): „Dieses Jahr“ nennt den möglichen Betrag und führt
 * den Entnahmeplan, „Simulation“ simuliert. Dort stehen die Parameter in
 * einem nicht modalen Fenster rechts, damit jede Änderung sofort am Ergebnis
 * zu sehen ist. Gerechnet wird in den View-Models; hier wird nur angezeigt und
 * eingegeben.
 */
import { computed, inject, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { NAlert, NButton, NCard, NIcon, NInputNumber, NTab, NTabs } from 'naive-ui'
import SidePanel from '@/components/SidePanel.vue'
import SliderField from '@/components/SliderField.vue'
import WithdrawalBandChart, {
  type BandSeries,
  type BandTone,
} from '@/components/WithdrawalBandChart.vue'
import CollapsibleSection from '@/components/CollapsibleSection.vue'
import WithdrawalBasisField from '@/components/WithdrawalBasisField.vue'
import WithdrawalBasisNotes from '@/components/WithdrawalBasisNotes.vue'
import WithdrawalCourse from '@/components/WithdrawalCourse.vue'
import type { CourseSeries } from '@/components/WithdrawalCourseChart.vue'
import WithdrawalGoalField from '@/components/WithdrawalGoalField.vue'
import WithdrawalKpis from '@/components/WithdrawalKpis.vue'
import WithdrawalPlanPanel from '@/components/WithdrawalPlanPanel.vue'
import WithdrawalSpread from '@/components/WithdrawalSpread.vue'
import WithdrawalStrategyFields from '@/components/WithdrawalStrategyFields.vue'
import WithdrawalValueNotice from '@/components/WithdrawalValueNotice.vue'
import { STOCK_INFO_CLIENT, type StockInfoClient } from '@/api/stockinfo/client'
import { useAppNotification } from '@/composables/useAppNotification'
import { usePortfolioCurrency } from '@/composables/usePortfolioCurrency'
import { usePortfolioValuation } from '@/composables/usePortfolioValuation'
import { useStrategyNames } from '@/composables/useStrategyNames'
import { useWithdrawalSettings } from '@/composables/useWithdrawalSettings'
import { useWithdrawalSimulation } from '@/composables/useWithdrawalSimulation'
import { SOLID_HISTORY_YEARS } from '@/domain/montecarlo'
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

const { result: valuation, missing, missingLoading } = usePortfolioValuation()
const { baseCurrency, formatMoney } = usePortfolioCurrency()
const total = computed(() => valuation.value?.total ?? 0)

const { withdrawal, adjust } = useWithdrawalSettings()
const simulation = useWithdrawalSimulation(withdrawal, adjust, client, total, baseCurrency)
const { lifeIssue, basis, history, series, outcomes, startAge, endAge, spread, course, courses } =
  simulation

/** Beruht das Ergebnis auf dem Depotwert und fehlen darin Positionen? */
const partialBase = computed(() => !simulation.baseOverridden.value && missing.value.length > 0)

const baseAmountHint = computed(() => {
  if (!simulation.baseOverridden.value)
    return t(partialBase.value ? 'withdrawal.baseAmountPartial' : 'withdrawal.baseAmountSuggested')
  const amount = formatMoney(total.value)
  return t('withdrawal.baseAmountOverridden', {
    amount: missing.value.length > 0 ? t('withdrawal.partialAmount', { amount }) : amount,
  })
})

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
})

function setBaseAmount(value: number | null): void {
  adjust({ baseAmount: value })
}

function openLifeSettings(): void {
  void router.push({ path: '/settings', query: { tab: 'life' } })
}

/** Was im Ergebnisbereich statt der Diagramme steht — oder `null`. */
const resultNote = computed<string | null>(() => {
  if (lifeIssue.value) return t('withdrawal.needsLife')
  if (partialBase.value && missingLoading.value) return t('withdrawal.valueLoading')
  if (simulation.baseAmount.value <= 0) return t('withdrawal.needsBase')
  if (simulation.basisPending.value) return t('withdrawal.loading')
  if (!basis.value) return t('withdrawal.basisMissing')
  const { name } = basis.value
  if (!series.value || !simulation.historySettled.value) return t('withdrawal.loading')
  if (series.value.error && series.value.points.length === 0) {
    return t('withdrawal.historyFailed', { name, reason: series.value.error })
  }
  if (!history.value) return t('withdrawal.historyTooShort', { name })
  return null
})

// Zusätzlich als Toast: Aus einer kurzen Geschichte sehen die Bänder verlässlicher
// aus, als sie sind (T-189).
const { notify } = useAppNotification()
notify(
  computed(() => area.value === 'simulate' && simulation.shortage.value !== null),
  {
    title: () => t('withdrawal.shortageTitle'),
    type: 'warning',
    content: () =>
      simulation.shortage.value === 'tooShort'
        ? t('withdrawal.historyTooShort', { name: basis.value?.name ?? '' })
        : t('withdrawal.shortHistoryToast', {
            name: basis.value?.name ?? '',
            solid: SOLID_HISTORY_YEARS,
          }),
  },
)

const { strategyName, markedName } = useStrategyNames(() => withdrawal.value.preferredStrategy)

const valueSeries = computed<BandSeries[]>(() =>
  outcomes.value.map(({ strategy, outcome }) => ({
    key: strategy,
    label: strategyName(strategy),
    tone: STRATEGY_TONES[strategy],
    points: outcome.years.map((year) => ({ age: year.age, band: year.value })),
  })),
)

const preserveTarget = computed(() => {
  const points = simulation.preserveLine.value
  return points && { label: t('withdrawal.legendPreserve'), points }
})

const withdrawalSeries = computed<BandSeries[]>(() =>
  outcomes.value.map(({ strategy, outcome }) => ({
    key: strategy,
    label: strategyName(strategy),
    tone: STRATEGY_TONES[strategy],
    points: outcome.years.flatMap((year) =>
      year.withdrawal ? [{ age: year.age, band: year.withdrawal }] : [],
    ),
  })),
)

const courseSeries = computed<CourseSeries[]>(() =>
  courses.value.map(({ strategy, years }) => ({
    key: strategy,
    label: strategyName(strategy),
    tone: STRATEGY_TONES[strategy],
    years,
  })),
)
</script>

<template>
  <div :class="['withdrawal', { 'withdrawal--beside': area === 'simulate' && panelOpen }]">
    <NTabs v-model:value="area" type="line">
      <NTab name="current">{{ t('withdrawal.tabCurrent') }}</NTab>
      <NTab name="simulate">{{ t('withdrawal.tabSimulate') }}</NTab>
    </NTabs>

    <WithdrawalPlanPanel
      v-if="area === 'current'"
      :withdrawal="withdrawal"
      :valuation="valuation"
      :missing="missing"
      :missing-loading="missingLoading"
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
          aria-controls="withdrawal-parameters"
          @click="panelOpen = !panelOpen"
        >
          {{ panelOpen ? t('withdrawal.hideParameters') : t('withdrawal.showParameters') }}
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

      <WithdrawalValueNotice
        v-if="partialBase && !missingLoading"
        :missing="missing"
        :amount="formatMoney(total)"
        :advice="t('withdrawal.partialAdviceBase')"
      />

      <NCard v-if="resultNote" :bordered="false" class="settings__card withdrawal__result">
        <template #header>
          <span class="settings__card-title">{{ t('withdrawal.resultHeading') }}</span>
        </template>
        <p class="withdrawal__note">{{ resultNote }}</p>
      </NCard>

      <div v-else-if="outcomes.length > 0" class="withdrawal__result withdrawal__outcome">
        <NCard :bordered="false" class="settings__card">
          <CollapsibleSection name="withdrawal.result" :title="t('withdrawal.resultHeading')">
            <WithdrawalKpis
              v-for="{ strategy, outcome } in outcomes"
              :key="strategy"
              :class="`withdrawal__kpis--${strategy}`"
              :outcome="outcome"
              :flexible="strategy === 'dynamic'"
              :preserve-amount="preserveTarget?.points.at(-1)?.value ?? null"
              :format-money="formatMoney"
              :heading="outcomes.length > 1 ? markedName(strategy) : undefined"
            />
          </CollapsibleSection>
        </NCard>

        <!-- Außerhalb der Karten: Warnungen bleiben auch eingeklappt sichtbar (T-203). -->
        <WithdrawalBasisNotes
          v-if="basis && history"
          :basis="basis"
          :history="history"
          :dividend-percent="simulation.dividendPercent.value"
          :outdated-since="simulation.outdatedSince.value"
          :own-currency="withdrawal.convertBasis ? null : simulation.foreignCurrency.value"
          :conversion="simulation.conversion.value"
          :unconverted="simulation.unconverted.value"
          :base-currency="baseCurrency"
        />

        <NCard v-if="courseSeries.length > 0" :bordered="false" class="settings__card">
          <CollapsibleSection name="withdrawal.course" :title="t('withdrawal.courseHeading')">
            <WithdrawalCourse
              v-model:course="course"
              :series="courseSeries"
              :shift="simulation.courseShift.value"
              :rules="withdrawal"
              :currency="baseCurrency"
              :format-money="formatMoney"
              @redraw="simulation.redraw"
            />
          </CollapsibleSection>
        </NCard>

        <NCard v-if="spread && basis" :bordered="false" class="settings__card">
          <CollapsibleSection name="withdrawal.spread" :title="t('withdrawal.spreadHeading')">
            <WithdrawalSpread
              :spread="spread"
              :basis-name="basis.name"
              :converted-from="simulation.conversion.value?.currency ?? null"
              :base-currency="baseCurrency"
              :dividend-percent="simulation.dividendPercent.value"
            />
          </CollapsibleSection>
        </NCard>

        <NCard :bordered="false" class="settings__card">
          <CollapsibleSection name="withdrawal.value" :title="t('withdrawal.chartValue')">
            <WithdrawalBandChart
              class="withdrawal__chart withdrawal__chart--value"
              :title="t('withdrawal.chartValue')"
              :explanation="
                t(preserveTarget ? 'withdrawal.explainValuePreserve' : 'withdrawal.explainValue')
              "
              :series="valueSeries"
              :target="preserveTarget"
              :currency="baseCurrency"
            />
          </CollapsibleSection>
        </NCard>

        <NCard :bordered="false" class="settings__card">
          <CollapsibleSection name="withdrawal.withdrawal" :title="t('withdrawal.chartWithdrawal')">
            <WithdrawalBandChart
              class="withdrawal__chart withdrawal__chart--withdrawal"
              :title="t('withdrawal.chartWithdrawal')"
              :explanation="t('withdrawal.explainWithdrawal')"
              :series="withdrawalSeries"
              :currency="baseCurrency"
            />
          </CollapsibleSection>
        </NCard>

        <p class="withdrawal__caption">{{ t('withdrawal.caption') }}</p>
      </div>

      <SidePanel
        v-if="panelOpen"
        id="withdrawal-parameters"
        class="withdrawal__parameters"
        :title="t('withdrawal.parametersHeading')"
        @close="panelOpen = false"
      >
        <div class="withdrawal__fields">
          <CollapsibleSection
            name="withdrawal.inputs.base"
            :title="t('withdrawal.groupBase')"
            :level="3"
          >
            <WithdrawalGoalField :goal="withdrawal.goal" @change="adjust({ goal: $event })" />

            <div class="settings__field withdrawal__base">
              <div class="withdrawal__base-head">
                <span class="settings__label">{{ t('withdrawal.baseAmount') }}</span>
                <NButton
                  v-if="simulation.baseOverridden.value"
                  size="small"
                  quaternary
                  circle
                  :aria-label="t('withdrawal.useSuggestion')"
                  :title="t('withdrawal.useSuggestion')"
                  @click="setBaseAmount(null)"
                >
                  <template #icon>
                    <NIcon>
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M8 4 3 9l5 5" />
                        <path d="M3 9h12a5.5 5.5 0 0 1 0 11h-4" />
                      </svg>
                    </NIcon>
                  </template>
                </NButton>
              </div>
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
              <span class="settings__hint">{{ baseAmountHint }}</span>
            </div>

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
          </CollapsibleSection>

          <CollapsibleSection
            name="withdrawal.inputs.returns"
            :title="t('withdrawal.groupReturns')"
            :level="3"
          >
            <WithdrawalBasisField
              :options="simulation.basisOptions.value"
              :selected="simulation.selectedOption.value"
              :uses-index="simulation.usesIndex.value"
              :loading="instrumentsStore.loading"
              :error="instrumentsStore.error"
              :dividend-percent="simulation.dividendPercent.value"
              :suggested-dividend="simulation.suggestedDividend.value"
              :foreign-currency="simulation.foreignCurrency.value"
              :base-currency="baseCurrency"
              :converts="withdrawal.convertBasis"
              @choose="simulation.chooseBasis"
              @dividend="adjust({ dividendPercent: $event })"
              @convert="adjust({ convertBasis: $event })"
            />
          </CollapsibleSection>

          <WithdrawalStrategyFields :settings="withdrawal" @change="adjust" />
        </div>
      </SidePanel>
    </template>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/settings-form' as *;
@use '@/assets/side-panel' as *;

@include settings-form;

.withdrawal {
  @include content-frame;
  @include stack(var(--space-4));

  &--beside {
    @include side-panel-space;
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

  /* Feste Höhe des kleinen Knopfs: Das Feld springt nicht, wenn er erscheint. */
  &__base-head {
    @include row(var(--space-2));

    min-height: 1.75rem;
  }

  &__outcome {
    @include stack(var(--space-4));
  }

  &__fields {
    @include stack(var(--space-6));
  }

  &__end-age {
    @include stack(var(--space-3));
  }

  &__note,
  &__caption {
    margin: 0;

    @include muted(var(--font-sm));
  }

  &__caption {
    font-size: 0.6875rem;
  }
}
</style>
