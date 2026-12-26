/**
 * Pinia-Store für Erreichbarkeit und Zustand der StockInfo-API.
 *
 * Die App hängt vollständig an dieser Gegenstelle: ohne sie keine Kurse und
 * damit keine einzige Kennzahl. Steht etwas nicht, soll man hier nachsehen
 * können, statt aus leeren Tabellen zu raten — deshalb auch die Adresse im
 * Klartext. Seit T-82 fragt der Browser StockInfo über den eigenen Server ab;
 * angezeigt wird die Adresse, die der Server aus `STOCKINFO_API_URL` nutzt.
 * Sie steht nur hier, damit Statuszeile und Statusseite dieselbe zeigen.
 *
 * Die Mechanik — eine Anfrage zur Zeit, Alter des Befunds — kommt aus
 * `useBackendHealth` im Fundament (T-175). Hier bleibt, was das Paket nicht
 * kennt: Antwortzeit, gemeldeter Status und der Satz zum Fehler.
 *
 * Bewusst ein Store um das Composable: Statuszeile, Meldung und Statusseite
 * zeigen denselben Zustand. Zwei Instanzen hätten getrennt geprüft und sich
 * widersprechen können.
 */

import { acceptHMRUpdate, defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { consola } from 'consola'
import { useBackendHealth, type BackendHealthResult, type BackendState } from '@mmit/ux-foundation'
import { translate } from '@/i18n'
import { ApiError, describeFailure } from '@/api/stockinfo/errors'
import type { StockInfoClient } from '@/api/stockinfo/client'

/**
 * Länger als das Zeitlimit des eigenen Servers (`STOCKINFO_TIMEOUT_MS`, 60 s):
 * Antwortet StockInfo nicht, soll dessen Satz ankommen und nicht der Abbruch
 * hier. Greifen kann diese Grenze nur, wenn auch der eigene Server hängt.
 */
const HEALTH_TIMEOUT_MS = 65_000

export const useApiStatusStore = defineStore('apiStatus', () => {
  const status = ref<string | null>(null)
  const latencyMs = ref<number | null>(null)
  const error = ref<string | null>(null)
  /** Läuft gerade eine Prüfung? `state` behält dabei den letzten Befund. */
  const checking = ref(false)
  /** StockInfo-Adresse des Servers; `null`, solange sie unbekannt ist. */
  const target = ref<string | null>(null)
  /** Adresse des StockInfo-Dashboards (T-166); `null`, solange sie unbekannt ist. */
  const dashboardTarget = ref<string | null>(null)

  /** Der Client der angestoßenen Prüfung; das Composable kennt keinen. */
  let activeClient: StockInfoClient | null = null

  const health = useBackendHealth({ check: requestHealth, timeoutMs: HEALTH_TIMEOUT_MS })

  const state = computed<BackendState>(() => health.state.value)
  const version = computed(() => health.version.value || null)
  const checkedAt = computed(() =>
    health.lastChecked.value === null ? null : new Date(health.lastChecked.value).toISOString(),
  )

  /** Legt die vom Server gemeldeten StockInfo-Adressen für die Anzeige ab. */
  function setTarget(value: string | null, dashboard: string | null = null): void {
    target.value = value
    dashboardTarget.value = dashboard
  }

  function recordFailure(reason: string): void {
    // Alte Werte verwerfen: Sonst stünde ein Status auf der Seite, den gerade
    // niemand bestätigt.
    status.value = null
    error.value = reason
    consola.warn('status: Health-Check fehlgeschlagen', { reason })
  }

  /** Die Prüffunktion für `useBackendHealth`; ein Wurf bedeutet „offline“. */
  async function requestHealth(signal: AbortSignal): Promise<BackendHealthResult> {
    const client = activeClient
    if (!client) {
      recordFailure(translate('notify.noClient'))
      throw new Error('StockInfoClient fehlt')
    }

    /*
     * Beim Zeitlimit entscheidet das Paket, die Anfrage läuft aber weiter.
     * Ab hier schreibt sie nichts mehr: Ihre späte Antwort gehört nicht zum
     * Befund einer inzwischen neueren Prüfung.
     */
    signal.addEventListener('abort', () => {
      latencyMs.value = null
      recordFailure(describeFailure(new ApiError(0, 'Timeout', `${client.url}/health`)))
    })
    const started = performance.now()
    try {
      const response = await client.health()
      if (signal.aborted) return {}
      status.value = response.status
      error.value = null
      return { version: response.version }
    } catch (cause) {
      if (!signal.aborted) recordFailure(describeFailure(cause))
      throw cause
    } finally {
      if (!signal.aborted) latencyMs.value = Math.round(performance.now() - started)
    }
  }

  /** Hält `checking`, solange die Prüfung läuft — gleich, wer sie angestoßen hat. */
  async function tracked(check: Promise<BackendState>): Promise<BackendState> {
    checking.value = true
    try {
      return await check
    } finally {
      checking.value = false
    }
  }

  /**
   * Fragt `/health` jetzt ab; läuft schon eine Prüfung, wird sie geteilt.
   *
   * @param client Der injizierte API-Client; `null`, wenn keiner bereitsteht.
   */
  async function check(client: StockInfoClient | null): Promise<void> {
    if (!checking.value) activeClient = client
    await tracked(health.checkNow())
  }

  /**
   * Läuft der Dienst? Fragt nur, wenn der letzte Befund zu alt ist.
   *
   * Die Ansichten warten darauf, bevor sie Kurse laden: Gegen einen toten
   * Dienst kostete das je Position eine Zeitüberschreitung, und hinterher
   * meldete die App fehlende Kurse für eine Ursache, die vorher feststand.
   *
   * Ohne Frist gilt der Befund unbegrenzt; mit Frist altert er, sonst bliebe
   * die App nach einem einzigen `offline` bis zum Sitzungsende dabei.
   *
   * @returns Der Zustand nach der Prüfung; wirft nie.
   */
  async function ensureChecked(
    client: StockInfoClient,
    maxAgeMinutes = Number.POSITIVE_INFINITY,
  ): Promise<BackendState> {
    if (!checking.value) activeClient = client
    // Frist 0 heißt „immer prüfen“; das Paket hielte einen Befund aus derselben
    // Millisekunde noch für frisch.
    return tracked(
      maxAgeMinutes <= 0 ? health.checkNow() : health.ensureChecked(maxAgeMinutes * 60_000),
    )
  }

  return {
    state,
    checking,
    status,
    version,
    latencyMs,
    checkedAt,
    error,
    check,
    ensureChecked,
    target,
    dashboardTarget,
    setTarget,
  }
})

/*
 * Hot-Reload: Ohne diese Zeile behält der Browser beim Speichern die alte
 * Fassung des Stores. Neue Methoden fehlen dann — der Aufruf läuft ins Leere
 * und man sucht den Fehler im eigenen Code, obwohl nur ein Neuladen fehlt.
 */
if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useApiStatusStore, import.meta.hot))
}
