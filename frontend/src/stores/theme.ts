/**
 * Pinia-Store für das aktive Theme.
 *
 * Vorgabe, Speichern und Setzen am Dokument übernimmt `useThemeState` aus dem
 * Fundament. Hier stehen nur der Speicherschlüssel dieser App und die alten
 * Werte, die sie noch übersetzt.
 *
 * Gespeichert wird in localStorage statt bei den Kontodaten: Die Wahl muss beim
 * allerersten Bildaufbau feststehen, sonst blitzt kurz das falsche Theme auf.
 * Deshalb ruft `main.ts` `init()` vor `mount()` auf.
 */

import { acceptHMRUpdate, defineStore } from 'pinia'
import { computed } from 'vue'
import { DEFAULT_DARK_THEME, DEFAULT_LIGHT_THEME, useThemeState } from '@mmit/ux-foundation'

export const useThemeStore = defineStore('theme', () => {
  const { current, info, isDark, init, setTheme } = useThemeState({
    storageKey: 'stockportfolio.theme',
    // Werte des früheren Hell/Dunkel-Schalters.
    legacy: { dark: DEFAULT_DARK_THEME, light: DEFAULT_LIGHT_THEME },
  })

  return { current: computed(() => current.value), info, isDark, init, setTheme }
})

/*
 * Hot-Reload: Ohne diese Zeile behält der Browser beim Speichern die alte
 * Fassung des Stores. Neue Methoden fehlen dann — der Aufruf läuft ins Leere
 * und man sucht den Fehler im eigenen Code, obwohl nur ein Neuladen fehlt.
 */
if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useThemeStore, import.meta.hot))
}
