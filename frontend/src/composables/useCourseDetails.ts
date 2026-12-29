/**
 * Angaben zu einem Jahr des einzelnen Verlaufs (T-214).
 *
 * Tooltip und Screenreader bekommen dieselben Zeilen. Jede Zahl trägt eine
 * Beschriftung, und Prozentwerte nennen ihren Bezug: Grenzen beziehen sich auf
 * das Vorjahr, Quote und Entnahme auf den Depotwert.
 */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { BandTone } from '@/components/WithdrawalBandChart.vue'
import type { CourseSeries } from '@/components/WithdrawalCourseChart.vue'
import { money, percent, percentSigned } from '@/domain/formatters'
import { withdrawalShare, type SpendingOrigin, type TracedYear } from '@/domain/withdrawal'

/** Beschriftete Zahl; `note` nennt den Bezug, etwa „4,0 % vom Depot“. */
export interface CourseDetailRow {
  id: string
  label: string
  amount: string
  note?: string
}

/** Block einer Strategie. */
export interface CourseDetailBlock {
  label: string
  tone: BandTone
  rows: CourseDetailRow[]
  /** Weshalb es dieser Betrag ist; bei der x%-Strategie nur, wenn das Geld nicht reicht. */
  reason: string | null
}

export interface CourseDetails {
  age: number
  heading: string
  market: string
  blocks: CourseDetailBlock[]
}

/**
 * @param series   Verlauf je Strategie.
 * @param currency Depotwährung.
 * @param index    Gezeigtes Jahr.
 */
export function useCourseDetails(
  series: () => CourseSeries[],
  currency: () => string,
  index: () => number,
) {
  const { t } = useI18n()
  const formatMoney = (value: number) => money(value, currency())

  /** Woraus der geplante Betrag entsteht. */
  function originRows(origin: SpendingOrigin): CourseDetailRow[] {
    const rate = percent(origin.ratePercent)
    const rateAmount = formatMoney(origin.rateAmount)
    if (origin.kind === 'fixed') {
      const quota = {
        id: 'rate',
        label: t('withdrawal.tipRateOfBase', { rate }),
        amount: rateAmount,
      }
      if (origin.surcharge === null) return [quota]
      const sign = origin.surcharge < 0 ? '−' : '+'
      const amount = `${sign} ${formatMoney(Math.abs(origin.surcharge))}`
      return [quota, { id: 'surcharge', label: t('withdrawal.tipSurcharge'), amount }]
    }
    const quota = {
      id: 'rate',
      label: t('withdrawal.tipRate'),
      amount: rateAmount,
      note: t('withdrawal.tipOfValue', { share: rate }),
    }
    if (!origin.range) return [quota]
    const { previous, floor, ceiling, floorPercent, ceilingPercent } = origin.range
    return [
      { id: 'previous', label: t('withdrawal.tipPrevious'), amount: formatMoney(previous) },
      {
        id: 'floor',
        label: t('withdrawal.tagFloor'),
        amount: formatMoney(floor),
        note: t('withdrawal.tipBelowPrevious', { limit: percent(floorPercent) }),
      },
      {
        id: 'ceiling',
        label: t('withdrawal.tagCeiling'),
        amount: formatMoney(ceiling),
        note: t('withdrawal.tipAbovePrevious', { limit: percent(ceilingPercent) }),
      },
      quota,
    ]
  }

  function reasonFor({ limit, origin, planned }: TracedYear): string | null {
    if (limit === 'value') return t('withdrawal.tipShort', { planned: formatMoney(planned) })
    if (origin.kind === 'fixed') return null
    if (limit === 'ceiling') return t('withdrawal.tipCeiling')
    if (limit === 'floor') return t('withdrawal.tipFloor')
    return origin.range ? t('withdrawal.tipWithin') : t('withdrawal.tipFirstYear')
  }

  function block({ label, tone, years }: CourseSeries): CourseDetailBlock {
    const year = years[index()]!
    const share = withdrawalShare(year)
    if (share === null) return { label, tone, rows: [], reason: t('withdrawal.tipDepleted') }
    return {
      label,
      tone,
      rows: [
        { id: 'value', label: t('withdrawal.tipValue'), amount: formatMoney(year.value) },
        ...originRows(year.origin),
        {
          id: 'withdrawal',
          label: t('withdrawal.tipWithdrawal', { month: formatMoney(year.withdrawal / 12) }),
          amount: formatMoney(year.withdrawal),
          note: t('withdrawal.tipOfValue', { share: percent(share) }),
        },
      ],
      reason: reasonFor(year),
    }
  }

  const details = computed<CourseDetails | null>(() => {
    const market = series()[0]?.years[index()]
    if (!market) return null
    return {
      age: market.age,
      heading: t('withdrawal.tipYear', { age: market.age }),
      market: t('withdrawal.tipReturn', { value: percentSigned(market.annualReturn * 100) }),
      blocks: series().map(block),
    }
  })

  /** Dieselben Angaben als Text für den Screenreader. */
  const spoken = computed(() => {
    if (!details.value) return ''
    const { heading, market, blocks } = details.value
    const sentences = blocks.flatMap(({ label, rows, reason }) => [
      label,
      ...rows.map((row) => `${row.label}: ${row.amount}${row.note ? `, ${row.note}` : ''}`),
      ...(reason ? [reason] : []),
    ])
    return [heading, market, ...sentences].map((part) => part.replace(/\.$/, '')).join('. ')
  })

  return { details, spoken }
}
