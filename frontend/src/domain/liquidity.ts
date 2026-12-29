/** Verfügbare Liquidität und was davon höchstens investiert werden kann. */

import { resolveAmount } from './amount'
import { baseCurrencyOf } from './fx'
import { actualPercent } from './rebalancingBands'
import { groupMarketValue } from './valuation'
import type { FxMap } from '@/types/fx'
import type { Portfolio, QuoteMap, Settings } from '@/types/portfolio'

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
