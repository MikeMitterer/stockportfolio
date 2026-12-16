import { computed, ref, type ComputedRef } from 'vue'
import {
  displayedLabel,
  directionOf,
  estimateLabelRem,
  STATUS_LABEL_MAX_REM,
  statusBadgeExtraRem,
} from '@/domain/statusLabels'
import { useSettingsStore } from '@/stores/settings'

/**
 * Gemessene Textbreiten in rem, je Text einmal.
 *
 * Für alle Badges gemeinsam: Eine Tabelle zeigt Dutzende davon, gemessen wird
 * aber nur, wenn sich ein Wort ändert.
 */
const measuredRem = new Map<string, number>()

/**
 * Zähler, der nach dem Laden der Schriften steigt.
 *
 * Vorher misst der Browser mit der Ersatzschrift. Steigt der Zähler, ist der
 * Zwischenspeicher leer und jede Breite wird neu berechnet.
 */
const fontsVersion = ref(0)
let fontsWatched = false

function watchFonts(): void {
  if (fontsWatched || typeof document === 'undefined' || !document.fonts) return
  fontsWatched = true
  void document.fonts.ready.then(() => {
    measuredRem.clear()
    fontsVersion.value += 1
  })
}

/**
 * Misst einen Text in der Schrift des Badges.
 *
 * Eine Schätzung aus der Zeichenzahl trifft nicht jede Schrift: Zehn
 * chinesische Zeichen sind fast doppelt so breit wie zehn lateinische, und
 * der Text ragte dann über den Rahmen (T-161, R1-F1). Die unsichtbare Probe
 * erbt die Schrift vom `body` wie der Badge und übernimmt Größe und Gewicht
 * von `.badge__pill`. Ohne Layout (Tests) gilt die Schätzung.
 */
function measureLabelRem(text: string): number {
  const cached = measuredRem.get(text)
  if (cached !== undefined) return cached
  let rem = estimateLabelRem(text)
  if (typeof document !== 'undefined' && document.body) {
    const probe = document.createElement('span')
    probe.textContent = text
    Object.assign(probe.style, {
      position: 'absolute',
      visibility: 'hidden',
      left: '-10000px',
      top: '0',
      whiteSpace: 'pre',
      fontSize: 'var(--font-xs)',
      fontWeight: '500',
      fontVariantNumeric: 'tabular-nums',
    })
    document.body.append(probe)
    const pixels = probe.getBoundingClientRect().width
    probe.remove()
    const rootPixels = Number.parseFloat(getComputedStyle(document.documentElement).fontSize)
    if (pixels > 0 && rootPixels > 0) rem = pixels / rootPixels
  }
  measuredRem.set(text, rem)
  return rem
}

/** Ob ein Wort ungekürzt in den Badge passt (Einstellungen, R2-F1). */
export function fitsStatusBadge(text: string): boolean {
  const trimmed = text.trim()
  return trimmed.length === 0 || measureLabelRem(trimmed) <= STATUS_LABEL_MAX_REM
}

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
  watchFonts()
  const settingsStore = useSettingsStore()
  const labels = computed(() => settingsStore.settings.ui.statusLabels)
  const extraRem = computed(() => {
    // Abhängigkeit: Nach dem Laden der Schriften neu messen.
    void fontsVersion.value
    return statusBadgeExtraRem(labels.value, measureLabelRem)
  })

  return {
    labelFor: (state) => displayedLabel(labels.value, directionOf(state)),
    extraRem,
    extraStyle: computed(() => ({
      '--status-badge-extra': `${extraRem.value}rem`,
      '--status-badge-text-max': `${STATUS_LABEL_MAX_REM}rem`,
    })),
  }
}
