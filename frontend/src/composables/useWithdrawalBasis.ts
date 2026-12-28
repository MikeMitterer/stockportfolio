/**
 * Renditebasis der Entnahme-Simulation (T-177, T-189).
 *
 * Führt StockInfo mindestens einen Index, stammen die Renditen aus einem Index:
 * Er reicht meist viel weiter zurück als ein ETF. Ohne Index gilt das gewählte
 * Wertpapier. Zwei Reihen werden nie zusammengesetzt.
 */
import { computed, watch, type ComputedRef } from 'vue'
import type { StockInfoClient } from '@/api/stockinfo/client'
import type { InstrumentSummary } from '@/api/stockinfo/types'
import { majorCurrency } from '@/domain/fx'
import { indexRank, isIndex, suggestedDividendPercent } from '@/domain/indexInstrument'
import { returnHistory } from '@/domain/montecarlo'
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

  /** Zuschlag in Prozent; bei einem Wertpapier immer 0. */
  const dividendPercent = computed(() =>
    usesIndex.value ? (withdrawal.value.dividendPercent ?? suggestedDividend.value) : 0,
  )

  const series = computed(() =>
    basis.value ? historyStore.get(basis.value, HISTORY_PERIOD) : null,
  )

  /** Liegt ein Ergebnis des Abrufs vor, auch ein Fehler? */
  const historySettled = computed(
    () =>
      !!series.value &&
      !series.value.loading &&
      (series.value.fetchedAt !== null || series.value.error !== null),
  )

  const priceHistory = computed(() => (series.value ? returnHistory(series.value.points) : null))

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
    const last = priceHistory.value.to
    const age = (Date.now() - Date.parse(last)) / 86_400_000
    return age > OUTDATED_AFTER_DAYS ? last : null
  })

  /** Notiert die Basis in anderer Währung als das Depot? */
  const currencyMismatch = computed(
    () => !!basis.value && majorCurrency(basis.value.currency) !== baseCurrency.value,
  )

  /** Wählt eine Basis aus der Liste. Der Zuschlag gehört zum Index und beginnt neu. */
  function chooseBasis(value: string | null): void {
    const instrument =
      basisOptions.value.find((option) => option.value === value)?.instrument ?? null
    adjust(
      usesIndex.value ? { indexBasis: instrument, dividendPercent: null } : { basis: instrument },
    )
  }

  // Auch eine Wahl in einem zweiten Fenster lädt die passende Geschichte.
  watch(
    () => basis.value?.isin ?? basis.value?.symbol,
    () => {
      if (basis.value) void historyStore.ensure(client, basis.value, HISTORY_PERIOD)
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
    history,
    shortage,
    outdatedSince,
    currencyMismatch,
    chooseBasis,
  }
}
