import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/data/repository', () => import('../helpers/localRepositories'))
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

import SuggestionBadge from '@/components/SuggestionBadge.vue'
import { useLocaleStore } from '@/stores/locale'
import { useSettingsStore } from '@/stores/settings'
import type { Suggestion } from '@/types/portfolio'

afterEach(() => {
  setActivePinia(createPinia())
  useLocaleStore().setLocale('de')
})

describe('Status-Badge', () => {
  // Mike, 2026-10-01: Die Badges zeigen nur Symbol und Farbe, keinen Text:
  // ↓ unter Ziel, ↑ über Ziel, ✓ OK, → knapp an der Grenze. Die Bedeutung
  // steht als zugänglicher Name und Tooltip am Badge.
  it.each([
    ['de', 'Unter Ziel', 'Über Ziel'],
    ['en', 'Below', 'Above'],
  ] as const)('zeigt in „%s" nur Symbole und benennt sie zugänglich', (locale, below, above) => {
    setActivePinia(createPinia())
    useLocaleStore().setLocale(locale)
    const badge = (suggestion: Suggestion, extra: Record<string, unknown> = {}) =>
      mount(SuggestionBadge, { props: { suggestion, ...extra } }).get('.badge__pill')

    expect(badge('buy').text()).toBe('↓')
    expect(badge('buy').attributes('aria-label')).toBe(below)
    expect(badge('sell').text()).toBe('↑')
    expect(badge('sell').attributes('aria-label')).toBe(above)
    expect(badge('ok').text()).toBe('✓')
    expect(badge('ok').attributes('aria-label')).toBe('OK')
    expect(badge('ok', { near: true }).text()).toBe('→')
    expect(badge('ok', { belowMinTrade: true }).text()).toBe('✓')
    for (const suggestion of ['buy', 'sell', 'ok'] as const) {
      expect(badge(suggestion).text()).not.toMatch(/[A-Za-zÄÖÜäöü]/)
      expect(badge(suggestion).attributes('title')).toBe(badge(suggestion).attributes('aria-label'))
    }
  })

  // T-161: Ein eigenes Wort des Kontos ersetzt den Punkt, das Symbol bleibt.
  it('zeigt statt des Punkts das eigene Wort vor dem Symbol', () => {
    setActivePinia(createPinia())
    useSettingsStore().settings.ui.statusLabels = { buy: 'Buy', sell: 'Sell', hold: 'Hold' }
    const pill = (suggestion: Suggestion, extra: Record<string, unknown> = {}) =>
      mount(SuggestionBadge, { props: { suggestion, ...extra } }).get('.badge__pill')

    // Den Abstand zwischen Wort und Symbol setzt die Pille (gap), daher ohne
    // Leerzeichen im Text.
    expect(pill('buy').text()).toBe('Buy↓')
    expect(pill('sell').text()).toBe('Sell↑')
    expect(pill('ok').text()).toBe('Hold✓')
    expect(pill('ok', { near: true }).text()).toBe('Hold→')
    expect(pill('buy').find('.badge__dot').exists()).toBe(false)
    // Zugänglicher Name und Tooltip nennen Wort und übersetzten Zustand.
    expect(pill('buy').attributes('aria-label')).toBe('Buy – Unter Ziel')
    expect(pill('buy').attributes('title')).toBe('Buy – Unter Ziel')
  })

  it('behält den Punkt, wo kein Wort eingetragen ist', () => {
    setActivePinia(createPinia())
    useSettingsStore().settings.ui.statusLabels = { buy: 'Buy', sell: '   ', hold: '' }
    const badge = (suggestion: Suggestion) => mount(SuggestionBadge, { props: { suggestion } })

    expect(badge('sell').get('.badge__pill').text()).toBe('↑')
    expect(badge('sell').find('.badge__dot').exists()).toBe(true)
    expect(badge('ok').find('.badge__dot').exists()).toBe(true)
    // Alle Badges werden gleich breit, auch die ohne Wort: Die Spalte wandert nicht.
    const extra = (suggestion: Suggestion) => badge(suggestion).get('.badge').attributes('style')
    expect(extra('sell')).toBe(extra('buy'))
    expect(extra('buy')).toContain('--status-badge-extra: 1.25rem')
  })
})
