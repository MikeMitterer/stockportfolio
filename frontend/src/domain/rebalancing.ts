/**
 * Rebalancing eines Depots: führt Zeilen, Gruppen, Liquidität und Termin zu
 * einem Ergebnis für die Oberfläche zusammen.
 *
 * Kein DOM, kein Reactivity, keine API — vollständig unit-testbar.
 */

import { resolveAmount } from './amount'
import { baseCurrencyOf } from './fx'
import { computeLiquidity, type LiquidityResult } from './liquidity'
import {
  groupRow,
  positionRow,
  type GroupResult,
  type PositionResult,
  type RowContext,
} from './rebalancingRows'
import { daysUntilDue, isDue, usesCalendar } from './schedule'
import { totalValue } from './valuation'
import { ASSET_GROUPS } from '@/types/portfolio'
import type { FxMap } from '@/types/fx'
import type { Portfolio, QuoteMap, Settings } from '@/types/portfolio'

export interface RebalancingResult {
  total: number
  rounding: number
  groups: GroupResult[]
  rows: PositionResult[]
  liquidity: LiquidityResult
  /** Summe aller Ziel-Anteile in Prozent — soll 100 ergeben. */
  targetPercentSum: number
  /** Über 100 % verteilt: die Ziele widersprechen sich. */
  targetsExceeded: boolean
  /** Stand des Termins — leer, wenn ohne Kalender gearbeitet wird. */
  schedule: ScheduleState
  computedAt: string
}

export interface ScheduleState {
  /** Spielt der Termin in dieser Einstellung überhaupt eine Rolle? */
  active: boolean
  /** Ist er erreicht? */
  due: boolean
  /** Letzter Ausgleich dieses Depots, ISO-Datum. */
  lastRebalancedAt: string | null
  /** Tage bis zum Termin; negativ, wenn überfällig. `null` ohne bisherigen Ausgleich. */
  daysUntilDue: number | null
}

/** Summe der Ziel-Anteile aller aktiven Positionen. */
export function targetPercentSum(portfolio: Portfolio): number {
  return portfolio.positions
    .filter((position) => position.enabled)
    .reduce((sum, position) => sum + position.targetPercent, 0)
}

/**
 * Hauptaggregator: liefert für ein Portfolio + Kurse + Settings alle
 * abgeleiteten Werte fürs UI.
 *
 * @param now Gegenwart — nur für den Termin relevant; als Parameter, damit
 *            sich das Kalender-Rebalancing prüfen lässt.
 */
export function computeRebalancing(
  portfolio: Portfolio,
  quotes: QuoteMap,
  settings: Settings,
  now: Date = new Date(),
  rates: FxMap = new Map(),
): RebalancingResult {
  const baseCurrency = baseCurrencyOf(portfolio)
  const total = totalValue(portfolio, quotes, settings.totalRounding, baseCurrency, rates)
  const minTrade = resolveAmount(
    portfolio.amountSettings?.minTradeSize ?? settings.minTradeSize,
    total,
  )
  const trigger = settings.rebalancing.trigger
  const due =
    usesCalendar(trigger) &&
    isDue(portfolio.lastRebalancedAt, settings.rebalancing.intervalMonths, now)

  const context: RowContext = {
    quotes,
    rates,
    baseCurrency,
    total,
    bands: settings.bands,
    minTrade,
    trigger,
    due,
  }
  // Auch deaktivierte Positionen kommen in die Liste: wer eine abschaltet,
  // muss sie wiederfinden können. Ihre Kennzahlen bleiben leer, damit klar
  // ist, dass sie nirgends mitzählen.
  const rows = portfolio.positions.map((position) => positionRow(position, context))
  const groups = ASSET_GROUPS.map((group) => groupRow(group, portfolio, context, rows))

  const liquidity = computeLiquidity(portfolio, quotes, settings, total, rates)

  const assignedTarget = targetPercentSum(portfolio)

  return {
    total,
    rounding: settings.totalRounding,
    groups,
    rows,
    liquidity,
    targetPercentSum: assignedTarget,
    // Kleine Rundungsreste (0.1 %-Punkte) sind kein Fehler — erst darüber.
    targetsExceeded: assignedTarget > 100.001,
    schedule: {
      active: usesCalendar(trigger),
      due,
      lastRebalancedAt: portfolio.lastRebalancedAt ?? null,
      daysUntilDue: daysUntilDue(
        portfolio.lastRebalancedAt,
        settings.rebalancing.intervalMonths,
        now,
      ),
    },
    computedAt: new Date().toISOString(),
  }
}

/** Aktive Positionen, denen Kurs oder Wechselkurs fehlt; sie zählen in keine Summe. */
export function unvaluedRows(result: RebalancingResult | null): PositionResult[] {
  return (result?.rows ?? []).filter((row) => row.position.enabled && !row.isActive)
}
