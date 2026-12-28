/**
 * Frühere Wechselkurse je Währungspaar: Monatskurse für die Simulation (T-201),
 * Tageskurse für Rückblick und Referenzindex (T-204).
 *
 * Nur für die Sitzung: StockInfo speichert die Reihen dauerhaft.
 */
import { acceptHMRUpdate, defineStore } from 'pinia'
import { markRaw, ref } from 'vue'
import type { StockInfoClient } from '@/api/stockinfo/client'
import { describeFailure } from '@/api/stockinfo/errors'
import type { FxInterval } from '@/api/stockinfo/types'
import { toFxHistory } from '@/api/stockinfo/mappers'
import { fxKey } from '@/domain/fx'
import type { FxHistory } from '@/types/fx'

/** Stand eines Abrufs; ohne Eintrag wurde noch nicht gefragt. */
export type FxHistoryState =
  | { status: 'loading' }
  | { status: 'ready'; history: FxHistory }
  | { status: 'failed'; reason: string }

export const useFxHistoryStore = defineStore('fxHistory', () => {
  const states = ref(new Map<string, FxHistoryState>())

  function stateKey(base: string, quote: string, interval: FxInterval): string {
    return `${fxKey(base, quote)}:${interval}`
  }

  function get(base: string, quote: string, interval: FxInterval = 'month'): FxHistoryState | null {
    return states.value.get(stateKey(base, quote, interval)) ?? null
  }

  /** Lädt die Reihe einmal; nach einem Fehler fragt der nächste Aufruf erneut. */
  async function ensure(
    client: StockInfoClient,
    base: string,
    quote: string,
    interval: FxInterval = 'month',
  ): Promise<void> {
    const key = stateKey(base, quote, interval)
    const current = states.value.get(key)
    if (current && current.status !== 'failed') return
    states.value.set(key, { status: 'loading' })
    try {
      // Eine Tagesreihe hat rund 20 000 Kurse; tief reaktiv bremst sie jede Umrechnung.
      const history = markRaw(toFxHistory(await client.getFxHistory(base, quote, interval)))
      states.value.set(key, { status: 'ready', history })
    } catch (cause) {
      states.value.set(key, { status: 'failed', reason: describeFailure(cause) })
    }
  }

  return { get, ensure }
})

if (import.meta.hot) import.meta.hot.accept(acceptHMRUpdate(useFxHistoryStore, import.meta.hot))
