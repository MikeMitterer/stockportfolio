/**
 * Tests für die Theme-Wahl dieser App.
 *
 * Systemvorgabe und unbekannte Kennungen prüft das Fundament. Hier geht es um
 * das, was nur diese App festlegt: ihren Speicherschlüssel und die alten Werte.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useThemeStore } from '@/stores/theme'
import { installFakeStorage } from '../fixtures/storage'

const STORAGE_KEY = 'stockportfolio.theme'

let storage: Storage

beforeEach(() => {
  storage = installFakeStorage()
  setActivePinia(createPinia())
})

afterEach(() => vi.unstubAllGlobals())

describe('Theme-Store', () => {
  // Das System steht jeweils auf dem Gegenteil: Sonst käme das erwartete Theme
  // auch ohne den gespeicherten Wert heraus.
  it.each([
    ['forest', 'forest', 'hell'],
    // Werte des früheren Hell/Dunkel-Schalters.
    ['light', 'paper', 'dunkel'],
    ['dark', 'mangolila', 'hell'],
  ])('übernimmt den gespeicherten Wert „%s“ als „%s“ (System %s)', (stored, expected, system) => {
    vi.stubGlobal('matchMedia', () => ({ matches: system === 'dunkel' }))
    storage.setItem(STORAGE_KEY, stored)
    const theme = useThemeStore()
    theme.init()

    expect(theme.current).toBe(expected)
    expect(document.documentElement.dataset.theme).toBe(expected)
  })

  it('merkt sich die eigene Wahl unter dem bisherigen Schlüssel', () => {
    useThemeStore().setTheme('ocean')

    expect(storage.getItem(STORAGE_KEY)).toBe('ocean')
  })
})
