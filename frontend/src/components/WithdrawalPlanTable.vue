<script setup lang="ts">
/**
 * Jahre des Entnahmeplans mit Depotwert, Inflation, möglichen Beträgen und
 * tatsächlicher Entnahme zum Eintragen (T-188). Für einen fehlenden Depotwert
 * bietet die Zeile die Schätzung an, wenn es eine gibt (T-200).
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { NButton, NInputNumber } from 'naive-ui'
import type { WithdrawalPlanState } from '@/composables/useWithdrawalPlan'
import { numberInput, percentInline } from '@/domain/formatters'
import { INFLATION_RANGE } from '@/domain/withdrawalPlan'
import type { WithdrawalStrategyKey } from '@/types/portfolio'

const props = defineProps<{
  /** Stand und Befehle des Plans. */
  state: WithdrawalPlanState
  /** Gezeigte Strategien in ihrer Reihenfolge. */
  strategies: WithdrawalStrategyKey[]
  columnName: (strategy: WithdrawalStrategyKey) => string
  /** Betrag oder „nicht bekannt“. */
  amountText: (amount: number | null) => string
  formatMoney: (value: number) => string
  /** Wirkt die Inflation auf einen der gezeigten Beträge? */
  showsInflation: boolean
}>()

const { t } = useI18n()

/** Neueste Jahre zuerst; das laufende ist das, was man sucht. */
const rows = computed(() => [...props.state.years].reverse())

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
</script>

<template>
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
            <span v-if="row.year === state.plan?.startYear" class="tabular-nums">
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
              @update:value="state.setYear(row.year, { value: $event })"
            />
            <span v-if="row.source" class="plan__limit-tag">
              {{ t(sourceTags[row.source]) }}
            </span>
            <NButton
              v-if="row.value === null && state.estimates.has(row.year)"
              class="plan__estimate"
              size="tiny"
              secondary
              :aria-label="
                t('withdrawal.estimateAdoptIn', {
                  year: row.year,
                  amount: formatMoney(state.estimates.get(row.year)!),
                })
              "
              @click="state.adoptEstimate(row.year)"
            >
              {{
                t('withdrawal.estimateAdopt', {
                  amount: formatMoney(state.estimates.get(row.year)!),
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
          <div v-if="row.year !== state.plan?.startYear" class="plan__input plan__input--rate">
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
                  rate: percentInline(state.rules.inflationPercent),
                })
              "
              :input-props="{
                'aria-label': t('withdrawal.inflationIn', {
                  from: row.year - 1,
                  to: row.year,
                }),
              }"
              @update:value="state.setYear(row.year, { inflationPercent: $event })"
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
              @update:value="state.setYear(row.year, { withdrawn: $event })"
            />
          </div>
        </td>
      </tr>
    </tbody>
  </table>
</template>

<style scoped lang="scss">
@use '@/assets/year-table' as *;

.plan {
  &__input {
    max-width: 10rem;

    &--rate {
      max-width: 9rem;
    }
  }

  &__estimate {
    margin-top: var(--space-1);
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
