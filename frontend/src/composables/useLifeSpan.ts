/**
 * Zeitraum bis zur Lebenserwartung, aus den Lebensdaten der Einstellungen (T-177).
 */
import { computed } from 'vue'
import { ageOn } from '@/domain/withdrawal'
import { useSettingsStore } from '@/stores/settings'

/** Was am Zeitraum fehlt oder nicht passt. */
export type LifeIssue =
  | { kind: 'missing'; birthDate: boolean; lifeExpectancy: boolean }
  | { kind: 'reached'; age: number; expectancy: number }

/** @param chosenEndAge Selbst gewähltes Endalter; `null` nimmt die Lebenserwartung. */
export function useLifeSpan(chosenEndAge: () => number | null = () => null) {
  const settingsStore = useSettingsStore()

  const life = computed(() => settingsStore.settings.life)

  const startAge = computed(() =>
    life.value.birthDate ? ageOn(life.value.birthDate, new Date()) : null,
  )

  /**
   * Durchgespieltes Endalter, sonst die Lebenserwartung; ein schon erreichtes
   * zählt nicht. Ohne Lebenserwartung bleibt es offen: Ein altes Endalter
   * verdeckte sonst, dass die Angabe fehlt.
   */
  const endAge = computed(() => {
    const chosen = chosenEndAge()
    if (life.value.lifeExpectancy === null) return null
    return chosen !== null && chosen > (startAge.value ?? 0) ? chosen : life.value.lifeExpectancy
  })

  const lifeIssue = computed<LifeIssue | null>(() => {
    const expectancy = endAge.value
    if (startAge.value === null || expectancy === null) {
      return {
        kind: 'missing',
        birthDate: startAge.value === null,
        lifeExpectancy: expectancy === null,
      }
    }
    if (expectancy <= startAge.value) {
      return { kind: 'reached', age: startAge.value, expectancy }
    }
    return null
  })

  /** Jahre vom heutigen Alter bis zum Endalter; 0, solange etwas fehlt. */
  const horizon = computed(() =>
    lifeIssue.value || startAge.value === null ? 0 : endAge.value! - startAge.value,
  )

  return { startAge, endAge, lifeIssue, horizon }
}
