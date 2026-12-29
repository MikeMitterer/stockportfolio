/**
 * Renditebasis der Entnahme-Simulation (T-177, T-189).
 *
 * Führt StockInfo mindestens einen Index, stammen die Renditen aus einem Index:
 * Er reicht meist viel weiter zurück als ein ETF. Ohne Index gilt das gewählte
 * Wertpapier. Zwei Reihen werden nie zusammengesetzt.
 *
 * Notiert die Basis in fremder Währung, rechnen frühere Wechselkurse sie in die
 * Depotwährung um (T-201). Reichen sie nicht, gelten die Renditen der
 * Kurswährung, und die Seite sagt es. Wer keine Umrechnung möchte, schaltet sie
 * ab und rechnet ebenfalls mit der Kurswährung (T-209).
 */
import { computed, watch, type ComputedRef } from 'vue'
import type { StockInfoClient } from '@/api/stockinfo/client'
import type { InstrumentSummary } from '@/api/stockinfo/types'
import { majorCurrency } from '@/domain/fx'
import { convertCloses, describeConversion, type Conversion } from '@/domain/fxHistory'
import { indexRank, isIndex, suggestedDividendPercent } from '@/domain/indexInstrument'
import { returnHistory, type ReturnHistory } from '@/domain/montecarlo'
import type { HistoryPoint } from '@/domain/sparkline'
import { useFxHistoryStore } from '@/stores/fxHistory'
import { useHistoryStore } from '@/stores/history'
import { useInstrumentsStore } from '@/stores/instruments'
import { usePortfolioStore } from '@/stores/portfolio'
import type { InstrumentRef, WithdrawalSettings } from '@/types/portfolio'

/** Die Simulation braucht die ganze Geschichte. */
const HISTORY_PERIOD = 'max' as const

/** Ab so vielen Tagen ohne Kurs gilt ein Index als veraltet; Feiertage bleiben darunter. */
const OUTDATED_AFTER_DAYS = 7

/** Eine wählbare Renditebasis aus dem Katalog. */
export interface BasisOption {
  value: string
  label: string
  held: boolean
  instrument: InstrumentRef
}

/** Warum die Renditen in der Kurswährung bleiben; ohne Grund reichen die Kurse nicht. */
export interface Unconverted {
  currency: string
  reason: string | null
}

/** Kurshistorie unter 15 Jahren (`thin`) oder zu kurz zum Rechnen (`tooShort`). */
export type HistoryShortage = 'thin' | 'tooShort'

/** Katalogeintrag als gewähltes Papier; ohne Währung nicht wählbar. */
function toInstrumentRef(entry: InstrumentSummary): InstrumentRef | null {
  if (!entry.currency) return null
  return {
    isin: entry.isin,
    symbol: entry.symbol,
    name: entry.name || entry.symbol,
    currency: entry.currency,
  }
}

/** Dasselbe Papier? ISIN, wenn beide eine haben, sonst das Symbol. */
function samePaper(a: InstrumentRef, b: InstrumentRef): boolean {
  if (a.isin && b.isin) return a.isin === b.isin
  return a.symbol === b.symbol
}

/** Eintrag der Auswahlliste zu einem gespeicherten Papier. */
function findOption(options: BasisOption[], saved: InstrumentRef | null): BasisOption | null {
  if (!saved) return null
  return (
    options.find(
      (option) => option.instrument.symbol === saved.symbol && samePaper(option.instrument, saved),
    ) ??
    options.find((option) => samePaper(option.instrument, saved)) ??
    null
  )
}

/**
 * @param withdrawal   Annahmen der Seite, auch noch ungespeicherte.
 * @param adjust       Schreibt geänderte Annahmen.
 * @param client       StockInfo-Client; ohne ihn bleibt es beim Zwischenspeicher.
 * @param baseCurrency Depotwährung.
 */
export function useWithdrawalBasis(
  withdrawal: ComputedRef<WithdrawalSettings>,
  adjust: (changes: Partial<WithdrawalSettings>) => void,
  client: StockInfoClient | null,
  baseCurrency: ComputedRef<string>,
) {
  const fxHistoryStore = useFxHistoryStore()
  const historyStore = useHistoryStore()
  const instrumentsStore = useInstrumentsStore()
  const portfolioStore = usePortfolioStore()

  function toOptions(entries: InstrumentSummary[]): BasisOption[] {
    const heldKeys = new Set(
      portfolioStore.positions
        .filter((position) => position.group !== 'cash')
        .map((position) => position.isin ?? position.symbol),
    )
    return entries.flatMap((entry) => {
      const instrument = toInstrumentRef(entry)
      if (!instrument) return []
      return {
        value: entry.listing_id,
        label: `${instrument.name} · ${entry.symbol}`,
        held: heldKeys.has(entry.isin ?? entry.symbol),
        instrument,
      }
    })
  }

  const indexOptions = computed(() =>
    toOptions(instrumentsStore.instruments.filter(isIndex)).sort(
      (a, b) =>
        indexRank(a.instrument.symbol) - indexRank(b.instrument.symbol) ||
        a.label.localeCompare(b.label),
    ),
  )

  /** Papiere im Depot zuerst — dort sucht man zuerst. */
  const assetOptions = computed(() =>
    toOptions(instrumentsStore.instruments.filter((entry) => !isIndex(entry))).sort(
      (a, b) => Number(b.held) - Number(a.held) || a.label.localeCompare(b.label),
    ),
  )

  /**
   * Ob es einen Index gibt, sagt erst der Katalog. Bis dahin bleibt die Basis
   * offen, statt kurz mit dem Asset zu rechnen und davor zu warnen.
   */
  const basisPending = computed(
    () => client !== null && !instrumentsStore.loaded && !instrumentsStore.error,
  )

  const usesIndex = computed(() => indexOptions.value.length > 0)
  const basisOptions = computed(() => (usesIndex.value ? indexOptions.value : assetOptions.value))

  const selectedOption = computed(() =>
    usesIndex.value
      ? (findOption(indexOptions.value, withdrawal.value.indexBasis) ?? indexOptions.value[0]!)
      : findOption(assetOptions.value, withdrawal.value.basis),
  )

  /** Papier oder Index, aus dem gerechnet wird. */
  const basis = computed<InstrumentRef | null>(() => {
    if (basisPending.value) return null
    return usesIndex.value ? selectedOption.value!.instrument : withdrawal.value.basis
  })

  const suggestedDividend = computed(() =>
    usesIndex.value && basis.value ? suggestedDividendPercent(basis.value.symbol) : 0,
  )

  /**
   * Eigener Zuschlag, sofern er für den verwendeten Index eingetragen wurde.
   * Fällt der gewählte Index aus dem Katalog, rückt ein anderer nach; enthält
   * der Dividenden schon, zählte ein mitgenommener Zuschlag sie doppelt (T-218).
   */
  const ownDividend = computed(() =>
    withdrawal.value.dividendIndex === basis.value?.symbol
      ? withdrawal.value.dividendPercent
      : null,
  )

  /** Zuschlag in Prozent; bei einem Wertpapier immer 0. */
  const dividendPercent = computed(() =>
    usesIndex.value ? (ownDividend.value ?? suggestedDividend.value) : 0,
  )

  const series = computed(() =>
    basis.value ? historyStore.get(basis.value, HISTORY_PERIOD) : null,
  )

  /** Währung der Basis, wenn sie von der Depotwährung abweicht. */
  const foreignCurrency = computed(() => {
    if (!basis.value) return null
    const currency = majorCurrency(basis.value.currency)
    return currency === baseCurrency.value ? null : currency
  })

  /** Währung, aus der umgerechnet werden soll; `null` auch bei abgeschalteter Umrechnung. */
  const convertedCurrency = computed(() =>
    withdrawal.value.convertBasis ? foreignCurrency.value : null,
  )

  const fxState = computed(() =>
    convertedCurrency.value
      ? fxHistoryStore.get(convertedCurrency.value, baseCurrency.value)
      : null,
  )

  /** Steht fest, ob umgerechnet wird? Sonst erschienen kurz die falschen Renditen. */
  const conversionSettled = computed(
    () =>
      !client ||
      !convertedCurrency.value ||
      (fxState.value !== null && fxState.value.status !== 'loading'),
  )

  /** Liegen Kurse und Wechselkurse vor, auch als Fehler? */
  const historySettled = computed(
    () =>
      !!series.value &&
      !series.value.loading &&
      conversionSettled.value &&
      (series.value.fetchedAt !== null || series.value.error !== null),
  )

  /** Umgerechnete Renditen; `null` ohne genug Wechselkurse. */
  const converted = computed<{
    closes: HistoryPoint[]
    history: ReturnHistory
    conversion: Conversion
  } | null>(() => {
    if (!series.value || fxState.value?.status !== 'ready') return null
    const { points } = series.value
    const fx = fxState.value.history
    const closes = convertCloses(points, fx)
    const history = returnHistory(closes)
    return history && { closes, history, conversion: describeConversion(fx, history, points) }
  })

  /** Kurse, aus denen die Renditen stammen, umgerechnet wie diese. */
  const closes = computed(() => converted.value?.closes ?? series.value?.points ?? [])

  const priceHistory = computed(
    () => converted.value?.history ?? (series.value ? returnHistory(series.value.points) : null),
  )

  /** Jahresrenditen samt Dividendenzuschlag. */
  const history = computed(() => {
    const prices = priceHistory.value
    if (!prices || dividendPercent.value === 0) return prices
    const extra = dividendPercent.value / 100
    return {
      ...prices,
      annualReturns: prices.annualReturns.map((value) => (value === null ? null : value + extra)),
    }
  })

  const shortage = computed<HistoryShortage | null>(() => {
    if (!historySettled.value) return null
    if (priceHistory.value) return priceHistory.value.solid ? null : 'thin'
    // Ein gescheiterter Abruf hat einen eigenen Hinweis.
    return series.value?.error && series.value.points.length === 0 ? null : 'tooShort'
  })

  /** Datum des letzten Kurses, wenn der Index veraltet ist. */
  const outdatedSince = computed<string | null>(() => {
    if (!usesIndex.value || !historySettled.value || !priceHistory.value) return null
    // Vom Kurs selbst, nicht von der Umrechnung: Auch Wechselkurse können enden.
    const last = series.value!.points.reduce(
      (latest, { date }) => (date > latest ? date : latest),
      '',
    )
    const age = (Date.now() - Date.parse(last)) / 86_400_000
    return age > OUTDATED_AFTER_DAYS ? last : null
  })

  const conversion = computed(() => converted.value?.conversion ?? null)

  /** Gesetzt, wenn eine Basis in fremder Währung nicht umgerechnet werden konnte. */
  const unconverted = computed<Unconverted | null>(() => {
    if (!convertedCurrency.value || converted.value) return null
    const state = fxState.value
    return {
      currency: convertedCurrency.value,
      reason: state?.status === 'failed' ? state.reason : null,
    }
  })

  /** Wählt eine Basis aus der Liste. Der Zuschlag gehört zum Index und beginnt neu. */
  function chooseBasis(value: string | null): void {
    const instrument =
      basisOptions.value.find((option) => option.value === value)?.instrument ?? null
    adjust(
      usesIndex.value
        ? { indexBasis: instrument, dividendPercent: null, dividendIndex: null }
        : { basis: instrument },
    )
  }

  /** Trägt einen eigenen Zuschlag für den verwendeten Index ein; `null` nimmt den Vorschlag. */
  function setDividend(percent: number | null): void {
    adjust({
      dividendPercent: percent,
      dividendIndex: percent === null ? null : (basis.value?.symbol ?? null),
    })
  }

  // Auch eine Wahl in einem zweiten Fenster lädt die passende Geschichte.
  watch(
    () => basis.value?.isin ?? basis.value?.symbol,
    () => {
      if (basis.value) void historyStore.ensure(client, basis.value, HISTORY_PERIOD)
    },
    { immediate: true },
  )

  watch(
    [convertedCurrency, baseCurrency],
    ([currency, target]) => {
      if (client && currency) void fxHistoryStore.ensure(client, currency, target)
    },
    { immediate: true },
  )

  return {
    basis,
    basisPending,
    basisOptions,
    selectedOption,
    usesIndex,
    dividendPercent,
    suggestedDividend,
    series,
    historySettled,
    closes,
    history,
    shortage,
    outdatedSince,
    foreignCurrency,
    conversion,
    unconverted,
    chooseBasis,
    setDividend,
  }
}
