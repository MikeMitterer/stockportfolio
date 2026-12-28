/**
 * Schieberegler mit Zahlenfeld (T-188, T-208).
 *
 * Zum Namen: Naive UI gibt dem fokussierbaren Griff `role="slider"`, aber keinen Namen.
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

it.each(['2,5', '2.5'])('übernimmt „%s“ und zeigt die Zahl mit Komma', async (typed) => {
  const wrapper = mount(SliderField, {
    props: { label: 'Untergrenze (− %)', value: 1, min: 0, max: 20, step: 0.5, precision: 1 },
  })
  const input = wrapper.get<HTMLInputElement>('.slider-field__input input')
  await input.trigger('focus')
  await input.setValue(typed)
  await input.trigger('blur')

  expect(wrapper.emitted('update')).toEqual([[2.5]])
  await wrapper.setProps({ value: 2.5 })
  expect(input.element.value).toBe('2,5')
})
