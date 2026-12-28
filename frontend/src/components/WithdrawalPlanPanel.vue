<script setup lang="ts">
/**
 * „Dieses Jahr“ auf der Entnahmeseite (T-188): der mögliche Betrag je
 * Strategie, darunter der Entnahmeplan Jahr für Jahr. Ist eine Strategie
 * bevorzugt, steht nur sie da; die andere lässt sich einblenden (T-193).
 *
 * Braucht weder Lebensdaten noch eine Renditebasis: Gerechnet wird mit den
 * tatsächlichen Depotwerten, nicht mit einer Simulation.
 */
import { computed, inject, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { NAlert, NButton, NCard, NInputNumber } from 'naive-ui'
import { UxConfirmDialog } from '@mmit/ux-foundation'
import { STOCK_INFO_CLIENT, type StockInfoClient } from '@/api/stockinfo/client'
import KpiCard from '@/components/KpiCard.vue'
import StrategyInfoLink from '@/components/StrategyInfoLink.vue'
import { STRATEGIES, useStrategyNames } from '@/composables/useStrategyNames'
import { useWithdrawalPlan } from '@/composables/useWithdrawalPlan'
import { percent, percentSigned } from '@/domain/formatters'
import type { RebalancingResult } from '@/domain/rebalancing'
import type { WithdrawalSettings, WithdrawalStrategyKey } from '@/types/portfolio'

const props = defineProps<{
  withdrawal: WithdrawalSettings
  valuation: RebalancingResult | null
  currency: string
  formatMoney: (value: number) => string
}>()

const emit = defineEmits<{ (event: 'change', changes: Partial<WithdrawalSettings>): void }>()

const { t } = useI18n()

const {
  currentYear,
  total,
  plan,
  rules,
  years,
  current,
  previous,
  rulesDiffer,
  foreign,
  ownerName,
  openReason,
  createPlan,
  changePlan,
  adoptRules,
  removePlan,
  setYear,
} = useWithdrawalPlan(
  computed(() => props.withdrawal),
  (changes) => emit('change', changes),
  computed(() => props.valuation),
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
  if (!year || year.value === null || !showsDynamic.value) return ''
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

/** Kennzeichen in der Tabelle, woher ein festgehaltener Januarwert stammt. */
const januaryTags = {
  recorded: 'withdrawal.tagRecorded',
  computed: 'withdrawal.tagComputed',
} as const

const januaryNotes = {
  recorded: 'withdrawal.valueRecorded',
  computed: 'withdrawal.valueComputed',
} as const

/**
 * Veränderung zum Vorjahr und, bei einem Januarwert, dessen Herkunft: Er weicht
 * sonst ohne Erklärung vom Dashboard ab.
 */
const valueHint = computed(() => {
  const before = previous.value?.value
  const now = current.value?.value
  const parts: string[] = []
  if (before && now)
    parts.push(t('withdrawal.valueChange', { change: percentSigned((now / before - 1) * 100) }))
  // Der heutige Wert eines anderen Depots sagt über den Plan nichts.
  if (current.value?.january && !foreign.value)
    parts.push(t(januaryNotes[current.value.january], { today: props.formatMoney(total.value) }))
  return parts.join(' · ') || undefined
})

/** Hinweis, warum Januarwerte fehlen oder nicht ergänzt werden. */
const januaryNote = computed(() => {
  if (foreign.value)
    return ownerName.value
      ? t('withdrawal.planOther', { name: ownerName.value })
      : t('withdrawal.planOrphan')
  if (openReason.value === 'loading') return t('withdrawal.januaryLoading', { year: currentYear })
  if (openReason.value === 'missing')
    return t(showsDynamic.value ? 'withdrawal.januaryMissing' : 'withdrawal.januaryMissingFixed', {
      year: currentYear,
    })
  return ''
})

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

const rulesLine = computed(() =>
  t(rulesKey.value, {
    rate: inlinePercent(rules.value.ratePercent),
    dynamicRate: inlinePercent(rules.value.dynamicRatePercent),
    ceiling: inlinePercent(rules.value.ceilingPercent),
    floor: inlinePercent(rules.value.floorPercent),
    inflation: inlinePercent(rules.value.inflationPercent),
  }),
)

function setStartYear(value: number | null): void {
  if (value !== null) changePlan({ startYear: value })
}

function setStartAmount(value: number | null): void {
  if (value) changePlan({ startAmount: value })
}
</script>

<template>
  <div class="plan">
    <NCard :bordered="false" class="settings__card plan__current">
      <template #header>
        <span class="settings__card-title">
          {{ t('withdrawal.currentHeading', { year: currentYear }) }}
        </span>
      </template>

      <p v-if="!current || current.value === 0" class="plan__note">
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
          />
        </div>
        <p v-if="januaryNote" class="plan__note plan__missing">{{ januaryNote }}</p>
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

    <NCard :bordered="false" class="settings__card plan__history">
      <template #header>
        <span class="settings__card-title">{{ t('withdrawal.planHeading') }}</span>
      </template>

      <template v-if="!plan">
        <p class="plan__note">{{ t('withdrawal.planMissing') }}</p>
        <NButton type="primary" :disabled="total <= 0" @click="createPlan">
          {{ t('withdrawal.planCreate') }}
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
              @update:value="setStartYear"
            />
          </label>
          <label class="settings__field plan__start-amount">
            <span class="settings__label">{{ t('withdrawal.startAmount') }}</span>
            <NInputNumber
              :value="plan.startAmount"
              :min="1"
              :step="1000"
              :precision="0"
              :update-value-on-input="false"
              @update:value="setStartAmount"
            >
              <template #suffix>{{ currency }}</template>
            </NInputNumber>
            <span class="settings__hint">{{ t('withdrawal.startAmountHint') }}</span>
          </label>
        </div>

        <div v-if="rulesDiffer" class="plan__differ">
          <NAlert type="info" :bordered="false">
            {{ t('withdrawal.rulesDiffer') }}
            <div class="plan__adopt">
              <NButton size="small" secondary @click="adoptRules">
                {{ t('withdrawal.rulesAdopt') }}
              </NButton>
            </div>
          </NAlert>
        </div>

        <table class="plan__table">
          <thead>
            <tr>
              <th scope="col">{{ t('withdrawal.year') }}</th>
              <th scope="col">{{ t('withdrawal.valueBefore') }}</th>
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
                <span v-if="row.year === plan.startYear" class="tabular-nums">
                  {{ formatMoney(plan.startAmount) }}
                </span>
                <div v-else class="plan__input">
                  <NInputNumber
                    size="small"
                    :value="row.value === null ? null : Math.round(row.value)"
                    :min="0"
                    :precision="0"
                    :show-button="false"
                    :update-value-on-input="false"
                    :placeholder="t('withdrawal.valueUnknown')"
                    :input-props="{
                      'aria-label': t('withdrawal.valueBeforeIn', { year: row.year }),
                    }"
                    @update:value="setYear(row, { value: $event })"
                  />
                  <span v-if="row.january" class="plan__limit-tag">
                    {{ t(januaryTags[row.january]) }}
                  </span>
                </div>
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
                    :precision="0"
                    :show-button="false"
                    :update-value-on-input="false"
                    :placeholder="t('withdrawal.withdrawnPlaceholder')"
                    :input-props="{
                      'aria-label': t('withdrawal.withdrawnIn', { year: row.year }),
                    }"
                    @update:value="setYear(row, { withdrawn: $event })"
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
        <NButton size="small" secondary @click="removing = true">
          {{ t('withdrawal.planRemove') }}
        </NButton>
      </template>
    </NCard>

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

@include settings-form;

.plan {
  @include stack(var(--space-4));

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

  &__differ {
    margin-top: var(--space-4);
  }

  &__adopt {
    margin-top: var(--space-2);
  }

  &__input {
    max-width: 10rem;
  }

  &__table {
    width: 100%;
    margin-top: var(--space-4);
    border-collapse: collapse;
    font-size: var(--font-sm);

    th,
    td {
      padding: var(--space-2);
      border-bottom: 1px solid token(--border-subtle);
      text-align: left;
      font-weight: 400;
    }

    thead th {
      @include muted(null);
    }
  }

  &__limit-tag {
    margin-left: var(--space-1);

    @include muted;
  }

  // Am Telefon wird jedes Jahr ein Block; fünf Spalten passen nicht nebeneinander.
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
