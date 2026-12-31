/**
 * Admin-Konten anlegen und zurücksetzen verlangt das eigene Passwort (T-236).
 * Das Feld erscheint nur dort; bei normalen Konten bleibt alles wie bisher.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { NSelect } from 'naive-ui'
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
const second: PortfolioUser = { ...admin, id: 'admin-2', username: 'second' }
const guest: PortfolioUser = { ...admin, id: 'user-1', username: 'guest', role: 'user' }
const ownField = 'input[aria-label="Dein eigenes Passwort"]'

let wrapper: VueWrapper
let posts: { path: string; body: unknown }[]
let rejected: boolean

const fetcher: typeof fetch = async (input, init) => {
  if (init?.method === 'POST') {
    posts.push({ path: String(input), body: JSON.parse(String(init.body)) })
    if (rejected) return Response.json({ error: 'invalid_own_password' }, { status: 403 })
    return Response.json({ ok: true })
  }
  return Response.json({ users: [admin, second, guest] })
}

function row(username: string) {
  return wrapper
    .findAll('.user-admin__account')
    .find((entry) => entry.find('h3').text() === username)!
}

async function openReset(username: string) {
  const button = row(username)
    .findAll('button')
    .find((entry) => entry.text() === 'Passwort zurücksetzen')
  await button!.trigger('click')
  return row(username).get('form')
}

beforeEach(async () => {
  i18n.global.locale.value = 'de'
  posts = []
  rejected = false
  wrapper = mount(UserAdminView, {
    attachTo: document.body,
    global: {
      provide: {
        [AUTH_CLIENT as symbol]: new PortfolioAuthClient(fetcher),
        [AUTH_USER as symbol]: ref(admin),
      },
    },
  })
  await flushPromises()
})

afterEach(() => wrapper.unmount())

describe('Benutzerverwaltung — eigenes Passwort bei Admin-Konten (T-236)', () => {
  it('fragt beim Anlegen nur für einen Admin danach und schickt es nur dann mit', async () => {
    const form = wrapper.get('.user-admin__card form')
    const fill = async (username: string) => {
      await form.get('input[aria-label="Benutzername"]').setValue(username)
      await form.get('input[aria-label="Temporäres Passwort"]').setValue('Test-password-123')
    }
    const chooseRole = async (role: string) => {
      wrapper.getComponent(NSelect).vm.$emit('update:value', role)
      await flushPromises()
    }
    expect(form.find(ownField).exists()).toBe(false)
    await chooseRole('admin')
    await fill('third')
    expect(form.get('button[type="submit"]').attributes('disabled')).toBeDefined()
    await form.get(ownField).setValue('Admin-password-123')
    await form.trigger('submit')
    await flushPromises()
    expect(form.get<HTMLInputElement>(ownField).element.value).toBe('')

    // Ein schon eingetipptes Passwort geht nach dem Wechsel der Rolle nicht mit.
    await form.get(ownField).setValue('Admin-password-123')
    await chooseRole('user')
    await fill('fourth')
    await form.trigger('submit')
    await flushPromises()
    expect(posts.map(({ body }) => body)).toEqual([
      {
        username: 'third',
        password: 'Test-password-123',
        role: 'admin',
        currentPassword: 'Admin-password-123',
      },
      { username: 'fourth', password: 'Test-password-123', role: 'user' },
    ])
  })

  it('fragt beim Zurücksetzen nur für einen Admin danach und nennt ein falsches', async () => {
    expect((await openReset('guest')).find(ownField).exists()).toBe(false)
    const form = await openReset('second')
    await form.get('input[aria-label="Temporäres Passwort: second"]').setValue('Test-password-123')
    await form.get(ownField).setValue('Wrong-password-123')
    rejected = true
    await form.trigger('submit')
    await flushPromises()
    expect(posts).toEqual([
      {
        path: '/api/admin/users/admin-2/reset-password',
        body: { password: 'Test-password-123', currentPassword: 'Wrong-password-123' },
      },
    ])
    expect(wrapper.get('[role="alert"]').text()).toContain('Dein eigenes Passwort stimmt nicht')
    i18n.global.locale.value = 'en'
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('Your own password is incorrect')
  })
})
