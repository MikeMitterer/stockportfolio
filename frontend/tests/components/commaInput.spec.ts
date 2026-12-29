/**
 * Zahlenfelder nehmen Eingaben mit Komma an (T-221): je Ansicht ein Feld-Durchlauf
 * mit Tippen und Verlassen, so wie Naive UI den Wert übernimmt.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/data/repository', () => import('../helpers/localRepositories'))
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import AddPositionDialog from '@/components/AddPositionDialog.vue'
import AmountSettingField from '@/components/AmountSettingField.vue'
import PositionDrilldown from '@/components/PositionDrilldown.vue'
import SettingsCalculationTab from '@/components/SettingsCalculationTab.vue'
import { setFormatterLocale } from '@/domain/formatters'
import { computeRebalancing } from '@/domain/rebalancing'
import { translate } from '@/i18n'
import { defaultSettings, useSettingsStore } from '@/stores/settings'
import type { AmountSetting, Portfolio } from '@/types/portfolio'

beforeEach(() => setActivePinia(createPinia()))
afterEach(() => {
  setFormatterLocale('de-AT')
  document.body.innerHTML = ''
})

/** Tippt in ein Feld und verlässt es; Dialoge hängen außerhalb des Wrappers. */
async function type(input: HTMLInputElement, text: string): Promise<void> {
  input.value = text
  input.dispatchEvent(new Event('input', { bubbles: true }))
  input.dispatchEvent(new Event('blur'))
  await flushPromises()
}

async function clickButton(label: string): Promise<void> {
  const button = [...document.querySelectorAll('button')].find(
    (candidate) =>
      candidate.textContent?.trim() === label || candidate.getAttribute('aria-label') === label,
  )
  if (!button) throw new Error(`Knopf fehlt: ${label}`)
  button.click()
  await flushPromises()
}

const inputsIn = (selector: string) => [
  ...document.querySelectorAll<HTMLInputElement>(`${selector} .n-input-number input`),
]

function cashRow() {
  const portfolio: Portfolio = {
    id: 'test',
    name: 'Test',
    createdAt: '',
    updatedAt: '',
    positions: [
      {
        id: 'cash',
        isin: null,
        symbol: 'CASH',
        displayName: 'Cash',
        group: 'cash',
        kind: null,
        units: 10,
        targetPercent: 5,
        enabled: true,
      },
    ],
  }
  return computeRebalancing(portfolio, new Map(), defaultSettings('test')).rows[0]!
}

describe('Eingabe mit Komma', () => {
  it.each([
    ['1234,56', '7,5', { units: 1234.56, targetPercent: 7.5 }],
    ['1.234,56', '12,34', { units: 1234.56, targetPercent: 12.34 }],
    ['1.234', '7.5', { units: 1234, targetPercent: 7.5 }],
  ])('neue Cash-Position mit %s und %s', async (units, target, expected) => {
    const wrapper = mount(AddPositionDialog, {
      attachTo: document.body,
      props: {
        show: true,
        available: [],
        existingKeys: [],
        remainingTargetPercent: 100,
        allowCash: true,
        validateInstrument: async () => {},
      },
    })
    await flushPromises()
    const cashChoice = [...document.querySelectorAll('label')].find((label) =>
      label.textContent?.includes(translate('seed.cashAccount')),
    )
    cashChoice!.click()
    await flushPromises()
    const [unitsInput, targetInput] = inputsIn('.addpos__pair')
    await type(unitsInput!, units)
    await type(targetInput!, target)
    await clickButton(translate('actions.addPosition'))

    expect(wrapper.emitted('add-cash')?.[0]?.[0]).toEqual(expected)
    wrapper.unmount()
  })

  it('Bearbeiten-Dialog einer Position', async () => {
    const wrapper = mount(PositionDrilldown, {
      attachTo: document.body,
      props: { row: cashRow(), total: 1000, links: [] },
    })
    await clickButton(translate('drilldown.editHeading'))
    const [unitsInput, targetInput] = inputsIn('[data-position-editor]')
    expect(targetInput!.value).toBe('5,00')
    await type(unitsInput!, '1234,56')
    await type(targetInput!, '12,34')
    expect([unitsInput!.value, targetInput!.value]).toEqual(['1234,56', '12,34'])
    await clickButton(translate('actions.save'))

    expect(wrapper.emitted('update')?.[0]?.[1]).toMatchObject({
      units: 1234.56,
      targetPercent: 12.34,
    })
    wrapper.unmount()
  })

  it.each(['7,5', '7.5'])('unteres und oberes Band mit %s', async (typed) => {
    const store = useSettingsStore()
    store.settings.rebalancing.trigger = 'bands'
    const setBands = vi.spyOn(store, 'setBands').mockImplementation(async (bands) => {
      store.settings.bands = bands
    })
    const wrapper = mount(SettingsCalculationTab, {
      attachTo: document.body,
      props: { total: 1000 },
      global: { stubs: { InfoHint: true } },
    })
    const [lower, upper] = inputsIn('.settings__field')
    await type(lower!, typed)
    await type(upper!, typed)

    expect(setBands).toHaveBeenCalledTimes(2)
    expect(store.settings.bands).toMatchObject({ lowerPercent: 7.5, upperPercent: 7.5 })
    expect(lower!.value).toBe('7,5')
    wrapper.unmount()
  })

  it.each<[AmountSetting['mode'], string, number]>([
    ['percent', '7,5', 7.5],
    ['percent', '7.125', 7.13],
    ['absolute', '1.234,56', 1234.56],
    ['absolute', '100.000', 100000],
  ])('Betragseinstellung (%s) mit %s', async (mode, typed, expected) => {
    const wrapper = mount(AmountSettingField, {
      attachTo: document.body,
      props: { label: 'Puffer', setting: { mode, value: 3 }, total: 5000, zeroHint: 'Aus' },
    })
    await type(wrapper.get<HTMLInputElement>('.n-input-number input').element, typed)

    expect(wrapper.emitted('update')).toEqual([[{ mode, value: expected }]])
    wrapper.unmount()
  })

  it('zeigt in Englisch den Punkt', () => {
    setFormatterLocale('en-GB')
    const wrapper = mount(AmountSettingField, {
      props: {
        label: 'Buffer',
        setting: { mode: 'percent', value: 7.5 },
        total: 5000,
        zeroHint: 'Off',
      },
    })
    expect(wrapper.get<HTMLInputElement>('.n-input-number input').element.value).toBe('7.5')
    wrapper.unmount()
  })
})
