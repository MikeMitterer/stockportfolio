// Sichtbarer Browser-Smoketest für den Live-Abgleich (T-62).
//
// Voraussetzung: laufender Teststack mit synthetischen Konten:
//   scripts/test-stack.py --stack --run --demo-accounts --stockinfo-root ../StockInfo
// Aufruf aus dem Repository-Root mit der dort gemeldeten Datei:
//   npm --prefix frontend run smoke:live-sync -- <data_dir>/demo-accounts.json
//
// Der Test öffnet Chrome sichtbar: A und B gehören demselben Konto, C einem
// zweiten Konto. Beim ersten Lauf ersetzt C sein temporäres Passwort; das neue
// Passwort wird in dieselbe Datei im temporären Testverzeichnis geschrieben.
// Im Terminal bleiben die Fenster offen, bis Enter gedrückt wird.

import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { dockSpace, placeWindow, prepareCheck } from './teststack/check.mjs'

const { origin, openWindow, run, signIn } = prepareCheck({
  usage: 'Aufruf: npm --prefix frontend run smoke:live-sync -- <data_dir>/demo-accounts.json',
  viewport: null,
  slowMo: 300,
})
const cashName = (suffix) => `Verrechnungskonto ${suffix}`

function step(message) {
  console.log(`· ${message}`)
}

function passed(message) {
  console.log(`BESTANDEN: ${message}`)
}

async function login(account) {
  const { page } = await openWindow()
  await signIn(page, account)
  return page
}

/**
 * Hauptbildschirm bestimmen. `window.screen` meldet nur den Bildschirm, auf
 * dem das Fenster gerade liegt; bei mehreren Monitoren ist das oft nicht der
 * große. Die Screen-Details-API kennt alle und braucht dafür eine Freigabe.
 *
 * Playwright kennt die Freigabe `window-management` nicht; ohne sie wartet
 * `getScreenDetails()` endlos auf eine Rückfrage, die niemand beantwortet.
 * Deshalb setzt CDP die Freigabe für genau diesen Browserkontext, und die
 * Abfrage fällt nach fünf Sekunden auf `window.screen` zurück.
 */
async function primaryScreen(page) {
  const session = await page.context().newCDPSession(page)
  const { targetInfo } = await session.send('Target.getTargetInfo')
  await session.send('Browser.setPermission', {
    permission: { name: 'window-management' },
    setting: 'granted',
    origin,
    browserContextId: targetInfo.browserContextId,
  }).catch(() => undefined)
  return page.evaluate(async () => {
    try {
      const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 5000))
      const details = await Promise.race([window.getScreenDetails(), timeout])
      const screen = details.screens.find((entry) => entry.isPrimary) ?? details.currentScreen
      return { left: screen.availLeft, top: screen.availTop, width: screen.availWidth, height: screen.availHeight }
    } catch {
      return { left: 0, top: 0, width: window.screen.availWidth, height: window.screen.availHeight }
    }
  })
}

/** Zwei Hauptfenster 50:50, links 100 Pixel Platz für das Dock. */
async function place(page, index, screen) {
  const width = Math.floor((screen.width - dockSpace) / 2)
  await placeWindow(page, { windowState: 'normal' })
  await placeWindow(page, {
    left: screen.left + dockSpace + index * width,
    top: screen.top,
    width,
    height: screen.height,
  })
}

/**
 * Trennt den Live-Abgleich von B wie ein Proxy-Ausfall: Neue Verbindungen
 * erhalten 502, die offene schließt `window.stop()`. Die Offline-Emulation des
 * Browsers allein beendet eine bereits offene SSE-Verbindung nicht.
 */
async function interruptLiveSync(page) {
  await page.route('**/api/data/events', (route) => route.fulfill({ status: 502, body: '' }))
  await page.evaluate(() => window.stop())
  await page.locator('.status__sync--offline').waitFor({ timeout: 15000 })
}

async function restoreLiveSync(page) {
  await page.unroute('**/api/data/events')
}

/** Öffnet den Editor einer Position; eine bereits aufgeklappte Zeile bleibt offen. */
async function openEditor(page, label) {
  const row = page.locator('.n-data-table-tr').filter({ hasText: label }).last()
  const editButton = page.getByRole('button', { name: 'Position bearbeiten' }).last()
  await row.locator('td').first().click()
  if (!await editButton.isVisible()) await row.locator('td').first().click()
  await editButton.click()
  return page.locator('[data-position-editor]')
}

async function renameCash(page, from, to) {
  const editor = await openEditor(page, from)
  await editor.locator('label').filter({ hasText: 'Bezeichnung' }).locator('input').fill(to)
  const write = page.waitForResponse((response) => response.url().includes('/api/data/portfolio/') &&
    response.request().method() === 'PUT')
  await editor.getByRole('button', { name: 'Speichern' }).click()
  return (await write).status()
}

async function deletePosition(page, symbol) {
  const editor = await openEditor(page, symbol)
  await editor.getByRole('button', { name: 'Löschen' }).click()
  const write = page.waitForResponse((response) => response.url().includes('/api/data/portfolio/') &&
    response.request().method() === 'PUT')
  await page.locator('.ux-confirm__confirm').click()
  if ((await write).status() !== 200) throw new Error(`Löschen von ${symbol} nicht gespeichert`)
}

async function positionCount(page) {
  const text = await page.locator('.ux-statusbar__strong').innerText()
  return Number(/(\d+) Position/.exec(text)?.[1] ?? Number.NaN)
}

async function waitForPositions(page, count) {
  await page.waitForFunction((expected) => document.querySelector('.ux-statusbar__strong')?.textContent
    ?.includes(`${expected} Position`), count, { timeout: 20000 })
}

async function openSettingsTab(page, tab) {
  await page.goto(`${origin}/#/settings?tab=${tab}`)
}

async function openDashboard(page) {
  await page.getByRole('link', { name: 'Dashboard' }).first().click()
  await page.locator('.dashboard__kpis').waitFor({ timeout: 20000 })
}

/** Liest den Ereignisstrom über den Vite-Proxy roh mit, wie ihn ein Reverse-Proxy sieht. */
async function openRawStream(page) {
  await page.evaluate(() => {
    const state = { frames: [], ended: false, endedAt: 0 }
    window.__liveSmoke = state
    void fetch('/api/data/events').then(async (response) => {
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        state.frames.push(decoder.decode(value))
      }
    }).catch(() => undefined).finally(() => {
      state.ended = true
      state.endedAt = Date.now()
    })
  })
  await page.waitForFunction(() => window.__liveSmoke.frames.join('').includes(': connected'), undefined, { timeout: 10000 })
}

/** Lässt die Fenster bis Enter offen; ohne Terminal gibt es kein Enter, dann gleich weiter. */
async function holdWindows() {
  if (!process.stdin.isTTY) return
  console.log('Die Fenster bleiben zur Sichtprüfung offen. Enter beendet den Test.')
  process.stdin.resume()
  await new Promise((resolve) => process.stdin.once('data', resolve))
  process.stdin.pause()
}

/** Meldet A und B mit einem und C mit einem anderen Konto an; A und B stehen nebeneinander. */
async function openPages() {
  const pages = {}
  step('Anmeldung: A und B mit Konto admin, C mit Konto user')
  pages.A = await login('admin')
  const screen = await primaryScreen(pages.A)
  step(`Hauptbildschirm ${screen.width} × ${screen.height}; Fenster je ${Math.floor((screen.width - dockSpace) / 2)} px breit`)
  const demoButton = pages.A.getByRole('button', { name: 'Beispiel-Depot laden' })
  if (await demoButton.isVisible()) await demoButton.click()
  await pages.A.locator('.dashboard__kpis').waitFor({ timeout: 20000 })
  pages.B = await login('admin')
  pages.C = await login('user')
  await place(pages.A, 0, screen)
  await place(pages.B, 1, screen)
  await place(pages.C, 1, screen)
  await pages.B.bringToFront()
  await pages.A.bringToFront()

  await pages.C.evaluate(() => {
    window.__foreignEvents = []
    window.__foreignSource = new EventSource('/api/data/events')
    window.__foreignSource.addEventListener('resource', (event) => window.__foreignEvents.push(event.data))
  })
  const contextA = (await pages.A.locator('.ux-statusbar__strong').innerText()).trim()
  const contextB = (await pages.B.locator('.ux-statusbar__strong').innerText()).trim()
  if (contextA !== contextB) throw new Error(`A und B zeigen verschiedene Depots: ${contextA} / ${contextB}`)
  return pages
}

/** Prüfpunkt 1 und 2: B zeigt die Änderung aus A, das andere Konto erfährt nichts. */
async function checkRename({ pages, names, reloadsOfB }) {
  const startName = (await pages.A.locator('.n-data-table-tr').filter({ hasText: 'Verrechnungskonto' }).last()
    .locator('td').first().innerText()).trim().split('\n')[0]
  step('Prüfpunkt 1/2: A benennt das Verrechnungskonto um')
  const readB = pages.B.waitForResponse((response) => response.url().endsWith('/api/data/portfolio') &&
    response.request().method() === 'GET')
  if (await renameCash(pages.A, startName, names.first) !== 200) throw new Error('Umbenennung in A nicht gespeichert')
  await readB
  await pages.B.getByText(names.first, { exact: true }).first().waitFor({ timeout: 10000 })
  if (reloadsOfB() !== 0) throw new Error('B hat die Seite neu geladen')
  passed('B zeigt die Änderung aus A nach REST-Nachladen ohne Seiten-Refresh')
  await pages.C.waitForTimeout(1000)
  const foreignEvents = await pages.C.evaluate(() => window.__foreignEvents)
  const foreignData = await pages.C.evaluate(async () => JSON.stringify(await (await fetch('/api/data/portfolio')).json()))
  if (foreignEvents.length || foreignData.includes(names.run)) throw new Error('Konto C erhielt ein fremdes Ereignis oder fremde Daten')
  passed('Konto C erhielt weder Ereignis noch Daten des anderen Kontos')
}

/** Kurs-Hinweis an andere Fenster: nicht löschbar, und B holt selbst Kurse. */
async function checkQuoteHint({ pages, reloadsOfB }) {
  step('Kurs-Hinweis: A versucht ihn zu löschen und klickt danach Aktualisieren; B holt selbst Kurse')
  const deleteStatus = await pages.A.evaluate(async () => {
    const current = await (await fetch('/api/data/quote-refresh/current')).json().catch(() => null)
    const response = await fetch('/api/data/quote-refresh/current', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ revision: current?.revision ?? 0 }),
    })
    return response.status
  })
  if (deleteStatus !== 405) throw new Error(`Löschen des Kurs-Hinweises ergab ${deleteStatus} statt 405`)
  passed('Der interne Kurs-Hinweis lässt sich nicht löschen (405)')
  const quoteRequestsB = []
  await pages.B.route('**/quote/**', async (route) => {
    quoteRequestsB.push(route.request().url())
    await route.continue()
  })
  const announced = pages.A.waitForResponse((response) => response.url().endsWith('/api/data/quote-refresh/current') &&
    response.request().method() === 'PUT')
  await pages.A.getByRole('button', { name: 'Aktualisieren' }).first().click()
  if ((await announced).status() !== 200) throw new Error('Kurs-Hinweis in A nicht gespeichert')
  for (let waited = 0; quoteRequestsB.length === 0 && waited < 20000; waited += 250) await pages.B.waitForTimeout(250)
  await pages.B.unroute('**/quote/**')
  if (quoteRequestsB.length === 0) throw new Error('B holte nach dem Kurs-Hinweis keine Kurse')
  if (reloadsOfB() !== 0) throw new Error('B hat die Seite neu geladen')
  passed(`B holte nach dem Kursabruf in A ${quoteRequestsB.length} Kurse ohne Seiten-Refresh`)
}

/** Backup und Wiederherstellung kommen in B ohne Neuladen an. */
async function checkBackup({ pages, names, reloadsOfB }) {
  step('Backup: A sichert das Depot, löscht die Hälfte der Positionen und spielt die Sicherung wieder ein')
  const originalCount = await positionCount(pages.A)
  await openSettingsTab(pages.A, 'backup')
  const download = pages.A.waitForEvent('download')
  await pages.A.getByRole('button', { name: 'Backup', exact: true }).click()
  const backupPath = join(tmpdir(), `live-sync-smoke-backup-${names.run}.json`)
  await (await download).saveAs(backupPath)
  await openDashboard(pages.A)
  // Die Hälfte der vorhandenen Marktpositionen, nicht feste Symbole: Andere
  // Prüfskripte spielen in dasselbe Teststack-Konto eigene Depots ein.
  const marketSymbols = await pages.A.locator('.n-data-table-tr').filter({ has: pages.A.locator('.spark') })
    .evaluateAll((rows) => rows.map((row) => row.innerText.split('\n').map((line) => line.trim()).find(Boolean)))
  const removable = marketSymbols.slice(0, Math.max(1, Math.floor(marketSymbols.length / 2)))
  for (const symbol of removable) await deletePosition(pages.A, symbol)
  await waitForPositions(pages.B, originalCount - removable.length)
  for (const symbol of removable) {
    if (await pages.B.getByText(symbol, { exact: true }).count()) throw new Error(`B zeigt gelöschte Position ${symbol}`)
  }
  passed(`B zeigt nach dem Löschen ${originalCount - removable.length} statt ${originalCount} Positionen ohne Seiten-Refresh`)
  await openSettingsTab(pages.A, 'backup')
  await pages.A.locator('.backup__file').setInputFiles(backupPath)
  await pages.A.locator('.backup__preview').waitFor({ timeout: 10000 })
  await pages.A.getByRole('button', { name: 'Jetzt ersetzen' }).click()
  const restored = pages.A.waitForResponse((response) => response.url().endsWith('/api/data/restore'))
  await pages.A.locator('.ux-confirm__confirm').click()
  if ((await restored).status() !== 200) throw new Error('Wiederherstellung in A fehlgeschlagen')
  await waitForPositions(pages.B, originalCount)
  for (const symbol of removable) await pages.B.getByText(symbol, { exact: true }).first().waitFor({ timeout: 10000 })
  if (reloadsOfB() !== 0) throw new Error('B hat die Seite neu geladen')
  passed(`B zeigt nach dem Einspielen wieder alle ${originalCount} Positionen ohne Seiten-Refresh`)
  await openDashboard(pages.A)
}

/** Prüfpunkt 3: B verbindet sich nach einem Ausfall wieder und holt den Stand nach. */
async function checkReconnect({ pages, names, reloadsOfB }) {
  step('Prüfpunkt 3: Live-Abgleich von B fällt aus, A ändert währenddessen, B verbindet sich wieder')
  await interruptLiveSync(pages.B)
  passed('B zeigt die unterbrochene Live-Verbindung an')
  if (await renameCash(pages.A, names.first, names.second) !== 200) throw new Error('Zweite Umbenennung in A nicht gespeichert')
  await pages.B.waitForTimeout(2000)
  if (await pages.B.getByText(names.second, { exact: true }).count()) throw new Error('B war nicht wirklich getrennt')
  await restoreLiveSync(pages.B)
  await pages.B.getByText(names.second, { exact: true }).first().waitFor({ timeout: 45000 })
  await pages.B.locator('.status__sync').waitFor({ state: 'detached', timeout: 20000 })
  if (reloadsOfB() !== 0) throw new Error('B hat die Seite neu geladen')
  passed('B verbindet sich selbst wieder und lädt den verpassten Stand ohne Seiten-Refresh')
}

/** Prüfpunkt 3: Der Ereignisstrom bleibt über den Proxy auch ohne Änderungen offen. */
async function checkIdleStream({ pages }) {
  step('Prüfpunkt 3: Ereignisstrom über den Proxy 35 Sekunden ohne Änderungen offen halten')
  await openRawStream(pages.C)
  await pages.C.waitForTimeout(35000)
  const raw = await pages.C.evaluate(() => window.__liveSmoke)
  const keepAlives = raw.frames.join('').split(': keep-alive').length - 1
  if (raw.ended || keepAlives < 2) throw new Error(`Stream beendet: ${raw.ended}, Keep-Alives: ${keepAlives}`)
  passed(`Stream blieb offen, ${keepAlives} Keep-Alive-Kommentare über den Proxy`)
}

/** Prüfpunkt 4: Ein veralteter Schreibstand wird sichtbar abgewiesen. */
async function checkConflict({ pages, names }) {
  step('Prüfpunkt 4: B verliert den Live-Abgleich, A ändert, B speichert mit altem Stand')
  await interruptLiveSync(pages.B)
  if (await renameCash(pages.A, names.second, names.third) !== 200) throw new Error('Dritte Umbenennung in A nicht gespeichert')
  const staleStatus = await renameCash(pages.B, names.second, cashName(`${names.run}-B`))
  if (staleStatus !== 409) throw new Error(`Veralteter Schreibstand in B ergab ${staleStatus} statt 409`)
  const conflict = pages.B.locator('.private-data-alert')
  await conflict.getByText('in einem anderen Browser geändert').waitFor({ timeout: 5000 })
  passed('Veralteter Schreibstand wird als sichtbarer Konflikt abgewiesen')
  await restoreLiveSync(pages.B)
  step('B verbindet sich wieder; der Konflikthinweis muss stehen bleiben')
  await pages.B.waitForResponse((response) => response.url().endsWith('/api/data/portfolio') &&
    response.request().method() === 'GET', { timeout: 45000 })
  await pages.B.waitForTimeout(1000)
  if (!await conflict.isVisible()) throw new Error('Konflikthinweis verschwand nach dem Nachladen')
  passed('Nachladen hebt den sichtbaren Konflikt nicht stillschweigend auf')
}

/** Prüfpunkt 4: Das Abmelden beendet den offenen Strom. */
async function checkLogout({ pages }) {
  step('Prüfpunkt 4: C meldet sich bei offenem Stream ab')
  await openRawStream(pages.C)
  const loggedOutAt = await pages.C.evaluate(async () => {
    const response = await fetch('/api/auth/logout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    })
    if (!response.ok) throw new Error(`Logout ${response.status}`)
    return Date.now()
  })
  await pages.C.waitForFunction(() => window.__liveSmoke.ended, undefined, { timeout: 20000 })
  const closedAfter = await pages.C.evaluate((start) => window.__liveSmoke.endedAt - start, loggedOutAt)
  const dataStatus = await pages.C.evaluate(async () => (await fetch('/api/data/portfolio')).status)
  if (dataStatus !== 401) throw new Error(`Daten nach Logout: ${dataStatus} statt 401`)
  passed(`Stream endete ${(closedAfter / 1000).toFixed(1)} s nach dem Logout; Datenabruf danach 401`)
}

async function checkLiveSync() {
  const pages = await openPages()
  let navigationsB = 0
  pages.B.on('framenavigated', () => { navigationsB += 1 })
  const run = Date.now().toString(36)
  const names = { run, first: cashName(`${run}-1`), second: cashName(`${run}-2`), third: cashName(`${run}-3`) }
  const windows = { pages, names, reloadsOfB: () => navigationsB }
  await checkRename(windows)
  await checkQuoteHint(windows)
  await checkBackup(windows)
  await checkReconnect(windows)
  await checkIdleStream(windows)
  await checkConflict(windows)
  await checkLogout(windows)
}

await run('\nAlle Prüfschritte bestanden.', async () => {
  try {
    await checkLiveSync()
  } catch (error) {
    console.error(error)
    throw error
  } finally {
    await holdWindows()
  }
})
