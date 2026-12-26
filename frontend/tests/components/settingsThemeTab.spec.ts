/** Reiter „Theme" der Einstellungen: Auswahl aus dem Fundament mit Texten und Speicher dieser App. */

import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import { UxThemePicker } from '@mmit/ux-foundation'

import SettingsThemeTab from '@/components/SettingsThemeTab.vue'
import { useLocaleStore } from '@/stores/locale'
import { useThemeStore } from '@/stores/theme'
import { installFakeStorage } from '../fixtures/storage'

let storage: Storage

beforeEach(() => {
  storage = installFakeStorage()
  setActivePinia(createPinia())
  useLocaleStore().setLocale('de')
})

describe('SettingsThemeTab', () => {
  it('setzt, speichert und kennzeichnet das angeklickte Theme', async () => {
    useThemeStore().setTheme('mangolila')
    const picker = mount(SettingsThemeTab).getComponent(UxThemePicker)
    const forest = picker.findAll('button').find((tile) => tile.text().startsWith('Forest'))

    await forest!.trigger('click')

    expect(useThemeStore().current).toBe('forest')
    expect(storage.getItem('stockportfolio.theme')).toBe('forest')
    expect(picker.get('[aria-pressed="true"]').text()).toMatch(/^Forest\s*aktiv/)
  })

  it.each([
    ['de', 'Hell, nahezu farblos', 'Dunkel, blaustichig'],
    ['en', 'Light, almost colourless', 'Dark, blueish'],
  ] as const)('zeigt in „%s“ zu jedem Theme den Satz aus dem Katalog', (locale, mono, ocean) => {
    useLocaleStore().setLocale(locale)
    const picker = mount(SettingsThemeTab).getComponent(UxThemePicker)

    expect(picker.text()).toContain(`Mono${mono}`)
    expect(picker.text()).toContain(`Ocean${ocean}`)
  })
})
