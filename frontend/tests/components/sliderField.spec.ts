/**
 * Name des Schiebereglers (T-188).
 *
 * Naive UI gibt dem fokussierbaren Griff `role="slider"`, aber keinen Namen.
 * Geprüft wird deshalb der Griff selbst, nicht das Wurzelelement.
 */
import { expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import SliderField from '@/components/SliderField.vue'

it('benennt den fokussierbaren Griff mit der sichtbaren Beschriftung', async () => {
  const wrapper = mount(SliderField, {
    attachTo: document.body,
    props: { label: 'Entnahmequote (%)', value: 4, min: 1, max: 10, step: 0.1 },
  })
  const handleName = () => {
    const handle = wrapper.get('[role="slider"]')
    expect(handle.attributes('tabindex')).toBe('0')
    return document.getElementById(handle.attributes('aria-labelledby') ?? '')?.textContent
  }

  expect(handleName()).toBe('Entnahmequote (%)')
  await wrapper.setProps({ label: 'Withdrawal rate (%)', value: 5 })
  expect(handleName()).toBe('Withdrawal rate (%)')
  wrapper.unmount()
})
