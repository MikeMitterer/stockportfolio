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
//      breit, Wort und Symbol liegen im Rahmen, die Pillen im Gruppenkopf
//      stehen über denen der Zeilen, und die Tabelle scrollt nicht waagrecht.
//   5. Mobil (390 und 320 px): Karten zeigen die Wörter im Rahmen, die
//      Statusleiste bleibt einzeilig.
//   6. Dasselbe mit Wörtern an der erlaubten Länge: zehn chinesische Zeichen
//      und zehn W (R1-F1).
//   7. Nach dem Leeren der Felder steht wieder der Punkt.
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
/** Mobile Breiten: übliches Telefon und die schmalste unterstützte. */
const mobileWidths = [390, 320]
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

/** Feld je Richtung und die Symbole, die hinter seinem Wort stehen dürfen. */
const fields = [
  { field: 'Kaufen', example: 'Buy', arrows: ['↓'] },
  { field: 'Verkaufen', example: 'Sell', arrows: ['↑'] },
  { field: 'Halten', example: 'Hold', arrows: ['✓', '→'] },
]

/** Wörter je Durchgang, in der Reihenfolge der Felder. */
const exampleWords = ['Buy', 'Sell', 'Hold']
// Zehn Zeichen sind die erlaubte Länge; chinesische Zeichen und W sind die
// breitesten ihrer Schrift (R1-F1).
const widestWords = ['价格低于目标建议买入', 'WWWWWWWWWW', 'Hold']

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

  /** Eingabefeld einer Richtung im Reiter „Meldungen“. */
  function fieldInput(entry) {
    return page
      .locator('label.settings__field')
      .filter({ hasText: entry.field })
      .locator('input')
      .first()
  }

  /** Setzt die drei Felder; ohne Wörter bleiben sie leer, also mit Punkt. */
  async function setWords(words = ['', '', '']) {
    await page.goto(`${origin}/#/settings?tab=notifications`)
    for (const [index, entry] of fields.entries()) {
      const input = fieldInput(entry)
      await input.waitFor({ timeout: 10000 })
      await input.fill(words[index])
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
        // Wort und Symbol innerhalb des Rahmens (halbes Pixel Spielraum).
        outside: [...pill.children].some((child) => {
          const inner = child.getBoundingClientRect()
          const outer = pill.getBoundingClientRect()
          return inner.left < outer.left - 0.5 || inner.right > outer.right + 0.5
        }),
      })),
    )
  }

  /** Jeder Badge: Wort mit passendem Symbol, ohne Punkt, im Rahmen. */
  function checkWords(label, badges, words) {
    if (badges.length === 0) fail(label, 'keine Badges')
    for (const badge of badges) {
      const entry = fields[words.indexOf(badge.word)]
      if (!entry || !entry.arrows.includes(badge.arrow) || badge.dot) {
        fail(label, `Badge „${badge.text}“ passt nicht zu Wort und Symbol`)
      }
      if (badge.outside) fail(label, `Badge „${badge.text}“ ragt über den Rahmen`)
    }
  }

  /** Tabelle bei 1440 px: Wörter, gleiche Breite, kein Scrollen, übereinander. */
  async function checkTable(label, words, image) {
    await page.setViewportSize(viewport)
    await openDashboard()
    const rows = await readBadges('td .badge__pill')
    checkWords(label, rows, words)
    const widths = [...new Set(rows.map((badge) => badge.width))]
    if (widths.length !== 1) fail(label, `Pillen unterschiedlich breit: ${widths.join(', ')} px`)
    const overflow = await page
      .locator('.n-data-table-base-table-body')
      .first()
      .evaluate((element) => element.scrollWidth - element.clientWidth)
    if (overflow > 1) fail(label, `Tabelle scrollt waagrecht um ${overflow} px`)
    await checkAlignment(label)
    report(label)
    if (imageDir && image) {
      await page
        .locator('.n-data-table')
        .first()
        .screenshot({ path: resolve(imageDir, image) })
    }
  }

  /** Mobil: Karten mit Wörtern im Rahmen, Statusleiste einzeilig. */
  async function checkMobile(label, words, width, image) {
    await page.setViewportSize({ width, height: 844 })
    await page.goto(`${origin}/#/`)
    await page.locator('.poscard .badge__pill').first().waitFor({ timeout: 30000 })
    await page.waitForLoadState('networkidle')
    checkWords(label, await readBadges('.poscard .badge__pill'), words)
    const lines = await page.locator('.ux-statusbar__inner').evaluate((inner) => {
      const centers = new Set()
      for (const element of inner.querySelectorAll('*')) {
        const box = element.getBoundingClientRect()
        if (box.width > 0 && box.height > 0 && element.children.length === 0) {
          centers.add(Math.round(box.top + box.height / 2))
        }
      }
      // Mitten, die weniger als 8 px auseinanderliegen, gehören zu einer Zeile.
      return [...centers]
        .sort((a, b) => a - b)
        .filter((center, index, sorted) => index === 0 || center - sorted[index - 1] >= 8).length
    })
    if (lines !== 1) fail(label, `Statusleiste hat ${lines} Zeilen statt einer`)
    report(label)
    if (imageDir && image) await page.screenshot({ path: resolve(imageDir, image) })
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
  await setWords()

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
  for (const entry of fields) {
    const input = fieldInput(entry)
    await input.waitFor({ timeout: 10000 })
    const placeholder = await input.getAttribute('placeholder')
    if (placeholder !== `z. B. ${entry.example}`) {
      fail(
        settingsLabel,
        `Feld „${entry.field}“ zeigt „${placeholder}“ statt „z. B. ${entry.example}“`,
      )
    }
  }
  report(settingsLabel)
  await setWords(exampleWords)
  if (imageDir) {
    await page
      .locator('.n-tab-pane')
      .first()
      .screenshot({ path: resolve(imageDir, 'settings.png') })
  }

  // 4 und 5 · Buy, Sell, Hold in Tabelle und mobil.
  await checkTable('Tabelle mit Wörtern', exampleWords, 'table.png')
  for (const width of mobileWidths) {
    await checkMobile(`Mobil ${width} px`, exampleWords, width, `mobile-${width}.png`)
  }

  // 6 · Wörter an der erlaubten Länge.
  await page.setViewportSize(viewport)
  await setWords(widestWords)
  await checkTable('Tabelle mit breitesten Wörtern', widestWords, 'table-widest.png')
  for (const width of mobileWidths) {
    await checkMobile(
      `Mobil ${width} px mit breitesten Wörtern`,
      widestWords,
      width,
      `mobile-${width}-widest.png`,
    )
  }

  // 7 · Felder leeren: wieder der Punkt.
  await page.setViewportSize(viewport)
  await setWords()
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
