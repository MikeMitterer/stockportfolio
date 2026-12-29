// Prüft den Schalter „Rebalancing“ je Position (T-163, T-164) sichtbar im Browser.
//
// Cash und Geldmarkt dienen zum Rebalancen und dürfen vom Ziel abweichen:
// Bei ihnen ist das Rebalancing ohne Zutun aus. Aus heißt: statt ↓/↑/→ ein
// neutrales ↔, das Delta neutral gefärbt; Ziel und Rechnung bleiben. Der
// Schalter im Bearbeiten-Dialog zeigt denselben Wert, nach dem die Zeile
// angezeigt wird.
//
// Ablauf auf dem Teststack mit --demo-details:
//   1. Das Backup-Testdepot einspielen (frontend/tests/fixtures/browser/
//      demo-details.backup.json); der Lauf lässt sich beliebig wiederholen.
//   2. Ohne Zutun: „Verrechnungskonto“ (Cash) zeigt ↔ mit neutralem Delta, auch der
//      Gruppenkopf Cash und die Depotgruppe Cash. IS3M.DE (Anleihen) zeigt ↓.
//      Im Dialog heißt der Schalter „Rebalancing“; er steht bei Cash auf aus,
//      bei IS3M.DE auf an. Bei „Aktiv“ und „Rebalancing“ steht der Schalter
//      links vom Text; der Hilfstext erklärt die jeweilige Stellung und
//      wechselt beim Umschalten (T-167).
//   3. Ziel von Cash auf 10 % (deutlich außerhalb des Bandes): weiter ↔.
//   4. Rebalancing bei Cash an: ↓ mit roter Füllung, Gruppenkopf ↓. Wieder aus: ↔.
//   5. Rebalancing bei IS3M.DE aus: ↔, Gruppenkopf Anleihen ↔. Die Bewertung im
//      aufgeklappten Detail zeigt das Delta ohne Farbe, der Rebalancing-Plan
//      ↔ und die Bandkurse ohne rote Grenze. Wieder an: ↓.
//   6. Die Legende am Status-Fragezeichen erklärt ↔.
//   7. Rebalancing-Plan und Positionskarte (390 px) zeigen bei Cash ↔.
//   8. Zahlenfelder nehmen das Komma an (T-221): Cash löschen und mit 1.234,56
//      und 7,5 % neu anlegen, im Bearbeiten-Dialog 1000,5 und 12,34 % eingeben,
//      in „Berechnung“ beide Bänder und den Sicherheitspuffer mit Komma. Geprüft
//      wird der gespeicherte Wert nach dem Neuladen; danach gilt wieder der alte.
// Bei jeder Abweichung endet das Skript mit Exit-Code 1.
//
// Voraussetzung:
//   scripts/test-stack.py --stack --run --demo-accounts --demo-details --stockinfo-root ../StockInfo
//   npm --prefix frontend run check:rebalancing-switch -- <data_dir>/demo-accounts.json [Bildordner]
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
    'Aufruf: npm --prefix frontend run check:rebalancing-switch -- <data_dir>/demo-accounts.json [Bildordner]',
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

  /** Erwartet ↔ mit neutralem Delta (Rebalancing aus) oder das Bandsymbol mit roter Füllung (an). */
  function expectState(label, state, rebalancing, arrow) {
    if (!rebalancing) {
      if (state.arrow !== '↔') fail(label, `Zeile zeigt „${state.arrow}“ statt ↔`)
      if (!state.fill?.includes('delta__fill--rebalancing-off')) {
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

  /** Öffnet den Bearbeiten-Dialog und liefert den Schalter „Rebalancing“. */
  async function openSwitch(entry) {
    await rowOf(entry).locator('.n-data-table-expand-trigger').click()
    await page.getByRole('button', { name: 'Position bearbeiten' }).first().click()
    // Über Rolle und zugänglichen Namen: Die Bezeichnung benennt den Schalter (T-167).
    const toggle = page
      .locator('.n-modal')
      .getByRole('switch', { name: 'Rebalancing', exact: true })
    await toggle.waitFor({ timeout: 10000 })
    return toggle
  }

  /**
   * Hilfstext unter „Rebalancing“ passt zur Stellung (T-167): an erklärt er
   * ↓/↑, aus ↔; ohne „Aus:“ und ohne Satz zur Vorgabe von Cash und Geldmarkt.
   */
  async function expectHint(label, on) {
    const hint = (await page.locator('.n-modal .drill__hint').innerText()).trim()
    const expected = on ? '↓' : '↔'
    if (!hint.includes(expected)) fail(label, `Hilfstext ohne ${expected}: „${hint}“`)
    if (on && hint.includes('↔')) fail(label, `Hilfstext bei an nennt ↔: „${hint}“`)
    if (/^Aus:|von selbst aus/.test(hint)) fail(label, `Hilfstext alt: „${hint}“`)
  }

  /**
   * Bei „Aktiv“ und „Rebalancing“ steht der Schalter links vom Text, und ein
   * Klick auf den Text schaltet ihn um; ein zweiter stellt ihn zurück (T-167).
   */
  async function expectSwitchFirst(label) {
    for (const name of ['Aktiv', 'Rebalancing']) {
      const modal = page.locator('.n-modal')
      const toggle = modal.getByRole('switch', { name, exact: true })
      const text = modal.locator('.drill__enabled').getByText(name, { exact: true })
      if (!(await toggle.count())) {
        fail(label, `„${name}“: kein Schalter mit diesem Namen`)
        continue
      }
      const switchBox = await toggle.boundingBox()
      const textBox = await text.boundingBox()
      if (!switchBox || !textBox || switchBox.x >= textBox.x) {
        fail(label, `„${name}“: Schalter steht nicht links vom Text`)
      }
      const before = await toggle.getAttribute('aria-checked')
      await text.click()
      const after = await toggle.getAttribute('aria-checked')
      if (after === before) fail(label, `„${name}“: Klick auf den Text schaltet nicht`)
      else await text.click()
    }
  }

  /** Stellung des Schalters im Dialog, ohne etwas zu ändern. */
  async function expectSwitch(label, entry, on) {
    const toggle = await openSwitch(entry)
    const checked = (await toggle.getAttribute('aria-checked')) === 'true'
    if (checked !== on) {
      fail(label, `Schalter bei ${entry.name} steht auf ${checked ? 'an' : 'aus'}`)
    }
    await expectSwitchFirst(label)
    await expectHint(label, on)
    if (imageDir) {
      const name = `rebalancing-dialog-${on ? 'on' : 'off'}.png`
      await page.locator('[data-position-editor]').screenshot({ path: resolve(imageDir, name) })
    }
    await page.locator('.n-modal').getByRole('button', { name: 'Abbrechen' }).click()
    await page.locator('.n-modal').waitFor({ state: 'detached', timeout: 10000 })
    await rowOf(entry).locator('.n-data-table-expand-trigger').click()
  }

  /** Schaltet das Rebalancing im Bearbeiten-Dialog und speichert. */
  async function setRebalancing(label, entry, on) {
    const toggle = await openSwitch(entry)
    const checked = (await toggle.getAttribute('aria-checked')) === 'true'
    if (checked === on) fail(label, `Schalter stand schon auf ${on ? 'an' : 'aus'}`)
    else await toggle.click()
    // Der Hilfstext folgt dem Schalter schon vor dem Speichern.
    await expectHint(label, on)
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
    page.locator('.ux-confirm__confirm').click(),
  ])
  await page.waitForLoadState('networkidle')
  await page.goto(`${origin}/#/`)
  await page.waitForLoadState('networkidle')

  // 2 · Ohne Zutun: Rebalancing bei Cash aus, bei der Anleihe an — in der
  // Anzeige wie am Schalter.
  const startLabel = 'Ausgangszustand'
  expectState(startLabel, await readState(cash), false)
  expectState(startLabel, await readState(bond), true, '↓')
  report(startLabel)
  const switchLabel = 'Schalter im Dialog'
  await expectSwitch(switchLabel, cash, false)
  await expectSwitch(switchLabel, bond, true)
  report(switchLabel)

  // 3 · Weit außerhalb des Bandes bleibt Cash bei ↔.
  const farLabel = 'Cash mit Ziel 10 %'
  await setTarget(cash, 10)
  expectState(farLabel, await readState(cash), false)
  if (imageDir) await page.screenshot({ path: resolve(imageDir, 'rebalancing-off-dashboard.png') })
  report(farLabel)

  // 4 · Rebalancing bei Cash an und wieder aus.
  const cashOnLabel = 'Cash: Rebalancing an'
  await setRebalancing(cashOnLabel, cash, true)
  expectState(cashOnLabel, await readState(cash), true, '↓')
  report(cashOnLabel)
  const cashOffLabel = 'Cash: Rebalancing wieder aus'
  await setRebalancing(cashOffLabel, cash, false)
  expectState(cashOffLabel, await readState(cash), false)
  report(cashOffLabel)

  // 5 · Rebalancing bei der Anleihe aus und wieder an.
  const bondOffLabel = 'IS3M.DE: Rebalancing aus'
  await setRebalancing(bondOffLabel, bond, false)
  expectState(bondOffLabel, await readState(bond), false)
  report(bondOffLabel)

  // Bewertung im Detail: Delta weder grün noch rot.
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

  // Plan: ↔ und Bandkurse ohne rote Grenze.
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
  const bondOnLabel = 'IS3M.DE: Rebalancing wieder an'
  await setRebalancing(bondOnLabel, bond, true)
  expectState(bondOnLabel, await readState(bond), true, '↓')
  report(bondOnLabel)

  // 6 · Legende am Status-Fragezeichen.
  const legendLabel = 'Legende'
  const legend = await page
    .locator('th', { hasText: 'Status' })
    .locator('.ux-hint__trigger')
    .first()
    .getAttribute('aria-label')
  if (!legend?.includes('↔ Rebalancing aus')) fail(legendLabel, `ohne ↔: ${legend}`)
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
  if (!(await planRow.locator('.delta__fill--rebalancing-off').count())) {
    fail(planLabel, 'Delta von Cash nicht neutral')
  }
  if (imageDir) await page.screenshot({ path: resolve(imageDir, 'rebalancing-off-plan.png') })
  report(planLabel)

  const cardLabel = 'Positionskarte 390 px'
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(`${origin}/#/`)
  const card = page.locator('.poscard', { hasText: cash.name }).first()
  await card.locator('.badge__arrow').waitFor({ timeout: 20000 })
  const cardArrow = (await card.locator('.badge__arrow').innerText()).trim()
  if (cardArrow !== '↔') fail(cardLabel, `Cash zeigt „${cardArrow}“ statt ↔`)
  if (!(await card.locator('.delta__fill--rebalancing-off').count())) {
    fail(cardLabel, 'Delta von Cash nicht neutral')
  }
  if (imageDir) await card.screenshot({ path: resolve(imageDir, 'rebalancing-off-card.png') })
  report(cardLabel)

  // 8 · Zahlenfelder mit Komma.
  await page.setViewportSize(viewport)
  await page.goto(`${origin}/#/`)
  const modal = page.locator('.n-modal')

  /** Tippt in ein Zahlenfeld, verlässt es und prüft, was danach dasteht. */
  async function typeNumber(label, field, text, shown) {
    await field.fill(text)
    await field.press('Tab')
    const value = await field.inputValue()
    if (value !== shown) fail(label, `„${text}“ steht als „${value}“ da statt „${shown}“`)
  }

  /** Prüft Betrag und Ziel von Cash, wie sie nach dem Neuladen im Dialog stehen. */
  async function expectCash(label, units, target) {
    await page.waitForLoadState('networkidle')
    await page.reload()
    await openSwitch(cash)
    const fields = modal.locator('.n-input-number input')
    const values = [await fields.nth(0).inputValue(), await fields.nth(1).inputValue()]
    if (values[0] !== units || values[1] !== target) {
      fail(label, `gespeichert ist ${values.join(' / ')} statt ${units} / ${target}`)
    }
    return fields
  }

  const addLabel = 'Neue Position mit Komma'
  await openSwitch(cash)
  await modal.getByRole('button', { name: 'Löschen' }).click()
  await page.locator('.ux-confirm__confirm').click()
  await rowOf(cash).waitFor({ state: 'detached', timeout: 10000 })
  await page.getByRole('button', { name: 'Position hinzufügen' }).first().click()
  await modal.getByText('Verrechnungskonto', { exact: true }).click()
  const addFields = modal.locator('.addpos__pair input')
  await typeNumber(addLabel, addFields.nth(0), '1.234,56', '1234,56')
  await typeNumber(addLabel, addFields.nth(1), '7,5', '7,50')
  if (imageDir) await modal.screenshot({ path: resolve(imageDir, 'comma-add.png') })
  await modal.getByRole('button', { name: 'Position hinzufügen' }).click()
  await modal.waitFor({ state: 'detached', timeout: 10000 })
  const editFields = await expectCash(addLabel, '1234,56', '7,50')
  report(addLabel)

  const editLabel = 'Position bearbeiten mit Komma'
  await typeNumber(editLabel, editFields.nth(0), '1000,5', '1000,50')
  await typeNumber(editLabel, editFields.nth(1), '12,34', '12,34')
  if (imageDir) await modal.screenshot({ path: resolve(imageDir, 'comma-edit.png') })
  await modal.getByRole('button', { name: 'Speichern' }).click()
  await modal.waitFor({ state: 'detached', timeout: 10000 })
  await expectCash(editLabel, '1000,50', '12,34')
  // Wieder wie im Backup.
  await typeNumber(editLabel, editFields.nth(0), '1.000', '1000,00')
  await typeNumber(editLabel, editFields.nth(1), '5', '5,00')
  await modal.getByRole('button', { name: 'Speichern' }).click()
  await modal.waitFor({ state: 'detached', timeout: 10000 })
  await page.waitForLoadState('networkidle')
  report(editLabel)

  /** Führt eine Eingabe aus und wartet, bis der Server sie gespeichert hat. */
  async function saved(action) {
    const response = page.waitForResponse(
      (candidate) =>
        candidate.url().includes('/api/data/') && candidate.request().method() !== 'GET',
      { timeout: 10000 },
    )
    await action()
    await response
  }

  const settingsLabel = 'Einstellungen mit Komma'
  await page.goto(`${origin}/#/settings?tab=calc`)
  for (const [name, text, shown] of [
    ['Lower Band', '7,5', '7,5'],
    ['Upper Band', '8,5', '8,5'],
    ['Sicherheitspuffer', '2,25', '2,25'],
  ]) {
    const field = page
      .locator('.settings__field, .amount', { hasText: name })
      .locator('.n-input-number input')
      .first()
    await field.waitFor({ timeout: 10000 })
    const before = await field.inputValue()
    await saved(() => typeNumber(settingsLabel, field, text, shown))
    await page.reload()
    // Bis die Einstellungen geladen sind, stehen kurz die Vorgaben da.
    await field.waitFor({ timeout: 10000 })
    const deadline = Date.now() + 5000
    while ((await field.inputValue()) !== shown && Date.now() < deadline) {
      await page.waitForTimeout(100)
    }
    const stored = await field.inputValue()
    if (stored !== shown) {
      fail(settingsLabel, `${name}: gespeichert ist „${stored}“ statt „${shown}“`)
    }
    if (imageDir) {
      await page.screenshot({ path: resolve(imageDir, `comma-settings-${text}.png`) })
    }
    await saved(() => typeNumber(settingsLabel, field, before, before))
  }
  report(settingsLabel)
} catch (error) {
  fail('Ablauf', String(error.message).split('\n')[0])
} finally {
  await browser.close()
}

if (failures.length > 0) {
  for (const failure of failures) console.error(`FEHLER  ${failure}`)
  process.exit(1)
}
console.log('Schalter „Rebalancing“ und Zahlenfelder wie erwartet.')
