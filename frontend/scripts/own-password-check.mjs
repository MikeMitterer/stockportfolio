// Prüft den eigenen Kennwortwechsel des Admins in der Benutzerverwaltung
// (T-94), sichtbar im Browser und gegen die Konto-API.
//
// Ablauf: als synthetischer Admin anmelden, beim eigenen Konto „Passwort
// ändern“ öffnen, ein falsches bisheriges Passwort und eine abweichende
// Wiederholung abweisen lassen (DE, die Wiederholung auch EN), dann mit dem
// richtigen bisherigen Passwort wechseln. Danach gilt das neue Passwort, das
// alte nicht mehr. Der synthetische Nutzer hat dagegen keinen Weg, sein
// Passwort selbst zu ändern; nach seinem Pflichtwechsel weist die API beide
// Wege ab. Dazwischen legt der Admin einen zweiten Admin an und setzt ihn
// zurück; beides geht nur mit dem eigenen Passwort, ein falsches wird
// abgewiesen (DE und EN), bei normalen Konten fragt niemand danach (T-236). Das Skript schreibt beide neuen Passwörter in die Zugangsdatei
// zurück und endet bei jeder Abweichung mit Exit-Code 1.
//
// Voraussetzung ist der Teststack mit synthetischen Konten:
//   scripts/test-stack.py --stack --run --demo-accounts --stockinfo-root ../StockInfo
//   npm --prefix frontend run check:own-password -- <Testverzeichnis>/demo-accounts.json
//
// Der Browser läuft sichtbar auf dem Hauptmonitor; links bleiben 100 px frei.
import { writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { request } from 'playwright-core'
import { prepareCheck } from './teststack/check.mjs'

const { origin, credentials, credentialsPath, expect: check, openWindow, run, signIn } = prepareCheck({
  usage: 'Aufruf: npm --prefix frontend run check:own-password -- <demo-accounts.json>',
  viewport: { width: 1280, height: 900 },
})

/** Ein neues Passwort, das die Regeln der Konto-API erfüllt. */
function freshPassword() {
  return `Aa1!${randomBytes(18).toString('base64url')}`
}

function saveCredentials() {
  writeFileSync(credentialsPath, JSON.stringify(credentials))
}

/** Anmeldung über die API in einem eigenen Cookie-Speicher; liefert den Status. */
async function apiLogin(api, account, password) {
  const response = await api.post(`${origin}/api/auth/login`, {
    headers: { Origin: origin },
    data: { username: account.username, password },
  })
  return response.status()
}

async function apiPost(api, path, data) {
  return (await api.post(`${origin}${path}`, { headers: { Origin: origin }, data })).status()
}

/** Sichtbarer Text der Fehler- bzw. Statuszeile; leer, wenn keine erscheint. */
async function messageText(page, role) {
  const element = page.locator(`.user-admin [role="${role}"]`).first()
  try {
    await element.waitFor({ timeout: 10000 })
  } catch {
    return ''
  }
  return element.innerText()
}

async function ownRow(page) {
  return page.locator('.user-admin__account').filter({ has: page.getByRole('heading', { name: credentials.admin.username }) })
}

async function fillOwnPassword(page, current, next, repeat) {
  const form = page.locator('#own-password-form')
  await form.getByLabel(/Bisheriges Passwort|Current password/).fill(current)
  await form.getByLabel(/^(Neues Passwort|New password)$/).fill(next)
  await form.getByLabel(/Neues Passwort wiederholen|Repeat new password/).fill(repeat)
  await form.evaluate((element) => element.requestSubmit())
}

const secondAdmin = { username: 'second-admin', password: freshPassword() }

function accountRow(page, username) {
  return page.locator('.user-admin__account').filter({ has: page.getByRole('heading', { name: username, exact: true }) })
}

/** Das Feld für das eigene Passwort, in einem Formular der Benutzerverwaltung. */
const ownPasswordField = (form) => form.getByLabel(/Dein eigenes Passwort|Your own password/)

/** Schickt ein Formular mit dem eigenen Passwort ab und wartet auf die Antwort des Servers. */
async function submitConfirmed(page, form, ownPassword) {
  await ownPasswordField(form).fill(ownPassword)
  const answered = page.waitForResponse((response) => response.url().includes('/api/admin/users') && response.request().method() === 'POST')
  await form.locator('button[type="submit"]').click()
  await page.waitForTimeout(800)
  return (await answered).status()
}

/** Zweiten Admin anlegen: Feld nur bei der Rolle Admin, falsches Passwort abgewiesen. */
async function checkCreateAdmin(page) {
  const form = page.locator('.user-admin__card form')
  check('Neues Konto · Nutzer', (await ownPasswordField(form).count()) === 0, 'fragt bei einem Nutzer nach dem eigenen Passwort')
  await form.getByLabel('Benutzername').fill(secondAdmin.username)
  await form.getByLabel('Temporäres Passwort', { exact: true }).fill(secondAdmin.password)
  await form.locator('.n-base-selection').click()
  await page.locator('.n-base-select-option', { hasText: 'Admin' }).click()
  await ownPasswordField(form).waitFor({ timeout: 5000 })
  const wrong = await submitConfirmed(page, form, `${credentials.admin.password}x`)
  check(
    'Neuer Admin · falsches eigenes Passwort',
    wrong === 403 && (await messageText(page, 'alert')).includes('Dein eigenes Passwort stimmt nicht') && (await accountRow(page, secondAdmin.username).count()) === 0,
    `Status ${wrong}, Meldung fehlt oder Konto entstanden`,
  )
  const right = await submitConfirmed(page, form, credentials.admin.password)
  await accountRow(page, secondAdmin.username).waitFor({ timeout: 10000 })
  check('Neuer Admin · angelegt', right === 201, `Status ${right}`)
}

/** Zweiten Admin zurücksetzen (EN); das alte Passwort gilt bis zur richtigen Bestätigung. */
async function checkResetAdmin(page) {
  const normal = accountRow(page, credentials.user.username)
  await normal.getByRole('button', { name: 'Reset password' }).click()
  await normal.locator('form').waitFor()
  check('Zurücksetzen · Nutzer', (await ownPasswordField(normal).count()) === 0, 'fragt bei einem Nutzer nach dem eigenen Passwort')

  const row = accountRow(page, secondAdmin.username)
  await row.getByRole('button', { name: 'Reset password' }).click()
  const form = row.locator('form')
  const next = freshPassword()
  await form.getByLabel(`Temporary password: ${secondAdmin.username}`).fill(next)
  const api = await request.newContext()
  const wrong = await submitConfirmed(page, form, `${credentials.admin.password}x`)
  const message = await messageText(page, 'alert')
  check(
    'Admin zurücksetzen · falsches eigenes Passwort (EN)',
    wrong === 403 && message.includes('Your own password is incorrect') && (await apiLogin(api, secondAdmin, secondAdmin.password)) === 200,
    `Status ${wrong}, Meldung „${message}“`,
  )
  const right = await submitConfirmed(page, form, credentials.admin.password)
  check(
    'Admin zurücksetzen · gelungen',
    right === 200 && (await apiLogin(api, secondAdmin, next)) === 200 && (await apiLogin(api, secondAdmin, secondAdmin.password)) === 401,
    `Status ${right} oder falsches Passwort gilt`,
  )
  await api.dispose()
}

await run('Eigener Kennwortwechsel geprüft.', async () => {
  const { context, page } = await openWindow()

  await signIn(page)

  // 1 · Beim eigenen Konto steht nur „Passwort ändern“.
  await page.goto(`${origin}/#/admin/users`)
  await page.locator('.user-admin__account').first().waitFor({ timeout: 15000 })
  const own = await ownRow(page)
  const ownButtons = await own.locator('.user-admin__account-row button').allInnerTexts()
  check('Eigenes Konto · Schaltflächen', JSON.stringify(ownButtons) === '["Passwort ändern"]', `gefunden: ${JSON.stringify(ownButtons)}`)
  const userRow = page.locator('.user-admin__account').filter({ has: page.getByRole('heading', { name: credentials.user.username }) })
  const userButtons = await userRow.locator('.user-admin__account-row button').allInnerTexts()
  check(
    'Anderes Konto · Schaltflächen',
    JSON.stringify(userButtons) === '["Passwort zurücksetzen","Deaktivieren"]',
    `gefunden: ${JSON.stringify(userButtons)}`,
  )

  // 2 · Falsches bisheriges Passwort wird abgewiesen.
  await own.getByRole('button', { name: 'Passwort ändern' }).click()
  const nextAdminPassword = freshPassword()
  await fillOwnPassword(page, `${credentials.admin.password}x`, nextAdminPassword, nextAdminPassword)
  check(
    'Falsches bisheriges Passwort',
    (await messageText(page, 'alert')).includes('Das bisherige Passwort stimmt nicht'),
    'Fehlermeldung fehlt',
  )
  await page.waitForTimeout(800)

  // 3 · Abweichende Wiederholung wird abgewiesen, ohne Anfrage.
  let passwordRequests = 0
  page.on('request', (entry) => {
    if (entry.url().endsWith('/api/auth/password')) passwordRequests += 1
  })
  await fillOwnPassword(page, credentials.admin.password, nextAdminPassword, `${nextAdminPassword}x`)
  check(
    'Abweichende Wiederholung (DE)',
    (await messageText(page, 'alert')).includes('Neues Passwort und Wiederholung stimmen nicht überein') &&
      passwordRequests === 0,
    `Meldung fehlt oder ${passwordRequests} Anfrage(n) gesendet`,
  )
  await page.waitForTimeout(800)

  // 4 · Richtiger Wechsel; die Sitzung bleibt, die Seite meldet den Erfolg.
  await fillOwnPassword(page, credentials.admin.password, nextAdminPassword, nextAdminPassword)
  check('Wechsel gelungen', (await messageText(page, 'status')).includes('Dein Passwort ist geändert'), 'Erfolgsmeldung fehlt')
  const oldAdminPassword = credentials.admin.password
  credentials.admin.password = nextAdminPassword
  saveCredentials()
  await page.reload()
  await page.locator('.user-admin__account').first().waitFor({ timeout: 15000 })
  check('Sitzung bleibt nach dem Wechsel', page.url().includes('/admin/users'), `Adresse: ${page.url()}`)
  await page.waitForTimeout(800)

  // Zweiter Admin (T-236), hier auf Deutsch angelegt.
  await checkCreateAdmin(page)

  // 5 · Englisch: dieselbe Abweisung bei abweichender Wiederholung.
  await page.evaluate(() => localStorage.setItem('stockportfolio.locale', 'en'))
  await context.addInitScript(() => localStorage.setItem('stockportfolio.locale', 'en'))
  await page.reload()
  await page.locator('.user-admin__account').first().waitFor({ timeout: 15000 })
  await (await ownRow(page)).getByRole('button', { name: 'Change password' }).click()
  await fillOwnPassword(page, nextAdminPassword, 'Bb2!mismatch-one', 'Bb2!mismatch-two')
  check(
    'Abweichende Wiederholung (EN)',
    (await messageText(page, 'alert')).includes('The new password and its repetition do not match'),
    'englische Meldung fehlt',
  )
  await page.waitForTimeout(1500)
  await checkResetAdmin(page)

  // 6 · Altes Passwort gilt nicht mehr, das neue schon.
  const api = await request.newContext()
  check('Altes Admin-Passwort abgewiesen', (await apiLogin(api, credentials.admin, oldAdminPassword)) === 401, 'Login mit altem Passwort gelang')
  check('Neues Admin-Passwort gilt', (await apiLogin(api, credentials.admin, nextAdminPassword)) === 200, 'Login mit neuem Passwort scheiterte')
  await api.dispose()

  // 7 · Der normale Nutzer ändert sein Passwort nicht selbst.
  const userApi = await request.newContext()
  check('Nutzer meldet sich an', (await apiLogin(userApi, credentials.user, credentials.user.password)) === 200, 'Login scheiterte')
  const requiredPassword = freshPassword()
  const requiredStatus = await apiPost(userApi, '/api/auth/change-password', { password: requiredPassword })
  if (requiredStatus === 200) {
    credentials.user.password = requiredPassword
    saveCredentials()
  }
  const ownStatus = await apiPost(userApi, '/api/auth/password', {
    currentPassword: credentials.user.password,
    password: freshPassword(),
  })
  const againStatus = await apiPost(userApi, '/api/auth/change-password', { password: freshPassword() })
  check(
    'Nutzer ohne eigenen Wechsel',
    ownStatus === 403 && againStatus === 403,
    `Status freiwillig ${ownStatus}, Pflichtweg ohne offenen Wechsel ${againStatus}`,
  )
  await userApi.dispose()
  await context.close()
})
