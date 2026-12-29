<script setup lang="ts">
/**
 * Betrag des laufenden Jahres im Entnahmeplan (T-188): je gezeigter Strategie
 * eine Kachel, dazu der Depotwert, woran der Betrag hängt und mit welchen
 * Regeln gerechnet wurde. Ohne Plan gilt er, als begänne die Entnahme heute.
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { NButton, NCard } from 'naive-ui'
import KpiCard from '@/components/KpiCard.vue'
import StrategyInfoLink from '@/components/StrategyInfoLink.vue'
import { useStrategyNames } from '@/composables/useStrategyNames'
import type { WithdrawalPlanState } from '@/composables/useWithdrawalPlan'
import { percent, percentInline, percentSigned } from '@/domain/formatters'
import type { WithdrawalSettings, WithdrawalStrategyKey } from '@/types/portfolio'

const props = defineProps<{
  /** Stand und Befehle des Plans. */
  state: WithdrawalPlanState
  /** Gezeigte Strategien in ihrer Reihenfolge. */
  strategies: WithdrawalStrategyKey[]
  columnName: (strategy: WithdrawalStrategyKey) => string
  /** Betrag oder „nicht bekannt“. */
  amountText: (amount: number | null) => string
  formatMoney: (value: number) => string
  /** Bevorzugte Strategie; nur mit ihr lässt sich die andere ein- und ausblenden. */
  preferred: WithdrawalStrategyKey | null
  infoLinks: WithdrawalSettings['infoLinks']
  /** Fehlen im heutigen Depotwert Positionen? */
  incomplete: boolean
  /** Wird davon gerade noch etwas geladen? */
  valueLoading: boolean
}>()

const showsOther = defineModel<boolean>('showsOther', { required: true })

const { t } = useI18n()
const { strategyName } = useStrategyNames(() => null)

const showsDynamic = computed(() => props.strategies.includes('dynamic'))

const perMonth = (amount: number) =>
  t('withdrawal.kpiFirstHint', { amount: props.formatMoney(amount / 12) })

/** Was den Betrag von Dynamic Spending bestimmt hat, mit dem Betrag ohne Grenze. */
const limitNote = computed(() => {
  const year = props.state.current
  if (!year || year.value === null || year.dynamic === null || !showsDynamic.value) return ''
  const target = props.formatMoney((year.value * props.state.rules.dynamicRatePercent) / 100)
  if (year.limit === 'value')
    return t('withdrawal.limitValue', { value: props.formatMoney(year.value) })
  if (year.limit === 'floor') return t('withdrawal.limitFloor', { target })
  if (year.limit === 'ceiling') return t('withdrawal.limitCeiling', { target })
  return t('withdrawal.limitNone', { rate: percent(props.state.rules.dynamicRatePercent) })
})

/** Heutiger Depotwert, als unvollständig gekennzeichnet, wenn Positionen fehlen. */
const todayText = computed(() => {
  const amount = props.formatMoney(props.state.total)
  return props.incomplete ? t('withdrawal.partialAmount', { amount }) : amount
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
const showsToday = computed(
  () => !props.state.plan || (!!props.state.current?.source && !props.state.foreign),
)

/**
 * Veränderung zum Vorjahr und, wenn nicht eingetippt, die Herkunft: Er weicht
 * sonst ohne Erklärung vom Dashboard ab.
 */
const valueHint = computed(() => {
  const before = props.state.previous?.value
  const now = props.state.current?.value
  const parts: string[] = []
  if (before && now)
    parts.push(t('withdrawal.valueChange', { change: percentSigned((now / before - 1) * 100) }))
  if (props.state.current?.source && showsToday.value)
    parts.push(t(sourceNotes[props.state.current.source], { today: todayText.value }))
  return parts.join(' · ') || undefined
})

/** Hinweis, warum der Betrag dieses Jahres offen ist oder Januarwerte ausbleiben. */
const missingNote = computed(() => {
  if (props.state.foreign)
    return props.state.ownerName
      ? t('withdrawal.planOther', { name: props.state.ownerName })
      : t('withdrawal.planOrphan')
  const startOpen = props.state.start?.value === null
  const currentOpen = props.state.current?.value === null
  if (props.state.searching && (startOpen || currentOpen))
    return t('withdrawal.januaryLoading', {
      year: startOpen ? props.state.start!.year : props.state.currentYear,
    })
  if (startOpen) return t('withdrawal.startMissing', { year: props.state.start!.year })
  if (currentOpen)
    return t(showsDynamic.value ? 'withdrawal.januaryMissing' : 'withdrawal.januaryMissingFixed', {
      year: props.state.currentYear,
    })
  return ''
})

/** Satz zu den Regeln der gezeigten Strategien. */
const rulesKey = computed(() => {
  const adjusted = props.state.rules.inflationAdjusted
  if (props.strategies.length > 1)
    return adjusted ? 'withdrawal.rulesAdjusted' : 'withdrawal.rulesFlat'
  if (props.strategies[0] === 'dynamic') return 'withdrawal.rulesDynamic'
  return adjusted ? 'withdrawal.rulesFixedAdjusted' : 'withdrawal.rulesFixedFlat'
})

/** Die Inflation, mit der gerechnet wurde: Annahme, eingetragene Raten oder beides. */
const inflationText = computed(() => {
  const assumed = percentInline(props.state.rules.inflationPercent)
  const steps = props.state.years.slice(1)
  const entered = steps.filter((row) => row.inflationPercent !== null).length
  if (entered === 0) return assumed
  return entered === steps.length
    ? t('withdrawal.inflationEntered')
    : t('withdrawal.inflationMixed', { assumed })
})

const rulesLine = computed(() =>
  t(rulesKey.value, {
    rate: percentInline(props.state.rules.ratePercent),
    dynamicRate: percentInline(props.state.rules.dynamicRatePercent),
    ceiling: percentInline(props.state.rules.ceilingPercent),
    floor: percentInline(props.state.rules.floorPercent),
    inflation: inflationText.value,
  }),
)
</script>

<template>
  <NCard :bordered="false" class="settings__card plan__current">
    <template #header>
      <span class="settings__card-title">
        {{ t('withdrawal.currentHeading', { year: state.currentYear }) }}
      </span>
    </template>

    <p v-if="!state.plan && valueLoading" class="plan__note">{{ t('withdrawal.valueLoading') }}</p>
    <p v-else-if="!state.current || state.current.value === 0" class="plan__note">
      {{ t('withdrawal.needsValue') }}
    </p>
    <template v-else>
      <div class="plan__kpis">
        <KpiCard
          v-for="strategy in strategies"
          :key="strategy"
          :class="`plan__${strategy}`"
          :label="columnName(strategy)"
          :value="amountText(state.current[strategy])"
          :hint="state.current[strategy] === null ? undefined : perMonth(state.current[strategy])"
        />
        <KpiCard
          class="plan__value"
          :label="t('withdrawal.valueBefore')"
          :value="amountText(state.current.value)"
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
          :url="infoLinks[strategy]"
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
</template>

<style scoped lang="scss">
@use '@/assets/settings-form' as *;
@use '@/assets/plan-note' as *;

@include settings-form;

.plan {
  @include plan-note;

  &__kpis {
    display: grid;
    grid-template-columns: 1fr;

    @include up(md) {
      grid-template-columns: none;
      grid-auto-columns: minmax(0, 1fr);
      grid-auto-flow: column;
    }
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
}
</style>
