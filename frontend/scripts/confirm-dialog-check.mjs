// Prüft die Rückfragen vor dem Löschen und Überschreiben (T-173), sichtbar im
// Browser.
//
// Je Stelle: Titel nennt, worum es geht, der Knopf nennt die Handlung und ist
// genau dann rot, wenn etwas verloren geht, der Fokus steht auf „Abbrechen“.
// Escape und Enter brechen ab, ohne etwas zu ändern; bei der Position bleibt
// der Bearbeitungsdialog darunter offen. Danach wird bestätigt und die Wirkung
// geprüft (Position, Backup, Basiswährung, Depot, Links zurücksetzen, Konto
// deaktivieren, lokaler Altbestand). Überschreibt ein Backup außer dem aktiven
// auch ein weiteres Depot, müssen beide genannt sein. Ein einzelner Link geht ohne Rückfrage.
// Eine Linkadresse ohne http oder https nennt der Editor an ihrer Zeile (T-197).
// Endet bei jeder Abweichung mit Exit-Code 1.
//
// Voraussetzung ist der Teststack mit synthetischen Konten:
//   scripts/test-stack.py --stack --run --demo-accounts --stockinfo-root ../StockInfo
//   npm --prefix frontend run check:confirm-dialogs -- <Testverzeichnis>/demo-accounts.json [Bildordner]
//
// Der Browser läuft sichtbar auf dem Hauptmonitor; links bleiben 100 px frei.
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { testStackOrigin as origin } from './teststack/address.mjs'
import { signIn } from './teststack/session.mjs'

const [credentialsPath, imageDir] = process.argv.slice(2)
if (!credentialsPath) {
  console.error('Aufruf: npm --prefix frontend run check:confirm-dialogs -- <demo-accounts.json> [Bildordner]')
  process.exit(2)
}
const chromePath = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const viewport = { width: 1280, height: 900 }
const dockSpace = 100
const credentials = JSON.parse(readFileSync(credentialsPath, 'utf8'))
const scriptDir = dirname(fileURLToPath(import.meta.url))
const backupPath = resolve(scriptDir, '../tests/fixtures/browser/valid-portfolio.backup.json')
const backup = JSON.parse(readFileSync(backupPath, 'utf8'))
if (imageDir) mkdirSync(imageDir, { recursive: true })

let failed = false

function check(label, condition, message) {
  if (condition) console.log(`OK  ${label}`)
  else {
    failed = true
    console.error(`FEHLER  ${label}: ${message}`)
  }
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
  const confirmButton = page.locator('.ux-confirm__confirm')

  async function openSettings(tab) {
    await page.goto(`${origin}/#/settings?tab=${tab}`)
  }

  /** Wartet, bis die Rückfrage offen ist und der Fokus sitzt, und prüft ihre Form. */
  async function checkDialog(label, { title, action, danger }) {
    await confirmButton.waitFor({ timeout: 10000 })
    await page
      .waitForFunction(() => document.activeElement?.classList.contains('ux-confirm__cancel'), undefined, { timeout: 3000 })
      .catch(() => undefined)
    const state = await page.evaluate(() => {
      const confirm = document.querySelector('.ux-confirm__confirm')
      const dialog = confirm.closest('[role="dialog"]')
      return {
        title: document.getElementById(dialog.getAttribute('aria-labelledby'))?.textContent.trim(),
        action: confirm.textContent.trim(),
        danger: confirm.classList.contains('n-button--error-type'),
        focus: document.activeElement?.textContent.trim(),
      }
    })
    const expected = { title, action, danger, focus: 'Abbrechen' }
    check(`${label} · Rückfrage`, JSON.stringify(state) === JSON.stringify(expected), JSON.stringify(state))
    if (imageDir) await page.screenshot({ path: join(imageDir, `${label}.png`) })
  }

  /** Bricht mit der Taste ab und wartet, bis die Rückfrage weg ist. */
  async function cancelWith(key) {
    await page.keyboard.press(key)
    await confirmButton.waitFor({ state: 'hidden', timeout: 5000 })
  }

  async function confirm() {
    await confirmButton.click()
    await confirmButton.waitFor({ state: 'hidden', timeout: 10000 })
  }

  async function visible(locator) {
    return locator.waitFor({ timeout: 5000 }).then(() => true, () => false)
  }

  async function gone(locator) {
    return locator.waitFor({ state: 'detached', timeout: 5000 }).then(() => true, () => false)
  }

  await signIn(page, credentials, 'admin', credentialsPath)

  // 1 · Backup einspielen: erst mit Enter abbrechen, dann ersetzen.
  await openSettings('backup')
  await page.locator('.backup input[type="file"]').setInputFiles(backupPath)
  const replaceButton = page.getByRole('button', { name: 'Jetzt ersetzen' })
  const backupDialog = { title: 'Aktuelles Depot ersetzen?', action: 'Ersetzen', danger: true }
  let restoreRequests = 0
  page.on('request', (request) => {
    if (request.url().endsWith('/api/data/restore')) restoreRequests += 1
  })
  await replaceButton.click()
  await checkDialog('Backup', backupDialog)
  await cancelWith('Enter')
  check('Backup · Enter bricht ab', restoreRequests === 0, 'das Backup wurde eingespielt')
  await replaceButton.click()
  await checkDialog('Backup erneut', backupDialog)
  await Promise.all([page.waitForEvent('framenavigated', { timeout: 30000 }), confirmButton.click()])
  await page.waitForLoadState('networkidle')
  await page.goto(`${origin}/#/`)
  check('Backup · eingespielt', await visible(page.getByText(backup.portfolio.name).first()), 'das Depot fehlt')

  // 2 · Position löschen: Escape schließt nur die Rückfrage.
  const position = backup.portfolio.positions.find((entry) => entry.group === 'cash')
  const row = page.locator('.n-data-table-tr').filter({ hasText: position.displayName })
  await row.first().locator('td').first().click()
  await page.getByRole('button', { name: 'Position bearbeiten' }).last().click()
  const editor = page.locator('[data-position-editor]')
  await editor.getByRole('button', { name: 'Löschen' }).click()
  const positionDialog = { title: `Position „${position.displayName}“ löschen?`, action: 'Löschen', danger: true }
  await checkDialog('Position', positionDialog)
  await cancelWith('Escape')
  check('Position · Escape lässt den Bearbeitungsdialog offen', await editor.isVisible(), 'der Dialog ist mit zugegangen')
  await editor.getByRole('button', { name: 'Löschen' }).click()
  await checkDialog('Position erneut', positionDialog)
  await confirm()
  check('Position · gelöscht', await gone(row.first()), 'die Zeile steht noch da')

  // 3 · Basiswährung und Depot, an einem neuen leeren Depot.
  await openSettings('data')
  await page.locator('.depots__add input').first().fill('Wegwerfdepot')
  await page.locator('.depots__add button').first().click()
  const depots = page.locator('.depots__row')
  await page.waitForFunction(() => document.querySelectorAll('.depots__row').length === 2, undefined, { timeout: 10000 })
  const names = await depots.locator('.depots__name input').evaluateAll((inputs) => inputs.map((input) => input.value))
  const depot = depots.nth(names.indexOf('Wegwerfdepot'))
  await depot.locator('.depots__currency .n-base-selection').click()
  await page.keyboard.type('USD')
  await page.keyboard.press('Enter')
  await checkDialog('Basiswährung', { title: 'Basiswährung ändern?', action: 'Umstellen', danger: false })
  await confirm()
  check('Basiswährung · umgestellt', await visible(depot.locator('.depots__currency').getByText('USD')), 'die Währung blieb')

  // 4 · Backup eines vorhandenen, nicht aktiven Depots: Beide Depots stehen in der Warnung.
  await openSettings('backup')
  await page.locator('.backup input[type="file"]').setInputFiles(backupPath)
  const alsoReplaced = `Auch das vorhandene Depot „${backup.portfolio.name}“ mit`
  check('Zweites Depot · Vorschau warnt', await visible(page.locator('.backup__warning', { hasText: alsoReplaced })), 'der Hinweis fehlt')
  await replaceButton.click()
  await checkDialog('Zweites Depot', backupDialog)
  const collisionText = await page.locator('.ux-confirm__text').innerText()
  check(
    'Zweites Depot · Rückfrage nennt beide',
    collisionText.startsWith('„Wegwerfdepot“ mit') && collisionText.includes(alsoReplaced),
    collisionText,
  )
  const requestsBefore = restoreRequests
  await cancelWith('Escape')
  await openSettings('data')
  await depots.first().waitFor({ timeout: 10000 })
  check('Zweites Depot · Escape bricht ab', restoreRequests === requestsBefore && (await depots.count()) === 2, 'das Backup wurde eingespielt')

  // Eigene Freigabeliste: Das Löschen scheiterte daran, obwohl das Depot weg war (T-226).
  await page.goto(`${origin}/#/assets`)
  const allowlistSaved = page.waitForResponse(
    (response) => response.request().method() === 'PUT' && response.url().includes('/api/data/allowlist/') && response.ok(),
  )
  await page.locator('.instruments .n-switch').first().click({ timeout: 20000 })
  await allowlistSaved
  await page.goto(`${origin}/#/settings?tab=data`)
  await depots.nth(1).waitFor({ timeout: 10000 })
  const failedDeletes = []
  page.on('response', (response) => {
    if (response.request().method() === 'DELETE' && !response.ok()) failedDeletes.push(new URL(response.url()).pathname)
  })
  const depotDialog = { title: 'Depot „Wegwerfdepot“ löschen?', action: 'Löschen', danger: true }
  await depot.getByRole('button', { name: 'Löschen' }).click()
  await checkDialog('Depot', depotDialog)
  await cancelWith('Enter')
  check('Depot · Enter bricht ab', (await depots.count()) === 2, 'das Depot ist weg')
  await depot.getByRole('button', { name: 'Löschen' }).click()
  await checkDialog('Depot erneut', depotDialog)
  await confirm()
  await page.waitForLoadState('networkidle')
  check('Depot · gelöscht', (await depots.count()) === 1, 'das Depot steht noch da')
  check('Depot · ohne Fehler', failedDeletes.length === 0, `abgewiesen: ${failedDeletes.length}`)

  // 5 · Links: einzeln ohne Rückfrage, Zurücksetzen mit.
  await openSettings('links')
  const links = page.locator('.linkeditor__row')
  await links.first().waitFor({ timeout: 10000 })
  const linkCount = await links.count()
  await links.first().getByRole('button', { name: 'Löschen' }).click()
  await page.waitForTimeout(500)
  check(
    'Link · ohne Rückfrage entfernt',
    (await links.count()) === linkCount - 1 && !(await confirmButton.isVisible()),
    `${await links.count()} von ${linkCount} Links`,
  )
  const rejected = page.locator('.linkeditor__rejected')
  const rejectedBefore = await rejected.count()
  await links.first().locator('.linkeditor__field--url input').fill('javascript:alert(1)')
  await rejected.first().waitFor({ timeout: 5000 }).catch(() => {})
  check(
    'Link · Adresse ohne http oder https gemeldet',
    rejectedBefore === 0 && (await rejected.count()) === 1 && (await links.first().locator('.linkeditor__rejected').isVisible()),
    `${rejectedBefore} Hinweise davor, ${await rejected.count()} danach`,
  )
  if (imageDir) {
    await page.screenshot({ path: join(imageDir, 'Linkadresse.png') })
    const desktop = page.viewportSize()
    await page.setViewportSize({ width: 390, height: 900 })
    await links.first().scrollIntoViewIfNeeded()
    await page.screenshot({ path: join(imageDir, 'Linkadresse mobil.png') })
    await page.setViewportSize(desktop)
  }
  await page.getByRole('button', { name: 'Auf Vorgaben zurücksetzen' }).click()
  await checkDialog('Links', { title: 'Links zurücksetzen?', action: 'Zurücksetzen', danger: true })
  await confirm()
  check('Links · zurückgesetzt', (await links.count()) === linkCount, `${await links.count()} statt ${linkCount} Links`)

  // 6 · Konto deaktivieren: nicht rot, weil Reaktivieren es aufhebt.
  await page.goto(`${origin}/#/admin/users`)
  const account = page
    .locator('.user-admin__account')
    .filter({ has: page.getByRole('heading', { name: credentials.user.username, exact: true }) })
  await account.getByRole('button', { name: 'Deaktivieren' }).click()
  await checkDialog('Konto', {
    title: `Konto „${credentials.user.username}“ deaktivieren?`,
    action: 'Deaktivieren',
    danger: false,
  })
  await confirm()
  const reactivate = account.getByRole('button', { name: 'Reaktivieren' })
  check('Konto · deaktiviert', await visible(reactivate), 'Reaktivieren fehlt')
  await reactivate.click()
  check('Konto · wieder aktiv', await visible(account.getByRole('button', { name: 'Deaktivieren' })), 'Deaktivieren fehlt')

  // 7 · Altbestand: ein Depot in die alte Browserdatenbank legen und neu laden.
  await page.evaluate(
    (portfolio) =>
      new Promise((done, reject) => {
        const opening = indexedDB.open('stockportfolio')
        opening.onerror = () => reject(opening.error)
        opening.onsuccess = () => {
          const transaction = opening.result.transaction('portfolios', 'readwrite')
          transaction.objectStore('portfolios').put(portfolio)
          transaction.oncomplete = () => {
            opening.result.close()
            done()
          }
          transaction.onerror = () => reject(transaction.error)
        }
      }),
    backup.portfolio,
  )
  await page.reload()
  await page.getByRole('button', { name: 'Lokale Depots verwerfen' }).click({ timeout: 20000 })
  await checkDialog('Altbestand', { title: 'Lokale Depots verwerfen?', action: 'Verwerfen', danger: true })
  await confirm()
  await page.reload()
  check(
    'Altbestand · verworfen',
    await visible(page.locator('.ux-topbar__actions')),
    'die Übernahme erscheint nach dem Neuladen wieder',
  )
} finally {
  await browser.close()
}

if (failed) process.exit(1)
console.log('Rückfragen in Ordnung.')
