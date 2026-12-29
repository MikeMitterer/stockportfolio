// Prüft die lesbaren Demodaten des Teststacks sichtbar im Browser.
//
// Erwartet wird der Stack mit --demo-details:
//   1. Das Skript spielt frontend/tests/fixtures/browser/demo-details.backup.json
//      ein. Das ersetzt das Depot des synthetischen Admins im temporären
//      Teststack; dadurch lässt sich der Lauf beliebig oft wiederholen.
//   2. Die Assets-Übersicht zeigt genau die Instrumente aus
//      scripts/fixtures/demo-details.json, mit echten Namen, übersetzter
//      Gattung, ohne doppelte Symbole und mit TER auf zwei Nachkommastellen.
//   3. Jede Position zeigt ihre Zusatzinformationen: ETF mit justETF-Fondsgröße,
//      ETF mit manueller Fondsgröße in USD, ETC, Aktie und Fonds (Volatilität
//      laut StockInfo T-89, Fondsgröße in Mio. laut T-88). Das Kursdiagramm
//      von VGWL.DE nennt in jedem Zeitraum keine Achsenmarke doppelt und
//      zeigt am Zeiger Datum, Kurs und Veränderung (T-170).
//   4. „Aktualisieren“ ruft jede Position bei StockInfo neu ab; danach zeigt
//      jede Position dieselben Zusatzinformationen wie in Schritt 3 (T-84).
//   5. Der Reiter „Informationen“ einer offenen Position bleibt offen, wenn
//      der Live-Abgleich nach 30 Sekunden das Depot neu liefert (T-83). Dieser
//      Schritt wartet deshalb gut eine halbe Minute.
//   6. Der Balken „Ziel-Verteilung“ auf der Übersicht ist bei 100 % grün und
//      rot, sobald die Ziele darunter oder darüber liegen — in beiden Fällen
//      dieselbe Farbe (T-162). Dazu wird ein Ziel um einen Prozentpunkt
//      gesenkt, dann gehoben und am Ende zurückgesetzt.
//   7. Die Statusseite nennt die StockInfo-Adresse, die der Server nutzt
//      (Umgebungsvariable STOCKINFO_URL, Vorgabe: StockInfo des Teststacks), und meldet den
//      Dienst als erreichbar.
//   8. Der Browser fragt während des ganzen Laufs nur StockPortfolio an, nie
//      StockInfo direkt (T-82: Weiterleitung über den eigenen Server).
// Bei jeder Abweichung endet das Skript mit Exit-Code 1.
//
// Voraussetzung:
//   scripts/test-stack.py --stack --run --demo-accounts --demo-details --stockinfo-root ../StockInfo
//   npm --prefix frontend run check:demo-data -- <data_dir>/demo-accounts.json [Bildordner]
//
// Ohne Bildordner entstehen keine Bilder. Deutsche Oberfläche; der Browser
// läuft sichtbar auf dem Hauptmonitor, links bleiben 100 px frei.
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { testStackStockInfoUrl } from './teststack/address.mjs'
import { readCanvasTexts, recordCanvasTexts } from './teststack/chart.mjs'
import { prepareCheck } from './teststack/check.mjs'

const viewport = { width: 1440, height: 1000 }
const { origin, capture, check, fail, openWindow, report, restoreBackup, run, signIn } =
  prepareCheck({
    usage:
      'Aufruf: npm --prefix frontend run check:demo-data -- <data_dir>/demo-accounts.json [Bildordner]',
    viewport,
    watchRequests: true,
  })
const scriptDir = dirname(fileURLToPath(import.meta.url))
const fixtureDir = resolve(scriptDir, '../../scripts/fixtures')
const backupPath = resolve(scriptDir, '../tests/fixtures/browser/demo-details.backup.json')
const stockInfoUrl = process.env.STOCKINFO_URL ?? testStackStockInfoUrl
const demoDetails = JSON.parse(readFileSync(resolve(fixtureDir, 'demo-details.json'), 'utf8'))
const demoQuotes = JSON.parse(readFileSync(resolve(fixtureDir, 'demo-quotes.json'), 'utf8'))
const backup = JSON.parse(readFileSync(backupPath, 'utf8'))

/** Erwarteter Name je Symbol: Beispiel-Depot, darüber die Demo-Namen. */
const expectedNames = new Map([
  ...demoQuotes.map((quote) => [quote.symbol, quote.name]),
  ...Object.entries(demoDetails.names),
])
const expectedSymbols = Object.keys(demoDetails.instruments)
/** Deutsche Gattungsnamen wie in `dashboard.kind*`. */
const typeLabels = {
  stock: 'Aktie',
  etf: 'ETF',
  etc: 'ETC',
  fund: 'Fonds',
  bond: 'Anleihe',
  crypto: 'Krypto',
}

/** Deutsche Zahl wie „1.850.000,00“ als Zahl. */
function parseGerman(text) {
  return Number((text.match(/[\d.]+,\d+/)?.[0] ?? '').replaceAll('.', '').replace(',', '.'))
}

/** Meldet jede Abweichung der gezeigten Zusatzinformationen von den Demodaten. */
function compareDetails(label, fields, expected) {
  const expectedKeys = Object.keys(expected)
    .filter((name) => name !== 'type')
    .map((name) => (name === 'manual_fund_size' ? 'fund_size' : name))
    .sort()
  const shownKeys = Object.keys(fields).sort()
  if (shownKeys.join() !== expectedKeys.join()) {
    fail(label, `Felder ${shownKeys.join(', ')} statt ${expectedKeys.join(', ')}`)
  }
  for (const [name, value] of Object.entries(fields)) {
    if (value === '—' || value === '') fail(label, `${name} ohne Wert`)
  }
  if (expected.provider && fields.provider !== expected.provider) {
    fail(label, `Anbieter „${fields.provider}“ statt „${expected.provider}“`)
  }
  compareFundSize(label, fields.fund_size ?? '', expected)
  if (
    expected.volatility !== undefined &&
    Math.abs(parseGerman(fields.volatility ?? '') - expected.volatility) > 0.01
  ) {
    fail(label, `Volatilität „${fields.volatility}“ statt ${expected.volatility} %`)
  }
}

/** Wie StockInfo: „15.214,00 Mio. EUR“; eine manuelle Angabe steht in ihrer Währung. */
function compareFundSize(label, shown, { fund_size: automatic, manual_fund_size: manual }) {
  const fundSize = automatic ?? manual?.value
  if (fundSize === undefined) return
  const currency = manual?.currency ?? 'EUR'
  if (!shown.endsWith(` Mio. ${currency}`) || Math.abs(parseGerman(shown) - fundSize) > 0.01) {
    fail(label, `Fondsgröße „${shown}“ statt ${fundSize} Mio. ${currency}`)
  }
}

await run('Demodaten wie erwartet.', async () => {
  const { page } = await openWindow({ prepare: recordCanvasTexts })

  /** Öffnet das Dashboard und wartet auf die Positionstabelle mit Kursen. */
  async function openDashboard() {
    await page.goto(`${origin}/#/`)
    await page.locator('td .badge__pill').first().waitFor({ timeout: 30000 })
  }

  /**
   * Klappt eine Position auf und bedient ihr Kursdiagramm. Gelesen werden die
   * Texte, die chart.js zuletzt auf den Canvas geschrieben hat (`drawnTexts`).
   */
  async function checkPriceChart(label, symbol) {
    const row = page.locator('.n-data-table-tr').filter({ hasText: symbol }).first()
    await row.locator('td').first().click()
    const drill = page.locator('.drill').first()
    const canvas = drill.locator('.ux-line-chart canvas')
    const axes = {}
    for (const period of ['1M', '3M', '1J', 'Max']) {
      await drill.getByRole('button', { name: period, exact: true }).click()
      await page.waitForLoadState('networkidle')
      await canvas.waitFor({ timeout: 20000 })
      await page.mouse.move(0, viewport.height - 1)
      axes[period] = await readCanvasTexts(page, canvas)
      if (axes[period].length < 10) fail(label, `${period}: Achsen ohne Beschriftung`)
      const repeated = axes[period].filter((text, index, all) => all.indexOf(text) !== index)
      if (repeated.length) fail(label, `${period}: Achse nennt mehrfach ${repeated.join(', ')}`)
      const name = (await canvas.getAttribute('aria-label')) ?? ''
      if (!/^Kursverlauf [+−][\d.,]+ %$/.test(name)) fail(label, `${period}: Name „${name}“`)

      await canvas.hover()
      const hovered = await readCanvasTexts(page, canvas)
      for (const [what, pattern] of [
        ['Datum', /^\d{1,2}\.\d{1,2}\.\d{4}$/],
        ['Kurs', /^Kurs: €\s[\d.]+,\d{2}$/],
        ['Veränderung', /^Seit Beginn: [+−][\d.,]+ %$/],
      ]) {
        if (!hovered.some((text) => pattern.test(text))) {
          fail(label, `${period}: Tooltip ohne ${what}`)
        }
      }
      await capture(drill, `price-chart-${period}.png`)
    }
    // Die Demokurse reichen zwei Monate zurück; ab „3M“ ist es dieselbe Linie.
    if (axes['1M'].join() === axes['3M'].join()) fail(label, '3M zeigt dieselben Achsen wie 1M')
    await row.locator('td').first().click()
    return '1M, 3M, 1J und Max mit eindeutigen Achsen und Tooltip'
  }

  /** Klappt eine Position auf und öffnet ihren Reiter „Informationen“. */
  async function openInformation(symbol) {
    const row = page.locator('.n-data-table-tr').filter({ hasText: symbol }).first()
    await row.locator('td').first().click()
    const drill = page.locator('.drill').first()
    await drill.waitFor({ timeout: 20000 })
    // Erst nach dem Nachladen der Kurse steht der Reiter still.
    await page.waitForLoadState('networkidle')
    await drill
      .locator('.position-details__tab button')
      .filter({ hasText: 'Informationen' })
      .first()
      .click()
    return { row, drill }
  }

  /** Vergleicht den Reiter „Informationen“ einer Position mit `demo-details.json`. */
  async function checkPositionDetails(label, symbol, screenshotName) {
    const expected = demoDetails.instruments[symbol]
    if (!expected) return fail(label, 'nicht in demo-details.json')
    const { row, drill } = await openInformation(symbol)
    await drill.locator('.detail-fields [data-detail-field]').first().waitFor({ timeout: 20000 })
    const fields = await drill
      .locator('.detail-fields [data-detail-field]')
      .evaluateAll((items) =>
        Object.fromEntries(
          items.map((item) => [
            item.getAttribute('data-detail-field'),
            item.querySelector('.detail-fields__value')?.textContent?.trim() ?? '',
          ]),
        ),
      )
    compareDetails(label, fields, expected)
    if (screenshotName) {
      await page.mouse.move(0, viewport.height - 1)
      await drill.scrollIntoViewIfNeeded()
      await page.waitForTimeout(800)
      await capture(drill, screenshotName)
    }
    await row.locator('td').first().click()
    return Object.keys(fields).sort().join(', ')
  }

  await signIn(page)

  // 1 · Backup-Testdepot einspielen; danach ist der Ausgangszustand bekannt.
  await restoreBackup(page, backupPath)

  // 2 · Assets-Übersicht: genau die Demo-Instrumente, echte Namen, keine Dubletten.
  await page.goto(`${origin}/#/assets`)
  await page.locator('.instruments .cell-name').first().waitFor({ timeout: 20000 })
  await page.waitForLoadState('networkidle')
  const rows = await page.locator('.instruments tbody tr').evaluateAll((elements) =>
    elements.map((row) => ({
      symbol: row.querySelector('.cell-symbol')?.textContent?.trim() ?? '',
      name: row.querySelector('.cell-name')?.textContent?.trim() ?? '',
      type: row.querySelector('td:nth-child(3)')?.textContent?.trim() ?? '',
      ter: row.querySelector('td:nth-child(5)')?.textContent?.trim() ?? '',
    })),
  )
  const label = 'Assets-Übersicht'
  if (rows.length !== expectedSymbols.length) {
    fail(label, `${rows.length} Zeilen statt ${expectedSymbols.length}`)
  }
  for (const row of rows) {
    if (/\bT\d+\b/.test(row.name)) fail(label, `Testfallname „${row.name}“`)
  }
  const listed = rows.map((row) => row.symbol).filter((symbol) => symbol !== '—')
  const duplicates = [
    ...new Set(listed.filter((symbol, index) => listed.indexOf(symbol) !== index)),
  ]
  if (duplicates.length > 0) fail(label, `doppelte Symbole: ${duplicates.join(', ')}`)
  const rowsByName = new Map(rows.map((row) => [row.name, row]))
  for (const symbol of expectedSymbols) {
    const name = expectedNames.get(symbol)
    const row = rowsByName.get(name)
    if (!row) {
      fail(label, `„${name}“ (${symbol}) fehlt`)
      continue
    }
    const values = demoDetails.instruments[symbol]
    if (row.type !== typeLabels[values.type])
      fail(label, `${symbol}: Typ „${row.type}“ statt „${typeLabels[values.type]}“`)
    // TER mit zwei Nachkommastellen; ohne TER-Deklaration für die Gattung „—“.
    const ter =
      values.ter === undefined
        ? '—'
        : `${values.ter.toFixed(2).replace(/0$/, '').replace('.', ',')} %`
    if (row.ter !== ter) fail(label, `${symbol}: TER „${row.ter}“ statt „${ter}“`)
  }
  report(label, `${rows.length} lesbare Instrumente`)
  await capture(page, 'demo-assets.png', { fullPage: true })

  // 3 · Zusatzinformationen jeder Marktposition des Backup-Testdepots.
  await openDashboard()
  for (const position of backup.portfolio.positions.filter((entry) => entry.group !== 'cash')) {
    const screenshot = {
      'VGWL.DE': 'demo-details.png',
      VTI: 'demo-details-manual-usd.png',
      AAPL: 'demo-details-stock.png',
      '847652.F': 'demo-details-fund.png',
    }
    await check(
      `Details ${position.symbol}`,
      (label) => checkPositionDetails(label, position.symbol, screenshot[position.symbol]),
      openDashboard,
    )
  }

  const chartSymbol = 'VGWL.DE'
  await check(
    `Kursdiagramm ${chartSymbol}`,
    (label) => checkPriceChart(label, chartSymbol),
    openDashboard,
  )

  // 4 · „Aktualisieren“ holt echte Kurse; die Demo-Detailwerte bleiben (T-84).
  await check('Aktualisieren', async (label) => {
    const refreshed = page.waitForResponse(
      (response) =>
        response.url().endsWith('/api/data/quote-refresh/current') &&
        response.request().method() === 'PUT',
      { timeout: 30000 },
    )
    await page.getByRole('button', { name: 'Aktualisieren' }).first().click()
    const answer = await refreshed
    if (!answer.ok()) fail(label, `Kursabruf meldet ${answer.status()}`)
    await page.waitForLoadState('networkidle')
    return `Kurse neu abgerufen`
  })
  for (const position of backup.portfolio.positions.filter((entry) => entry.group !== 'cash')) {
    await check(
      `Nach Aktualisieren ${position.symbol}`,
      (label) => checkPositionDetails(label, position.symbol),
      openDashboard,
    )
  }

  // 5 · Der gewählte Reiter übersteht den Live-Abgleich.
  await check('Reiter nach Aktualisierung', async (label) => {
    const symbol = backup.portfolio.positions.find((entry) => entry.group !== 'cash').symbol
    const { drill } = await openInformation(symbol)
    const assetSection = drill.locator('[data-position-section="asset"]')
    await assetSection.waitFor({ timeout: 20000 })
    // Der Live-Abgleich lädt spätestens nach 30 Sekunden neu.
    await page.waitForTimeout(35000)
    if (!(await assetSection.isVisible()))
      fail(label, 'nach dem Live-Abgleich nicht mehr „Informationen“')
    return `„Informationen“ bleibt offen (${symbol})`
  })

  // 6 · Ziel-Verteilung: grün bei 100 %, rot darunter wie darüber (T-162).
  await check('Ziel-Verteilung', async (label) => {
    await page.goto(`${origin}/#/`)
    const targetCell = page.locator('td[data-col-key="targetPercent"] .inline-number').first()
    await targetCell.waitFor({ timeout: 20000 })
    const original = parseGerman(await targetCell.innerText())
    /** Setzt das erste Ziel und liefert Summe, Balkenfarbe und Überhang. */
    async function allocationAt(target) {
      await targetCell.locator('.inline-number__display').click()
      const field = targetCell.locator('.inline-number__field')
      await field.fill(String(target))
      await field.press('Enter')
      await page.waitForLoadState('networkidle')
      await page.waitForFunction(
        (expected) => {
          const shown = document.querySelector('.allocation__value')?.textContent ?? ''
          return shown.includes(expected)
        },
        `${String(100 + target - original).replace('.', ',')}`,
        { timeout: 10000 },
      )
      return page.locator('.allocation').evaluate((element) => ({
        sum: element.querySelector('.allocation__value')?.textContent?.trim(),
        fill: window.getComputedStyle(element.querySelector('.allocation__fill')).backgroundColor,
        overflow: Boolean(element.querySelector('.allocation__overflow')),
      }))
    }
    const complete = await allocationAt(original)
    const under = await allocationAt(original - 1)
    await capture(page.locator('.allocation'), 'allocation-under.png')
    const over = await allocationAt(original + 1)
    await allocationAt(original)
    if (under.fill !== over.fill) {
      fail(label, `unter 100 % ${under.fill}, über 100 % ${over.fill} — nicht dieselbe Farbe`)
    }
    if (under.fill === complete.fill) fail(label, `unter 100 % wie bei 100 % (${complete.fill})`)
    if (under.overflow || !over.overflow) fail(label, 'Überhang nur über 100 % erwartet')
    return `${complete.sum} ${complete.fill}, ${under.sum} und ${over.sum} ${under.fill}`
  })

  // 7 · Statusseite: Adresse des Servers, Dienst erreichbar.
  await check('Statusseite', async (label) => {
    await page.goto(`${origin}/#/status`)
    const address = page.locator('.status-page__address:not(.status-page__dashboard)')
    await address.waitFor({ timeout: 20000 })
    await page
      .locator('.status-page__state-label', { hasText: 'erreichbar' })
      .first()
      .waitFor({ timeout: 20000 })
    const shown = (await address.innerText()).trim()
    if (shown !== stockInfoUrl) fail(label, `Adresse „${shown}“ statt „${stockInfoUrl}“`)
    const state = (await page.locator('.status-page__state-label').first().innerText()).trim()
    if (state !== 'erreichbar') fail(label, `Zustand „${state}“ statt „erreichbar“`)
    await capture(page, 'status.png')
    return `${shown}, erreichbar`
  })
})
