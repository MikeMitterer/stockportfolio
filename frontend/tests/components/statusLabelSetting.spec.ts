import { describe, expect, it, vi } from 'vitest'

vi.mock('@/data/repository', () => import('../helpers/localRepositories'))
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import StatusLabelSetting from '@/components/StatusLabelSetting.vue'
import { useLocaleStore } from '@/stores/locale'
import { useSettingsStore } from '@/stores/settings'

/**
 * Eigene Status-Wörter in den Einstellungen (T-161, R2-F1).
 *
 * Gespeichert wird nur, was ungekürzt in den Badge passt; sonst stünde im
 * Dashboard ein abgeschnittenes Wort, und die Statusspalte sprengte die
 * Tabelle. Ohne Layout misst der Test mit der Schätzung (0,5 rem je Zeichen).
 */
describe('Eigene Status-Wörter', () => {
  it('speichert ein passendes Wort und weist ein zu breites mit Hinweis ab', async () => {
    setActivePinia(createPinia())
    useLocaleStore().setLocale('de')
    const settings = useSettingsStore()
    const wrapper = mount(StatusLabelSetting)
    const buy = wrapper.findAll('input')[0]!

    await buy.setValue('Buy')
    await flushPromises()
    expect(settings.settings.ui.statusLabels.buy).toBe('Buy')

    await buy.setValue('NACHKAUFEN')
    await flushPromises()
    expect(settings.settings.ui.statusLabels.buy).toBe('Buy')
    expect(wrapper.text()).toContain('Zu breit für den Status')

    // Beim Verlassen kehrt das gespeicherte Wort ins Feld zurück.
    await buy.trigger('blur')
    expect((buy.element as HTMLInputElement).value).toBe('Buy')
    expect(wrapper.text()).not.toContain('Zu breit für den Status')
  })
})
