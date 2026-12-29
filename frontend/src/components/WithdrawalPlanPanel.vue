<script setup lang="ts">
/**
 * „Dieses Jahr“ auf der Entnahmeseite (T-188): der mögliche Betrag je
 * Strategie, darunter der Entnahmeplan Jahr für Jahr. Ist eine Strategie
 * bevorzugt, steht nur sie da; die andere lässt sich einblenden (T-193).
 *
 * Fehlende Depotwerte nennt die Karte beim Jahr; aus Kursen geschätzte bietet
 * sie an, statt still damit zu rechnen (T-200).
 *
 * Braucht weder Lebensdaten noch eine Renditebasis: Gerechnet wird mit den
 * tatsächlichen Depotwerten, nicht mit einer Simulation. Der Plan hat eigene
 * Werte; in „Simulation“ kommen sie nur über den Knopf darunter (T-208).
 */
import { computed, inject, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { NButton, NCard, NInputNumber } from 'naive-ui'
import { UxConfirmDialog } from '@mmit/ux-foundation'
import { STOCK_INFO_CLIENT, type StockInfoClient } from '@/api/stockinfo/client'
import KpiCard from '@/components/KpiCard.vue'
import StrategyInfoLink from '@/components/StrategyInfoLink.vue'
import WithdrawalValueNotice from '@/components/WithdrawalValueNotice.vue'
import WithdrawalPlanRules from '@/components/WithdrawalPlanRules.vue'
import { STRATEGIES, useStrategyNames } from '@/composables/useStrategyNames'
import { useWithdrawalPlan } from '@/composables/useWithdrawalPlan'
import { numberInput, percent, percentSigned } from '@/domain/formatters'
import type { PositionResult } from '@/domain/rebalancingRows'
import type { RebalancingResult } from '@/domain/rebalancing'
import { INFLATION_RANGE, numberRanges, type PlanYear } from '@/domain/withdrawalPlan'
import type { WithdrawalRules, WithdrawalSettings, WithdrawalStrategyKey } from '@/types/portfolio'

const props = defineProps<{
  withdrawal: WithdrawalSettings
  valuation: RebalancingResult | null
  /** Aktive Positionen, die im heutigen Depotwert fehlen. */
  missing: PositionResult[]
  /** Wird davon gerade noch etwas geladen? */
  missingLoading: boolean
  currency: string
  formatMoney: (value: number) => string
}>()

const emit = defineEmits<{ (event: 'change', changes: Partial<WithdrawalSettings>): void }>()

/** Unter dem Plan: die Prognose (T-222). Sie kennt Renditebasis und Simulation, der Plan nicht. */
defineSlots<{
  forecast?: (state: {
    years: PlanYear[]
    rules: WithdrawalRules
    strategies: WithdrawalStrategyKey[]
    foreign: boolean
  }) => unknown
}>()

const { t } = useI18n()

const incomplete = computed(() => props.missing.length > 0)

const {
  currentYear,
  total,
  plan,
  rules,
  years,
  current,
  previous,
  foreign,
  ownerName,
  start,
  estimates,
  searching,
  createPlan,
  setStartYear,
  adoptEstimate,
  removePlan,
  setRules,
  setYear,
} = useWithdrawalPlan(
  computed(() => props.withdrawal),
  (changes) => emit('change', changes),
  computed(() => props.valuation),
  incomplete,
  computed(() => props.currency),
  inject<StockInfoClient | null>(STOCK_INFO_CLIENT, null),
)

const removing = ref(false)

function confirmRemove(): void {
  removing.value = false
  removePlan()
}

const preferred = computed(() => props.withdrawal.preferredStrategy)
const { strategyName, markedName } = useStrategyNames(() => preferred.value)

const showsOther = ref(false)

/** Gezeigte Strategien, die bevorzugte zuerst; ohne Vorliebe beide. */
const strategies = computed<WithdrawalStrategyKey[]>(() => {
  const first = preferred.value
  if (!first) return STRATEGIES
  return showsOther.value ? [first, ...STRATEGIES.filter((key) => key !== first)] : [first]
})

const showsDynamic = computed(() => strategies.value.includes('dynamic'))

/** Der Vermerk „bevorzugt“ hilft erst neben der anderen Strategie. */
const columnName = (strategy: WithdrawalStrategyKey) =>
  strategies.value.length > 1 ? markedName(strategy) : strategyName(strategy)

const amountText = (amount: number | null) =>
  amount === null ? t('withdrawal.unknown') : props.formatMoney(amount)

/** Neueste Jahre zuerst; das laufende ist das, was man sucht. */
const rows = computed(() => [...years.value].reverse())

const perMonth = (amount: number) =>
  t('withdrawal.kpiFirstHint', { amount: props.formatMoney(amount / 12) })

/** Was den Betrag von Dynamic Spending bestimmt hat, mit dem Betrag ohne Grenze. */
const limitNote = computed(() => {
  const year = current.value
  if (!year || year.value === null || year.dynamic === null || !showsDynamic.value) return ''
  const target = props.formatMoney((year.value * rules.value.dynamicRatePercent) / 100)
  if (year.limit === 'value')
    return t('withdrawal.limitValue', { value: props.formatMoney(year.value) })
  if (year.limit === 'floor') return t('withdrawal.limitFloor', { target })
  if (year.limit === 'ceiling') return t('withdrawal.limitCeiling', { target })
  return t('withdrawal.limitNone', { rate: percent(rules.value.dynamicRatePercent) })
})

/** Kennzeichen in der Tabelle, was den Betrag bestimmt hat. */
const limitTags = {
  floor: 'withdrawal.tagFloor',
  ceiling: 'withdrawal.tagCeiling',
  value: 'withdrawal.tagValue',
} as const

/** Kennzeichen in der Tabelle, woher ein nicht eingetippter Depotwert stammt. */
const sourceTags = {
  recorded: 'withdrawal.tagRecorded',
  estimated: 'withdrawal.tagEstimated',
  created: 'withdrawal.tagCreated',
} as const

/** Heutiger Depotwert, als unvollständig gekennzeichnet, wenn Positionen fehlen. */
const todayText = computed(() => {
  const amount = props.formatMoney(total.value)
  return incomplete.value ? t('withdrawal.partialAmount', { amount }) : amount
})

const sourceNotes = {
  recorded: 'withdrawal.valueRecorded',
  estimated: 'withdrawal.valueEstimated',
  created: 'withdrawal.valueCreated',
} as const

/**
 * Nennt die Kachel „Depotwert“ den heutigen? Ohne Plan ist er es selbst, mit
 * Plan steht er bei der Herkunft; der eines anderen Depots sagt über den Plan
 * nichts.
 */
const showsToday = computed(() => !plan.value || (!!current.value?.source && !foreign.value))

/**
 * Veränderung zum Vorjahr und, wenn nicht eingetippt, die Herkunft: Er weicht
 * sonst ohne Erklärung vom Dashboard ab.
 */
const valueHint = computed(() => {
  const before = previous.value?.value
  const now = current.value?.value
  const parts: string[] = []
  if (before && now)
    parts.push(t('withdrawal.valueChange', { change: percentSigned((now / before - 1) * 100) }))
  if (current.value?.source && showsToday.value)
    parts.push(t(sourceNotes[current.value.source], { today: todayText.value }))
  return parts.join(' · ') || undefined
})

/** Hinweis, warum der Betrag dieses Jahres offen ist oder Januarwerte ausbleiben. */
const missingNote = computed(() => {
  if (foreign.value)
    return ownerName.value
      ? t('withdrawal.planOther', { name: ownerName.value })
      : t('withdrawal.planOrphan')
  const startOpen = start.value?.value === null
  const currentOpen = current.value?.value === null
  if (searching.value && (startOpen || currentOpen))
    return t('withdrawal.januaryLoading', {
      year: startOpen ? start.value!.year : currentYear,
    })
  if (startOpen) return t('withdrawal.startMissing', { year: start.value!.year })
  if (currentOpen)
    return t(showsDynamic.value ? 'withdrawal.januaryMissing' : 'withdrawal.januaryMissingFixed', {
      year: currentYear,
    })
  return ''
})

/** Jahre, deren Depotwert für die gezeigten Beträge fehlt; für die x%-Strategie nur das erste. */
const openYears = computed(() =>
  searching.value
    ? ''
    : numberRanges(
        years.value
          .filter((row, index) => row.value === null && (index === 0 || showsDynamic.value))
          .map((row) => row.year),
      ),
)

const offersEstimate = computed(() =>
  years.value.some((row) => row.value === null && estimates.value.has(row.year)),
)

/** Ohne Inflationsanpassung und ohne Dynamic Spending wirkt die Inflation nicht. */
const showsInflation = computed(() => showsDynamic.value || rules.value.inflationAdjusted)

/** Prozentangabe im Fließtext: Zahl und Zeichen brechen nicht auseinander. */
const inlinePercent = (value: number) => percent(value).replace(' ', '\u00a0')

/** Satz zu den Regeln der gezeigten Strategien. */
const rulesKey = computed(() => {
  const adjusted = rules.value.inflationAdjusted
  if (strategies.value.length > 1)
    return adjusted ? 'withdrawal.rulesAdjusted' : 'withdrawal.rulesFlat'
  if (strategies.value[0] === 'dynamic') return 'withdrawal.rulesDynamic'
  return adjusted ? 'withdrawal.rulesFixedAdjusted' : 'withdrawal.rulesFixedFlat'
})

/** Die Inflation, mit der gerechnet wurde: Annahme, eingetragene Raten oder beides. */
const inflationText = computed(() => {
  const assumed = inlinePercent(rules.value.inflationPercent)
  const steps = years.value.slice(1)
  const entered = steps.filter((row) => row.inflationPercent !== null).length
  if (entered === 0) return assumed
  return entered === steps.length
    ? t('withdrawal.inflationEntered')
    : t('withdrawal.inflationMixed', { assumed })
})

const rulesLine = computed(() =>
  t(rulesKey.value, {
    rate: inlinePercent(rules.value.ratePercent),
    dynamicRate: inlinePercent(rules.value.dynamicRatePercent),
    ceiling: inlinePercent(rules.value.ceilingPercent),
    floor: inlinePercent(rules.value.floorPercent),
    inflation: inflationText.value,
  }),
)

function changeStartYear(value: number | null): void {
  if (value !== null) setStartYear(value)
}
</script>

<template>
  <div :class="['plan', { 'plan--ruled': plan }]">
    <!-- Mit Plan zählen dessen Werte, nicht der heutige. -->
    <WithdrawalValueNotice
      v-if="!plan && incomplete && !missingLoading"
      :missing="missing"
      :amount="formatMoney(total)"
      :advice="t('withdrawal.partialAdvice')"
    />

    <NCard :bordered="false" class="settings__card plan__current">
      <template #header>
        <span class="settings__card-title">
          {{ t('withdrawal.currentHeading', { year: currentYear }) }}
        </span>
      </template>

      <p v-if="!plan && missingLoading" class="plan__note">{{ t('withdrawal.valueLoading') }}</p>
      <p v-else-if="!current || current.value === 0" class="plan__note">
        {{ t('withdrawal.needsValue') }}
      </p>
      <template v-else>
        <div class="plan__kpis">
          <KpiCard
            v-for="strategy in strategies"
            :key="strategy"
            :class="`plan__${strategy}`"
            :label="columnName(strategy)"
            :value="amountText(current[strategy])"
            :hint="current[strategy] === null ? undefined : perMonth(current[strategy])"
          />
          <KpiCard
            class="plan__value"
            :label="t('withdrawal.valueBefore')"
            :value="amountText(current.value)"
            :hint="valueHint"
            :explanation="showsToday ? t('withdrawal.roundedValue') : undefined"
          />
        </div>
        <p v-if="missingNote" class="plan__note plan__missing">{{ missingNote }}</p>
        <p v-if="limitNote" class="plan__note plan__limit">{{ limitNote }}</p>
        <p class="plan__note plan__rules">{{ rulesLine }}</p>
        <div class="plan__links">
          <StrategyInfoLink
            v-for="strategy in strategies"
            :key="strategy"
            :strategy="strategyName(strategy)"
            :url="withdrawal.infoLinks[strategy]"
          />
        </div>
        <div v-if="preferred" class="plan__other">
          <NButton
            size="small"
            secondary
            :aria-expanded="showsOther"
            @click="showsOther = !showsOther"
          >
            {{ showsOther ? t('withdrawal.hideOther') : t('withdrawal.showOther') }}
          </NButton>
        </div>
      </template>
    </NCard>

    <WithdrawalPlanRules
      v-if="plan"
      class="plan__own-rules"
      :rules="plan.rules"
      :strategies="strategies"
      :shows-inflation="showsInflation"
      @change="setRules"
      @copy="emit('change', $event)"
    />

    <NCard :bordered="false" class="settings__card plan__history">
      <template #header>
        <span class="settings__card-title">{{ t('withdrawal.planHeading') }}</span>
      </template>

      <template v-if="!plan">
        <p class="plan__note">{{ t('withdrawal.planMissing') }}</p>
        <p v-if="incomplete && !missingLoading" class="plan__note plan__partial">
          {{ t('withdrawal.planPartial') }}
        </p>
        <NButton
          type="primary"
          :disabled="missingLoading || (total <= 0 && !incomplete)"
          @click="createPlan"
        >
          {{ t(incomplete ? 'withdrawal.planCreateOpen' : 'withdrawal.planCreate') }}
        </NButton>
      </template>

      <template v-else>
        <div class="settings__pair">
          <label class="settings__field plan__start-year">
            <span class="settings__label">{{ t('withdrawal.startYear') }}</span>
            <NInputNumber
              :value="plan.startYear"
              :min="1950"
              :max="currentYear"
              :precision="0"
              :format="(value) => (value === null ? '' : String(value))"
              :update-value-on-input="false"
              @update:value="changeStartYear"
            />
          </label>
          <label class="settings__field plan__start-amount">
            <span class="settings__label">{{ t('withdrawal.startAmount') }}</span>
            <NInputNumber
              :value="start?.value ?? null"
              :min="1"
              :step="1000"
              v-bind="numberInput(0, { grouped: true })"
              :update-value-on-input="false"
              :placeholder="t('withdrawal.valueUnknown')"
              @update:value="setYear(plan.startYear, { value: $event })"
            >
              <template #suffix>{{ currency }}</template>
            </NInputNumber>
            <span class="settings__hint">{{
              t('withdrawal.startAmountHint', { year: plan.startYear })
            }}</span>
          </label>
        </div>

        <p v-if="openYears" class="plan__note plan__open-years">
          {{ t('withdrawal.valuesMissing', { years: openYears }) }}
          <template v-if="offersEstimate">{{ t('withdrawal.estimateNote') }}</template>
        </p>

        <table class="plan__table">
          <thead>
            <tr>
              <th scope="col">{{ t('withdrawal.year') }}</th>
              <th scope="col">{{ t('withdrawal.valueBefore') }}</th>
              <th v-if="showsInflation" scope="col">{{ t('withdrawal.inflationColumn') }}</th>
              <th v-for="strategy in strategies" :key="strategy" scope="col">
                {{ columnName(strategy) }}
              </th>
              <th scope="col">{{ t('withdrawal.withdrawn') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in rows" :key="row.year" class="plan__row">
              <th scope="row">{{ row.year }}</th>
              <td class="plan__cell-value" :data-label="t('withdrawal.valueBefore')">
                <div class="plan__input">
                  <span v-if="row.year === plan.startYear" class="tabular-nums">
                    {{ amountText(row.value) }}
                  </span>
                  <NInputNumber
                    v-else
                    size="small"
                    :value="row.value === null ? null : Math.round(row.value)"
                    :min="0"
                    v-bind="numberInput(0, { grouped: true })"
                    :show-button="false"
                    :update-value-on-input="false"
                    :placeholder="t('withdrawal.valueUnknown')"
                    :input-props="{
                      'aria-label': t('withdrawal.valueBeforeIn', { year: row.year }),
                    }"
                    @update:value="setYear(row.year, { value: $event })"
                  />
                  <span v-if="row.source" class="plan__limit-tag">
                    {{ t(sourceTags[row.source]) }}
                  </span>
                  <NButton
                    v-if="row.value === null && estimates.has(row.year)"
                    class="plan__estimate"
                    size="tiny"
                    secondary
                    :aria-label="
                      t('withdrawal.estimateAdoptIn', {
                        year: row.year,
                        amount: formatMoney(estimates.get(row.year)!),
                      })
                    "
                    @click="adoptEstimate(row.year)"
                  >
                    {{
                      t('withdrawal.estimateAdopt', {
                        amount: formatMoney(estimates.get(row.year)!),
                      })
                    }}
                  </NButton>
                </div>
              </td>
              <td
                v-if="showsInflation"
                class="plan__cell-inflation"
                :data-label="t('withdrawal.inflationColumn')"
              >
                <div v-if="row.year !== plan.startYear" class="plan__input plan__input--rate">
                  <NInputNumber
                    size="small"
                    :value="row.inflationPercent"
                    :min="INFLATION_RANGE.min"
                    :max="INFLATION_RANGE.max"
                    v-bind="numberInput(1)"
                    :show-button="false"
                    :update-value-on-input="false"
                    :placeholder="
                      t('withdrawal.inflationAssumed', {
                        rate: inlinePercent(rules.inflationPercent),
                      })
                    "
                    :input-props="{
                      'aria-label': t('withdrawal.inflationIn', {
                        from: row.year - 1,
                        to: row.year,
                      }),
                    }"
                    @update:value="setYear(row.year, { inflationPercent: $event })"
                  >
                    <template v-if="row.inflationPercent !== null" #suffix>%</template>
                  </NInputNumber>
                </div>
                <span v-else aria-hidden="true">–</span>
              </td>
              <td
                v-for="strategy in strategies"
                :key="strategy"
                :class="['tabular-nums', `plan__cell-${strategy}`]"
                :data-label="columnName(strategy)"
              >
                <span>
                  {{ amountText(row[strategy]) }}
                  <span v-if="strategy === 'dynamic' && row.limit" class="plan__limit-tag">
                    {{ t(limitTags[row.limit]) }}
                  </span>
                </span>
              </td>
              <td class="plan__cell-withdrawn" :data-label="t('withdrawal.withdrawn')">
                <div class="plan__input">
                  <NInputNumber
                    size="small"
                    :value="row.withdrawn"
                    :min="0"
                    v-bind="numberInput(0, { grouped: true })"
                    :show-button="false"
                    :update-value-on-input="false"
                    :placeholder="t('withdrawal.withdrawnPlaceholder')"
                    :input-props="{
                      'aria-label': t('withdrawal.withdrawnIn', { year: row.year }),
                    }"
                    @update:value="setYear(row.year, { withdrawn: $event })"
                  />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <p class="plan__note plan__hint">
          {{ t(showsDynamic ? 'withdrawal.withdrawnHint' : 'withdrawal.withdrawnHintFixed') }}
          {{ t('withdrawal.planHint') }}
        </p>
        <p v-if="showsInflation" class="plan__note plan__inflation-hint">
          {{ t('withdrawal.inflationHint') }}
        </p>
        <NButton size="small" secondary @click="removing = true">
          {{ t('withdrawal.planRemove') }}
        </NButton>
      </template>
    </NCard>

    <div v-if="plan" class="plan__forecast">
      <slot
        name="forecast"
        :years="years"
        :rules="rules"
        :strategies="strategies"
        :foreign="foreign"
      />
    </div>

    <UxConfirmDialog
      v-model:show="removing"
      :title="t('withdrawal.planRemoveTitle')"
      :text="t('withdrawal.planRemoveText')"
      :confirm-label="t('actions.delete')"
      :cancel-label="t('actions.cancel')"
      danger
      @confirm="confirmRemove"
    />
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/settings-form' as *;
@use '@/assets/year-table' as *;

@include settings-form;

.plan {
  @include stack(var(--space-4));

  // Rechts oben neben Betrag und Tabelle; schmaler stehen die Werte dazwischen.
  &--ruled {
    @include up(xl) {
      display: grid;
      grid-template-rows: auto auto 1fr;
      grid-template-columns: minmax(0, 1fr) 21rem;
      align-items: start;
    }
  }

  &__own-rules {
    @include up(xl) {
      grid-row: 1 / span 3;
      grid-column: 2;
    }
  }

  &__kpis {
    display: grid;
    grid-template-columns: 1fr;

    @include up(md) {
      grid-template-columns: none;
      grid-auto-columns: minmax(0, 1fr);
      grid-auto-flow: column;
    }
  }

  &__note {
    max-width: 48rem;
    margin: var(--space-3) 0;
    line-height: 1.5;

    @include muted(var(--font-sm));
  }

  &__links {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2) var(--space-4);
    margin-bottom: var(--space-3);

    &:empty {
      display: none;
    }
  }

  &__limit {
    color: token(--text-primary);
  }

  &__input {
    max-width: 10rem;

    &--rate {
      max-width: 9rem;
    }
  }

  &__estimate {
    margin-top: var(--space-1);
  }

  &__open-years {
    color: token(--text-primary);
  }

  &__table {
    @include year-table;

    margin-top: var(--space-4);
  }

  &__limit-tag {
    margin-left: var(--space-1);

    @include muted;
  }

  // Am Telefon wird jedes Jahr ein Block; sechs Spalten passen nicht nebeneinander.
  @media (max-width: 767px) {
    &__table thead {
      display: none;
    }

    &__row,
    &__row th {
      display: block;
    }

    &__row th {
      font-weight: 600;
    }

    &__table td {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
      border-bottom: 0;

      &::before {
        content: attr(data-label);

        @include muted(null);
      }
    }
  }
}
</style>
