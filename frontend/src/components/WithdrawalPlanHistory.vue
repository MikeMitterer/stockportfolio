<script setup lang="ts">
/**
 * Karte „Entnahmeplan“ (T-188): Plan beginnen, Startjahr und Startbetrag
 * setzen, die Jahre eintragen, Plan löschen.
 */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { NButton, NCard, NInputNumber } from 'naive-ui'
import { UxConfirmDialog } from '@mmit/ux-foundation'
import WithdrawalPlanTable from '@/components/WithdrawalPlanTable.vue'
import type { WithdrawalPlanState } from '@/composables/useWithdrawalPlan'
import { numberInput } from '@/domain/formatters'
import { numberRanges } from '@/domain/withdrawalPlan'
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
  currency: string
  /** Wirkt die Inflation auf einen der gezeigten Beträge? */
  showsInflation: boolean
  /** Fehlen im heutigen Depotwert Positionen? */
  incomplete: boolean
  /** Wird davon gerade noch etwas geladen? */
  valueLoading: boolean
}>()

const { t } = useI18n()

const showsDynamic = computed(() => props.strategies.includes('dynamic'))

/** Jahre, deren Depotwert für die gezeigten Beträge fehlt; für die x%-Strategie nur das erste. */
const openYears = computed(() =>
  props.state.searching
    ? ''
    : numberRanges(
        props.state.years
          .filter((row, index) => row.value === null && (index === 0 || showsDynamic.value))
          .map((row) => row.year),
      ),
)

const offersEstimate = computed(() =>
  props.state.years.some((row) => row.value === null && props.state.estimates.has(row.year)),
)

function changeStartYear(value: number | null): void {
  if (value !== null) props.state.setStartYear(value)
}

const removing = ref(false)

function confirmRemove(): void {
  removing.value = false
  props.state.removePlan()
}
</script>

<template>
  <NCard :bordered="false" class="settings__card plan__history">
    <template #header>
      <span class="settings__card-title">{{ t('withdrawal.planHeading') }}</span>
    </template>

    <template v-if="!state.plan">
      <p class="plan__note">{{ t('withdrawal.planMissing') }}</p>
      <p v-if="incomplete && !valueLoading" class="plan__note plan__partial">
        {{ t('withdrawal.planPartial') }}
      </p>
      <NButton
        type="primary"
        :disabled="valueLoading || (state.total <= 0 && !incomplete)"
        @click="state.createPlan"
      >
        {{ t(incomplete ? 'withdrawal.planCreateOpen' : 'withdrawal.planCreate') }}
      </NButton>
    </template>

    <template v-else>
      <div class="settings__pair">
        <label class="settings__field plan__start-year">
          <span class="settings__label">{{ t('withdrawal.startYear') }}</span>
          <NInputNumber
            :value="state.plan.startYear"
            :min="1950"
            :max="state.currentYear"
            :precision="0"
            :format="(value) => (value === null ? '' : String(value))"
            :update-value-on-input="false"
            @update:value="changeStartYear"
          />
        </label>
        <label class="settings__field plan__start-amount">
          <span class="settings__label">{{ t('withdrawal.startAmount') }}</span>
          <NInputNumber
            :value="state.start?.value ?? null"
            :min="1"
            :step="1000"
            v-bind="numberInput(0, { grouped: true })"
            :update-value-on-input="false"
            :placeholder="t('withdrawal.valueUnknown')"
            @update:value="state.setYear(state.plan.startYear, { value: $event })"
          >
            <template #suffix>{{ currency }}</template>
          </NInputNumber>
          <span class="settings__hint">{{
            t('withdrawal.startAmountHint', { year: state.plan.startYear })
          }}</span>
        </label>
      </div>

      <p v-if="openYears" class="plan__note plan__open-years">
        {{ t('withdrawal.valuesMissing', { years: openYears }) }}
        <template v-if="offersEstimate">{{ t('withdrawal.estimateNote') }}</template>
      </p>

      <WithdrawalPlanTable
        :state="state"
        :strategies="strategies"
        :column-name="columnName"
        :amount-text="amountText"
        :format-money="formatMoney"
        :shows-inflation="showsInflation"
      />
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

    <UxConfirmDialog
      v-model:show="removing"
      :title="t('withdrawal.planRemoveTitle')"
      :text="t('withdrawal.planRemoveText')"
      :confirm-label="t('actions.delete')"
      :cancel-label="t('actions.cancel')"
      danger
      @confirm="confirmRemove"
    />
  </NCard>
</template>

<style scoped lang="scss">
@use '@/assets/settings-form' as *;
@use '@/assets/plan-note' as *;

@include settings-form;

.plan {
  @include plan-note;

  &__open-years {
    color: token(--text-primary);
  }
}
</style>
