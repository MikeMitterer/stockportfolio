// Prüft den Referenzindex im Gesamtwert-Diagramm sichtbar im Browser (T-143, T-204).
//
// Erwartet wird der Teststack mit synthetischen Konten, ohne --demo-details —
// der Lauf braucht die Randfälle des Testdienstes (Listing ohne ISIN,
// mehrdeutiges Symbol, USD-Listing):
//   1. Ein leeres Depot bekommt das Beispiel-Depot. Es enthält nur Papiere in
//      EUR, deshalb steht der Rückblick, an dem sich die Vergleichslinie
//      ausrichtet.
//   2. Einstellungen → Daten: Eine unbekannte ISIN (IE00BK5BQT80) und ein
//      mehrdeutiger Ticker (DUAL) werden mit Meldung abgewiesen; danach ist
//      weiterhin kein Referenzindex festgelegt.
//   3. VTI (USD) wird übernommen. Das Diagramm zeigt seine Linie, umgerechnet
//      mit dem Wechselkurs jedes Tages; geprüft wird sie gegen die Kurse und
//      Wechselkurse, die StockInfo liefert. Ohne Wechselkurse (dem Browser
//      vorenthalten) steht ein Hinweis statt der Linie, mit einer kürzeren
//      Reihe der Zeitraum, für den sie gilt.
//   4. NOSI (Ticker eines EUR-Listings ohne ISIN, nicht im Depot) wird
//      übernommen und steht nach einem Neuladen noch da.
//   5. Das Diagramm zeigt den Index als eigene Linie, in der Legende benannt.
//      In 1M, 3M und Max beginnt sie auf dem ersten Punkt der Depotlinie, an
//      der die Achse hängt: normiert auf den ersten gezeigten Tag, mit dem
//      Zeitraum wechselnd.
//      Der Tooltip nennt Depot und Index, keine Achsenbeschriftung steht doppelt.
//   6. Nach „Entfernen“ zeigt das Diagramm weder Legende noch Vergleichslinie.
//   7. „Echt“ ist mit einem Tageswert gesperrt und erklärt das am Telefon auf
//      einen Tipp; mit mehreren (dem Browser
//      untergeschoben) zeigt es nur die gemessene Linie.
//   8. Ein echter Index (dem Browser in StockInfos Papierliste untergeschoben,
//      T-191) steht auf der Assets-Seite ohne Schalter „In Auswahl“, fehlt beim
//      Hinzufügen einer Position und wird beim Einspielen eines Backups
//      weggelassen und genannt. Der Server bekommt das Backup nicht.
//   9. Rückblick mit USD-Positionen: Das Testdepot aus dem Backup zeigt die
//      Depotlinie, geprüft gegen Kurse und Wechselkurse; ohne Wechselkurse
//      steht der Grund auf dem Dashboard, und die Linie fehlt.
//  10. Der Browser fragt während des ganzen Laufs nur StockPortfolio an.
// Bei jeder Abweichung endet das Skript mit Exit-Code 1.
//
// Voraussetzung:
//   scripts/test-stack.py --stack --run --demo-accounts --stockinfo-root ../StockInfo
//   npm --prefix frontend run check:reference-index -- <data_dir>/demo-accounts.json [Bildordner]
//
// Ohne Bildordner entstehen keine Bilder. Deutsche Oberfläche; der Browser
// läuft sichtbar auf dem Hauptmonitor, links bleiben 100 px frei.
import { Buffer } from 'node:buffer'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { testStackOrigin } from './teststack/address.mjs'
import { readCanvasTexts, readChartLines, recordCanvasTexts } from './teststack/chart.mjs'

const origin = testStackOrigin
const backupPath = new URL('../tests/fixtures/browser/valid-portfolio.backup.json', import.meta.url)
const chromePath =
  process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const viewport = { width: 1440, height: 1000 }
const credentialsPath = process.argv[2]
const imageDir = process.argv[3] ? resolve(process.argv[3]) : undefined
if (!credentialsPath) {
  console.error(
    'Aufruf: npm --prefix frontend run check:reference-index -- <data_dir>/demo-accounts.json [Bildordner]',
  )
  process.exit(2)
}
const credentials = JSON.parse(readFileSync(credentialsPath, 'utf8'))

/** Name des EUR-Listings ohne ISIN im Testdienst. */
const indexName = 'T39 Listed ohne ISIN'

const failures = []
function fail(label, message) {
  failures.push(`${label}: ${message}`)
}
function passed(label) {
  return !failures.some((failure) => failure.startsWith(`${label}:`))
}

/** Anfragen an andere Herkünfte als StockPortfolio (Schritt 10). */
const foreignRequests = new Set()

const browser = await chromium.launch({
  executablePath: chromePath,
  headless: false,
  args: ['--no-first-run'],
})
try {
  const context = await browser.newContext({ viewport, locale: 'de-AT' })
  await context.addInitScript(() => localStorage.setItem('stockportfolio.locale', 'de'))
  await recordCanvasTexts(context)
  const page = await context.newPage()
  page.on('request', (request) => {
    const url = new URL(request.url())
    if ((url.protocol === 'http:' || url.protocol === 'https:') && url.origin !== origin) {
      foreignRequests.add(`${request.method()} ${url.origin}${url.pathname}`)
    }
  })
  const session = await context.newCDPSession(page)
  const { windowId } = await session.send('Browser.getWindowForTarget')
  await session.send('Browser.setWindowBounds', { windowId, bounds: { left: 100, top: 0 } })

  const card = page.locator('.reference-index')
  const chart = page.locator('.value-chart .ux-line-chart')
  const canvas = chart.locator('canvas')

  /** Gezeichnete Linien nach Kennung (`backtest`, `snapshots`, `reference`). */
  async function linesById() {
    return Object.fromEntries((await readChartLines(chart)).map((line) => [line.id, line]))
  }

  /** Bild des Diagramms, sobald die Einblendung fertig ist. */
  async function screenshotChart(name) {
    await page.waitForTimeout(1500)
    await page.locator('.dashboard__value').screenshot({ path: resolve(imageDir, name) })
  }

  /** Ob die gemalten Texte die Depotlinie nennen — das tut nur die Legende. */
  async function legendShown() {
    return (await readCanvasTexts(page, canvas)).includes('Depot (Rückblick)')
  }

  /** Öffnet Einstellungen → Daten und wartet auf die Karte „Referenzindex“. */
  async function openSettings() {
    await page.goto(`${origin}/#/settings?tab=data`)
    await card.waitFor({ timeout: 20000 })
  }

  /** Gibt eine Eingabe ein, übernimmt sie und wartet, bis die Prüfung fertig ist. */
  async function submit(text) {
    await card.locator('input').fill(text)
    await card.getByRole('button', { name: 'Übernehmen' }).click()
    await page.waitForFunction(
      () => !document.querySelector('.reference-index button[type="submit"].n-button--loading'),
      undefined,
      { timeout: 20000 },
    )
    await page.waitForLoadState('networkidle')
  }

  /** Dashboard mit aufgeklapptem Wertverlauf; wartet auf den Rückblick. */
  async function openChart() {
    await page.goto(`${origin}/#/`)
    await page.locator('.dashboard__kpis').waitFor({ timeout: 30000 })
    await page.locator('.kpi--expandable').first().click()
    await canvas.waitFor({ timeout: 30000 })
    await page.waitForLoadState('networkidle')
  }

  /** Liest eine StockInfo-Antwort über den eigenen Server. */
  async function readStockInfo(path) {
    return page.evaluate(async (target) => (await fetch(target)).json(), `/api/stockinfo${path}`)
  }

  /** Tageskurse eines USD-Papiers in EUR, je Tag mit dem letzten Wechselkurs. */
  async function convertedCloses(isin) {
    const [prices, fx] = await Promise.all([
      readStockInfo(`/quote/${isin}/daily?period=max`),
      readStockInfo('/fx/history?base=USD&quote=EUR&interval=day'),
    ])
    return prices.map(({ date, close }) => ({
      date,
      close: close * fx.points.filter((point) => point.date <= date).at(-1).rate,
    }))
  }

  /** Nimmt dem Browser Wechselkurse weg: alle oder die vor `since`. */
  async function withholdRates(since) {
    await page.route('**/api/stockinfo/fx/history*', async (route) => {
      if (!since)
        return route.fulfill({
          status: 404,
          json: { code: 'fx_pair_not_found', params: { base: 'USD', quote: 'EUR' } },
        })
      const response = await route.fetch()
      const body = await response.json()
      const points = body.points.filter((point) => point.date >= since)
      return route.fulfill({ response, json: { ...body, points } })
    })
  }

  /** Neu laden, damit die Wechselkurse der Sitzung verfallen. */
  async function reopenChart() {
    await page.goto(`${origin}/#/`)
    await page.reload()
    await openChart()
    await choosePeriod('Max')
  }

  /** Wählt einen Zeitraum über der Linie. */
  async function choosePeriod(label) {
    await page
      .locator('.value-chart__head')
      .getByRole('button', { name: label, exact: true })
      .click()
    await page.waitForTimeout(200)
  }

  // Anmelden als synthetischer Admin; ein erzwungener Passwortwechsel wird erledigt.
  await page.goto(origin)
  await page.locator('form [role="checkbox"]').waitFor({ timeout: 20000 })
  await page.locator('input[type="text"]').first().fill(credentials.admin.username)
  await page.locator('input[type="password"]').first().fill(credentials.admin.password)
  await page.locator('form [role="checkbox"]').click()
  await page
    .locator('form')
    .first()
    .evaluate((form) => form.requestSubmit())
  await page.waitForFunction(
    () =>
      document.querySelector('.dashboard__kpis, .dashboard__empty') ||
      document.body.textContent?.includes('Passwort speichern'),
    undefined,
    { timeout: 20000 },
  )
  const changeButton = page.getByRole('button', { name: 'Passwort speichern' })
  if (await changeButton.isVisible()) {
    const nextPassword = `${credentials.admin.password}2`
    await page.locator('input[type="password"]').first().fill(nextPassword)
    await changeButton.click()
    credentials.admin.password = nextPassword
    writeFileSync(credentialsPath, JSON.stringify(credentials))
  }
  await page.locator('.dashboard__kpis, .dashboard__empty').first().waitFor({ timeout: 20000 })

  // 1 · Beispiel-Depot, falls das Konto noch keines hat.
  const demoLabel = 'Beispiel-Depot'
  if (await page.locator('.dashboard__empty').isVisible()) {
    await page.getByRole('button', { name: 'Beispiel-Depot laden' }).click()
    await page.locator('.dashboard__kpis').waitFor({ timeout: 30000 })
    console.log(`OK  ${demoLabel}: geladen`)
  } else {
    console.log(`OK  ${demoLabel}: Depot vorhanden`)
  }

  // Ein Referenzindex aus einem früheren Lauf wird zuerst entfernt.
  await openSettings()
  const removeButton = card.getByRole('button', { name: 'Entfernen' })
  if (await removeButton.isVisible()) await removeButton.click()

  // 2 · Unbekannte und mehrdeutige Eingaben werden abgewiesen, nichts gespeichert.
  const rejectLabel = 'Abweisung'
  try {
    for (const [input, expected] of [
      ['IE00BK5BQT80', 'ist in StockInfo nicht bekannt'],
      ['DUAL', 'passt zu mehreren Listings'],
    ]) {
      await submit(input)
      const message = (await card.locator('.reference-index__error').innerText()).trim()
      if (!message.includes(expected)) fail(rejectLabel, `${input}: Meldung „${message}“`)
      const state = (await card.innerText()).trim()
      if (!state.includes('Kein Referenzindex festgelegt.'))
        fail(rejectLabel, `${input}: trotzdem gespeichert`)
    }
    if (passed(rejectLabel))
      console.log(`OK  ${rejectLabel}: unbekannte ISIN und mehrdeutiger Ticker`)
  } catch (error) {
    fail(rejectLabel, `Ablauf abgebrochen: ${String(error.message).split('\n')[0]}`)
  }

  // 3 · USD-Index: umgerechnete Linie, Hinweis nur ohne Wechselkurse.
  const currencyLabel = 'Fremdwährung'
  try {
    await openSettings()
    await submit('VTI')
    const current = (await card.locator('.reference-index__current').innerText()).trim()
    if (!current.includes('USD')) fail(currencyLabel, `übernommen als „${current}“`)
    await openChart()
    await choosePeriod('Max')
    const note = page.locator('.value-chart__note')
    if (await note.count()) fail(currencyLabel, `Hinweis „${await note.innerText()}“`)
    const { reference } = await linesById()
    const expected = await convertedCloses('US9229087690')
    const drawn = reference.points.at(-1).y / reference.points[0].y
    const wanted = expected.at(-1).close / expected[0].close
    if (Math.abs(drawn - wanted) > 1e-6)
      fail(currencyLabel, `Linie ändert sich um ${drawn} statt ${wanted}`)
    if (imageDir) await screenshotChart('reference-index-currency.png')

    const since = expected[30].date
    await withholdRates(since)
    await reopenChart()
    const partial = (await note.innerText()).trim()
    if (!partial.includes('gibt es Wechselkurse nur von'))
      fail(currencyLabel, `Hinweis bei kurzer Reihe: „${partial}“`)
    const cutStart = new Date((await linesById()).reference.points[0].x)
    if (Math.abs(cutStart - Date.parse(since)) > 3 * 86_400_000)
      fail(currencyLabel, `Linie beginnt am ${cutStart.toISOString()} statt um ${since}`)
    if (imageDir) await screenshotChart('reference-index-partial.png')
    await page.unrouteAll({ behavior: 'wait' })

    await withholdRates(null)
    await reopenChart()
    const missing = (await note.innerText()).trim()
    if (!missing.includes('notiert in USD')) fail(currencyLabel, `Hinweis „${missing}“`)
    const lines = await linesById()
    if (lines.reference) fail(currencyLabel, 'Vergleichslinie ohne Wechselkurse')
    if (await legendShown()) fail(currencyLabel, 'Legende ohne Vergleichslinie')
    if (!lines.backtest) fail(currencyLabel, 'Depotlinie fehlt')
    await page.unrouteAll({ behavior: 'wait' })
    if (passed(currencyLabel))
      console.log(`OK  ${currencyLabel}: Linie Faktor ${drawn.toFixed(4)}; ohne Kurse: ${missing}`)
  } catch (error) {
    fail(currencyLabel, `Ablauf abgebrochen: ${String(error.message).split('\n')[0]}`)
  }

  // 4 · Ticker eines Papiers außerhalb des Depots; bleibt nach dem Neuladen.
  const storeLabel = 'Festlegen'
  try {
    await openSettings()
    await submit('NOSI')
    await page.reload()
    await card.waitFor({ timeout: 20000 })
    const current = (await card.locator('.reference-index__current').innerText()).trim()
    if (current !== `${indexName} (NOSI.DE, EUR)`) fail(storeLabel, `nach Neuladen „${current}“`)
    if (passed(storeLabel)) console.log(`OK  ${storeLabel}: ${current}, auch nach Neuladen`)
  } catch (error) {
    fail(storeLabel, `Ablauf abgebrochen: ${String(error.message).split('\n')[0]}`)
  }

  // 5 · Vergleichslinie: benannt, normiert, mit dem Zeitraum wechselnd.
  const lineLabel = 'Vergleichslinie'
  try {
    await openChart()
    const starts = []
    const axes = {}
    for (const period of ['1M', '3M', 'Max']) {
      await choosePeriod(period)
      await page.mouse.move(0, viewport.height - 1)
      axes[period] = await readCanvasTexts(page, canvas)
      if (!axes[period].includes(`${indexName} (normiert)`))
        fail(lineLabel, `${period}: Legende nennt den Index nicht`)
      const repeated = axes[period].filter((text, index, all) => all.indexOf(text) !== index)
      if (repeated.length) fail(lineLabel, `${period}: mehrfach gemalt: ${repeated.join(', ')}`)
      const { backtest, reference } = await linesById()
      if (!backtest || !reference) {
        fail(lineLabel, `${period}: Linie fehlt`)
        continue
      }
      const [depot, index] = [backtest.points[0], reference.points[0]]
      if (depot.x !== index.x || Math.abs(depot.y - index.y) > 0.01)
        fail(
          lineLabel,
          `${period}: Index beginnt bei ${index.x}/${index.y} statt ${depot.x}/${depot.y}`,
        )
      starts.push(`${period} ${new Date(index.x).toISOString().slice(0, 10)}`)
    }
    if (axes['1M']?.join() === axes['3M']?.join())
      fail(lineLabel, '3M zeigt dieselben Achsen wie 1M')
    await canvas.hover()
    const hovered = await readCanvasTexts(page, canvas)
    for (const name of ['Depot (Rückblick)', `${indexName} (normiert)`]) {
      if (!hovered.some((text) => text.startsWith(`${name}: €`)))
        fail(lineLabel, `Tooltip ohne „${name}“`)
    }
    if (passed(lineLabel))
      console.log(`OK  ${lineLabel}: beginnt auf der Depotlinie (${starts.join(', ')})`)
    if (imageDir) await screenshotChart('reference-index.png')
  } catch (error) {
    fail(lineLabel, `Ablauf abgebrochen: ${String(error.message).split('\n')[0]}`)
  }

  // 6 · Entfernen: Diagramm wie ohne Referenzindex.
  const removeLabel = 'Entfernen'
  try {
    await openSettings()
    await card.getByRole('button', { name: 'Entfernen' }).click()
    await card.getByText('Kein Referenzindex festgelegt.').waitFor({ timeout: 20000 })
    await openChart()
    if (await legendShown()) fail(removeLabel, 'Legende noch da')
    if ((await linesById()).reference) fail(removeLabel, 'Vergleichslinie noch da')
    if (passed(removeLabel)) console.log(`OK  ${removeLabel}: Diagramm wie ohne Referenzindex`)
  } catch (error) {
    fail(removeLabel, `Ablauf abgebrochen: ${String(error.message).split('\n')[0]}`)
  }

  // 7 · „Echt“: ohne genug Tageswerte gesperrt, sonst nur die gemessene Linie.
  const measuredLabel = 'Echt'
  try {
    const measuredButton = page.locator('.value-chart__real button')
    if (!(await measuredButton.isDisabled()))
      fail(measuredLabel, 'mit einem Tageswert nicht gesperrt')
    // Auf dem Telefon öffnet ein Tipp auf den gesperrten Knopf die Erklärung.
    await page.setViewportSize({ width: 390, height: 844 })
    // Erst nach dem Umbau reagiert der Knopf auf Tippen statt auf Überfahren.
    await page.waitForTimeout(500)
    const box = await page.locator('.value-chart__lock').boundingBox()
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
    await page
      .getByText('Dafür braucht es mindestens zwei')
      .waitFor({ timeout: 5000 })
      .catch(() => fail(measuredLabel, 'Tipp auf den gesperrten Knopf erklärt nichts'))
    if (imageDir) await page.screenshot({ path: resolve(imageDir, 'value-history-locked.png') })
    await page.setViewportSize(viewport)
    // Der Teststack hat nur den Wert von heute; der Browser bekommt frühere dazu.
    await page.route('**/api/data/snapshots/*', async (route) => {
      if (route.request().method() !== 'GET') return route.continue()
      const response = await route.fetch()
      const resource = await response.json()
      const [latest] = resource.value.slice(-1)
      const earlier = Array.from({ length: 20 }, (_, index) => {
        const daysBack = 20 - index
        const date = new Date(Date.parse(latest.date) - daysBack * 86_400_000)
          .toISOString()
          .slice(0, 10)
        return { ...latest, date, total: latest.total * (1 - daysBack * 0.003) }
      })
      return route.fulfill({ response, json: { ...resource, value: [...earlier, latest] } })
    })
    await page.goto(`${origin}/#/`)
    await page.reload()
    await openChart()
    const both = Object.keys(await linesById())
      .sort()
      .join()
    if (both !== 'backtest,snapshots') fail(measuredLabel, `Linien vor der Wahl: ${both}`)
    // Zwei Linien mit verschiedenem Anfang haben keinen gemeinsamen Bezug.
    const drawsPercent = async () =>
      (await readCanvasTexts(page, canvas)).some((text) => text.includes('%'))
    if (await drawsPercent()) fail(measuredLabel, 'Prozentachse trotz verschiedener Anfangswerte')
    if (imageDir) await screenshotChart('value-history-both.png')
    await measuredButton.click()
    const measured = Object.keys(await linesById()).join()
    if (measured !== 'snapshots') fail(measuredLabel, `Linien nach der Wahl: ${measured}`)
    await page.mouse.move(0, viewport.height - 1)
    if (!(await drawsPercent())) fail(measuredLabel, 'Prozentachse fehlt bei einer einzigen Linie')
    if (imageDir) await screenshotChart('value-history-measured.png')
    if (passed(measuredLabel))
      console.log(
        `OK  ${measuredLabel}: mit einem Tageswert gesperrt, mit 21 nur die gemessene Linie`,
      )
  } catch (error) {
    fail(measuredLabel, `Ablauf abgebrochen: ${String(error.message).split('\n')[0]}`)
  }

  // 8 · Ein Index bleibt aus dem Bestand.
  const holdingLabel = 'Index kein Bestand'
  try {
    await page.unrouteAll({ behavior: 'wait' })
    const symbol = '^990100-USD-STRD'
    const name = 'MSCI World Index'
    await page.route('**/api/stockinfo/instruments', async (route) => {
      const response = await route.fetch()
      const papers = await response.json()
      const index = {
        ...papers[0],
        listing_id: 'index-listing',
        identity: { kind: 'index', index_symbol: symbol },
        symbol,
        name,
        type: 'index',
      }
      return route.fulfill({ response, json: [index, ...papers] })
    })
    await page.goto(`${origin}/#/assets`)
    await page.reload()
    const row = page.locator('.instruments .n-data-table-tr', { hasText: name })
    await row.waitFor({ timeout: 20000 })
    const listed = page.locator('.instruments .n-data-table-tbody .n-data-table-tr')
    if ((await listed.count()) < 2) fail(holdingLabel, 'übrige Papiere fehlen in der Liste')
    if (await row.locator('[role="switch"]').count())
      fail(holdingLabel, 'Schalter „In Auswahl“ am Index')
    if (imageDir) await page.screenshot({ path: resolve(imageDir, 'index-assets.png') })

    await page.goto(`${origin}/#/`)
    await page.getByRole('button', { name: 'Position hinzufügen' }).first().click()
    const dialog = page.locator('.addpos__card')
    await dialog.locator('.n-base-selection').first().click()
    const options = page.locator('.n-base-select-option')
    await options.first().waitFor({ timeout: 20000 })
    await page.keyboard.type('MSCI World')
    await page.waitForTimeout(300)
    if (await options.filter({ hasText: name }).count())
      fail(holdingLabel, 'Index steht beim Hinzufügen zur Auswahl')

    const file = JSON.parse(readFileSync(backupPath, 'utf8'))
    const paper = file.portfolio.positions.find((entry) => entry.group !== 'cash')
    file.portfolio.positions.push({
      ...paper,
      id: 'index',
      isin: null,
      symbol,
      displayName: name,
    })
    let restored = null
    await page.route('**/api/data/restore', (route) => {
      restored = route.request().postDataJSON()
      return route.abort()
    })
    await page.goto(`${origin}/#/settings?tab=backup`)
    await page.reload()
    await page.locator('.backup input[type="file"]').setInputFiles({
      name: 'index.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(file)),
    })
    await page.getByText(`Nicht übernommen: ${name}.`).waitFor({ timeout: 20000 })
    if (imageDir) await page.screenshot({ path: resolve(imageDir, 'index-backup.png') })
    await page.getByRole('button', { name: 'Jetzt ersetzen' }).click()
    await page.locator('.ux-confirm__confirm').click()
    await page.waitForTimeout(1500)
    const symbols = restored?.portfolio.positions.map((entry) => entry.symbol) ?? []
    if (symbols.length !== file.portfolio.positions.length - 1 || symbols.includes(symbol))
      fail(holdingLabel, `gesendete Positionen: ${symbols.join(', ') || 'keine'}`)
    await page.unrouteAll({ behavior: 'wait' })
    if (passed(holdingLabel))
      console.log(`OK  ${holdingLabel}: Assets, Auswahl und Backup ohne Index im Bestand`)
  } catch (error) {
    fail(holdingLabel, `Ablauf abgebrochen: ${String(error.message).split('\n')[0]}`)
  }

  // 9 · Rückblick eines gemischten Depots.
  const mixedLabel = 'Rückblick mit USD'
  try {
    await page.goto(`${origin}/#/settings?tab=backup`)
    await page.reload()
    await page.locator('.backup input[type="file"]').setInputFiles(fileURLToPath(backupPath))
    await page.getByRole('button', { name: 'Jetzt ersetzen' }).click()
    await page.locator('.ux-confirm__confirm').click()
    await page.waitForLoadState('networkidle')
    await reopenChart()
    await page.waitForFunction(() => !document.querySelector('.dashboard__history-note'))

    const { positions } = JSON.parse(readFileSync(backupPath, 'utf8')).portfolio
    const totals = new Map()
    for (const { isin, units } of positions.filter((entry) => entry.group !== 'cash')) {
      const prices = await readStockInfo(`/quote/${isin}/daily?period=max`)
      const quote = await readStockInfo(`/quote/${isin}`)
      const closes = quote.currency === 'USD' ? await convertedCloses(isin) : prices
      for (const { date, close } of closes)
        totals.set(date, (totals.get(date) ?? 0) + units * close)
    }
    const cash = positions.find((entry) => entry.group === 'cash').units
    const wanted = [...totals.entries()].sort(([a], [b]) => a.localeCompare(b))
    const drawn = (await linesById()).backtest?.points ?? []
    if (drawn.length !== wanted.length)
      fail(mixedLabel, `${drawn.length} statt ${wanted.length} Punkte`)
    for (const index of [0, Math.floor(wanted.length / 2), wanted.length - 1]) {
      const expected = wanted[index][1] + cash
      if (Math.abs((drawn[index]?.y ?? 0) - expected) > 0.01)
        fail(mixedLabel, `${wanted[index][0]}: ${drawn[index]?.y} statt ${expected}`)
    }
    if (imageDir) await screenshotChart('value-history-mixed.png')

    await withholdRates(null)
    await page.goto(`${origin}/#/`)
    await page.reload()
    const reason = page.locator('.dashboard__history-note')
    await reason.waitFor({ timeout: 30000 })
    const text = (await reason.innerText()).trim()
    if (!text.includes('USD/EUR')) fail(mixedLabel, `Grund ohne Währungspaar: „${text}“`)
    if (imageDir) await page.screenshot({ path: resolve(imageDir, 'value-history-no-rates.png') })
    await page.unrouteAll({ behavior: 'wait' })
    if (passed(mixedLabel))
      console.log(`OK  ${mixedLabel}: ${drawn.length} Tage umgerechnet; ohne Kurse: ${text}`)
  } catch (error) {
    fail(mixedLabel, `Ablauf abgebrochen: ${String(error.message).split('\n')[0]}`)
  }
} catch (error) {
  fail('Ablauf', String(error.message).split('\n')[0])
} finally {
  await browser.close()
}

// 10 · Nur Anfragen an StockPortfolio.
const requestLabel = 'Anfragen des Browsers'
for (const entry of foreignRequests) fail(requestLabel, `nicht an StockPortfolio: ${entry}`)
if (passed(requestLabel)) console.log(`OK  ${requestLabel}: nur ${origin}`)

if (failures.length > 0) {
  for (const failure of failures) console.error(`FEHLER  ${failure}`)
  process.exit(1)
}
console.log('Referenzindex wie erwartet.')
