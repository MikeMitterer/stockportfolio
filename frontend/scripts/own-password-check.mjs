// Prüft den eigenen Kennwortwechsel des Admins in der Benutzerverwaltung
// (T-94), sichtbar im Browser und gegen die Konto-API.
//
// Ablauf: als synthetischer Admin anmelden, beim eigenen Konto „Passwort
// ändern“ öffnen, ein falsches bisheriges Passwort und eine abweichende
// Wiederholung abweisen lassen (DE, die Wiederholung auch EN), dann mit dem
// richtigen bisherigen Passwort wechseln. Danach gilt das neue Passwort, das
// alte nicht mehr. Der synthetische Nutzer hat dagegen keinen Weg, sein
// Passwort selbst zu ändern; nach seinem Pflichtwechsel weist die API beide
// Wege ab. Das Skript schreibt beide neuen Passwörter in die Zugangsdatei
// zurück und endet bei jeder Abweichung mit Exit-Code 1.
//
// Voraussetzung ist der Teststack mit synthetischen Konten:
//   scripts/test-stack.py --stack --run --demo-accounts --stockinfo-root ../StockInfo
//   npm --prefix frontend run check:own-password -- <Testverzeichnis>/demo-accounts.json
//
// Der Browser läuft sichtbar auf dem Hauptmonitor; links bleiben 100 px frei.
import { readFileSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { chromium, request } from 'playwright-core'
import { testStackOrigin } from './teststack/address.mjs'

const credentialsPath = process.argv[2]
if (!credentialsPath) {
  console.error('Aufruf: npm --prefix frontend run check:own-password -- <demo-accounts.json>')
  process.exit(2)
}
const origin = testStackOrigin
const chromePath = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const viewport = { width: 1280, height: 900 }
const dockSpace = 100
const credentials = JSON.parse(readFileSync(credentialsPath, 'utf8'))

const failures = []

function fail(label, message) {
  failures.push(`${label}: ${message}`)
}

function check(label, condition, message) {
  if (condition) console.log(`OK  ${label}`)
  else fail(label, message)
}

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

const browser = await chromium.launch({
  executablePath: chromePath,
  headless: false,
  args: ['--no-first-run', `--window-position=${dockSpace},0`, `--window-size=${viewport.width},${viewport.height + 100}`],
})
try {
  const context = await browser.newContext({ viewport, locale: 'de-AT' })
  await context.addInitScript(() => localStorage.setItem('stockportfolio.locale', 'de'))
  const page = await context.newPage()

  // Anmelden als synthetischer Admin.
  await page.goto(origin)
  await page.locator('form [role="checkbox"]').waitFor({ timeout: 20000 })
  await page.locator('input[type="text"]').first().fill(credentials.admin.username)
  await page.locator('input[type="password"]').first().fill(credentials.admin.password)
  await page.locator('form [role="checkbox"]').click()
  await page.locator('form').first().evaluate((form) => form.requestSubmit())
  await page.locator('.dashboard__kpis, .dashboard__empty').first().waitFor({ timeout: 20000 })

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
} catch (error) {
  // Ein Schritt, der nicht weiterkommt, ist eine Abweichung wie jede andere.
  fail('Ablauf', error instanceof Error ? error.message.split('\n')[0] : String(error))
} finally {
  await browser.close()
}

if (failures.length > 0) {
  for (const failure of failures) console.error(`FEHLER  ${failure}`)
  process.exit(1)
}
console.log('Eigener Kennwortwechsel geprüft.')
