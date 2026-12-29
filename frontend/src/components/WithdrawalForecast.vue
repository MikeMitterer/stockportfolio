<script setup lang="ts">
/**
 * Prognose im Entnahmeplan (T-222): Wie es nach dem laufenden Jahr weitergeht,
 * als schlechter, mittlerer und guter Verlauf.
 *
 * Zuerst die Aussage je Strategie, dann zwei Diagramme mit den bekannten Jahren
 * und der Spanne danach, zuletzt die künftigen Jahre als Tabelle. Fehlt eine
 * Angabe, steht nur da, welche. Woraus gerechnet wird, kommt über den Slot.
 */
import { computed, ref, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import { NButton, NCard } from 'naive-ui'
import WithdrawalBandChart from '@/components/WithdrawalBandChart.vue'
import WithdrawalLifeNotice from '@/components/WithdrawalLifeNotice.vue'
import { useStrategyNames } from '@/composables/useStrategyNames'
import { useWithdrawalForecast, type ForecastInput } from '@/composables/useWithdrawalForecast'
import { percentInt } from '@/domain/formatters'
import type { Band } from '@/domain/montecarlo'

const props = defineProps<
  ForecastInput & { currency: string; formatMoney: (value: number) => string }
>()

const { t } = useI18n()
const { strategyName } = useStrategyNames(() => null)
const { lifeIssue, endAge, note, forecasts, valueSeries, withdrawalSeries, current } =
  useWithdrawalForecast(props, strategyName)

/** So viele Jahre stehen ohne Aufklappen in der Tabelle; das letzte nennt auch der Satz oben. */
const NEAR_YEARS = 5

const showsAll = ref(false)
const tableId = useId()

const futureYears = computed(() => forecasts.value[0]?.forecast.years.map(({ year }) => year) ?? [])
const shownYears = computed(() =>
  showsAll.value ? futureYears.value : futureYears.value.slice(0, NEAR_YEARS),
)

/** Spanne als Text; `null`, wenn alle Verläufe auf denselben Betrag kommen. */
function rangeText({ p10, p90 }: Band): string | null {
  const [low, high] = [props.formatMoney(p10), props.formatMoney(p90)]
  return low === high ? null : t('withdrawal.forecastRange', { low, high })
}

/** Kernaussagen je Strategie. Abgerundet, wie im Ergebnis der Simulation. */
const statements = computed(() =>
  forecasts.value.map(({ strategy, forecast }) => {
    const near = forecast.years[Math.min(NEAR_YEARS, forecast.years.length) - 1]!
    return {
      strategy,
      share: percentInt(Math.floor(forecast.successRate * 100 + 1e-9)),
      near: t(
        rangeText(near.withdrawal) ? 'withdrawal.forecastNear' : 'withdrawal.forecastNearSame',
        {
          year: near.year,
          low: props.formatMoney(near.withdrawal.p10),
          high: props.formatMoney(near.withdrawal.p90),
          median: props.formatMoney(near.withdrawal.p50),
        },
      ),
    }
  }),
)

const startNote = computed(() =>
  t(
    current.value.withdrawn === null
      ? 'withdrawal.forecastStartOpen'
      : 'withdrawal.forecastStartWithdrawn',
    { amount: props.formatMoney(props.total), year: current.value.year },
  ),
)
</script>

<template>
  <NCard :bordered="false" class="settings__card forecast">
    <template #header>
      <span class="settings__card-title">{{ t('withdrawal.forecastHeading') }}</span>
    </template>

    <p v-if="note" class="forecast__note forecast__missing">{{ note }}</p>
    <WithdrawalLifeNotice v-else-if="lifeIssue" :issue="lifeIssue" />
    <div v-else-if="forecasts.length > 0" class="forecast__body">
      <p
        v-for="{ strategy, share, near } in statements"
        :key="strategy"
        :class="['forecast__lead', `forecast__lead--${strategy}`]"
      >
        <template v-if="statements.length > 1">{{ strategyName(strategy) }}: </template>
        <strong>{{ share }}</strong>
        {{ t('withdrawal.forecastLasts', { year: futureYears.at(-1), age: endAge }) }}
        {{ near }}
      </p>
      <p class="forecast__note forecast__start">{{ startNote }}</p>
      <slot name="basis" />

      <h3 class="forecast__heading">{{ t('withdrawal.chartValue') }}</h3>
      <WithdrawalBandChart
        class="forecast__chart--value"
        axis="year"
        :title="t('withdrawal.chartValue')"
        :explanation="t('withdrawal.forecastExplainValue')"
        :series="valueSeries"
        :past-label="t('withdrawal.forecastPastValue')"
        :currency="currency"
      />
      <h3 class="forecast__heading">{{ t('withdrawal.chartWithdrawal') }}</h3>
      <WithdrawalBandChart
        class="forecast__chart--withdrawal"
        axis="year"
        :title="t('withdrawal.chartWithdrawal')"
        :explanation="t('withdrawal.forecastExplainWithdrawal')"
        :series="withdrawalSeries"
        :past-label="t('withdrawal.forecastPastWithdrawal')"
        :currency="currency"
      />

      <h3 class="forecast__heading">{{ t('withdrawal.forecastTable') }}</h3>
      <p class="forecast__note">{{ t('withdrawal.forecastTableHint') }}</p>
      <table :id="tableId" class="forecast__table">
        <thead>
          <tr>
            <th scope="col">{{ t('withdrawal.year') }}</th>
            <template v-for="{ strategy } in forecasts" :key="strategy">
              <th v-if="forecasts.length > 1" scope="col">
                {{ t('withdrawal.forecastValueOf', { strategy: strategyName(strategy) }) }}
              </th>
              <th v-else scope="col">{{ t('withdrawal.valueBefore') }}</th>
              <th v-if="forecasts.length > 1" scope="col">
                {{ t('withdrawal.forecastWithdrawalOf', { strategy: strategyName(strategy) }) }}
              </th>
              <th v-else scope="col">{{ t('withdrawal.axisWithdrawal') }}</th>
            </template>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(year, index) in shownYears" :key="year" class="forecast__row">
            <th scope="row">{{ year }}</th>
            <template v-for="{ strategy, forecast } in forecasts" :key="strategy">
              <td
                v-for="field in ['value', 'withdrawal'] as const"
                :key="field"
                :class="['tabular-nums', `forecast__${field}`]"
              >
                <span class="forecast__label">
                  {{ forecasts.length > 1 ? `${strategyName(strategy)}: ` : ''
                  }}{{
                    t(field === 'value' ? 'withdrawal.axisValue' : 'withdrawal.axisWithdrawal')
                  }}
                </span>
                <span class="forecast__median">
                  {{ formatMoney(forecast.years[index]![field].p50) }}
                </span>
                <span v-if="rangeText(forecast.years[index]![field])" class="forecast__range">
                  {{ rangeText(forecast.years[index]![field]) }}
                </span>
              </td>
            </template>
          </tr>
        </tbody>
      </table>
      <div v-if="futureYears.length > NEAR_YEARS">
        <NButton
          size="small"
          secondary
          :aria-expanded="showsAll"
          :aria-controls="tableId"
          @click="showsAll = !showsAll"
        >
          {{
            showsAll
              ? t('withdrawal.forecastShowLess')
              : t('withdrawal.forecastShowAll', { year: futureYears.at(-1) })
          }}
        </NButton>
      </div>
      <p class="forecast__note">{{ t('withdrawal.forecastCaption') }}</p>
    </div>
  </NCard>
</template>

<style scoped lang="scss">
@use '@/assets/settings-form' as *;

@include settings-form;

.forecast {
  &__body {
    @include stack(var(--space-3));
  }

  &__lead,
  &__note {
    max-width: 48rem;
    margin: 0;
    line-height: 1.5;
  }

  &__note {
    @include muted(var(--font-sm));
  }

  &__heading {
    margin: var(--space-3) 0 0;
    font-size: var(--font-sm);
    font-weight: 500;
  }

  &__table {
    width: 100%;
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

    tbody th {
      white-space: nowrap;
    }
  }

  &__median,
  &__range {
    display: block;
  }

  &__median {
    font-weight: 500;
  }

  &__range {
    font-size: 0.6875rem;

    @include muted(null);
  }

  &__label {
    display: none;

    @include muted(null);
  }

  // Am Telefon wird jedes Jahr ein Block, wie in der Tabelle des Plans.
  @media (max-width: 767px) {
    &__table thead {
      display: none;
    }

    &__row,
    &__row th,
    &__table td,
    &__label {
      display: block;
    }

    &__row th {
      font-weight: 600;
    }

    &__table td {
      border-bottom: 0;
    }
  }
}
</style>
