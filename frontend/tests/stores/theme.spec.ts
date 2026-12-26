/**
 * Tests für die Theme-Wahl dieser App.
 *
 * Systemvorgabe und unbekannte Kennungen prüft das Fundament. Hier geht es um
 * das, was nur diese App festlegt: ihren Speicherschlüssel und die alten Werte.
 */

import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useThemeStore } from '@/stores/theme'
import { installFakeStorage } from '../fixtures/storage'

const STORAGE_KEY = 'stockportfolio.theme'

let storage: Storage

beforeEach(() => {
  storage = installFakeStorage()
  setActivePinia(createPinia())
})

describe('Theme-Store', () => {
  it.each([
    ['forest', 'forest'],
    // Werte des früheren Hell/Dunkel-Schalters.
    ['light', 'paper'],
    ['dark', 'mangolila'],
  ])('übernimmt beim Start den gespeicherten Wert „%s“ als „%s“', (stored, expected) => {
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
