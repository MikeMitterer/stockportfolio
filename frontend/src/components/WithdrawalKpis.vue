<script setup lang="ts">
/**
 * Kennzahlen einer Entnahmestrategie (T-177, T-178): Wahrscheinlichkeit, dass
 * das Depot reicht, erste Entnahme, durchschnittliche Jahresentnahme und Endstand.
 *
 * Die Wahrscheinlichkeit gilt für das gewählte Ziel (T-217). Sie ist die
 * Hauptaussage und steht als Satz über den anderen Zahlen, nicht als Karte
 * zwischen Beschriftung und Erklärung (T-211).
 *
 * Im Vergleich steht je Strategie eine Zeile mit Überschrift, gleich
 * aufgebaut, damit sich die Zahlen untereinander ablesen lassen.
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import KpiCard from '@/components/KpiCard.vue'
import { integer, percentInt } from '@/domain/formatters'
import type { WithdrawalOutcome } from '@/domain/withdrawal'

const props = defineProps<{
  outcome: WithdrawalOutcome
  formatMoney: (value: number) => string
  /** Dynamic Spending: Die Entnahme sinkt in schwachen Jahren. */
  flexible: boolean
  /** Depotwert am Ende, der die Kaufkraft erhält; `null` beim Ziel Depotverzehr (T-217). */
  preserveAmount: number | null
  /** Name der Strategie; nur im Vergleich nötig. */
  heading?: string
}>()

const { t } = useI18n()

const endYear = computed(() => props.outcome.years[props.outcome.years.length - 1]!)

const preserves = computed(() => props.preserveAmount !== null)

/** Anteil der Durchläufe, die das gewählte Ziel erreichen. */
const reachedRate = computed(() =>
  preserves.value ? props.outcome.preservedRate : props.outcome.successRate,
)

/**
 * Abgerundet: 89,75 % stünden sonst als 90 % da, obwohl eine verlangte
 * Sicherheit von 90 % damit verfehlt ist (T-219).
 */
const reachedPercent = computed(() => Math.floor(reachedRate.value * 100 + 1e-9))

/** Durchläufe, die das Ziel verfehlen. */
const missed = computed(() => Math.round((1 - reachedRate.value) * props.outcome.runs))

const endHint = computed(() => {
  if (props.preserveAmount !== null)
    return t('withdrawal.kpiEndHintPreserve', { amount: props.formatMoney(props.preserveAmount) })
  const { p10 } = endYear.value.value
  return p10 > 0
    ? t('withdrawal.kpiEndHint', { amount: props.formatMoney(p10) })
    : t('withdrawal.kpiEndHintDepleted')
})

const successTone = computed(() => {
  const rate = reachedRate.value
  if (rate >= 0.9) return 'positive'
  return rate >= 0.75 ? 'warning' : 'danger'
})
</script>

<template>
  <section class="withdrawal-kpis">
    <h2 v-if="heading" class="withdrawal-kpis__heading">{{ heading }}</h2>
    <p class="withdrawal-kpis__lead">
      <strong :class="['withdrawal-kpis__share', `withdrawal-kpis__share--${successTone}`]">
        {{ percentInt(reachedPercent) }}
      </strong>
      {{ t(preserves ? 'withdrawal.preserves' : 'withdrawal.lasts', { age: endYear.age }) }}
      <span class="withdrawal-kpis__note">
        {{
          t(
            preserves ? 'withdrawal.notPreserved' : 'withdrawal.depletedBefore',
            { count: integer(missed), runs: integer(outcome.runs) },
            missed,
          )
        }}
        <template v-if="flexible">{{ t('withdrawal.lastsFlexible') }}</template>
      </span>
    </p>
    <!-- Mögliche Quote (T-219), zwischen Hauptaussage und Zahlen. -->
    <slot />
    <div class="withdrawal-kpis__grid">
      <KpiCard
        plain
        :label="t('withdrawal.kpiFirst')"
        :value="formatMoney(outcome.firstWithdrawal)"
        :hint="t('withdrawal.kpiFirstHint', { amount: formatMoney(outcome.firstWithdrawal / 12) })"
      />
      <KpiCard
        plain
        :label="t('withdrawal.kpiAverage')"
        :value="formatMoney(outcome.averageWithdrawal.p50)"
        :hint="
          t('withdrawal.kpiAverageHint', { amount: formatMoney(outcome.averageWithdrawal.p10) })
        "
      />
      <KpiCard
        plain
        :label="t('withdrawal.kpiEnd', { age: endYear.age })"
        :value="formatMoney(endYear.value.p50)"
        :hint="endHint"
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

  &__lead {
    margin: 0 0 var(--space-2);
    font-size: var(--font-sm);
    line-height: 1.5;
  }

  &__share {
    font-size: var(--font-lg);
    font-weight: 600;

    &--positive {
      color: token(--status-ok);
    }

    &--warning {
      color: token(--status-near);
    }

    &--danger {
      color: token(--status-out);
    }
  }

  &__note {
    @include muted(null);
  }

  &__grid {
    @include kpi-grid-contained;

    @container (min-width: 48rem) {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }
}
</style>
