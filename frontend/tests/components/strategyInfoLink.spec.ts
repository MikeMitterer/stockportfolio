/**
 * Eigener Info-Link je Entnahmestrategie (T-195).
 *
 * Die Adresse landet als `href` auf der Entnahmeseite. Eine Adresse wie
 * `javascript:` darf deshalb weder aus dem Eingabefeld noch aus einem Backup
 * bis dorthin kommen.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import SettingsWithdrawalCard from '@/components/SettingsWithdrawalCard.vue'
import WithdrawalStrategyFields from '@/components/WithdrawalStrategyFields.vue'
import { i18n } from '@/i18n'
import { defaultWithdrawal, readWithdrawal, useSettingsStore } from '@/stores/settings'

vi.mock('@/data/repository', () => import('../helpers/localRepositories'))

const url = 'https://example.org/strategie?a=1#mehr'

beforeEach(() => {
  setActivePinia(createPinia())
  i18n.global.locale.value = 'de'
})

describe('Erfassen in den Einstellungen', () => {
  it('speichert Webadressen je Strategie, weist anderes ab und lässt sich leeren', async () => {
    const saved = () => useSettingsStore().settings.withdrawal.infoLinks
    const card = mount(SettingsWithdrawalCard)
    const field = card.get('.preferred-strategy__link--dynamic input')
    const enter = async (value: string) => {
      await field.setValue(value)
      await field.trigger('change')
      await flushPromises()
    }

    await enter(` ${url} `)
    expect(saved()).toEqual({ fixed: null, dynamic: url })

    for (const rejected of ['javascript:alert(1)', 'example.org', 'https://']) {
      await enter(rejected)
      expect(saved().dynamic).toBe(url)
      expect(card.get('[role="status"]').text()).toContain('Nicht gespeichert')
    }

    await enter('')
    expect(saved().dynamic).toBeNull()
    expect(card.find('[role="status"]').exists()).toBe(false)
  })
})

it('gibt aus einem Backup nur Webadressen weiter', () => {
  const read = (infoLinks: unknown) => readWithdrawal({ infoLinks }).infoLinks
  expect(read({ fixed: 'http://example.org', dynamic: url })).toEqual({
    fixed: 'http://example.org',
    dynamic: url,
  })
  expect(read({ fixed: 'JavaScript:alert(1)', dynamic: 'data:text/html,x' })).toEqual({
    fixed: null,
    dynamic: null,
  })
  expect(read({ fixed: ' javascript:alert("https://")', dynamic: 7 })).toEqual({
    fixed: null,
    dynamic: null,
  })
})

it('verlinkt nur Strategien mit Adresse, in einem neuen Reiter', () => {
  const settings = { ...defaultWithdrawal(), infoLinks: { fixed: null, dynamic: url } }
  const links = mount(WithdrawalStrategyFields, { props: { settings } }).findAll('a')
  expect(links).toHaveLength(1)
  expect(links[0]!.attributes()).toMatchObject({
    href: url,
    target: '_blank',
    rel: 'noopener noreferrer',
  })
  expect(links[0]!.text()).toContain('Vanguard Dynamic Spending')
})
