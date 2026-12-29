/**
 * Reine Berechnungsfunktionen für Tolerance-Band-Rebalancing.
 * 1:1 abgeleitet aus der Excel-Vorlage (Spalten K, L, R, Q, S, U, X, Y, Z, AC).
 *
 * Kein DOM, kein Reactivity, keine API — vollständig unit-testbar.
 */

import { resolveAmount } from './amount'
import { baseCurrencyOf, convertedPrice, type ConvertedPrice } from './fx'
import type { FxMap, FxRate } from '@/types/fx'
import { groupMarketValue, marketValue, quoteFor, totalValue } from './valuation'
import { daysUntilDue, isDue, usesBands, usesCalendar } from './schedule'
import { ASSET_GROUPS } from '@/types/portfolio'
import type {
  AssetGroup,
  RebalancingTrigger,
  Bands,
  Portfolio,
  Position,
  QuoteCacheEntry,
  QuoteMap,
  Settings,
  Suggestion,
} from '@/types/portfolio'

/** IST-% am Gesamtvermögen (Excel L = K × 100 / I3). */
export function actualPercent(positionValue: number, total: number): number {
  if (total === 0) return 0
  return (positionValue * 100) / total
}

/** Ziel-Wert einer Position in der Depotwährung (Excel R = I3 / 100 × M). */
export function targetValue(position: Position, total: number): number {
  return (total * position.targetPercent) / 100
}

/** Untere Bandgrenze in der Depotwährung (Excel Q = R − R × G22 %). */
export function lowerBand(target: number, bands: Bands): number {
  return target * (1 - bands.lowerPercent / 100)
}

/** Obere Bandgrenze in der Depotwährung (Excel S = R + R × H22 %). */
export function upperBand(target: number, bands: Bands): number {
  return target * (1 + bands.upperPercent / 100)
}

/** Vorschlag: `sell` wenn MW über Upper, `buy` wenn unter Lower, sonst `ok`. */
export function suggestion(positionValue: number, low: number, high: number): Suggestion {
  if (positionValue > high) return 'sell'
  if (positionValue < low) return 'buy'
  return 'ok'
}

/** Relatives Delta in % (Excel X = IF(R<>0, U × 100 / R, 100)). Positiv = übergewichtet. */
export function relativeDeltaPercent(actualValue: number, targetAmount: number): number {
  if (targetAmount === 0) return 0
  return ((actualValue - targetAmount) * 100) / targetAmount
}

/** Anzahl Stück, um die die Position vom Ziel abweicht (Excel Z = U / I × -1). */
export function unitsDelta(
  actualValue: number,
  targetAmount: number,
  quote: QuoteCacheEntry | null,
): number {
  if (!quote || quote.price === 0) return 0
  return (targetAmount - actualValue) / quote.price
}

/**
 * Ist die Position „nahe" der Bandgrenze (Vorwarnstufe, gelber Badge)?
 * Kriterium: relatives Delta ist innerhalb 1 %-Punkt der Bandgrenze.
 */
export function isNearBand(
  actualValue: number,
  low: number,
  high: number,
  target: number,
): boolean {
  if (target === 0) return false
  if (actualValue < low || actualValue > high) return false
  const upperMargin = ((high - actualValue) * 100) / target
  const lowerMargin = ((actualValue - low) * 100) / target
  return upperMargin <= 1 || lowerMargin <= 1
}

// ────────────────────────────────────────────────────────────────────────────
// Aggregator
// ────────────────────────────────────────────────────────────────────────────

/**
 * Unterdrückt ein Signal, für das sich keine Order lohnt.
 *
 * Relative Bänder machen kleine Positionen empfindlich — das ist ihr Zweck,
 * sonst wären sie nie an der Reihe. Als Geldbetrag gerechnet kippt derselbe Vorzug
 * aber: Ein Ziel von 2 % gibt bei einem Band von 6 % schon bei 120 € ein
 * Signal, und dafür lohnt keine Order. Wer solchen Signalen nicht folgt,
 * gewöhnt sich an, Signale zu übergehen — das ist schlimmer als keines.
 *
 * Die Abweichung bleibt sichtbar; nur der Handlungsbedarf entfällt.
 *
 * @param suggestion Ergebnis des Bandvergleichs.
 * @param deltaEuro  Abstand zum Zielwert in der Depotwährung (Vorzeichen egal).
 * @param minTrade   Mindestbetrag; `0` schaltet die Prüfung ab.
 */
export function applyMinTrade(
  suggestion: Suggestion,
  deltaEuro: number,
  minTrade: number,
): { suggestion: Suggestion; belowMinTrade: boolean } {
  if (suggestion === 'ok' || minTrade <= 0) return { suggestion, belowMinTrade: false }
  if (Math.abs(deltaEuro) >= minTrade) return { suggestion, belowMinTrade: false }
  return { suggestion: 'ok', belowMinTrade: true }
}

/**
 * Urteil ohne Band: Am Termin zählt jede Abweichung vom Ziel.
 *
 * @param marketValue Aktueller Marktwert.
 * @param target      Zielwert in der Depotwährung.
 */
export function calendarSuggestion(marketValue: number, target: number): Suggestion {
  if (marketValue < target) return 'buy'
  if (marketValue > target) return 'sell'
  return 'ok'
}

/**
 * Führt Band- und Terminurteil zusammen.
 *
 * Bei `both` gilt beides nebeneinander: Das Band meldet laufend, der Termin
 * nimmt zusätzlich die kleineren Abweichungen mit. Vorrang hat das Band —
 * es ist die schärfere Aussage und war zuerst da.
 *
 * @param bandVerdict Urteil aus den Toleranzbändern.
 * @param trigger     Eingestellter Auslöser.
 * @param due         Ist der Termin erreicht?
 * @param marketValue Aktueller Marktwert.
 * @param target      Zielwert in der Depotwährung.
 */
export function combineSuggestion(
  bandVerdict: Suggestion,
  trigger: RebalancingTrigger,
  due: boolean,
  marketValue: number,
  target: number,
): Suggestion {
  const fromBands = usesBands(trigger) ? bandVerdict : 'ok'
  if (fromBands !== 'ok') return fromBands
  if (usesCalendar(trigger) && due) return calendarSuggestion(marketValue, target)
  return 'ok'
}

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

export interface LiquidityResult {
  /** Geldmarkt + Cash — die tatsächlich verfügbare Liquidität. */
  liquidAssets: number
  /** Betrag, der als Sicherheit unangetastet bleiben soll. */
  securityBuffer: number
  /**
   * Was höchstens investiert werden kann: verfügbare Liquidität abzüglich
   * Sicherheitspuffer. Negativ heißt, der Puffer ist noch nicht erreicht.
   */
  investmentReserve: number
  /** Dieselbe Zahl als Anteil am Gesamtvermögen. */
  investmentReservePercent: number
}

/**
 * Berechnet die Liquiditätskennzahlen.
 *
 * Nur Geldmarkt und Cash zählen als verfügbar — Laufzeit-Anleihen nicht.
 * Sie sind zwar Anleihen, aber weder kurzfristig noch schwankungsarm genug,
 * um als Reserve für einen Nachkauf zu dienen.
 */
export function computeLiquidity(
  portfolio: Portfolio,
  quotes: QuoteMap,
  settings: Settings,
  total: number,
  rates: FxMap = new Map(),
): LiquidityResult {
  const liquidAssets =
    groupMarketValue('moneymarket', portfolio, quotes, baseCurrencyOf(portfolio), rates) +
    groupMarketValue('cash', portfolio, quotes, baseCurrencyOf(portfolio), rates)

  const securityBuffer = resolveAmount(
    portfolio.amountSettings?.securityBuffer ?? settings.securityBuffer,
    total,
  )
  const investmentReserve = liquidAssets - securityBuffer

  return {
    liquidAssets,
    securityBuffer,
    investmentReserve,
    investmentReservePercent: actualPercent(investmentReserve, total),
  }
}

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

// Geldmarkt steht neben Cash: beide zusammen bilden die Investitionsreserve.

/** Ziel-% der Gruppe = Summe der Ziel-% der Sub-Positionen. */
function groupTargetPercent(group: AssetGroup, portfolio: Portfolio): number {
  return portfolio.positions
    .filter((position) => position.enabled && position.group === group)
    .reduce((sum, position) => sum + position.targetPercent, 0)
}

/** Was Zeile und Gruppe für ihr Urteil brauchen; einmal je Berechnung bestimmt. */
interface RowContext {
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
function positionRow(position: Position, context: RowContext): PositionResult {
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
function groupRow(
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
