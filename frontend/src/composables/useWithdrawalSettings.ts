/**
 * Annahmen der Entnahmeseite mit gebremstem Speichern (T-188).
 *
 * Ein Regler meldet beim Ziehen Dutzende Werte je Sekunde. Gerechnet wird
 * sofort mit dem Entwurf, geschrieben erst, wenn kurz nichts mehr kommt. Beim
 * Wechsel auf eine andere Seite der App geht der Rest vorher hinaus; beim
 * Neuladen oder Schließen des Reiters innerhalb der Wartezeit nicht.
 */
import { computed, onBeforeUnmount, ref } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import type { WithdrawalSettings } from '@/types/portfolio'

const SAVE_DELAY_MS = 250

export function useWithdrawalSettings() {
  const settingsStore = useSettingsStore()
  const draft = ref<Partial<WithdrawalSettings>>({})
  let timer: ReturnType<typeof setTimeout> | null = null

  const withdrawal = computed<WithdrawalSettings>(() => ({
    ...settingsStore.settings.withdrawal,
    ...draft.value,
  }))

  /** Schreibt den Entwurf; der Store übernimmt ihn, bevor die Anfrage läuft. */
  async function flush(): Promise<void> {
    if (timer) clearTimeout(timer)
    timer = null
    const changes = draft.value
    if (Object.keys(changes).length === 0) return
    const saving = settingsStore.setWithdrawal(changes)
    draft.value = {}
    await saving
  }

  function adjust(changes: Partial<WithdrawalSettings>): void {
    draft.value = { ...draft.value, ...changes }
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => void flush(), SAVE_DELAY_MS)
  }

  onBeforeUnmount(() => void flush())

  return { withdrawal, adjust }
}
