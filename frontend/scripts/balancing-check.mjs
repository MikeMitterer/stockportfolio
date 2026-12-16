// Prüft Ausgleichspositionen (T-163) sichtbar im Browser.
//
// Cash und Geldmarkt dienen zum Rebalancen und dürfen vom Ziel abweichen.
// Sie zeigen statt ↓/↑/→ ein neutrales ↔, ihr Delta ist neutral gefärbt.
// Ziel und Rechnung bleiben; der Schalter steht im Bearbeiten-Dialog.
//
// Ablauf auf dem Teststack mit --demo-details:
//   1. Das Backup-Testdepot einspielen (frontend/tests/fixtures/browser/
//      demo-details.backup.json); der Lauf lässt sich beliebig wiederholen.
//   2. Ohne Zutun: „Verrechnungskonto“ (Cash) zeigt ↔ mit neutralem Delta, auch der
//      Gruppenkopf Cash und die Depotgruppe Cash. IS3M.DE (Anleihen) zeigt ↓.
//   3. Ziel von Cash auf 10 % (deutlich außerhalb des Bandes): weiter ↔.
//   4. Schalter bei Cash aus: ↓ mit roter Füllung, Gruppenkopf ↓. Wieder an: ↔.
//   5. Schalter bei IS3M.DE an: ↔, Gruppenkopf Anleihen ↔. Die Bewertung im
//      aufgeklappten Detail zeigt das Delta ohne Farbe, der Rebalancing-Plan
//      ↔ und die Bandkurse ohne rote Grenze (R1-F1, R1-F2). Wieder aus: ↓.
//   6. Die Legende am Status-Fragezeichen erklärt ↔.
//   7. Rebalancing-Plan und Positionskarte (390 px) zeigen bei Cash ↔.
// Bei jeder Abweichung endet das Skript mit Exit-Code 1.
//
// Voraussetzung:
//   scripts/test-stack.py --stack --run --demo-accounts --demo-details --stockinfo-root ../StockInfo
//   npm --prefix frontend run check:balancing -- <data_dir>/demo-accounts.json [Bildordner]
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
const scriptDir = dirname(fileURLToPath(import.meta.url))
const backupPath = resolve(scriptDir, '../tests/fixtures/browser/demo-details.backup.json')
const credentialsPath = process.argv[2]
const imageDir = process.argv[3] ? resolve(process.argv[3]) : undefined
if (!credentialsPath) {
  console.error(
    'Aufruf: npm --prefix frontend run check:balancing -- <data_dir>/demo-accounts.json [Bildordner]',
  )
  process.exit(2)
}
const credentials = JSON.parse(readFileSync(credentialsPath, 'utf8'))

/** Positionen des Backup-Testdepots, die der Lauf anfasst. */
const cash = { name: 'Verrechnungskonto', group: 'Cash' }
const bond = { name: 'IS3M.DE', group: 'Anleihen' }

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

  /** Tabellenzeile einer Position. */
  function rowOf(entry) {
    return page.locator('.n-data-table-tr', { hasText: entry.name }).first()
  }

  /** Symbol und Delta-Füllung einer Zeile, dazu Symbol und Delta des Gruppenkopfs. */
  async function readState(entry) {
    const row = rowOf(entry)
    await row.locator('.badge__arrow').waitFor({ timeout: 20000 })
    const header = page.locator('.groupheader', { hasText: entry.group }).first()
    const groupBar = page.locator('.groupbar', { hasText: entry.group }).first()
    return {
      arrow: (await row.locator('.badge__arrow').innerText()).trim(),
      fill: await row.locator('.delta__fill').getAttribute('class'),
      header: (await header.locator('.badge__arrow').innerText()).trim(),
      headerDelta: await header.locator('.groupheader__delta').getAttribute('class'),
      groupBar: (await groupBar.locator('.badge__arrow').innerText()).trim(),
    }
  }

  /** Erwartet ↔ mit neutralem Delta (an) oder das Bandsymbol mit roter Füllung (aus). */
  function expectState(label, state, balancing, arrow) {
    if (balancing) {
      if (state.arrow !== '↔') fail(label, `Zeile zeigt „${state.arrow}“ statt ↔`)
      if (!state.fill?.includes('delta__fill--balance')) {
        fail(label, `Delta nicht neutral (${state.fill})`)
      }
      if (state.header !== '↔') fail(label, `Gruppenkopf zeigt „${state.header}“ statt ↔`)
      if (!state.headerDelta?.includes('--neutral')) {
        fail(label, `Betrag im Gruppenkopf nicht neutral (${state.headerDelta})`)
      }
      if (state.groupBar !== '↔') fail(label, `Depotgruppe zeigt „${state.groupBar}“ statt ↔`)
    } else {
      if (state.arrow !== arrow) fail(label, `Zeile zeigt „${state.arrow}“ statt ${arrow}`)
      if (!state.fill?.includes('delta__fill--out')) fail(label, `Delta nicht rot (${state.fill})`)
      if (state.header !== arrow) fail(label, `Gruppenkopf zeigt „${state.header}“ statt ${arrow}`)
    }
  }

  /** Setzt das Ziel einer Position direkt in der Tabelle. */
  async function setTarget(entry, target) {
    const cell = rowOf(entry).locator('td[data-col-key="targetPercent"] .inline-number')
    await cell.locator('.inline-number__display').click()
    const field = cell.locator('.inline-number__field')
    await field.fill(String(target))
    await field.press('Enter')
    await page.waitForLoadState('networkidle')
  }

  /** Schaltet die Ausgleichsposition im Bearbeiten-Dialog. */
  async function setBalancing(label, entry, on) {
    await rowOf(entry).locator('.n-data-table-expand-trigger').click()
    await page.getByRole('button', { name: 'Position bearbeiten' }).first().click()
    const toggle = page
      .locator('.n-modal label.drill__enabled', { hasText: 'Ausgleichsposition' })
      .locator('.n-switch')
    await toggle.waitFor({ timeout: 10000 })
    const checked = (await toggle.getAttribute('aria-checked')) === 'true'
    if (checked === on) fail(label, `Schalter stand schon auf ${on ? 'an' : 'aus'}`)
    else await toggle.click()
    await page.locator('.n-modal').getByRole('button', { name: 'Speichern' }).click()
    await page.locator('.n-modal').waitFor({ state: 'detached', timeout: 10000 })
    await page.waitForLoadState('networkidle')
    await rowOf(entry).locator('.n-data-table-expand-trigger').click()
  }

  // Anmelden; ein erzwungener Kennwortwechsel des Demo-Admins wird erledigt.
  await page.goto(`${origin}/`)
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

  // 1 · Backup-Testdepot einspielen; danach ist der Ausgangszustand bekannt.
  await page.goto(`${origin}/#/settings?tab=backup`)
  await page.locator('.backup input[type="file"]').setInputFiles(backupPath)
  await page.getByRole('button', { name: 'Jetzt ersetzen' }).click()
  await Promise.all([
    page.waitForEvent('framenavigated', { timeout: 30000 }),
    page.locator('.n-popconfirm__action button').last().click(),
  ])
  await page.waitForLoadState('networkidle')
  await page.goto(`${origin}/#/`)
  await page.waitForLoadState('networkidle')

  // 2 · Ohne Zutun: Cash ist Ausgleichsposition, die Anleihe nicht.
  const startLabel = 'Ausgangszustand'
  expectState(startLabel, await readState(cash), true)
  expectState(startLabel, await readState(bond), false, '↓')
  report(startLabel)

  // 3 · Weit außerhalb des Bandes bleibt Cash bei ↔.
  const farLabel = 'Cash mit Ziel 10 %'
  await setTarget(cash, 10)
  expectState(farLabel, await readState(cash), true)
  if (imageDir) await page.screenshot({ path: resolve(imageDir, 'balancing-dashboard.png') })
  report(farLabel)

  // 4 · Schalter bei Cash aus und wieder an.
  const cashOffLabel = 'Cash ausgeschaltet'
  await setBalancing(cashOffLabel, cash, false)
  expectState(cashOffLabel, await readState(cash), false, '↓')
  report(cashOffLabel)
  const cashOnLabel = 'Cash wieder eingeschaltet'
  await setBalancing(cashOnLabel, cash, true)
  expectState(cashOnLabel, await readState(cash), true)
  report(cashOnLabel)

  // 5 · Schalter bei der Anleihe an und wieder aus.
  const bondOnLabel = 'IS3M.DE eingeschaltet'
  await setBalancing(bondOnLabel, bond, true)
  expectState(bondOnLabel, await readState(bond), true)
  report(bondOnLabel)

  // Bewertung im Detail: Delta weder grün noch rot (R1-F1).
  const detailsLabel = 'IS3M.DE Bewertung'
  await rowOf(bond).locator('.n-data-table-expand-trigger').click()
  const details = page.locator('.position-details').first()
  await details.getByRole('button', { name: 'Bewertung' }).click()
  const deltaValue = details
    .locator('.position-details__facts--valuation > div', { hasText: 'Delta' })
    .locator('dd')
  const deltaClass = (await deltaValue.getAttribute('class')) ?? ''
  if (/position-details__(ok|out)/.test(deltaClass)) {
    fail(detailsLabel, `Delta gefärbt (${deltaClass})`)
  }
  await rowOf(bond).locator('.n-data-table-expand-trigger').click()
  report(detailsLabel)

  // Plan: ↔ und Bandkurse ohne rote Grenze (R1-F2).
  const bondPlanLabel = 'IS3M.DE im Plan'
  await page.goto(`${origin}/#/rebalancing`)
  // Nur ein Hash-Wechsel: Die Übersicht steht noch kurz da, deshalb auf den Plan warten.
  await page.locator('.reb__band-prices').first().waitFor({ timeout: 20000 })
  const bondPlanRow = page
    .locator('tr', { hasText: bond.name })
    .filter({ has: page.locator('.reb__td') })
    .first()
  await bondPlanRow.locator('.badge__arrow').waitFor({ timeout: 20000 })
  const bondPlanArrow = (await bondPlanRow.locator('.badge__arrow').innerText()).trim()
  if (bondPlanArrow !== '↔') fail(bondPlanLabel, `zeigt „${bondPlanArrow}“ statt ↔`)
  if (await bondPlanRow.locator('.reb__band-price--out').count()) {
    fail(bondPlanLabel, 'Bandkurs rot hervorgehoben')
  }
  if ((await bondPlanRow.locator('.reb__band-price').count()) !== 2) {
    fail(bondPlanLabel, 'Bandkurse fehlen')
  }
  report(bondPlanLabel)
  await page.goto(`${origin}/#/`)
  const bondOffLabel = 'IS3M.DE wieder ausgeschaltet'
  await setBalancing(bondOffLabel, bond, false)
  expectState(bondOffLabel, await readState(bond), false, '↓')
  report(bondOffLabel)

  // 6 · Legende am Status-Fragezeichen.
  const legendLabel = 'Legende'
  const legend = await page
    .locator('th', { hasText: 'Status' })
    .locator('.ux-hint__trigger')
    .first()
    .getAttribute('aria-label')
  if (!legend?.includes('↔ Ausgleichsposition')) fail(legendLabel, `ohne ↔: ${legend}`)
  report(legendLabel)

  // 7 · Rebalancing-Plan und Positionskarte.
  const planLabel = 'Rebalancing-Plan'
  await page.goto(`${origin}/#/rebalancing`)
  // Nur ein Hash-Wechsel: Die Übersicht steht noch kurz da, deshalb auf den Plan warten.
  await page.locator('.reb__band-prices').first().waitFor({ timeout: 20000 })
  const planRow = page
    .locator('tr', { hasText: cash.name })
    .filter({ has: page.locator('.reb__td') })
    .first()
  await planRow.locator('.badge__arrow').waitFor({ timeout: 20000 })
  const planArrow = (await planRow.locator('.badge__arrow').innerText()).trim()
  if (planArrow !== '↔') fail(planLabel, `Cash zeigt „${planArrow}“ statt ↔`)
  if (!(await planRow.locator('.delta__fill--balance').count())) {
    fail(planLabel, 'Delta von Cash nicht neutral')
  }
  if (imageDir) await page.screenshot({ path: resolve(imageDir, 'balancing-plan.png') })
  report(planLabel)

  const cardLabel = 'Positionskarte 390 px'
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(`${origin}/#/`)
  const card = page.locator('.poscard', { hasText: cash.name }).first()
  await card.locator('.badge__arrow').waitFor({ timeout: 20000 })
  const cardArrow = (await card.locator('.badge__arrow').innerText()).trim()
  if (cardArrow !== '↔') fail(cardLabel, `Cash zeigt „${cardArrow}“ statt ↔`)
  if (!(await card.locator('.delta__fill--balance').count())) {
    fail(cardLabel, 'Delta von Cash nicht neutral')
  }
  if (imageDir) await card.screenshot({ path: resolve(imageDir, 'balancing-card.png') })
  report(cardLabel)

  // Ziel von Cash wie im Backup.
  await page.setViewportSize(viewport)
  await page.goto(`${origin}/#/`)
  await setTarget(cash, 5)
} catch (error) {
  fail('Ablauf', String(error.message).split('\n')[0])
} finally {
  await browser.close()
}

if (failures.length > 0) {
  for (const failure of failures) console.error(`FEHLER  ${failure}`)
  process.exit(1)
}
console.log('Ausgleichspositionen wie erwartet.')
