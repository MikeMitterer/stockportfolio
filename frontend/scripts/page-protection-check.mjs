// Prüft sichtbar im Browser die Schutzregeln, die der Server jeder Antwort
// mitgibt (Content-Security-Policy, Einbettungssperre; T-232).
//
//   1. Alle Hauptseiten, jeder Einstellungs-Reiter und die Lizenzseite laufen,
//      ohne dass der Browser etwas sperrt.
//   2. Ein nachträglich eingefügtes Skript läuft nicht. Der Schritt zeigt
//      zugleich, dass die Überwachung aus 1 eine Sperre bemerkt.
//   3. Eine Seite auf einem anderen Port desselben Rechners kann die App trotz
//      laufender Sitzung nicht einbetten.
//
// Die Regeln setzt nur der Server aus api/src/app.ts, nicht Vite. Das Skript
// läuft deshalb gegen den Container; `docker/browser-check.sh` ruft es auf und
// setzt STOCKPORTFOLIO_ORIGIN. Bei jeder Abweichung endet es mit Exit-Code 1.
//
// Der Browser läuft sichtbar auf dem Hauptmonitor; links bleiben 100 px frei.
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { chromium } from 'playwright-core'
import { signIn } from './teststack/session.mjs'

const origin = process.env.STOCKPORTFOLIO_ORIGIN
const [credentialsPath] = process.argv.slice(2)
if (!origin || !credentialsPath) {
  console.error(
    'Aufruf über ./docker/browser-check.sh (setzt STOCKPORTFOLIO_ORIGIN und Konten-Datei)',
  )
  process.exit(2)
}
const credentials = JSON.parse(readFileSync(credentialsPath, 'utf8'))
const chromePath =
  process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const viewport = { width: 1440, height: 1000 }

const settingsTabs = [
  ...readFileSync(new URL('../src/views/SettingsView.vue', import.meta.url), 'utf8')
    .match(/SETTINGS_TABS = \[([\s\S]*?)\]/)[1]
    .matchAll(/'(\w+)'/g),
].map((match) => match[1])
/** Adressen der Hauptseiten und je ein Element, das nur dort steht. */
const pages = [
  ['/#/', '.dashboard__kpis'],
  ['/#/rebalancing', '.reb'],
  ['/#/withdrawal', '[class*="withdrawal"]'],
  ['/#/assets', '.instruments'],
  ['/#/status', '.status-page'],
  ['/#/admin/users', '.user-admin'],
  ['/#/method', '.method'],
  ...settingsTabs.map((tab) => [`/#/settings?tab=${tab}`, '.settings']),
  ['/legal.html', 'main'],
]

const failures = []
function fail(label, message) {
  failures.push(`${label}: ${message}`)
}

const browser = await chromium.launch({
  executablePath: chromePath,
  headless: false,
  args: ['--no-first-run', '--window-position=100,0'],
})
const embedder = createServer((_request, response) => {
  response.setHeader('Content-Type', 'text/html')
  response.end(`<h1>Fremde Seite</h1><iframe src="${origin}/" width="1200" height="700"></iframe>`)
})
try {
  const context = await browser.newContext({ viewport, locale: 'de-AT' })
  await context.addInitScript(() => {
    if (window.top === window) localStorage.setItem('stockportfolio.locale', 'de')
  })
  const page = await context.newPage()
  /** Meldungen des Browsers über gesperrte Inhalte. */
  const violations = []
  page.on('console', (message) => {
    if (/Content Security Policy|violates the following/i.test(message.text())) {
      violations.push(message.text().split('\n')[0])
    }
  })

  await signIn(page, credentials, 'admin', credentialsPath, origin)
  const demoButton = page.getByRole('button', { name: 'Beispiel-Depot laden' })
  if (await demoButton.isVisible()) await demoButton.click()
  for (const [path, selector] of pages) {
    await page.goto(`${origin}${path}`)
    await page.locator(selector).first().waitFor({ timeout: 20000 })
    await page.waitForTimeout(600)
    const text = await page.locator('body').innerText()
    if (text.trim().length < 100) fail(path, 'Seite ist leer')
  }
  if (violations.length > 0) fail('Hauptseiten', `gesperrte Inhalte: ${violations.join(' | ')}`)
  else console.log(`OK  ${pages.length} Seiten ohne gesperrte Inhalte`)

  const scriptRan = await page.evaluate(async () => {
    const script = document.createElement('script')
    script.textContent = 'window.injectedScriptRan = true'
    document.head.append(script)
    await new Promise((resolve) => setTimeout(resolve, 300))
    return window.injectedScriptRan === true
  })
  if (scriptRan) fail('Eingefügtes Skript', 'läuft; der Server verbietet es nicht')
  else if (violations.length === 0) fail('Eingefügtes Skript', 'keine Meldung des Browsers')
  else console.log('OK  eingefügtes Skript gesperrt')

  await new Promise((resolve) => embedder.listen(0, '127.0.0.1', resolve))
  const foreignPage = await context.newPage()
  await foreignPage.goto(`http://127.0.0.1:${embedder.address().port}/`)
  const embeddedApp = foreignPage.frameLocator('iframe').locator('.dashboard__kpis')
  const embedded = await embeddedApp.waitFor({ timeout: 6000 }).then(
    () => true,
    () => false,
  )
  if (embedded)
    fail('Einbetten', 'eine Seite auf anderem Port zeigt das Depot der laufenden Sitzung')
  else console.log('OK  Einbetten von einem anderen Port gesperrt')
} catch (error) {
  fail('Ablauf', String(error.message).split('\n')[0])
} finally {
  embedder.close()
  await browser.close()
}

if (failures.length > 0) {
  for (const failure of failures) console.error(`FEHLER  ${failure}`)
  process.exit(1)
}
console.log('Schutzregeln der Seite geprüft.')
