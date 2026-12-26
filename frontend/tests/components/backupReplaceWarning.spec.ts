/**
 * Umfang der Warnung vor dem Einspielen eines Backups (T-173).
 *
 * Das Einspielen entfernt das aktive Depot und schreibt das Depot aus der Datei
 * unter dessen Kennung. Existiert diese noch als weiteres Depot, geht auch
 * dessen Stand verloren; das muss vor der Bestätigung dastehen.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'

vi.mock('@/data/repository', () => import('../helpers/localRepositories'))
vi.mock('@/composables/useAppNotification', () => ({
  useAppNotification: () => ({ notify: () => undefined }),
}))

import BackupPanel from '@/components/BackupPanel.vue'
import { i18n, type AppLocale } from '@/i18n'
import { usePortfolioStore, type PortfolioSummary } from '@/stores/portfolio'
import type { Portfolio } from '@/types/portfolio'

const file = readFileSync(
  resolve(__dirname, '../fixtures/browser/valid-portfolio.backup.json'),
  'utf8',
)
const stored = (JSON.parse(file) as { portfolio: Portfolio }).portfolio

function summary(id: string, name: string): PortfolioSummary {
  return {
    id,
    name,
    positionCount: 3,
    updatedAt: stored.updatedAt,
    baseCurrency: 'EUR',
    hasCurrencyAmounts: false,
  }
}

let wrapper: VueWrapper | null = null

/** Öffnet mit „Aktiv“ als aktivem Depot die Rückfrage; liefert Vorschauwarnung und Dialogtext. */
async function openReplaceDialog(other: PortfolioSummary): Promise<[string, string]> {
  const store = usePortfolioStore()
  store.portfolio = { ...stored, id: 'active', name: 'Aktiv', positions: [] }
  store.all = [summary('active', 'Aktiv'), other]
  wrapper = mount(BackupPanel, { attachTo: document.body })
  const input = wrapper.get<HTMLInputElement>('input[type="file"]')
  Object.defineProperty(input.element, 'files', { value: [{ text: async () => file }] })
  await input.trigger('change')
  await flushPromises()
  await wrapper.get('.backup__confirm button').trigger('click')
  await flushPromises()
  return [
    wrapper.get('.backup__warning').text(),
    document.querySelector('.ux-confirm__text')?.textContent ?? '',
  ]
}

beforeEach(() => setActivePinia(createPinia()))
afterEach(() => {
  wrapper?.unmount()
  i18n.global.locale.value = 'de'
})

describe('Backup einspielen — was überschrieben wird', () => {
  it.each<[AppLocale, string]>([
    ['de', 'Auch das vorhandene Depot „Zweites“ mit 3 Positionen, Tageswerten und Asset-Auswahl'],
    ['en', 'The existing portfolio “Zweites” with 3 positions, its daily values and asset'],
  ])('nennt in %s auch das weitere Depot mit derselben Kennung', async (locale, sentence) => {
    i18n.global.locale.value = locale
    const [warning, dialog] = await openReplaceDialog(summary(stored.id, 'Zweites'))

    expect(warning).toContain(sentence)
    expect(dialog).toContain('Aktiv')
    expect(dialog).toContain(sentence)
  })

  it('nennt ein unbeteiligtes Depot nicht', async () => {
    i18n.global.locale.value = 'de'
    const [warning, dialog] = await openReplaceDialog(summary('other', 'Zweites'))

    expect(warning + dialog).not.toContain('Zweites')
  })
})
