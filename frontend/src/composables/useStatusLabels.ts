import { computed, type ComputedRef } from 'vue'
import { displayedLabel, directionOf, statusBadgeExtraRem } from '@/domain/statusLabels'
import { useSettingsStore } from '@/stores/settings'

/**
 * Eigene Badge-Texte des Kontos samt der Breite, die sie brauchen (T-161).
 *
 * Badge, Tabellenspalte, Gruppenkopf und Gruppenleiste müssen dieselbe
 * Zusatzbreite verwenden, sonst stehen die Symbole im Kopf nicht mehr über
 * denen der Zeilen. Deshalb rechnet sie nur diese eine Stelle.
 */
export function useStatusLabels(): {
  labelFor: (state: 'ok' | 'near' | 'buy' | 'sell') => string
  extraRem: ComputedRef<number>
  extraStyle: ComputedRef<Record<string, string>>
} {
  const settingsStore = useSettingsStore()
  const labels = computed(() => settingsStore.settings.ui.statusLabels)
  const extraRem = computed(() => statusBadgeExtraRem(labels.value))

  return {
    labelFor: (state) => displayedLabel(labels.value, directionOf(state)),
    extraRem,
    extraStyle: computed(() => ({ '--status-badge-extra': `${extraRem.value}rem` })),
  }
}
