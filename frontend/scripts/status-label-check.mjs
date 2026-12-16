// Prüft eigene Wörter im Statusbadge (T-161) und die einzeilige Statusleiste
// in der Mobilansicht sichtbar im Browser.
//
//   1. Das Skript spielt frontend/tests/fixtures/browser/demo-details.backup.json
//      ein und leert die Wörter; danach ist der Ausgangszustand bekannt.
//   2. Ohne Wörter zeigt jeder Badge den Punkt und kein Wort.
//   3. Im Reiter „Meldungen“ stehen drei Felder mit den Beispielen „z. B. Buy“,
//      „z. B. Sell“ und „z. B. Hold“, auch in der deutschen Oberfläche. Das
//      Skript trägt die drei Wörter ein.
//   4. Tabelle (1440 px): Jeder Badge zeigt Wort und passendes Symbol
//      (Buy ↓, Sell ↑, Hold ✓ oder →), keinen Punkt. Alle Pillen sind gleich
//      breit und schneiden nichts ab, die Symbole im Gruppenkopf stehen über
//      denen der Zeilen, und die Tabelle scrollt nicht waagrecht.
//   5. Mobil (390 px): Karten zeigen die Wörter, die Statusleiste bleibt
//      einzeilig.
//   6. Nach dem Leeren der Felder steht wieder der Punkt.
// Bei jeder Abweichung endet das Skript mit Exit-Code 1.
//
// Voraussetzung:
//   scripts/test-stack.py --stack --run --demo-accounts --demo-details --stockinfo-root ../StockInfo
//   npm --prefix frontend run check:status-labels -- <data_dir>/demo-accounts.json [Bildordner]
//
// Ohne Bildordner entstehen keine Bilder. Deutsche Oberfläche; der Browser
// läuft sichtbar auf dem Hauptmonitor, links bleiben 100 px frei.
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { testStackOrigin } from './teststack/address.mjs'

const origin = testStackOrigin
const chromePath =
  process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const viewport = { width: 1440, height: 1000 }
const mobileViewport = { width: 390, height: 844 }
const scriptDir = dirname(fileURLToPath(import.meta.url))
const backupPath = resolve(scriptDir, '../tests/fixtures/browser/demo-details.backup.json')
const credentialsPath = process.argv[2]
const imageDir = process.argv[3] ? resolve(process.argv[3]) : undefined
if (!credentialsPath) {
  console.error(
    'Aufruf: npm --prefix frontend run check:status-labels -- <data_dir>/demo-accounts.json [Bildordner]',
  )
  process.exit(2)
}
const credentials = JSON.parse(readFileSync(credentialsPath, 'utf8'))

/** Wort je Feld und die Symbole, die dahinter stehen dürfen. */
const words = [
  { field: 'Kaufen', word: 'Buy', arrows: ['↓'] },
  { field: 'Verkaufen', word: 'Sell', arrows: ['↑'] },
  { field: 'Halten', word: 'Hold', arrows: ['✓', '→'] },
]

const failures = []
function fail(label, message) {
  failures.push(`${label}: ${message}`)
}
function report(label) {
  if (!failures.some((failure) => failure.startsWith(`${label}:`))) console.log(`OK  ${label}`)
}

const browser = await chromium.launch({
  executablePath: chromePath,
  headless: false,
  args: ['--no-first-run'],
})
try {
  const context = await browser.newContext({ viewport, locale: 'de-AT' })
  await context.addInitScript(() => localStorage.setItem('stockportfolio.locale', 'de'))
  const page = await context.newPage()
  const session = await context.newCDPSession(page)
  const { windowId } = await session.send('Browser.getWindowForTarget')
  await session.send('Browser.setWindowBounds', { windowId, bounds: { left: 100, top: 0 } })

  /** Öffnet die Übersicht und wartet auf die Badges der Tabelle. */
  async function openDashboard() {
    await page.goto(`${origin}/#/`)
    await page.locator('td .badge__pill').first().waitFor({ timeout: 30000 })
    await page.waitForLoadState('networkidle')
  }

  /** Setzt die drei Felder im Reiter „Meldungen“; leer heißt: Punkt behalten. */
  async function setWords(filled) {
    await page.goto(`${origin}/#/settings?tab=notifications`)
    for (const entry of words) {
      const input = page
        .locator('label.settings__field')
        .filter({ hasText: entry.field })
        .locator('input')
        .first()
      await input.waitFor({ timeout: 10000 })
      await input.fill(filled ? entry.word : '')
    }
    // Gespeichert wird bei jeder Eingabe; auf die letzte Antwort warten.
    await page.waitForLoadState('networkidle')
  }

  /** Text, Punkt und Breite aller Badges in der Tabelle. */
  async function readBadges(selector) {
    return page.locator(selector).evaluateAll((pills) =>
      pills.map((pill) => ({
        text: pill.textContent?.trim() ?? '',
        word: pill.querySelector('.badge__text')?.textContent?.trim() ?? '',
        arrow: pill.querySelector('.badge__arrow')?.textContent?.trim() ?? '',
        dot: Boolean(pill.querySelector('.badge__dot')),
        width: Math.round(pill.getBoundingClientRect().width),
        clipped: pill.scrollWidth > pill.clientWidth + 1,
      })),
    )
  }

  /**
   * Gruppenkopf und Zeilen: Pillen übereinander (Abweichung höchstens 2 px).
   * Gemessen wird die Mitte der Pille; das Symbol wandert mit der Wortlänge.
   */
  async function checkAlignment(label) {
    const pillCenters = async (selector) =>
      page.locator(selector).evaluateAll((pills) =>
        pills.map((pill) => {
          const box = pill.getBoundingClientRect()
          return Math.round(box.left + box.width / 2)
        }),
      )
    const head = await pillCenters('.groupheader .badge__pill')
    const rows = await pillCenters('td .badge__pill')
    const all = [...new Set([...head, ...rows])]
    if (head.length === 0) fail(label, 'kein Gruppenkopf mit Badge')
    if (Math.max(...all) - Math.min(...all) > 2) {
      fail(label, `Pillen nicht übereinander: Köpfe ${head}, Zeilen ${rows}`)
    }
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

  // 1 · Backup-Testdepot einspielen und Wörter leeren.
  await page.goto(`${origin}/#/settings?tab=backup`)
  await page.locator('.backup input[type="file"]').setInputFiles(backupPath)
  await page.getByRole('button', { name: 'Jetzt ersetzen' }).click()
  await Promise.all([
    page.waitForEvent('framenavigated', { timeout: 30000 }),
    page.locator('.n-popconfirm__action button').last().click(),
  ])
  await page.waitForLoadState('networkidle')
  await setWords(false)

  // 2 · Ohne Wörter: Punkt wie bisher.
  await openDashboard()
  const plainLabel = 'Ohne Wörter'
  const plain = await readBadges('td .badge__pill')
  if (plain.length === 0) fail(plainLabel, 'keine Badges in der Tabelle')
  if (plain.some((badge) => !badge.dot || badge.word)) {
    fail(plainLabel, `Badge ohne Punkt oder mit Wort: ${JSON.stringify(plain)}`)
  }
  await checkAlignment(plainLabel)
  report(plainLabel)

  // 3 · Einstellungen: Beispiele in der deutschen Oberfläche englisch.
  await page.goto(`${origin}/#/settings?tab=notifications`)
  const settingsLabel = 'Reiter „Meldungen“'
  for (const entry of words) {
    const input = page
      .locator('label.settings__field')
      .filter({ hasText: entry.field })
      .locator('input')
      .first()
    await input.waitFor({ timeout: 10000 })
    const placeholder = await input.getAttribute('placeholder')
    if (placeholder !== `z. B. ${entry.word}`) {
      fail(
        settingsLabel,
        `Feld „${entry.field}“ zeigt „${placeholder}“ statt „z. B. ${entry.word}“`,
      )
    }
  }
  report(settingsLabel)
  await setWords(true)
  if (imageDir) {
    await page
      .locator('.n-tab-pane')
      .first()
      .screenshot({ path: resolve(imageDir, 'settings.png') })
  }

  // 4 · Tabelle mit Wörtern.
  await openDashboard()
  const tableLabel = 'Tabelle mit Wörtern'
  const rows = await readBadges('td .badge__pill')
  for (const badge of rows) {
    const entry = words.find((candidate) => candidate.word === badge.word)
    if (!entry || !entry.arrows.includes(badge.arrow) || badge.dot) {
      fail(tableLabel, `Badge „${badge.text}“ passt nicht zu Wort und Symbol`)
    }
    if (badge.clipped) fail(tableLabel, `Badge „${badge.text}“ ist abgeschnitten`)
  }
  const widths = [...new Set(rows.map((badge) => badge.width))]
  if (widths.length !== 1) fail(tableLabel, `Pillen unterschiedlich breit: ${widths.join(', ')} px`)
  const overflow = await page
    .locator('.n-data-table-base-table-body')
    .first()
    .evaluate((element) => element.scrollWidth - element.clientWidth)
  if (overflow > 1) fail(tableLabel, `Tabelle scrollt waagrecht um ${overflow} px`)
  await checkAlignment(tableLabel)
  report(tableLabel)
  if (imageDir) {
    await page
      .locator('.n-data-table')
      .first()
      .screenshot({ path: resolve(imageDir, 'table.png') })
  }

  // 5 · Mobil: Karten mit Wörtern, Statusleiste einzeilig.
  await page.setViewportSize(mobileViewport)
  await page.goto(`${origin}/#/`)
  await page.locator('.poscard .badge__pill').first().waitFor({ timeout: 30000 })
  await page.waitForLoadState('networkidle')
  const mobileLabel = 'Mobil'
  const cards = await readBadges('.poscard .badge__pill')
  if (cards.some((badge) => !badge.word || badge.dot || badge.clipped)) {
    fail(mobileLabel, `Karten-Badges ohne Wort: ${JSON.stringify(cards)}`)
  }
  const lines = await page.locator('.ux-statusbar__inner').evaluate((inner) => {
    const tops = new Set()
    for (const element of inner.querySelectorAll('*')) {
      const box = element.getBoundingClientRect()
      if (box.width > 0 && box.height > 0 && element.children.length === 0) {
        tops.add(Math.round(box.top + box.height / 2))
      }
    }
    // Mitten, die weniger als 8 px auseinanderliegen, gehören zu einer Zeile.
    return [...tops]
      .sort((a, b) => a - b)
      .filter((top, index, sorted) => index === 0 || top - sorted[index - 1] >= 8).length
  })
  if (lines !== 1) fail(mobileLabel, `Statusleiste hat ${lines} Zeilen statt einer`)
  report(mobileLabel)
  if (imageDir) {
    await page.screenshot({ path: resolve(imageDir, 'mobile.png') })
  }

  // 6 · Felder leeren: wieder der Punkt.
  await page.setViewportSize(viewport)
  await setWords(false)
  await openDashboard()
  const resetLabel = 'Nach dem Leeren'
  const reset = await readBadges('td .badge__pill')
  if (reset.some((badge) => !badge.dot || badge.word)) {
    fail(resetLabel, 'Badge ohne Punkt oder mit Wort')
  }
  report(resetLabel)
} catch (error) {
  fail('Ablauf', String(error.message).split('\n')[0])
} finally {
  await browser.close()
}

if (failures.length > 0) {
  for (const failure of failures) console.error(`FEHLER  ${failure}`)
  process.exit(1)
}
console.log('Statusbadge und Statusleiste wie erwartet.')
