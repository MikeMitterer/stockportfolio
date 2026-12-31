// Prüft sichtbar im Browser, dass StockPortfolio StockInfo über den eigenen
// Server abfragt, und dass jede dafür angelegte Server-Route im Browserlauf
// vorkommt (T-82).
//
// Vorbereitung (Normalfall): Das Skript spielt
// frontend/tests/fixtures/browser/stockinfo-routes.backup.json ein. Das Depot
// enthält Papiere mit ISIN, USD-Papiere (Devisenkurs) und NOSI.DE ohne ISIN
// (Abfragen über das Symbol). NOSI.DE gibt es nur im Teststack **ohne**
// `--demo-details`.
//
// Normalfall (StockInfo erreichbar):
//   1. Das Dashboard zeigt Kurse; jede Zeile hat eine Verlaufslinie
//      (Spalte „Verlauf 1M“).
//   2. Eine aufgeklappte Position zeigt den Kursverlauf als Grafik.
//   3. „Aktualisieren“ ruft für jede Marktposition StockInfo über den Server ab.
//   4. Assets-Übersicht und Einstellungen › Links laden Katalog, Felder und Typen.
//      Ein Papier in USD als Renditebasis der Entnahme lädt frühere
//      Wechselkurse (T-201).
//   5. Die Statusseite nennt die StockInfo-Adresse des Servers, verlinkt das
//      StockInfo-Dashboard (ohne eigene Angabe dieselbe Adresse, T-166) und
//      meldet den Dienst als erreichbar.
//   6. Routenabdeckung: `GET /api/stockinfo-target` und jedes Pfad-Muster der
//      Freigabeliste in api/src/stockinfo/proxy.ts kommen mit 200 vor. Die
//      Liste wird aus der Datei gelesen; eine neue Route ohne sichtbare
//      Prüfung fällt hier auf.
//   7. Ohne Sitzung antworten Weiterleitung und Zieladresse mit 401, ein Pfad
//      außerhalb der Freigabeliste mit 404. Der Link einer fremden Seite
//      bekommt trotz Sitzung 403 (T-235).
//   8. Fällt StockInfo aus, bleibt die Meldung dazu stehen, führt zur
//      Statusseite und verschwindet, sobald deren Prüfung gelingt (T-175).
//   9. Kennt StockInfo den Hostnamen nicht, nennen Meldung und Statusseite in
//      DE und EN den Namen und ALLOWED_HOSTS (T-228). Der Fehler-Proxy des
//      Teststacks gibt dafür einen fremden Namen an StockInfo weiter.
// Fehlerfall (`--unreachable`, Server mit einer Adresse, die nicht auflöst):
//   1. Die StockInfo-Anfragen enden mit 502 `stockinfo_unreachable`.
//   2. Die Meldung „StockInfo nicht erreichbar“ nennt den Grund vom Server
//      und bleibt stehen.
//   3. Die Statusseite nennt die Adresse, meldet „nicht erreichbar“ und den
//      übersetzten Grund.
// In beiden Fällen fragt der Browser nur StockPortfolio an, nie StockInfo
// direkt. Bei jeder Abweichung endet das Skript mit Exit-Code 1.
//
// Gegen den Teststack (Adressen aus scripts/teststack/ports.json):
//   scripts/test-stack.py --stack --run --demo-accounts --stockinfo-root ../StockInfo
//   npm --prefix frontend run check:stockinfo-proxy -- <data_dir>/demo-accounts.json
// Gegen einen Container ruft `docker/browser-check.sh` das Skript mit
// STOCKPORTFOLIO_ORIGIN und STOCKINFO_URL auf, einmal davon mit `--unreachable`.
//
// Umgebung: STOCKPORTFOLIO_ORIGIN (Vorgabe: Vite des Teststacks),
// STOCKINFO_URL = Adresse, die der Server nutzt (Vorgabe: StockInfo des
// Teststacks).
// Die Konten-Datei hat die Form von demo-accounts.json; verwendet wird `admin`.
// Deutsche Oberfläche; der Browser läuft sichtbar auf dem Hauptmonitor, links
// bleiben 100 px frei.
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { testStackStockInfoUrl } from './teststack/address.mjs'
import { prepareCheck } from './teststack/check.mjs'

const {
  origin,
  imageDir: imagePath,
  check,
  fail,
  openWindow,
  restoreBackup,
  run,
  signIn,
} = prepareCheck({
  usage:
    'Aufruf: npm --prefix frontend run check:stockinfo-proxy -- <data_dir>/demo-accounts.json [Bilddatei der Ausfallmeldung] [--unreachable]',
  origin: process.env.STOCKPORTFOLIO_ORIGIN,
  watchRequests: true,
})
const stockInfoUrl = process.env.STOCKINFO_URL ?? testStackStockInfoUrl
const scriptDir = dirname(fileURLToPath(import.meta.url))
const backupPath = resolve(scriptDir, '../tests/fixtures/browser/stockinfo-routes.backup.json')
const proxySource = resolve(scriptDir, '../../api/src/stockinfo/proxy.ts')
const expectUnreachable = process.argv.includes('--unreachable')
const proxyPrefix = `${origin}/api/stockinfo/`
const targetUrl = `${origin}/api/stockinfo-target`

/**
 * Pfad-Muster der Freigabeliste je Methode, gelesen aus proxy.ts. Jede Zeile
 * im Block `GET: [` beziehungsweise `POST: [` ist ein Regex-Literal.
 */
function allowedRoutes() {
  const source = readFileSync(proxySource, 'utf8')
  const routes = []
  for (const method of ['GET', 'POST']) {
    // Der Block endet an der Zeile mit der schließenden Klammer; `]` kommt auch
    // in den Mustern selbst vor.
    const block = source.match(new RegExp(`${method}: \\[\\n([\\s\\S]*?)\\n\\s*\\],`))?.[1] ?? ''
    for (const line of block.split('\n')) {
      const literal = line.trim().match(/^\/(.+)\/,?$/)?.[1]
      if (literal) routes.push({ method, pattern: new RegExp(literal) })
    }
  }
  if (routes.length === 0) throw new Error(`keine Freigabeliste in ${proxySource}`)
  return routes
}

/** Wählt das Szenario am Fehler-Proxy des Teststacks, auch für einen Container davor. */
async function setScenario(mode) {
  const response = await fetch(`${testStackStockInfoUrl}/__test/scenario`, {
    method: 'POST',
    body: JSON.stringify({ mode }),
  })
  if (!response.ok) throw new Error(`Szenario ${mode}: Status ${response.status}`)
}

/** Antworten der Weiterleitung: Methode, Pfad ohne Präfix und Abfrage, Status. */
const proxyResponses = []
/** Statuscodes von `GET /api/stockinfo-target`. */
const targetStatuses = []

const success = expectUnreachable
  ? 'StockInfo-Ausfall wird über den Server gemeldet.'
  : 'StockInfo läuft über den eigenen Server; alle Routen geprüft.'
await run(success, async () => {
  const { page } = await openWindow()
  page.on('response', (response) => {
    if (response.url() === targetUrl) targetStatuses.push(response.status())
    if (!response.url().startsWith(proxyPrefix)) return
    proxyResponses.push({
      method: response.request().method(),
      path: response
        .url()
        .slice(proxyPrefix.length - 1)
        .split('?')[0],
      status: response.status(),
      response,
    })
  })
  const outageToast = page.locator('.n-notification', { hasText: 'StockInfo nicht erreichbar' })

  /** Wartet auf die Ausfallmeldung und prüft, dass sie nach der üblichen Anzeigedauer (8 s) noch steht. */
  async function standingOutageToast() {
    await outageToast.waitFor({ timeout: 20000 })
    await page.waitForTimeout(10000)
    if ((await outageToast.count()) !== 1) {
      throw new Error(`${await outageToast.count()} statt einer Meldung nach 10 s`)
    }
    if (imagePath) await page.screenshot({ path: imagePath })
    return (await outageToast.innerText()).replace(/\s+/g, ' ').trim()
  }

  await signIn(page)

  if (!expectUnreachable) {
    // Routen-Testdepot einspielen; das braucht StockInfo nicht.
    await restoreBackup(page, backupPath)
    await page.getByText('Routen-Testdepot').first().waitFor({ timeout: 20000 })
    await page.goto(`${origin}/#/`)
    await page.locator('.dashboard__kpis').waitFor({ timeout: 20000 })

    // 1 · Kurse und Verlaufslinien in der Tabelle.
    await check('Verlauf in der Tabelle', async () => {
      await page.locator('td .badge__pill').first().waitFor({ timeout: 30000 })
      const rows = page.locator('.n-data-table-tr').filter({ has: page.locator('.spark') })
      const count = await rows.count()
      if (count === 0) fail('Verlauf in der Tabelle', 'keine Zeile mit Verlaufsspalte')
      // Die Verläufe kommen nach den Kursen; bleibt einer aus, zählt der Befund darunter.
      const charts = rows.locator('.spark .spark__chart')
      await charts
        .nth(count - 1)
        .waitFor({ timeout: 20000 })
        .catch(() => undefined)
      const drawn = await charts.count()
      if (drawn !== count) fail('Verlauf in der Tabelle', `${drawn} von ${count} Linien gezeichnet`)
      return `${drawn} von ${count} Linien gezeichnet`
    })

    // 2 · Kursverlauf einer aufgeklappten Position.
    await check('Kursverlauf der Position', async () => {
      const row = page
        .locator('.n-data-table-tr')
        .filter({ has: page.locator('.spark') })
        .first()
      // Die erste Zelle trägt nur den Aufklapp-Pfeil; das Symbol steht in der Zeile.
      const symbol = (await row.innerText())
        .split('\n')
        .map((line) => line.trim())
        .find(Boolean)
      await row.locator('td').first().click()
      const drill = page.locator('.drill').first()
      await drill.waitFor({ timeout: 20000 })
      const chart = drill.locator('.ux-line-chart canvas')
      await chart.waitFor({ timeout: 20000 })
      const label = await chart.getAttribute('aria-label')
      if (await drill.locator('.chart__empty').count()) {
        fail('Kursverlauf der Position', 'Hinweis „kein Verlauf“ statt Grafik')
      }
      await row.locator('td').first().click()
      return `${symbol}: ${label}`
    })

    // 3 · „Aktualisieren“ läuft über die Weiterleitung.
    await check('Aktualisieren', async () => {
      const before = proxyResponses.length
      const announced = page.waitForResponse(
        (response) =>
          response.url().endsWith('/api/data/quote-refresh/current') &&
          response.request().method() === 'PUT',
        { timeout: 30000 },
      )
      await page.getByRole('button', { name: 'Aktualisieren' }).first().click()
      await announced
      await page.waitForLoadState('networkidle')
      const refreshes = proxyResponses
        .slice(before)
        .filter((entry) => entry.method === 'POST' && entry.path.startsWith('/refresh/'))
      if (refreshes.length === 0) fail('Aktualisieren', 'keine Abfrage POST /refresh/…')
      const failed = refreshes.filter((entry) => entry.status !== 200)
      if (failed.length) {
        fail('Aktualisieren', failed.map((entry) => `${entry.path} → ${entry.status}`).join(', '))
      }
      return `${refreshes.length} Kursabrufe mit 200`
    })

    // 4 · Katalog, Felder und Typen.
    await check('Assets und Einstellungen', async () => {
      await page.goto(`${origin}/#/assets`)
      await page.locator('.instruments .cell-name').first().waitFor({ timeout: 20000 })
      await page.waitForLoadState('networkidle')
      // Die Typen lädt nur der Reiter „Links“.
      await page.goto(`${origin}/#/settings?tab=links`)
      await page
        .getByRole('button', { name: 'Typen neu laden' })
        .first()
        .waitFor({ timeout: 20000 })
      await page.waitForLoadState('networkidle')
      return 'Assets-Übersicht und Einstellungen › Links geladen'
    })

    await check('Frühere Wechselkurse', async () => {
      await page.goto(`${origin}/#/withdrawal?view=simulate`)
      const loaded = page.waitForResponse(
        (response) => response.url().includes('/api/stockinfo/fx/history'),
        { timeout: 30000 },
      )
      await page.locator('.withdrawal__basis .n-base-selection').click()
      await page.locator('.withdrawal__basis input').first().fill('T39 USD')
      await page.locator('.n-base-select-option').filter({ hasText: 'T39 USD Listing' }).click()
      const response = await loaded
      if (response.status() !== 200) {
        fail('Frühere Wechselkurse', `Status ${response.status()}`)
        return ''
      }
      const { points, first_date: firstDate } = await response.json()
      if (points.length < 12) fail('Frühere Wechselkurse', `nur ${points.length} Monatskurse`)
      return `USD/EUR mit ${points.length} Monatskursen seit ${firstDate}`
    })
  } else {
    // 1 · Die Weiterleitung meldet StockInfo als nicht erreichbar.
    await check('Antworten der Weiterleitung', async () => {
      await page.waitForLoadState('networkidle')
      if (proxyResponses.length === 0) fail('Antworten der Weiterleitung', 'keine Abfrage')
      const unexpected = proxyResponses.filter((entry) => entry.status !== 502)
      if (unexpected.length) {
        fail(
          'Antworten der Weiterleitung',
          unexpected.map((entry) => `${entry.method} ${entry.path} → ${entry.status}`).join(', '),
        )
      }
      const codes = new Set()
      for (const entry of proxyResponses.filter((item) => item.status === 502)) {
        codes.add((await entry.response.json().catch(() => ({}))).error ?? 'ohne Code')
      }
      if ([...codes].join() !== 'stockinfo_unreachable') {
        fail('Antworten der Weiterleitung', `Codes ${[...codes].join(', ')}`)
      }
      return `${proxyResponses.length} × 502 stockinfo_unreachable`
    })

    // 2 · Die Meldung nennt den Grund vom Server und bleibt stehen.
    await check('Hinweis im Dashboard', async () => {
      const text = await standingOutageToast()
      if (!text.includes('vom StockPortfolio-Server aus nicht erreichbar')) {
        fail('Hinweis im Dashboard', `„${text}“ nennt nicht die Weiterleitung`)
      }
      return text
    })
  }

  // 5 · Statusseite: Adresse des Servers und Zustand.
  await check('Statusseite', async () => {
    const expectedState = expectUnreachable ? 'nicht erreichbar' : 'erreichbar'
    await page.goto(`${origin}/#/status`)
    const address = page.locator('.status-page__address:not(.status-page__dashboard)')
    await address.waitFor({ timeout: 20000 })
    await page
      .waitForFunction(
        (expected) =>
          document.querySelector('.status-page__state-label')?.textContent?.trim() === expected,
        expectedState,
        { timeout: 20000 },
      )
      .catch(() => undefined)
    const shown = (await address.innerText()).trim()
    if (shown !== stockInfoUrl) fail('Statusseite', `Adresse „${shown}“ statt „${stockInfoUrl}“`)
    // Der Teststack setzt keine eigene Dashboard-Adresse; es gilt die der API.
    const dashboard = page.locator('.status-page__dashboard a')
    const dashboardHref = (await dashboard.count()) ? await dashboard.getAttribute('href') : null
    if (dashboardHref !== stockInfoUrl) {
      fail('Statusseite', `Dashboard-Link „${dashboardHref}“ statt „${stockInfoUrl}“`)
    } else if ((await dashboard.getAttribute('target')) !== '_blank') {
      fail('Statusseite', 'Dashboard-Link öffnet nicht in neuem Tab')
    }
    const state = (await page.locator('.status-page__state-label').first().innerText()).trim()
    if (state !== expectedState) fail('Statusseite', `Zustand „${state}“ statt „${expectedState}“`)
    let reason = ''
    if (expectUnreachable) {
      reason = (
        await page.locator('.status-page__error').first().innerText({ timeout: 5000 })
      ).trim()
      if (!reason.includes('vom StockPortfolio-Server aus nicht erreichbar')) {
        fail('Statusseite', `Grund „${reason}“ nennt nicht die Weiterleitung`)
      }
    }
    return `${shown}, Dashboard ${dashboardHref}, ${state}${reason ? ` — ${reason}` : ''}`
  })

  if (!expectUnreachable) {
    // 6 · Jede Route der Weiterleitung kam im Lauf mit 200 vor.
    await check('Routenabdeckung', async () => {
      const covered = []
      if (!targetStatuses.includes(200)) {
        fail(
          'Routenabdeckung',
          `GET /api/stockinfo-target ohne 200 (${targetStatuses.join(', ') || 'nie'})`,
        )
      } else {
        covered.push('GET /api/stockinfo-target')
      }
      for (const route of allowedRoutes()) {
        const hits = proxyResponses.filter(
          (entry) => entry.method === route.method && route.pattern.test(entry.path),
        )
        const name = `${route.method} ${route.pattern.source}`
        if (!hits.some((entry) => entry.status === 200)) {
          const seen = hits.map((entry) => entry.status).join(', ') || 'nie aufgerufen'
          fail('Routenabdeckung', `${name}: ${seen}`)
        } else {
          covered.push(`${route.method} ${hits.find((entry) => entry.status === 200).path}`)
        }
      }
      return `${covered.length} Routen mit 200:\n      ${covered.join('\n      ')}`
    })

    // 7 · Abweisungen: ohne Sitzung 401, außerhalb der Freigabeliste 404, als
    // Link geöffnet 403, auch von einer fremden Seite mit gültiger Sitzung.
    await check('Abweisungen', async () => {
      const outside = await page.evaluate(async () => {
        const result = {}
        for (const path of ['/api/stockinfo/quote/IE00B4L5Y983/history', '/api/stockinfo/docs']) {
          result[path] = (await fetch(path)).status
        }
        return result
      })
      for (const [path, status] of Object.entries(outside)) {
        if (status !== 404) fail('Abweisungen', `${path} → ${status} statt 404`)
      }
      const { context: anonymous } = await openWindow()
      const statuses = {}
      for (const path of ['/api/stockinfo/health', '/api/stockinfo-target']) {
        statuses[path] = (await anonymous.request.get(`${origin}${path}`)).status()
        if (statuses[path] !== 401)
          fail('Abweisungen', `${path} ohne Sitzung → ${statuses[path]} statt 401`)
      }
      await anonymous.close()
      const link = '/api/stockinfo/quote/IE00B4L5Y983'
      const foreign = await page.context().newPage()
      // Kein Zugriff aufs Netz: Die fremde Seite kommt aus diesem Skript.
      await foreign.route('http://foreign.example/', (route) =>
        route.fulfill({ contentType: 'text/html', body: `<a href="${origin}${link}">Link</a>` }),
      )
      await foreign.goto('http://foreign.example/')
      const answered = foreign.waitForResponse(`${origin}${link}`)
      await foreign.getByRole('link').click()
      const opened = await answered
      const cookieSent = ((await opened.request().allHeaders()).cookie ?? '').includes('session')
      await foreign.close()
      if (!cookieSent) fail('Abweisungen', 'fremder Link ohne Sitzungscookie, prüft nichts')
      if (opened.status() !== 403)
        fail('Abweisungen', `Link einer fremden Seite → ${opened.status()} statt 403`)
      return [
        `Link einer fremden Seite mit Sitzung → ${opened.status()}`,
        ...Object.entries(outside).map(([path, status]) => `${path} → ${status}`),
        ...Object.entries(statuses).map(([path, status]) => `${path} ohne Sitzung → ${status}`),
      ].join(', ')
    })

    // 8 · Ausfall und Rückkehr (T-175): Der Browser bekommt für `/health` 502.
    await check('Ausfall und Rückkehr', async () => {
      const name = 'Ausfall und Rückkehr'
      await page.route('**/api/stockinfo/health', (route) =>
        route.fulfill({ status: 502, json: { error: 'stockinfo_unreachable' } }),
      )
      await page.goto(`${origin}/#/`)
      await page.reload()
      await standingOutageToast()

      // Erfolglos erneut prüfen: Die Meldung bleibt, es kommt keine zweite dazu.
      await Promise.all([
        page.waitForResponse('**/api/stockinfo/health'),
        outageToast.getByRole('button', { name: 'Erneut prüfen' }).click(),
      ])
      await page.waitForTimeout(500)
      if ((await outageToast.count()) !== 1) {
        fail(name, `${await outageToast.count()} Meldungen nach erfolgloser Prüfung`)
      }

      // Zurück ist StockInfo über die Statusseite, nicht über den Knopf der Meldung.
      await page.unroute('**/api/stockinfo/health')
      await outageToast.getByRole('button', { name: 'Zur Statusseite' }).click()
      await page.locator('.status-page__state-label').waitFor({ timeout: 10000 })
      await outageToast.waitFor({ state: 'detached', timeout: 10000 })
      return 'Meldung bleibt stehen, führt zur Statusseite und geht mit deren Prüfung weg'
    })

    // 9 · Unbekannter Hostname (T-228): StockInfo selbst lehnt mit 403 ab.
    await check('Unbekannter Hostname', async () => {
      const languages = [
        ['English', 'StockInfo does not know the hostname stockinfo.example.com'],
        ['Deutsch', 'StockInfo kennt den Hostnamen stockinfo.example.com nicht'],
      ]
      await setScenario('unknown-host')
      try {
        for (const [language, sentence] of languages) {
          await page.goto(`${origin}/#/settings?tab=language`)
          await page.getByRole('button', { name: language, exact: true }).click()
          // Ohne Neuladen: Das Prüfskript startet jede Seite auf Deutsch. Die
          // Statusseite fragt StockInfo beim Öffnen von selbst neu ab.
          await page.goto(`${origin}/#/status`)
          for (const place of ['.n-notification', '.status-page__error']) {
            const reason = page.locator(place, { hasText: sentence }).first()
            await reason.waitFor({ timeout: 20000 })
            if (!(await reason.innerText()).includes('ALLOWED_HOSTS')) {
              fail('Unbekannter Hostname', `${language}, ${place}: nennt ALLOWED_HOSTS nicht`)
            }
          }
        }
      } finally {
        await setScenario('normal')
      }
      return 'Meldung und Statusseite nennen Namen und ALLOWED_HOSTS in DE und EN'
    })
  }
})
