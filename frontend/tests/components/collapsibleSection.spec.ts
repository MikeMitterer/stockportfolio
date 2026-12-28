/** Ein- und ausklappbarer Abschnitt (T-203). */
import { beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import CollapsibleSection from '@/components/CollapsibleSection.vue'

function render(name: string) {
  return mount(CollapsibleSection, {
    props: { name, title: 'Ergebnis' },
    slots: { default: '<input class="content" />' },
    attachTo: document.body,
  })
}

beforeEach(() => localStorage.clear())

describe('Ein- und ausklappbarer Abschnitt', () => {
  it('ist zuerst offen, klappt über den Kopf und meldet den Zustand', async () => {
    const section = render('result')
    const toggle = section.get('h2 button')
    const body = section.get(`#${toggle.attributes('aria-controls')}`)
    expect(toggle.attributes('aria-expanded')).toBe('true')
    expect(body.isVisible()).toBe(true)

    await toggle.trigger('click')
    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(body.isVisible()).toBe(false)
    expect(toggle.text()).toBe('Ergebnis')
    section.unmount()
  })

  it('merkt sich den Zustand je Abschnitt', async () => {
    const first = render('result')
    await first.get('button').trigger('click')
    first.unmount()

    const expanded = (name: string) => render(name).get('button').attributes('aria-expanded')
    expect(expanded('result')).toBe('false')
    expect(expanded('course')).toBe('true')
  })
})
