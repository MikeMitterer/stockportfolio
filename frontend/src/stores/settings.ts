/**
 * Pinia-Store für die Einstellungen (Bänder, Kennzahlen, Anzeige).
 * Jede Änderung wird über das aktive Repository durchgeschrieben.
 */

import { acceptHMRUpdate, defineStore } from 'pinia'
import { ref } from 'vue'
import { consola } from 'consola'
import { createSettingsRepository } from '@/data/repository'
import { emptyStatusLabels, readStatusLabels } from '@/domain/statusLabels'
import { readWebAddress } from '@/domain/links'
import { INFLATION_RANGE, withPlanEntry } from '@/domain/withdrawalPlan'
import type {
  Bands,
  ExternalLink,
  InstrumentRef,
  LifeData,
  PlanValueSource,
  Settings,
  WithdrawalPlan,
  WithdrawalPlanEntry,
  WithdrawalRules,
  WithdrawalSelection,
  WithdrawalSettings,
  WithdrawalStrategyKey,
} from '@/types/portfolio'

/**
 * Voreingestellte externe Verweise.
 *
 * Bewusst als Daten und nicht im Code verdrahtet: Der Meldefonds-Nachweis der
 * ÖKB gilt nur für Österreich und wäre für andere Länder sinnlos; extraETF
 * trennt Aktien und Fonds in verschiedene Adressen. Wer will, ändert, ergänzt
 * oder deaktiviert das in den Einstellungen.
 */
export function defaultLinks(): ExternalLink[] {
  return [
    {
      id: 'extraetf-etf',
      label: 'extraETF',
      urlTemplate: 'https://extraetf.com/de/etf-profile/{isin}',
      appliesTo: ['etf'],
      enabled: true,
    },
    {
      id: 'extraetf-stock',
      label: 'extraETF',
      urlTemplate: 'https://extraetf.com/de/stock-profile/{isin}',
      appliesTo: ['stock'],
      enabled: true,
    },
    {
      id: 'oekb-meldefonds',
      label: 'myOEKB — Meldefonds',
      urlTemplate:
        'https://my.oekb.at/kapitalmarkt-services/kms-output/fonds-info/sd/af/f?isin={isin}',
      // Nur Fonds: eine Aktie kann kein Meldefonds sein.
      appliesTo: ['etf'],
      enabled: true,
    },
  ]
}

/** Vorgaben beim Erststart. */
export function defaultSettings(activePortfolioId: string): Settings {
  return {
    activePortfolioId,
    totalRounding: -3,
    bands: { lowerPercent: 6, upperPercent: 15 },
    // Kein erfundener Betrag: Wie viel jemand als Notgroschen stehen lassen
    // will, hängt an seinem Leben, nicht an seinem Depot — jede Vorgabe wäre
    // geraten und im Zweifel absurd (ein fester Betrag ist für das eine Depot
    // die Hälfte, für das nächste ein Vielfaches). Null heißt schlicht „noch
    // nicht festgelegt"; die Reserve ist dann Geldmarkt + Cash.
    securityBuffer: { mode: 'percent', value: 0 },
    // Aus: Wie klein ein Trade sein darf, hängt an Gebühren und Ordergrößen
    // der jeweiligen Bank — jede Vorgabe wäre geraten.
    minTradeSize: { mode: 'absolute', value: 0 },
    // Bänder allein — so hat die App bisher gerechnet, und eine Umstellung
    // ohne Zutun des Nutzers wäre eine stille Verhaltensänderung. Der Termin
    // kommt dazu, wenn er ihn einschaltet.
    rebalancing: { trigger: 'bands', intervalMonths: 12 },
    refresh: { autoOnLoad: true, staleAfterMinutes: 60 },
    links: defaultLinks(),
    // Keiner: Welcher Index als Maßstab taugt, hängt am Depot und seinem Markt.
    // Eine fest verdrahtete ISIN wäre eine Annahme über beides.
    referenceIndex: null,
    // Leer: Geburtsdatum und Lebenserwartung kennt nur, wer sie einträgt.
    life: { birthDate: null, lifeExpectancy: null },
    withdrawal: defaultWithdrawal(),
    ui: {
      // Lang genug zum Lesen, kurz genug, um beim Tippen nicht zu stören.
      notificationSeconds: 8,
      // Ein Monat als Vorgabe: kurz genug für die aktuelle Bewegung, lang
      // genug, dass ein einzelner Tag nicht das ganze Bild bestimmt.
      historyPeriod: 'month',
      // Leer: Der Punkt bleibt, bis jemand eigene Wörter einträgt (T-161).
      statusLabels: emptyStatusLabels(),
    },
  }
}

/**
 * Vorgaben der Entnahmeseite (T-177).
 *
 * 4 % mit Inflationsanpassung ist die bekannte Faustregel und damit der
 * Ausgangspunkt, an dem sich jeder orientiert; 2 % Inflation ist das Ziel der
 * EZB. Ein Papier als Renditebasis gibt es nicht vorab — welches taugt, hängt
 * am Depot, und eine fest verdrahtete ISIN wäre eine Annahme darüber.
 *
 * 5 % nach oben und 2,5 % nach unten sind die Grenzen, mit denen Vanguard seine
 * Dynamic-Spending-Regel beschreibt. Eine feste Quote nennt Vanguard nicht;
 * 4 % ist dort das übliche Beispiel und macht beide Strategien vergleichbar.
 */
export function defaultWithdrawal(): WithdrawalSettings {
  return {
    basis: null,
    indexBasis: null,
    dividendPercent: null,
    dividendIndex: null,
    convertBasis: true,
    matchVolatility: true,
    baseAmount: null,
    preferredStrategy: null,
    infoLinks: { fixed: null, dynamic: null },
    strategy: 'compare',
    goal: 'deplete',
    certaintyPercent: 90,
    ratePercent: 4,
    inflationAdjusted: true,
    inflationPercent: 2,
    dynamicRatePercent: 4,
    ceilingPercent: 5,
    floorPercent: 2.5,
    endAge: null,
    plan: null,
  }
}

/**
 * Ergänzt fehlende Felder aus den Vorgaben.
 *
 * Gespeicherte Einstellungen stammen womöglich aus einer älteren Fassung und
 * kennen neu hinzugekommene Felder nicht. Ohne diese Auffrischung stünde die
 * Oberfläche vor `undefined`.
 */
export function withDefaults(stored: Partial<Settings>): Settings {
  const base = defaultSettings(stored.activePortfolioId ?? '')

  return {
    ...base,
    ...stored,
    bands: { ...base.bands, ...stored.bands },
    refresh: { ...base.refresh, ...stored.refresh },
    securityBuffer: stored.securityBuffer ?? base.securityBuffer,
    minTradeSize: stored.minTradeSize ?? base.minTradeSize,
    rebalancing: { ...base.rebalancing, ...stored.rebalancing },
    links: stored.links?.length ? stored.links : base.links,
    referenceIndex: readInstrumentRef(stored.referenceIndex),
    life: readLifeData(stored.life),
    withdrawal: readWithdrawal(stored.withdrawal),
    ui: {
      notificationSeconds: stored.ui?.notificationSeconds ?? base.ui.notificationSeconds,
      historyPeriod: stored.ui?.historyPeriod ?? base.ui.historyPeriod,
      statusLabels: readStatusLabels(stored.ui?.statusLabels),
    },
  }
}

/**
 * Liest einen gespeicherten Referenzindex typgeprüft.
 *
 * Einstellungen kommen als freies JSON von der Konto-API oder aus einem
 * Backup. Ein unvollständiger Eintrag gilt als „keiner“, statt das Diagramm
 * mit einer Linie ohne Namen oder Währung zu versorgen.
 */
export function readInstrumentRef(value: unknown): InstrumentRef | null {
  if (typeof value !== 'object' || value === null) return null
  const entry = value as Record<string, unknown>
  const { isin, symbol, name, currency } = entry
  if (typeof symbol !== 'string' || !symbol) return null
  if (typeof name !== 'string' || !name) return null
  if (typeof currency !== 'string' || !currency) return null
  if (isin !== null && isin !== undefined && typeof isin !== 'string') return null
  return { isin: isin || null, symbol, name, currency }
}

/** Endliche Zahl in einem Bereich, sonst `null`. */
function numberWithin(value: unknown, min: number, max: number): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
    ? value
    : null
}

/**
 * Liest die Lebensdaten typgeprüft.
 *
 * Ein Geburtsdatum in anderer Form oder eine Lebenserwartung außerhalb von
 * 1 bis 130 Jahren gilt als „nicht erfasst“: Die Entnahmeseite fragt dann
 * danach, statt mit einem unsinnigen Zeitraum zu rechnen.
 */
export function readLifeData(value: unknown): LifeData {
  const entry = readRecord(value)
  const birthDate =
    typeof entry.birthDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(entry.birthDate)
      ? entry.birthDate
      : null
  return { birthDate, lifeExpectancy: numberWithin(entry.lifeExpectancy, 1, 130) }
}

const STRATEGY_KEYS: WithdrawalStrategyKey[] = ['fixed', 'dynamic']
const SELECTIONS: WithdrawalSelection[] = [...STRATEGY_KEYS, 'compare']

/** Liest ein freies JSON-Objekt; alles andere gilt als leer. */
function readRecord(value: unknown): Record<string, unknown> {
  return (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>
}

/** Inflation in Prozent; negativ bei fallenden Preisen. */
const readInflation = (value: unknown) =>
  numberWithin(value, INFLATION_RANGE.min, INFLATION_RANGE.max)

/** Liest die Rechenregeln beider Strategien; Ungültiges fällt auf die Vorgabe. */
function readRules(entry: Record<string, unknown>): WithdrawalRules {
  const base = defaultWithdrawal()
  return {
    ratePercent: numberWithin(entry.ratePercent, 0, 100) ?? base.ratePercent,
    inflationAdjusted:
      typeof entry.inflationAdjusted === 'boolean'
        ? entry.inflationAdjusted
        : base.inflationAdjusted,
    inflationPercent: readInflation(entry.inflationPercent) ?? base.inflationPercent,
    dynamicRatePercent: numberWithin(entry.dynamicRatePercent, 0, 100) ?? base.dynamicRatePercent,
    ceilingPercent: numberWithin(entry.ceilingPercent, 0, 100) ?? base.ceilingPercent,
    floorPercent: numberWithin(entry.floorPercent, 0, 100) ?? base.floorPercent,
  }
}

/** Wählbare Sicherheit; unter der Hälfte der Durchläufe wäre es keine mehr. */
export const CERTAINTY_RANGE = { min: 50, max: 100 }

/** Früheste und späteste Jahreszahl eines Entnahmeplans. */
const PLAN_YEARS = { min: 1950, max: 2200 }

const PLAN_VALUE_SOURCES: PlanValueSource[] = ['recorded', 'estimated', 'created']

/**
 * Liest den Entnahmeplan; ohne gültiges Startjahr gibt es keinen. Einzelne
 * unlesbare Jahre fallen weg, der Rest des Plans bleibt.
 *
 * Pläne vor T-200 führten den Startbetrag eigens und hielten Schätzungen
 * (`computed`) ungefragt fest: Der Betrag wird zum Depotwert des Startjahrs,
 * solche Schätzungen fallen weg und werden neu angeboten.
 */
function readPlan(value: unknown): WithdrawalPlan | null {
  const entry = readRecord(value)
  const readYear = (year: unknown): number | null => {
    const known = numberWithin(year, PLAN_YEARS.min, PLAN_YEARS.max)
    return known !== null && Number.isInteger(known) ? known : null
  }
  const readAmount = (amount: unknown) => numberWithin(amount, 0, Number.MAX_SAFE_INTEGER)
  const startYear = readYear(entry.startYear)
  if (startYear === null) return null
  const years: WithdrawalPlanEntry[] = (Array.isArray(entry.years) ? entry.years : []).flatMap(
    (item) => {
      const record = readRecord(item)
      const year = readYear(record.year)
      if (year === null) return []
      return [
        {
          year,
          value: record.source === 'computed' ? null : readAmount(record.value),
          source: PLAN_VALUE_SOURCES.find((known) => known === record.source) ?? null,
          withdrawn: readAmount(record.withdrawn),
          inflationPercent: readInflation(record.inflationPercent),
        },
      ]
    },
  )
  const startAmount = readAmount(entry.startAmount)
  return {
    portfolioId: typeof entry.portfolioId === 'string' ? entry.portfolioId : null,
    startYear,
    rules: readRules(readRecord(entry.rules)),
    years: startAmount
      ? withPlanEntry(years, startYear, { value: startAmount, source: null })
      : years,
  }
}

/** Liest die Annahmen der Entnahmeseite typgeprüft; Ungültiges fällt auf die Vorgabe. */
export function readWithdrawal(value: unknown): WithdrawalSettings {
  const base = defaultWithdrawal()
  const entry = readRecord(value)
  const infoLinks = readRecord(entry.infoLinks)
  const indexBasis = readInstrumentRef(entry.indexBasis)
  return {
    ...readRules(entry),
    basis: readInstrumentRef(entry.basis),
    indexBasis,
    dividendPercent: numberWithin(entry.dividendPercent, 0, 10),
    // Vor T-218 stand der Index nicht dabei; der Zuschlag galt dem gewählten.
    dividendIndex:
      typeof entry.dividendIndex === 'string' ? entry.dividendIndex : (indexBasis?.symbol ?? null),
    convertBasis: typeof entry.convertBasis === 'boolean' ? entry.convertBasis : base.convertBasis,
    matchVolatility:
      typeof entry.matchVolatility === 'boolean' ? entry.matchVolatility : base.matchVolatility,
    baseAmount: numberWithin(entry.baseAmount, 0, Number.MAX_SAFE_INTEGER),
    preferredStrategy: STRATEGY_KEYS.find((key) => key === entry.preferredStrategy) ?? null,
    infoLinks: {
      fixed: readWebAddress(infoLinks.fixed),
      dynamic: readWebAddress(infoLinks.dynamic),
    },
    strategy: SELECTIONS.find((key) => key === entry.strategy) ?? base.strategy,
    goal: entry.goal === 'preserve' ? 'preserve' : base.goal,
    certaintyPercent:
      numberWithin(entry.certaintyPercent, CERTAINTY_RANGE.min, CERTAINTY_RANGE.max) ??
      base.certaintyPercent,
    endAge: numberWithin(entry.endAge, 1, 130),
    plan: readPlan(entry.plan),
  }
}

export const useSettingsStore = defineStore('settings', () => {
  const repository = createSettingsRepository()

  const settings = ref<Settings>(defaultSettings(''))
  const loaded = ref<boolean>(false)

  /** Lädt die Einstellungen; legt beim Erststart die Vorgaben an. */
  async function load(fallbackPortfolioId: string): Promise<void> {
    const stored = await repository.load()
    if (stored) {
      // Ältere Datensätze kennen neuere Felder nicht — auffrischen und, falls
      // dabei etwas ergänzt wurde, gleich zurückschreiben.
      const merged = withDefaults(stored)
      settings.value = merged
      if (!stored.links?.length) {
        await repository.save(merged)
        consola.info('settings: fehlende Felder ergänzt')
      }
    } else {
      settings.value = defaultSettings(fallbackPortfolioId)
      await repository.save(settings.value)
      consola.info('settings: Vorgaben angelegt')
    }
    loaded.value = true
  }

  /** Liest eine fremde Änderung, ohne dabei selbst einen Schreibvorgang auszulösen. */
  async function refreshFromServer(): Promise<void> {
    const stored = await repository.load()
    settings.value = stored
      ? withDefaults(stored)
      : defaultSettings(settings.value.activePortfolioId)
    loaded.value = true
  }

  /** Ersetzt die Liste der externen Verweise. */
  async function setLinks(links: ExternalLink[]): Promise<void> {
    await patch({ links })
  }

  /** Setzt die Verweise auf die Vorgaben zurück. */
  async function resetLinks(): Promise<void> {
    await patch({ links: defaultLinks() })
  }

  /** Setzt oder entfernt (`null`) den Referenzindex. */
  async function setReferenceIndex(referenceIndex: InstrumentRef | null): Promise<void> {
    await patch({ referenceIndex })
  }

  /** Ändert einzelne Lebensdaten. */
  async function setLife(changes: Partial<LifeData>): Promise<void> {
    await patch({ life: { ...settings.value.life, ...changes } })
  }

  /** Ändert einzelne Annahmen der Entnahmeseite. */
  async function setWithdrawal(changes: Partial<WithdrawalSettings>): Promise<void> {
    await patch({ withdrawal: { ...settings.value.withdrawal, ...changes } })
  }

  /** Übernimmt einzelne Felder und schreibt sie durch. */
  async function patch(changes: Partial<Settings>): Promise<void> {
    settings.value = { ...settings.value, ...changes }
    await repository.save(settings.value)
  }

  /** Setzt die Toleranzbänder. */
  async function setBands(bands: Bands): Promise<void> {
    await patch({ bands })
  }

  /** Wechselt das aktive Portfolio. */
  async function setActivePortfolio(portfolioId: string): Promise<void> {
    await patch({ activePortfolioId: portfolioId })
  }

  return {
    settings,
    loaded,
    load,
    refreshFromServer,
    patch,
    setBands,
    setActivePortfolio,
    setLinks,
    resetLinks,
    setReferenceIndex,
    setLife,
    setWithdrawal,
  }
})

/*
 * Hot-Reload: Ohne diese Zeile behält der Browser beim Speichern die alte
 * Fassung des Stores. Neue Methoden fehlen dann — der Aufruf läuft ins Leere
 * und man sucht den Fehler im eigenen Code, obwohl nur ein Neuladen fehlt.
 */
if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useSettingsStore, import.meta.hot))
}
