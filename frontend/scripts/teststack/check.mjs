// Gemeinsamer Rahmen der Prüfskripte unter frontend/scripts/: Aufruf lesen,
// Browser starten, Fenster anordnen, Befunde sammeln, Exit-Code setzen. Nur
// importieren, nicht direkt aufrufen.
//
// Der Browser läuft sichtbar auf dem Hauptmonitor; links bleiben 100 px frei,
// weil dort das Dock liegt.
import { readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join, resolve } from 'node:path'
import { chromium } from 'playwright-core'
import { testStackOrigin } from './address.mjs'
import { restoreBackup, signIn } from './session.mjs'

const chromePath =
  process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

/** Freier Platz links vom Browserfenster in Pixeln. */
export const dockSpace = 100

/** Erste Zeile einer Fehlermeldung; Playwright hängt seinen Ablauf darunter an. */
const firstLine = (error) => String(error?.message ?? error).split('\n')[0]

/** Nennt die Stelle eines Abbruchs: Meldung und die Zeilen des Aufrufwegs in den Prüfskripten. */
function logPosition(label, error) {
  const positions = String(error?.stack ?? '')
    .split('\n')
    .filter((line) => line.includes('/frontend/scripts/'))
  console.error([`${label}: ${firstLine(error)}`, ...positions].join('\n'))
}

/** Sammelt Abweichungen je Prüfschritt und meldet bestandene Schritte. */
function createFindings() {
  const failures = []
  const fail = (label, message) => failures.push(`${label}: ${message}`)
  const passed = (label) => !failures.some((failure) => failure.startsWith(`${label}:`))

  /** Meldet den Schritt als bestanden, wenn er keine Abweichung hat. */
  function report(label, summary) {
    if (passed(label)) console.log(`OK  ${label}${summary ? `: ${summary}` : ''}`)
  }

  /** Eine einzelne Erwartung als eigener Schritt. */
  function expect(label, condition, message) {
    if (condition) console.log(`OK  ${label}`)
    else fail(label, message)
  }

  /**
   * Führt einen Prüfschritt aus und meldet ihn mit dem Text, den `step`
   * liefert. Ein Ablauffehler ist ein Befund und hält die übrigen Schritte
   * nicht auf; `recover` stellt danach ihre Ausgangslage wieder her.
   */
  async function check(label, step, recover) {
    try {
      report(label, await step(label))
    } catch (error) {
      fail(label, `Ablauf abgebrochen: ${firstLine(error)}`)
      logPosition(label, error)
      await recover?.()
    }
  }

  return { failures, fail, passed, report, expect, check }
}

/** Setzt Lage und bei Bedarf Größe des Fensters, in dem `page` liegt. */
export async function placeWindow(page, bounds) {
  const session = await page.context().newCDPSession(page)
  const { windowId } = await session.send('Browser.getWindowForTarget')
  await session.send('Browser.setWindowBounds', { windowId, bounds })
}

/**
 * Bereitet ein Prüfskript vor: liest `<demo-accounts.json> [Bildordner]` und
 * liefert alles, was seine Schritte brauchen. Der Browser startet erst mit
 * `run`.
 *
 * @param usage           Hinweis zum Aufruf, wenn die Konten-Datei fehlt.
 * @param origin          Herkunft der App; ohne Angabe die des Teststacks.
 * @param viewport        Vorgabe für die Größe der Seiten.
 * @param needsAccounts   `false`, wenn das Skript ohne Konten auskommt.
 * @param watchRequests   Prüft am Ende, dass der Browser nur `origin` anfragt.
 * @param slowMo          Pause zwischen den Browserschritten in Millisekunden.
 */
export function prepareCheck({
  usage,
  origin = testStackOrigin,
  viewport = { width: 1440, height: 1000 },
  needsAccounts = true,
  watchRequests = false,
  slowMo,
}) {
  const [credentialsPath, imageArgument] = process.argv
    .slice(2)
    .filter((argument) => !argument.startsWith('--'))
  if (!origin || (needsAccounts && !credentialsPath)) {
    console.error(usage)
    process.exit(2)
  }
  const credentials = needsAccounts ? JSON.parse(readFileSync(credentialsPath, 'utf8')) : undefined
  const imageDir = imageArgument ? resolve(imageArgument) : undefined
  const findings = createFindings()
  const { failures, fail, report } = findings
  /** Anfragen an andere Herkünfte als `origin`. */
  const foreignRequests = new Set()
  const pages = []
  let browser

  function noteForeignRequest(request) {
    const url = new URL(request.url())
    if (url.protocol.startsWith('http') && url.origin !== origin)
      foreignRequests.add(`${request.method()} ${url.origin}${url.pathname}`)
  }

  /**
   * Neues Fenster mit eigener Sitzung rechts vom Dock.
   *
   * @param language Sprache der Oberfläche, `de` oder `en`.
   * @param prepare  Richtet den Kontext ein, bevor die Seite entsteht.
   */
  async function openWindow({ language = 'de', prepare, ...options } = {}) {
    const locale = language === 'de' ? 'de-AT' : 'en-US'
    const context = await browser.newContext({ viewport, locale, ...options })
    await context.addInitScript((value) => {
      // Eingebettete Seiten dürfen je nach Schutzregel nicht auf den Speicher.
      if (window.top === window) localStorage.setItem('stockportfolio.locale', value)
    }, language)
    await prepare?.(context)
    const page = await context.newPage()
    pages.push(page)
    page.on('request', noteForeignRequest)
    await placeWindow(page, { left: dockSpace, top: 0 })
    return { context, page }
  }

  /** Speichert ein Bild von Seite oder Element, wenn ein Bildordner angegeben ist. */
  async function capture(target, name, options) {
    if (imageDir) await target.screenshot({ ...options, path: resolve(imageDir, name) })
  }

  /** Hält nach einem Abbruch fest, was die offenen Fenster gerade zeigen. */
  async function captureAbort(error) {
    logPosition('Ablauf', error)
    const script = basename(process.argv[1], '.mjs')
    for (const [index, page] of pages.entries()) {
      const path = join(tmpdir(), `${script}-${index + 1}.png`)
      const saved = !page.isClosed() && (await page.screenshot({ path }).catch(() => undefined))
      if (saved) console.error(`Bildschirmfoto: ${path}`)
    }
  }

  /**
   * Startet den Browser, führt die Schritte aus und beendet den Prozess bei
   * jeder Abweichung mit Exit-Code 1.
   *
   * @param success Schlusszeile, wenn alles stimmt.
   */
  async function run(success, steps) {
    browser = await chromium.launch({
      executablePath: chromePath,
      headless: false,
      slowMo,
      args: ['--no-first-run', `--window-position=${dockSpace},0`],
    })
    try {
      await steps()
    } catch (error) {
      fail('Ablauf', firstLine(error))
      await captureAbort(error)
    } finally {
      await browser.close()
    }
    // Auch nach einem Abbruch: Gerade eine fremde Anfrage kann ihn auslösen.
    if (watchRequests) {
      const label = 'Anfragen des Browsers'
      for (const entry of foreignRequests) fail(label, `nicht an StockPortfolio: ${entry}`)
      report(label, `nur ${origin}`)
    }
    if (failures.length > 0) {
      for (const failure of failures) console.error(`FEHLER  ${failure}`)
      process.exit(1)
    }
    console.log(success)
  }

  return {
    ...findings,
    origin,
    credentials,
    credentialsPath,
    imageDir,
    capture,
    openWindow,
    run,
    signIn: (page, account = 'admin') =>
      signIn(page, credentials, account, credentialsPath, origin),
    restoreBackup: (page, backupPath) => restoreBackup(page, backupPath, origin),
  }
}
