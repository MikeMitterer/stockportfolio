<script setup lang="ts">
/**
 * Kennzahlen einer Entnahmestrategie (T-177, T-178): Wahrscheinlichkeit, dass
 * das Depot reicht, erste Entnahme, Spanne der Jahresentnahme und Endstand.
 *
 * Im Vergleich steht je Strategie eine Zeile mit Überschrift, gleich
 * aufgebaut, damit sich die Zahlen untereinander ablesen lassen.
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import KpiCard from '@/components/KpiCard.vue'
import { integer, percentInt } from '@/domain/formatters'
import { withdrawalRange, type WithdrawalOutcome } from '@/domain/withdrawal'

const props = defineProps<{
  outcome: WithdrawalOutcome
  formatMoney: (value: number) => string
  /** Name der Strategie; nur im Vergleich nötig. */
  heading?: string
}>()

const { t } = useI18n()

const endYear = computed(() => props.outcome.years[props.outcome.years.length - 1]!)
const range = computed(() => withdrawalRange(props.outcome))

const successTone = computed(() => {
  const rate = props.outcome.successRate
  if (rate >= 0.9) return 'positive'
  return rate >= 0.75 ? 'warning' : 'danger'
})
</script>

<template>
  <section class="withdrawal-kpis">
    <h2 v-if="heading" class="withdrawal-kpis__heading">{{ heading }}</h2>
    <div class="withdrawal-kpis__grid">
      <KpiCard
        plain
        :label="t('withdrawal.kpiSuccess', { age: endYear.age })"
        :value="percentInt(outcome.successRate * 100)"
        :hint="
          t('withdrawal.kpiSuccessHint', {
            count: integer(Math.round(outcome.successRate * outcome.runs)),
            runs: integer(outcome.runs),
          })
        "
        :tone="successTone"
      />
      <KpiCard
        plain
        :label="t('withdrawal.kpiFirst')"
        :value="formatMoney(outcome.firstWithdrawal)"
        :hint="t('withdrawal.kpiFirstHint', { amount: formatMoney(outcome.firstWithdrawal / 12) })"
      />
      <KpiCard
        plain
        :label="t('withdrawal.kpiRange')"
        :value="`${formatMoney(range.low)} – ${formatMoney(range.high)}`"
        :hint="t('withdrawal.kpiRangeHint')"
      />
      <KpiCard
        plain
        :label="t('withdrawal.kpiEnd', { age: endYear.age })"
        :value="formatMoney(endYear.value.p50)"
        :hint="
          endYear.value.p10 > 0
            ? t('withdrawal.kpiEndHint', { amount: formatMoney(endYear.value.p10) })
            : t('withdrawal.kpiEndHintDepleted')
        "
      />
    </div>
  </section>
</template>

<style scoped lang="scss">
@use '@/assets/kpi-grid' as *;

.withdrawal-kpis {
  @include stack(var(--space-1));

  container-type: inline-size;

  &__heading {
    margin: 0;
    font-family: inherit;
    font-size: var(--font-sm);
    font-weight: 500;
  }

  &__grid {
    @include kpi-grid-contained;
  }
}
</style>
