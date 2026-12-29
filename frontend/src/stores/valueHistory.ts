/**
 * Wertverlauf des Depots — Schnappschüsse und Rückblick.
 *
 * Zwei Quellen mit unterschiedlicher Verlässlichkeit, deshalb getrennt
 * gehalten: Der **Rückblick** rechnet den heutigen Bestand gegen alte Kurse
 * und ist damit eine Annahme; die **Schnappschüsse** halten fest, was
 * tatsächlich dastand, beginnen aber leer.
 *
 * Geschrieben wird höchstens einmal je Tag und Depot. Öfter brächte nichts —
 * der Verlauf hat die Auflösung eines Tages, weil die Kurse sie haben.
 */

import { acceptHMRUpdate, defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { consola } from 'consola'
import { createValueSnapshotRepository } from '@/data/repository'
import {
  buildBacktest,
  snapshotPoints,
  toSnapshot,
  truthStart,
  type BacktestInput,
  type ValueSnapshot,
} from '@/domain/portfolioHistory'
import type { PerformanceDay } from '@/domain/performanceCsv'
import type { HistoryPoint } from '@/domain/sparkline'
import { isCurrency } from '@/domain/fx'

/** Tagesdatum als `YYYY-MM-DD` in der Zeitzone des Rechners. */
export function isoDay(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export const useValueHistoryStore = defineStore('valueHistory', () => {
  const repository = createValueSnapshotRepository()

  const snapshots = ref<ValueSnapshot[]>([])
  const backtest = ref<HistoryPoint[]>([])
  const loaded = ref<boolean>(false)
  let activePortfolio = ''
  let activeCurrency = ''
  let loadSequence = 0

  /** Ab wann die Angabe echt ist — davor ist sie gerechnet. */
  const truthFrom = computed(() => truthStart(snapshots.value))

  const snapshotLine = computed(() => snapshotPoints(snapshots.value))

  /**
   * Lädt die Tageswerte eines Depots.
   *
   * Der Rückblick bleibt stehen, solange Depot und Währung gleich bleiben: Er
   * hängt an den Kursverläufen, nicht an den Tageswerten. Leerte ihn auch der
   * Live-Abgleich derselben Tageswerte, fehlte die Depotlinie, bis jemand die
   * Seite neu lud (T-160).
   */
  async function load(portfolioId: string, currency: string): Promise<void> {
    if (!portfolioId) return
    const sequence = ++loadSequence
    if (activePortfolio !== portfolioId || activeCurrency !== currency) backtest.value = []
    activePortfolio = portfolioId
    activeCurrency = currency
    snapshots.value = []
    loaded.value = false
    const entries = await repository.findByPortfolio(portfolioId)
    if (sequence !== loadSequence) return
    snapshots.value = entries.filter((entry) => entry.currency === currency).map(toSnapshot)
    loaded.value = true
  }

  /**
   * Lädt die Tageswerte nur, wenn dieses Depot in dieser Währung noch nicht
   * geladen ist. Ein Ansichtswechsel fragt den Server so nicht erneut; fremde
   * Änderungen bringt der Live-Abgleich über `load`.
   */
  async function ensure(portfolioId: string, currency: string): Promise<void> {
    if (loaded.value && activePortfolio === portfolioId && activeCurrency === currency) return
    await load(portfolioId, currency)
  }

  /**
   * Hält den heutigen Gesamtwert fest.
   *
   * Nur wenn er sinnvoll ist: Ohne geladene Kurse steht dort eine 0, und die
   * wäre als Tageswert schlicht falsch.
   *
   * @param portfolioId Depot.
   * @param total       Gesamtwert in der Basiswährung.
   * @param now         Gegenwart — als Parameter, damit es prüfbar bleibt.
   */
  async function record(
    portfolioId: string,
    total: number,
    currency: string,
    now = new Date(),
  ): Promise<void> {
    if (!portfolioId || !Number.isFinite(total) || total <= 0 || !isCurrency(currency)) return

    const date = isoDay(now)
    if (
      activePortfolio === portfolioId &&
      activeCurrency === currency &&
      snapshots.value.some(
        (entry) => entry.date === date && entry.currency === currency && entry.total === total,
      )
    )
      return
    try {
      await repository.put(portfolioId, date, total, currency)
      if (activePortfolio !== portfolioId || activeCurrency !== currency) return
      const others = snapshots.value.filter((entry) => entry.date !== date)
      snapshots.value = [...others, { date, total, currency }].sort((a, b) =>
        a.date.localeCompare(b.date),
      )
    } catch (cause) {
      // Ein fehlender Tageswert ist kein Drama — die Kurve hat dann eine Lücke.
      consola.warn('valueHistory: Tageswert nicht gespeichert', { date, cause })
    }
  }

  /**
   * Übernimmt Tageswerte aus Portfolio Performance in einem Schritt (T-224).
   * Selbst aufgezeichnete Tage bleiben unverändert.
   */
  async function importDays(
    portfolioId: string,
    days: PerformanceDay[],
    currency: string,
  ): Promise<void> {
    await repository.importDays(portfolioId, days, currency)
    await load(portfolioId, currency)
  }

  /** Rechnet den Rückblick neu; `inputs` kommen aus dem Dashboard. */
  function computeBacktest(inputs: BacktestInput[]): void {
    backtest.value = buildBacktest(inputs)
  }

  /** Backups erhalten alle Währungsreihen; die Anzeige filtert separat. */
  async function exportAll(portfolioId: string): Promise<ValueSnapshot[]> {
    const entries = await repository.findByPortfolio(portfolioId)
    return entries.filter((entry) => isCurrency(entry.currency)).map(toSnapshot)
  }

  /** Verwirft die Tageswerte eines gelöschten Depots. */
  async function forget(portfolioId: string): Promise<void> {
    await repository.clearPortfolio(portfolioId)
    snapshots.value = []
  }

  return {
    snapshots,
    snapshotLine,
    backtest,
    loaded,
    truthFrom,
    load,
    ensure,
    record,
    importDays,
    computeBacktest,
    exportAll,
    forget,
  }
})

/*
 * Hot-Reload: Ohne diese Zeile behält der Browser beim Speichern die alte
 * Fassung des Stores.
 */
if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useValueHistoryStore, import.meta.hot))
}
