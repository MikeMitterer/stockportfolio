/**
 * Bänder und Empfehlungen des Rebalancings: Bandgrenzen, Abweichung vom Ziel
 * und das Urteil aus Band, Termin und Mindestorder.
 *
 * 1:1 abgeleitet aus der Excel-Vorlage (Spalten L, R, Q, S, X, Z). Reine
 * Funktionen, kein DOM, keine API.
 */

import { usesBands, usesCalendar } from './schedule'
import type {
  Bands,
  Position,
  QuoteCacheEntry,
  RebalancingTrigger,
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
