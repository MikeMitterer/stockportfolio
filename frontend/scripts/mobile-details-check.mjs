// Prüft sichtbar im Browser, was am Telefon leicht aus dem Bild läuft (T-183, T-185):
//   1. Statusleiste bei 390 und 320 px: mit langem Depotnamen einzeilig, der
//      Name endet mit „…“, das Kursalter bleibt ganz.
//   2. Statusleiste bei 390 und 320 px mit fehlenden Kursen und unterbrochenem
//      Live-Abgleich zugleich: Fehler, Alter und Hinweis stehen ganz im Bild,
//      nichts überlappt. Umbrechen darf sie dabei; das Skript nennt die Zeilen.
//   3. Hinweise am Fragezeichen auf Übersicht und Rebalancing: bei 390 und
//      320 px ganz im Bild, die Seite rollt nicht waagrecht.
//   4. Reiter der Einstellungen (1440, 900 und 800 px, dort rollt die Leiste):
//      Jeder Druck auf Pfeil rechts, Pfeil links, Pos1 und Ende öffnet den
//      erwarteten Reiter und nimmt den Fokus mit. Der Tastaturrahmen liegt
//      neben der Schrift und wird an keiner Seite abgeschnitten (T-185).
//   5. Hinweise mit dem Finger bei 390 px: Antippen zeigt die Erklärung, die
//      Adresse bleibt; erst der Verweis im Hinweis führt weiter (T-185).
// Bei jeder Abweichung endet das Skript mit Exit-Code 1.
//
// Voraussetzung:
//   scripts/test-stack.py --stack --run --demo-accounts --stockinfo-root ../StockInfo
//   npm --prefix frontend run check:mobile-details -- <data_dir>/demo-accounts.json [Bildordner]
//
// Ohne Bildordner entstehen keine Bilder. Deutsche Oberfläche; der Browser
// läuft sichtbar auf dem Hauptmonitor, links bleiben 100 px frei.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright-core'
import { testStackOrigin as origin } from './teststack/address.mjs'
import { signIn } from './teststack/session.mjs'

const chromePath =
  process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const credentialsPath = process.argv[2]
const imageDir = process.argv[3] ? resolve(process.argv[3]) : undefined
if (!credentialsPath) {
  console.error(
    'Aufruf: npm --prefix frontend run check:mobile-details -- <data_dir>/demo-accounts.json [Bildordner]',
  )
  process.exit(2)
}
const credentials = JSON.parse(readFileSync(credentialsPath, 'utf8'))

const desktop = { width: 1440, height: 900 }
const mobileWidths = [390, 320]
/** Ab etwa 805 px abwärts rollt die Reiterleiste. */
const tabWidths = [1440, 900, 800]
/** Angabe, die auf keinem Telefon in eine Zeile passt. */
const longContext = 'Altersvorsorge der ganzen Familie samt Enkelkindern (EUR), 6 Positionen'

/** Name des Punkts, der den Zustand von StockInfo zeigt; er hat keinen Text. */
const dotName = 'Zustandspunkt'

const failures = []
const fail = (label, message) => failures.push(`${label}: ${message}`)

/** Führt einen Prüfschritt aus; ein Ablauffehler ist ein Befund, kein Abbruch. */
async function check(label, run) {
  try {
    const summary = await run(label)
    if (!failures.some((failure) => failure.startsWith(`${label}:`)))
      console.log(`OK  ${label}: ${summary}`)
  } catch (error) {
    fail(label, `Ablauf abgebrochen: ${String(error.message).split('\n')[0]}`)
  }
}

/** Sichtbare Angaben der Statusleiste mit Lage und Kürzung. */
function readStatusParts(page) {
  return page.locator('.ux-statusbar').evaluate(
    (bar, dot) =>
      [...bar.querySelectorAll('.ux-statusbar__left > *, .ux-statusbar__dot')]
        .map((element) => {
          const { left, right, top, bottom } = element.getBoundingClientRect()
          return {
            text: element.textContent.trim() || dot,
            context: element.classList.contains('ux-statusbar__strong'),
            cut: element.scrollWidth > element.clientWidth && element.clientWidth > 0,
            ellipsis: window.getComputedStyle(element).textOverflow === 'ellipsis',
            left,
            right,
            top,
            bottom,
          }
        })
        .filter((part) => part.right > part.left),
    dotName,
  )
}

/** Meldet abgeschnittene und überlappende Angaben; liefert die Zahl der Zeilen. */
function checkStatusParts(label, parts, width) {
  parts.forEach((part, index) => {
    if (part.left < 0 || part.right > width)
      fail(label, `${width} px: „${part.text}“ ragt aus dem Bild`)
    if (part.cut && !part.context) fail(label, `${width} px: „${part.text}“ ist gekürzt`)
    for (const other of parts.slice(index + 1)) {
      const apart =
        part.right <= other.left + 0.5 ||
        other.right <= part.left + 0.5 ||
        part.bottom <= other.top + 0.5 ||
        other.bottom <= part.top + 0.5
      if (!apart) fail(label, `${width} px: „${part.text}“ überlappt „${other.text}“`)
    }
  })
  // Der Zustandspunkt steht mittig neben allen Zeilen und zählt nicht mit.
  const centers = parts
    .filter((part) => part.text !== dotName)
    .map((part) => (part.top + part.bottom) / 2)
    .sort((a, b) => a - b)
  return centers.filter((center, index) => index === 0 || center - centers[index - 1] >= 8).length
}

/**
 * Wartet, bis die Elemente eine Sekunde lang gleich viele sind und gleich
 * liegen — Kurse und Kennzahlen treffen nach und nach ein und bauen sie um.
 */
async function waitUntilSettled(page, elements) {
  await elements.first().waitFor({ timeout: 20000 })
  const deadline = Date.now() + 20000
  let previous = ''
  let quietSince = Date.now()
  while (Date.now() - quietSince < 1000) {
    if (Date.now() > deadline) throw new Error('Ansicht kommt nicht zur Ruhe')
    const current = await elements.evaluateAll((list) =>
      list.map((element) => Math.round(element.getBoundingClientRect().top)).join(),
    )
    if (current !== previous) quietSince = Date.now()
    previous = current
    await page.waitForTimeout(100)
  }
}

/** Tastaturrahmen des fokussierten Reiters: Abstand zur Schrift und verdeckte Seiten. */
function readFocusRing(page) {
  return page.evaluate(() => {
    const tab = document.activeElement
    const outlined = ['::after', null].find((pseudo) => {
      const style = window.getComputedStyle(tab, pseudo)
      return style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0
    })
    if (outlined === undefined) return { name: tab.textContent.trim() }
    const style = window.getComputedStyle(tab, outlined)
    const box = tab.getBoundingClientRect()
    const inset = (side) => (outlined ? parseFloat(style[side]) : 0)
    const offset = parseFloat(style.outlineOffset)
    const reach = offset + parseFloat(style.outlineWidth)
    const outer = {
      left: box.left + inset('left') - reach,
      right: box.right - inset('right') + reach,
      top: box.top + inset('top') - reach,
      bottom: box.bottom - inset('bottom') + reach,
    }
    const range = document.createRange()
    range.selectNodeContents(tab)
    const text = range.getBoundingClientRect()
    const cut = new Set()
    for (let parent = tab.parentElement; parent; parent = parent.parentElement) {
      if (window.getComputedStyle(parent).overflowX === 'visible') continue
      const clip = parent.getBoundingClientRect()
      for (const side of ['left', 'top']) if (outer[side] < clip[side] - 0.5) cut.add(side)
      for (const side of ['right', 'bottom']) if (outer[side] > clip[side] + 0.5) cut.add(side)
    }
    const inner = outer.left + parseFloat(style.outlineWidth)
    return { name: tab.textContent.trim(), gap: text.left - inner, cut: [...cut] }
  })
}

const browser = await chromium.launch({
  executablePath: chromePath,
  headless: false,
  args: ['--no-first-run'],
})
try {
  const context = await browser.newContext({ viewport: desktop, locale: 'de-AT' })
  await context.addInitScript(() => localStorage.setItem('stockportfolio.locale', 'de'))
  const page = await context.newPage()
  const session = await context.newCDPSession(page)
  const { windowId } = await session.send('Browser.getWindowForTarget')
  await session.send('Browser.setWindowBounds', { windowId, bounds: { left: 100, top: 0 } })

  const screenshot = async (name) => {
    if (imageDir) await page.screenshot({ path: resolve(imageDir, `${name}.png`) })
  }

  await signIn(page, credentials, 'admin', credentialsPath)
  if (await page.locator('.dashboard__empty').isVisible()) {
    await page.getByRole('button', { name: 'Beispiel-Depot laden' }).click()
    await page.locator('.dashboard__kpis').waitFor({ timeout: 30000 })
  }

  // 1 · Langer Depotname. Nur der angezeigte Text wird ersetzt.
  await check('Statusleiste einzeilig', async (label) => {
    const shown = page.locator('.ux-statusbar__strong')
    await shown.evaluate((element, name) => (element.textContent = name), longContext)
    for (const width of mobileWidths) {
      await page.setViewportSize({ width, height: 844 })
      await page.waitForTimeout(300)
      const parts = await readStatusParts(page)
      const lines = checkStatusParts(label, parts, width)
      if (lines !== 1) fail(label, `${width} px: ${lines} Zeilen`)
      const name = parts.find((part) => part.context)
      if (!name?.cut || !name.ellipsis) fail(label, `${width} px: Name endet nicht mit „…“`)
      if (!parts.some((part) => part.text.startsWith('Kurse ')))
        fail(label, `${width} px: ohne Alter`)
      await screenshot(`statusbar-long-${width}`)
    }
    return `${mobileWidths.join(' und ')} px, langer Name gekürzt`
  })

  // 3 · Hinweise: jeder Auslöser einmal.
  await check('Hinweise im Bild', async (label) => {
    let count = 0
    for (const width of mobileWidths) {
      await page.setViewportSize({ width, height: 844 })
      for (const path of ['', 'rebalancing']) {
        // Neu laden: Ein Wechsel nur im Hash ist für Playwright sofort fertig,
        // während noch die Fragezeichen der vorigen Ansicht stehen.
        await page.goto(`${origin}/#/${path}`)
        await page.reload()
        const triggers = page.locator('.ux-hint__trigger:visible')
        await waitUntilSettled(page, triggers)
        for (let index = 0; index < (await triggers.count()); index += 1) {
          const trigger = triggers.nth(index)
          await trigger.scrollIntoViewIfNeeded()
          await trigger.hover()
          const hint = page.locator('.n-tooltip').last()
          await hint.waitFor({ timeout: 5000 })
          await page.waitForTimeout(300)
          const box = await hint.boundingBox()
          const name = `${width} px /${path} „${(await trigger.getAttribute('aria-label')).slice(0, 40)}…“`
          if (box.x < 0 || box.x + box.width > width)
            fail(label, `${name}: ${Math.round(box.x)} bis ${Math.round(box.x + box.width)} px`)
          const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth)
          if (scrollWidth > width) fail(label, `${name}: Seite rollt waagrecht (${scrollWidth} px)`)
          if (count === 1) await screenshot('hint')
          count += 1
          await page.mouse.move(0, 0)
          await hint.waitFor({ state: 'hidden', timeout: 5000 })
        }
      }
    }
    if (count < 8) fail(label, `nur ${count} Hinweise geöffnet`)
    return `${count} geöffnet, alle ganz im Bild`
  })

  // 4 · Reiter mit der Tastatur: Reiter, Fokus und Rahmen nach jedem Druck.
  await check('Reiter der Einstellungen', async (label) => {
    let count = 0
    for (const width of tabWidths) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(`${origin}/#/settings`)
      const tabs = page.locator('[role="tab"]')
      await tabs.first().waitFor({ timeout: 20000 })
      count = await tabs.count()
      await tabs.first().click()
      const last = count - 1
      const presses = [
        ...Array.from({ length: count }, (_, index) => ['ArrowRight', (index + 1) % count]),
        ...Array.from({ length: count }, (_, index) => ['ArrowLeft', last - index]),
        ['End', last],
        ['Home', 0],
      ]
      for (const [key, expected] of presses) {
        await page.keyboard.press(key)
        await page.waitForTimeout(400)
        const state = await tabs.evaluateAll((list) => ({
          names: list.map((tab) => tab.textContent.trim()),
          focused: list.indexOf(document.activeElement),
          selected: list.findIndex((tab) => tab.getAttribute('aria-selected') === 'true'),
        }))
        const name = `${width} px ${key} „${state.names[expected]}“`
        if (state.selected !== expected)
          fail(label, `${name}: offen ist „${state.names[state.selected]}“`)
        if (state.focused !== expected)
          fail(label, `${name}: Fokus auf „${state.names[state.focused] ?? 'keinem Reiter'}“`)
        if (state.focused < 0) continue
        const ring = await readFocusRing(page)
        if (ring.gap === undefined) {
          fail(label, `${name}: kein Rahmen`)
          continue
        }
        if (ring.gap < 1) fail(label, `${name}: Rahmen liegt auf der Schrift`)
        if (ring.cut.length) fail(label, `${name}: abgeschnitten (${ring.cut.join(', ')})`)
        if (key === 'End') await screenshot(`tabs-${width}`)
      }
    }
    return `${count} Reiter bei ${tabWidths.join(', ')} px, jeder Druck wechselt Reiter und Fokus`
  })

  // 5 · Hinweise antippen, in einem Kontext mit Touch und derselben Sitzung.
  await check('Hinweise antippen', async (label) => {
    const touch = await browser.newContext({
      viewport: { width: 390, height: 844 },
      locale: 'de-AT',
      hasTouch: true,
      isMobile: true,
      storageState: await context.storageState(),
    })
    try {
      const phone = await touch.newPage()
      const address = `${origin}/#/`
      const triggers = phone.locator('.ux-hint__trigger:visible')
      const hint = phone.locator('.n-tooltip').last()
      const load = async () => {
        await phone.goto(address)
        await phone.reload()
        await waitUntilSettled(phone, triggers)
      }
      const open = async (index) => {
        await load()
        await triggers.nth(index).tap()
        await phone.waitForTimeout(600)
      }
      await load()
      const count = await triggers.count()
      for (let index = 0; index < count; index += 1) {
        await open(index)
        if (phone.url() !== address) fail(label, `Hinweis ${index + 1} öffnet ${phone.url()}`)
        else if (!(await hint.isVisible())) fail(label, `Hinweis ${index + 1} bleibt zu`)
      }
      const targets = { 'Mehr dazu': '/#/method#', 'Zur Einstellung': '/#/settings?tab=' }
      for (const [name, target] of Object.entries(targets)) {
        let followed = false
        for (let index = 0; index < count && !followed; index += 1) {
          await open(index)
          const link = hint.locator('.ux-hint__link', { hasText: name })
          if (!(await link.count())) continue
          if (imageDir) await phone.screenshot({ path: resolve(imageDir, 'hint-tapped.png') })
          await link.tap()
          await phone.waitForTimeout(600)
          followed = true
          if (!phone.url().includes(target)) fail(label, `„${name}“ führt zu ${phone.url()}`)
        }
        if (!followed) fail(label, `kein Hinweis mit „${name}“ gefunden`)
      }
      return `${count} Hinweise zeigen die Erklärung, beide Verweise führen weiter`
    } finally {
      await touch.close()
    }
  })

  // 2 · Ausfall: Kurse scheitern, der Ereignisstrom bricht ab.
  await check('Statusleiste im Ausfall', async (label) => {
    await page.route(/\/api\/stockinfo\/(quote|refresh)\//, (route) =>
      route.fulfill({ status: 502, json: { error: 'stockinfo_unreachable' } }),
    )
    await page.route('**/api/data/events', (route) => route.abort())
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`${origin}/#/`)
    await page.reload()
    await page.locator('.dashboard__kpis').waitFor({ timeout: 30000 })
    await page.locator('.ux-topbar__actions button').first().click()
    await page.locator('.ux-statusbar__failures').waitFor({ timeout: 20000 })
    await page.locator('.status__sync--offline').waitFor({ timeout: 20000 })
    const summary = []
    for (const width of mobileWidths) {
      await page.setViewportSize({ width, height: 844 })
      await page.waitForTimeout(300)
      const lines = checkStatusParts(label, await readStatusParts(page), width)
      summary.push(`${width} px ${lines} ${lines === 1 ? 'Zeile' : 'Zeilen'}`)
      await screenshot(`statusbar-outage-${width}`)
    }
    return `alle Angaben ganz (${summary.join(', ')})`
  })
} catch (error) {
  fail('Ablauf', String(error.message).split('\n')[0])
} finally {
  await browser.close()
}

if (failures.length > 0) {
  for (const failure of failures) console.error(`FEHLER  ${failure}`)
  process.exit(1)
}
console.log('Mobile Kleinteile wie erwartet.')
