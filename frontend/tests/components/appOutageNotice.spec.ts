/**
 * Die Meldung bei nicht erreichbarem StockInfo (T-175).
 *
 * Sie bleibt stehen, bis eine Prüfung den Dienst wieder erreicht. Welche das
 * ist, darf keine Rolle spielen: Der frühere Dialog ging nur über seinen
 * eigenen Knopf zu und stand sonst neben einem längst grünen Punkt.
 */
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import { UxNotificationProvider } from '@mmit/ux-foundation'

import AppOutageNotice from '@/components/AppOutageNotice.vue'
import { STOCK_INFO_CLIENT, StockInfoClient } from '@/api/stockinfo/client'
import { ApiError } from '@/api/stockinfo/errors'
import { i18n } from '@/i18n'
import { useApiStatusStore } from '@/stores/apiStatus'

let reachable = false
let client: StockInfoClient
let router: Router
let wrapper: VueWrapper

function toasts(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('.n-notification')]
}

function toastButton(label: string): HTMLButtonElement {
  const button = [...document.querySelectorAll<HTMLButtonElement>('.n-notification button')].find(
    (candidate) => candidate.textContent?.trim() === label,
  )
  if (!button) throw new Error(`Knopf „${label}“ fehlt`)
  return button
}

beforeEach(async () => {
  setActivePinia(createPinia())
  i18n.global.locale.value = 'de'
  reachable = false
  client = new StockInfoClient('/api/stockinfo')
  vi.spyOn(client, 'health').mockImplementation(async () => {
    if (!reachable) throw new ApiError(502, 'StockInfo antwortet nicht', '/api/stockinfo/health')
    return { status: 'ok', version: '1.0' }
  })
  router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      { path: '/status', name: 'status', component: { template: '<div />' } },
    ],
  })
  wrapper = mount(UxNotificationProvider, {
    attachTo: document.body,
    slots: { default: () => h(AppOutageNotice) },
    global: { plugins: [router], provide: { [STOCK_INFO_CLIENT as symbol]: client } },
  })
  await useApiStatusStore().check(client)
  await flushPromises()
})

afterEach(() => wrapper.unmount())

describe('Meldung bei nicht erreichbarem StockInfo', () => {
  it('nennt den Grund und bleibt ohne Ablauf stehen, auch nach erfolgloser Prüfung', async () => {
    toastButton('Erneut prüfen').click()
    await flushPromises()

    expect(client.health).toHaveBeenCalledTimes(2)
    expect(toasts()).toHaveLength(1)
    expect(toasts()[0]!.textContent).toContain('StockInfo antwortet nicht')
    // Der Balken ist die Uhr des Toasts; ohne ihn läuft er nicht ab.
    expect(document.querySelector('.ux-toast-progress')).toBeNull()
  })

  it('verschwindet, wenn eine andere Stelle den Dienst wieder erreicht', async () => {
    reachable = true
    await useApiStatusStore().ensureChecked(client, 0)

    await vi.waitFor(() => expect(toasts()).toHaveLength(0))
  })

  it('führt zur Statusseite', async () => {
    toastButton('Zur Statusseite').click()
    await flushPromises()

    expect(router.currentRoute.value.name).toBe('status')
  })
})
