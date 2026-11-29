/**
 * Eigener Kennwortwechsel des Admins in der Benutzerverwaltung (T-94).
 *
 * Beim eigenen Konto fehlten bisher alle Schaltflächen; Zurücksetzen und
 * Deaktivieren bleiben dort ausgeblendet. Neu ist „Passwort ändern“ mit
 * bisherigem Kennwort, neuem Kennwort und Wiederholung. Weicht die
 * Wiederholung ab, geht keine Anfrage hinaus.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { ref } from 'vue'
import UserAdminView from '@/views/UserAdminView.vue'
import { AUTH_CLIENT, AUTH_USER } from '@/auth/context'
import { PortfolioAuthClient, type PortfolioUser } from '@/api/account/client'
import { i18n } from '@/i18n'

const admin: PortfolioUser = {
  id: 'admin-1',
  username: 'mike',
  role: 'admin',
  active: true,
  mustChangePassword: false,
  isSetupAccount: true,
  legacyImported: false,
}
const guest: PortfolioUser = { ...admin, id: 'user-1', username: 'guest', role: 'user' }

interface RecordedRequest {
  path: string
  body: unknown
}

let wrappers: VueWrapper[] = []
let requests: RecordedRequest[] = []
/** Antwort auf den Kennwortwechsel; `null` heißt Erfolg. */
let passwordError: { status: number; error: string } | null = null

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const fetcher: typeof fetch = async (input, init) => {
  const path = String(input)
  requests.push({ path, body: init?.body ? JSON.parse(String(init.body)) : null })
  if (path === '/api/admin/users') return json(200, { users: [admin, guest] })
  if (path === '/api/auth/password')
    return passwordError
      ? json(passwordError.status, { error: passwordError.error })
      : json(200, { user: admin })
  return json(404, { error: 'not_found' })
}

async function mountView(): Promise<VueWrapper> {
  const wrapper = mount(UserAdminView, {
    attachTo: document.body,
    global: {
      provide: {
        [AUTH_CLIENT as symbol]: new PortfolioAuthClient(fetcher),
        [AUTH_USER as symbol]: ref(admin),
      },
    },
  })
  wrappers.push(wrapper)
  await flushPromises()
  return wrapper
}

function accountRow(wrapper: VueWrapper, username: string) {
  const row = wrapper
    .findAll('.user-admin__account')
    .find((entry) => entry.find('h3').text() === username)
  if (!row) throw new Error(`Konto ${username} fehlt`)
  return row
}

function buttonLabels(wrapper: VueWrapper, username: string): string[] {
  return accountRow(wrapper, username)
    .findAll('.user-admin__account-row button')
    .map((button) => button.text())
}

async function fillOwnPassword(
  wrapper: VueWrapper,
  values: { current: string; next: string; repeat: string },
): Promise<void> {
  const form = wrapper.get('#own-password-form')
  await form.get('input[aria-label="Bisheriges Passwort"]').setValue(values.current)
  await form.get('input[aria-label="Neues Passwort"]').setValue(values.next)
  await form.get('input[aria-label="Neues Passwort wiederholen"]').setValue(values.repeat)
  await form.trigger('submit')
  await flushPromises()
}

async function openOwnPassword(wrapper: VueWrapper): Promise<void> {
  const button = accountRow(wrapper, 'mike')
    .findAll('button')
    .find((entry) => entry.text() === 'Passwort ändern')
  await button!.trigger('click')
}

function passwordRequests(): RecordedRequest[] {
  return requests.filter((request) => request.path === '/api/auth/password')
}

beforeEach(() => {
  i18n.global.locale.value = 'de'
  requests = []
  passwordError = null
})

afterEach(() => {
  for (const wrapper of wrappers) wrapper.unmount()
  wrappers = []
})

describe('Benutzerverwaltung — eigenes Passwort ändern (T-94)', () => {
  it('bietet beim eigenen Konto nur „Passwort ändern“, bei anderen weiter Zurücksetzen und Deaktivieren', async () => {
    const wrapper = await mountView()
    expect(buttonLabels(wrapper, 'mike')).toEqual(['Passwort ändern'])
    expect(buttonLabels(wrapper, 'guest')).toEqual(['Passwort zurücksetzen', 'Deaktivieren'])
  })

  it('schickt bei abweichender Wiederholung nichts ab und sagt warum', async () => {
    const wrapper = await mountView()
    await openOwnPassword(wrapper)
    await fillOwnPassword(wrapper, {
      current: 'Test-password-123',
      next: 'Admin-password-456',
      repeat: 'Admin-password-457',
    })
    expect(passwordRequests()).toEqual([])
    expect(wrapper.get('[role="alert"]').text()).toContain(
      'Neues Passwort und Wiederholung stimmen nicht überein',
    )
  })

  it('sendet bisheriges und neues Kennwort und meldet den Erfolg', async () => {
    const wrapper = await mountView()
    await openOwnPassword(wrapper)
    await fillOwnPassword(wrapper, {
      current: 'Test-password-123',
      next: 'Admin-password-456',
      repeat: 'Admin-password-456',
    })
    expect(passwordRequests()).toEqual([
      {
        path: '/api/auth/password',
        body: { currentPassword: 'Test-password-123', password: 'Admin-password-456' },
      },
    ])
    expect(wrapper.find('#own-password-form').exists()).toBe(false)
    expect(wrapper.get('[role="status"]').text()).toContain('Dein Passwort ist geändert')
  })

  it('zeigt ein falsches bisheriges Kennwort verständlich an, auch auf Englisch', async () => {
    passwordError = { status: 403, error: 'invalid_current_password' }
    const wrapper = await mountView()
    await openOwnPassword(wrapper)
    await fillOwnPassword(wrapper, {
      current: 'Wrong-password-123',
      next: 'Admin-password-456',
      repeat: 'Admin-password-456',
    })
    expect(wrapper.get('[role="alert"]').text()).toContain('Das bisherige Passwort stimmt nicht')
    expect(wrapper.find('#own-password-form').exists()).toBe(true)

    i18n.global.locale.value = 'en'
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('The current password is incorrect')
  })
})
