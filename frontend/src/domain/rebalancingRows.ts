/**
 * Zeilen des Rebalancings je Position und Anlageklasse: Bewertung, Ziel,
 * Bänder und Urteil. Dazu der Schalter „Rebalancing“ der Position (T-164).
 */

import { convertedPrice, type ConvertedPrice } from './fx'
import {
  actualPercent,
  applyMinTrade,
  combineSuggestion,
  isNearBand,
  lowerBand,
  relativeDeltaPercent,
  suggestion,
  targetValue,
  upperBand,
} from './rebalancingBands'
import { usesBands } from './schedule'
import { groupMarketValue, marketValue, quoteFor } from './valuation'
import type { FxMap, FxRate } from '@/types/fx'
import type {
  AssetGroup,
  Bands,
  Portfolio,
  Position,
  QuoteCacheEntry,
  QuoteMap,
  RebalancingTrigger,
  Suggestion,
} from '@/types/portfolio'

export interface PositionResult {
  position: Position
  quote: QuoteCacheEntry | null
  marketValue: number
  /** Preis je Stück und Marktwert in der Depotwährung; Originalquote bleibt erhalten. */
  basePrice: number | null
  baseCurrency: string
  originalMarketValue: number
  fx: FxRate | null
  actualPercent: number
  targetValue: number
  lowerBand: number
  upperBand: number
  suggestion: Suggestion
  unitsDelta: number
  relativeDeltaPercent: number
  isNearBand: boolean
  /**
   * Schalter „Rebalancing“ der Position (T-164). Aus: Die Abweichung ist
   * gewollt, das Urteil lautet immer „ok“ ohne „knapp“. Ziel, Bänder und
   * Delta bleiben.
   */
  rebalancingEnabled: boolean
  /**
   * Zählt die Position in die Berechnung?
   *
   * Ausgeschlossene Positionen erscheinen weiterhin in der Liste — sonst
   * wären sie unerreichbar, und ein unsichtbarer Ausschluss ist schlimmer als
   * eine falsche Summe: Man kann ihn nicht einmal suchen.
   */
  isActive: boolean
  /**
   * Warum die Position nicht mitzählt — `null`, wenn sie es tut.
   *
   * Getrennt von `isActive`, weil die Oberfläche den Grund nennen muss:
   * „abgeschaltet" ist eine Entscheidung des Nutzers, „fremde Währung" ein
   * Zustand, den er so nicht gewollt hat.
   */
  excludedReason: 'disabled' | 'currency' | 'missing-quote' | null
  /**
   * Die Position liegt außerhalb ihres Bandes, aber der nötige Trade wäre
   * kleiner als das Mindest-Handelsvolumen.
   */
  belowMinTrade: boolean
}

export interface GroupResult {
  group: AssetGroup
  /** Außerhalb des Bandes, aber unter dem Mindest-Handelsvolumen. */
  belowMinTrade?: boolean
  actualValue: number
  actualPercent: number
  targetPercent: number
  targetValue: number
  lowerBand: number
  upperBand: number
  suggestion: Suggestion
  deltaEuro: number
  /** Rebalancing an, außer alle mitzählenden Positionen der Gruppe haben es aus (T-164). */
  rebalancingEnabled: boolean
}

/** Ziel-% der Gruppe = Summe der Ziel-% der Sub-Positionen. */
function groupTargetPercent(group: AssetGroup, portfolio: Portfolio): number {
  return portfolio.positions
    .filter((position) => position.enabled && position.group === group)
    .reduce((sum, position) => sum + position.targetPercent, 0)
}

/** Was Zeile und Gruppe für ihr Urteil brauchen; einmal je Berechnung bestimmt. */
export interface RowContext {
  quotes: QuoteMap
  rates: FxMap
  baseCurrency: string
  total: number
  bands: Bands
  minTrade: number
  trigger: RebalancingTrigger
  due: boolean
}

/** Bänder und Urteil aus Band, Termin und Mindestorder; dieselbe Regel für Zeile und Gruppe. */
function verdictFor(
  actual: number,
  target: number,
  context: RowContext,
): { low: number; high: number; suggestion: Suggestion; belowMinTrade: boolean } {
  const low = lowerBand(target, context.bands)
  const high = upperBand(target, context.bands)
  const verdict = applyMinTrade(
    combineSuggestion(suggestion(actual, low, high), context.trigger, context.due, actual, target),
    target - actual,
    context.minTrade,
  )
  return { low, high, ...verdict }
}

/** Gruppen, deren Positionen ohne eigene Angabe kein Rebalancing haben (T-164). */
const REBALANCING_OFF_GROUPS: readonly AssetGroup[] = ['cash', 'moneymarket']

/** Vorgabe der Gruppe: aus bei Cash und Geldmarkt — sie dienen zum Rebalancen. */
export function rebalancingDefault(group: AssetGroup): boolean {
  return !REBALANCING_OFF_GROUPS.includes(group)
}

/**
 * Schalter „Rebalancing“ der Position, wie ihn Dialog und Anzeige verwenden.
 *
 * Das Depot kommt als freies JSON von der Konto-API; nur ein echter
 * Wahrheitswert übersteuert die Vorgabe der Gruppe.
 */
export function rebalancingEnabled(position: Position): boolean {
  return typeof position.rebalancing === 'boolean'
    ? position.rebalancing
    : rebalancingDefault(position.group)
}

/** Warum eine Position nicht mitzählt; `null`, wenn sie vollständig bewertet ist. */
function excludedReasonOf(
  position: Position,
  quote: QuoteCacheEntry | null,
  converted: Pick<ConvertedPrice, 'price'> | null,
): PositionResult['excludedReason'] {
  if (!position.enabled) return 'disabled'
  if (position.group !== 'cash' && !quote) return 'missing-quote'
  if (!converted) return 'currency'
  return null
}

/** Stückzahl bis zum Ziel; Cash und Papiere ohne umrechenbaren Kurs bekommen keinen Vorschlag. */
function unitsToTarget(
  position: Position,
  converted: Pick<ConvertedPrice, 'price'> | null,
  target: number,
  value: number,
): number {
  if (position.group === 'cash' || !converted || converted.price <= 0) return 0
  return (target - value) / converted.price
}

/** Zeile einer Position; ausgeschlossene Positionen bleiben mit leeren Kennzahlen sichtbar. */
export function positionRow(position: Position, context: RowContext): PositionResult {
  const quote = quoteFor(position, context.quotes)
  const converted: Pick<ConvertedPrice, 'price' | 'fx'> | null =
    position.group === 'cash'
      ? { price: 1, fx: null }
      : convertedPrice(quote, context.baseCurrency, context.rates)
  const mv = converted ? position.units * converted.price : 0
  const base = {
    position,
    quote,
    marketValue: mv,
    basePrice: converted?.price ?? null,
    baseCurrency: context.baseCurrency,
    originalMarketValue: marketValue(position, quote),
    fx: converted?.fx ?? null,
  }

  const excludedReason = excludedReasonOf(position, quote, converted)
  if (excludedReason) {
    return {
      ...base,
      actualPercent: 0,
      targetValue: 0,
      lowerBand: 0,
      upperBand: 0,
      suggestion: 'ok',
      unitsDelta: 0,
      relativeDeltaPercent: 0,
      isNearBand: false,
      rebalancingEnabled: rebalancingEnabled(position),
      isActive: false,
      excludedReason,
      belowMinTrade: false,
    }
  }

  const target = targetValue(position, context.total)
  const verdict = verdictFor(mv, target, context)
  // Rebalancing aus: Abweichung gewollt — kein Signal, Zahlen bleiben.
  const enabled = rebalancingEnabled(position)
  return {
    ...base,
    actualPercent: actualPercent(mv, context.total),
    targetValue: target,
    lowerBand: verdict.low,
    upperBand: verdict.high,
    suggestion: enabled ? verdict.suggestion : 'ok',
    belowMinTrade: enabled ? verdict.belowMinTrade : false,
    unitsDelta: unitsToTarget(position, converted, target, mv),
    relativeDeltaPercent: relativeDeltaPercent(mv, target),
    // Ohne laufendes Band gibt es kein „knapp davor" — nur den Termin.
    isNearBand:
      enabled && usesBands(context.trigger) && isNearBand(mv, verdict.low, verdict.high, target),
    rebalancingEnabled: enabled,
    isActive: true,
    excludedReason: null,
  }
}

/**
 * Zeile einer Assetklasse; was sich als Order nicht lohnt, gibt auch als Gruppe kein Signal.
 *
 * Haben alle Positionen der Gruppe das Rebalancing aus, folgt der Kopf ihnen
 * und meldet ebenfalls nichts (T-164).
 */
export function groupRow(
  group: AssetGroup,
  portfolio: Portfolio,
  context: RowContext,
  rows: readonly PositionResult[],
): GroupResult {
  const actualValue = groupMarketValue(
    group,
    portfolio,
    context.quotes,
    context.baseCurrency,
    context.rates,
  )
  const targetPercent = groupTargetPercent(group, portfolio)
  const target = (context.total * targetPercent) / 100
  const verdict = verdictFor(actualValue, target, context)
  const members = rows.filter((row) => row.isActive && row.position.group === group)
  const enabled = members.length === 0 || members.some((row) => row.rebalancingEnabled)
  return {
    group,
    actualValue,
    actualPercent: actualPercent(actualValue, context.total),
    targetPercent,
    targetValue: target,
    lowerBand: verdict.low,
    upperBand: verdict.high,
    suggestion: enabled ? verdict.suggestion : 'ok',
    belowMinTrade: enabled ? verdict.belowMinTrade : false,
    deltaEuro: target - actualValue,
    rebalancingEnabled: enabled,
  }
}
