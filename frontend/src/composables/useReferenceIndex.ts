/**
 * Referenzindex des Gesamtwert-Diagramms (T-143): Eingabe prüfen, Verlauf
 * laden und sagen, warum keine Vergleichslinie entsteht.
 *
 * Der Index ist ein Papier aus StockInfo, das nicht im Depot liegen muss.
 * Festgelegt wird er per ISIN oder Ticker; geprüft wird gegen den Katalog
 * (`/instruments`) und einen Kursabruf — dieselbe Bedingung wie bei einer
 * neuen Depotposition.
 */
import { computed, type ComputedRef } from 'vue'
import { useI18n } from 'vue-i18n'
import type { StockInfoClient } from '@/api/stockinfo/client'
import { describeFailure } from '@/api/stockinfo/errors'
import type { InstrumentSummary } from '@/api/stockinfo/types'
import { majorCurrency } from '@/domain/fx'
import { convertDaily, type RateCut } from '@/domain/fxHistory'
import type { HistoryPoint } from '@/domain/sparkline'
import { useFxHistoryStore } from '@/stores/fxHistory'
import { useHistoryStore } from '@/stores/history'
import { useSettingsStore } from '@/stores/settings'
import type { InstrumentRef } from '@/types/portfolio'

/** Der Vergleich braucht den ganzen Verlauf; das Diagramm schneidet daraus zu. */
const REFERENCE_PERIOD = 'max' as const

/** ISIN: zwei Buchstaben Land, neun alphanumerische Zeichen, eine Prüfziffer. */
const ISIN_PATTERN = /^[A-Z]{2}[A-Z0-9]{9}[0-9]$/

/** Ergebnis der Prüfung einer Eingabe. */
export type ReferenceResolution =
  | { ok: true; value: InstrumentRef }
  | { ok: false; reason: 'empty' | 'unknown' | 'ambiguous' | 'quote'; detail?: string }

/**
 * Sucht die Listings im Katalog, die zur Eingabe passen.
 *
 * Eine ISIN trifft alle Listings dieses Papiers; welches davon kursgebend ist,
 * entscheidet StockInfo beim Abruf über die ISIN — wie bei einer Position mit
 * ISIN. Ein Ticker trifft das vollständige Symbol (`VWCE.DE`) oder das Kürzel
 * eines börsennotierten Listings (`VWCE`); das kann mehrere Börsen treffen.
 *
 * @returns `kind` sagt, wie abgerufen wird; `matches` die passenden Listings.
 */
export function matchReferenceInput(
  input: string,
  catalogue: InstrumentSummary[],
): { kind: 'isin' | 'symbol'; query: string; matches: InstrumentSummary[] } {
  const query = input.trim().toUpperCase()
  if (ISIN_PATTERN.test(query)) {
    return {
      kind: 'isin',
      query,
      matches: catalogue.filter((entry) => entry.isin?.toUpperCase() === query),
    }
  }
  const matches = catalogue.filter(
    (entry) =>
      entry.symbol.toUpperCase() === query ||
      (entry.identity.kind === 'listed' && entry.identity.ticker.toUpperCase() === query),
  )
  const unique = [...new Map(matches.map((entry) => [entry.listing_id, entry])).values()]
  return { kind: 'symbol', query, matches: unique }
}

/**
 * Prüft eine Eingabe gegen Katalog und Kursabruf.
 *
 * Unbekannt ist, was der Katalog nicht führt; mehrdeutig ein Ticker, der
 * mehrere Listings trifft. Erst ein erfolgreicher Kursabruf liefert Namen und
 * Währung, die das Diagramm braucht.
 */
export async function resolveReferenceIndex(
  client: StockInfoClient,
  catalogue: InstrumentSummary[],
  input: string,
): Promise<ReferenceResolution> {
  if (!input.trim()) return { ok: false, reason: 'empty' }
  const { kind, query, matches } = matchReferenceInput(input, catalogue)
  if (matches.length === 0) return { ok: false, reason: 'unknown', detail: query }
  if (kind === 'symbol' && matches.length > 1) {
    return {
      ok: false,
      reason: 'ambiguous',
      detail: matches.map((entry) => entry.symbol).join(', '),
    }
  }
  try {
    const quote =
      kind === 'isin'
        ? await client.getQuoteByIsin(query)
        : await client.getQuoteBySymbol(matches[0]!.symbol)
    return {
      ok: true,
      value: {
        isin: kind === 'isin' ? query : null,
        symbol: quote.symbol,
        name: quote.name || quote.symbol,
        currency: quote.currency,
      },
    }
  } catch (cause) {
    return { ok: false, reason: 'quote', detail: describeFailure(cause) }
  }
}

/** Was das Diagramm zum Referenzindex braucht. */
export interface ChartReference {
  name: string
  /** Verlauf in Depotwährung; leer, wenn Kurse oder Wechselkurse fehlen. */
  points: HistoryPoint[]
  /** Zeitraum, auf den fehlende Wechselkurse den Verlauf kürzen. */
  cut?: RateCut
}

/**
 * Referenzindex für das Diagramm eines Depots.
 *
 * @param client       StockInfo-Client; ohne ihn bleibt es beim Zwischenspeicher.
 * @param baseCurrency Depotwährung; ein Index in anderer Währung wird umgerechnet.
 */
export function useReferenceIndex(
  client: StockInfoClient | null,
  baseCurrency: ComputedRef<string>,
) {
  const { t } = useI18n()
  const settingsStore = useSettingsStore()
  const historyStore = useHistoryStore()
  const fxHistoryStore = useFxHistoryStore()

  const selected = computed(() => settingsStore.settings.referenceIndex)

  /** Währung des Index, wenn das Depot in einer anderen geführt wird. */
  const foreignCurrency = computed(() => {
    const currency = selected.value ? majorCurrency(selected.value.currency) : null
    return currency === baseCurrency.value ? null : currency
  })
  const rates = computed(() =>
    foreignCurrency.value
      ? fxHistoryStore.get(foreignCurrency.value, baseCurrency.value, 'day')
      : null,
  )

  const series = computed(() =>
    selected.value ? historyStore.get(selected.value, REFERENCE_PERIOD) : null,
  )

  const loading = computed(
    () => (series.value?.loading ?? false) || rates.value?.status === 'loading',
  )

  const reference = computed<ChartReference | null>(() => {
    if (!selected.value) return null
    const { name } = selected.value
    const points = series.value?.points ?? []
    if (!foreignCurrency.value) return { name, points }
    if (rates.value?.status !== 'ready') return { name, points: [] }
    return { name, ...convertDaily(points, rates.value.history) }
  })

  /** Hinweis statt Linie — oder `null`, wenn es nichts zu sagen gibt. */
  const note = computed<string | null>(() => {
    const index = selected.value
    if (!index || !series.value || loading.value) return null
    if (series.value.points.length === 0) return t('referenceIndex.noHistory', { name: index.name })
    // Noch nicht angefragt ist kein Grund, erst die Antwort ist einer.
    if (!foreignCurrency.value || !rates.value || reference.value!.points.length > 0) return null
    const message = t('referenceIndex.noRates', {
      name: index.name,
      currency: foreignCurrency.value,
      base: baseCurrency.value,
    })
    return rates.value.status === 'failed' ? `${message} ${rates.value.reason}` : message
  })

  /** Lädt den Verlauf des gesetzten Index, bei fremder Währung samt Wechselkursen. */
  async function load(): Promise<void> {
    if (!selected.value) return
    const currency = foreignCurrency.value
    await Promise.all([
      historyStore.ensure(client, selected.value, REFERENCE_PERIOD),
      client && currency
        ? fxHistoryStore.ensure(client, currency, baseCurrency.value, 'day')
        : undefined,
    ])
  }

  return { selected, reference, note, loading, load }
}
