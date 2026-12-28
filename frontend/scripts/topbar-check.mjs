// Prüft die Kopfzeile sichtbar im Browser (T-182, T-107, T-184, T-187, T-194, T-196):
//   1. Für Admins und normale Konten überdeckt sich auf Deutsch und Englisch
//      von 390 bis 1440 px nichts, und nichts ragt über den Rand.
//      „Aktualisieren“ und Konto zeigen überall nur ihr Symbol; Tooltip und
//      Name für Hilfstechnik nennen Aufgabe und Konto (T-196). Das Symbol
//      sitzt im Knopf mittig (T-199).
//   2. Die Symbole von Konto und „Aktualisieren“ haben in jedem Theme genug
//      Kontrast zur Leiste (4,5:1).
//   3. Das Kontomenü nennt das Konto, auch mit langem Namen ganz, bleibt in
//      jedem Theme lesbar (4,5:1) und meldet ab.
//   4. Eine Meldung oben rechts lässt die Knöpfe der Kopfzeile frei: Sie
//      überdeckt sie nicht, und „Aktualisieren“ nimmt währenddessen einen
//      Klick an.
//   5. Die Meldung „Kurse fehlen“ nennt bei 390 px auf Deutsch und Englisch
//      einen gemeinsamen Grund einmal mit allen Kürzeln, einen abweichenden
//      beim richtigen Kürzel, auch nach einem Einzel-Refresh (T-184).
//   6. „Entnahme“ steht im Menü direkt vor „Assets“. Die Assets-Seite nennt
//      StockInfo als Herkunft und verlinkt dessen Dashboard; kennt der Server
//      keine Adresse, steht der Hinweis ohne Link da (T-187).
//   7. Alle Seiten des Hauptmenüs beginnen bei 1440 und 390 px gleich weit
//      unter der Kopfzeile, ohne Seitentitel; die Assets-Seite nennt ihre
//      Anzahl (T-194).
// Bei jeder Abweichung endet das Skript mit Exit-Code 1.
//
// Voraussetzung:
//   scripts/test-stack.py --stack --run --demo-accounts --stockinfo-root ../StockInfo
//   npm --prefix frontend run check:topbar -- <data_dir>/demo-accounts.json [Bildordner]
//
// Ohne Bildordner entstehen keine Bilder. Der Browser läuft sichtbar auf dem
// Hauptmonitor, links bleiben 100 px frei.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright-core'
import { testStackOrigin } from './teststack/address.mjs'
import { signIn } from './teststack/session.mjs'

const chromePath =
  process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const credentialsPath = process.argv[2]
const imageDir = process.argv[3] ? resolve(process.argv[3]) : undefined
if (!credentialsPath) {
  console.error(
    'Aufruf: npm --prefix frontend run check:topbar -- <data_dir>/demo-accounts.json [Bildordner]',
  )
  process.exit(2)
}
const credentials = JSON.parse(readFileSync(credentialsPath, 'utf8'))

const height = 900
const widths = [390, 430, 640, 768, 900, 1024, 1152, 1279, 1280, 1366, 1440]
const longName = 'maximiliane.musterfrau'
const minimumContrast = 4.5
/** Tooltip und zugänglicher Name von „Aktualisieren“ und Konto. */
const buttonTitles = {
  de: ['Aktualisieren', `Konto ${longName}: Menü öffnen`],
  en: ['Refresh', `Account ${longName}: open menu`],
}
/** Themes aus der Quelle des Pakets; ein neues wird damit von selbst geprüft. */
const themes = [
  ...readFileSync(
    new URL('../node_modules/@mmit/ux-foundation/src/theme/themes.ts', import.meta.url),
    'utf8',
  )
    .split('export const THEMES')[1]
    .matchAll(/^ {2}'?([a-z][\w-]*)'?: \{/gm),
].map((match) => match[1])
if (themes.length < 4) throw new Error(`nur ${themes.length} Themes gefunden`)

const failures = []
const fail = (label, message) => failures.push(`${label}: ${message}`)
const passed = (label) => !failures.some((failure) => failure.startsWith(`${label}:`))

/** Führt einen Prüfschritt aus; ein Ablauffehler ist ein Befund, kein Abbruch. */
async function check(label, run) {
  try {
    const summary = await run(label)
    if (passed(label)) console.log(`OK  ${label}: ${summary}`)
  } catch (error) {
    fail(label, `Ablauf abgebrochen: ${String(error.message).split('\n')[0]}`)
  }
}

/** Sichtbare Teile der Kopfzeile von links nach rechts, mit Rändern in Pixeln. */
function readParts(page) {
  return page.evaluate(() =>
    [
      ...document.querySelectorAll(
        '.ux-topbar__brand, .ux-topbar__nav > *, .topbar__age, .ux-topbar__actions button',
      ),
    ]
      .map((element) => {
        const { left, right, top, bottom } = element.getBoundingClientRect()
        const name = element.getAttribute('aria-label') || element.textContent.trim()
        // Ausgeblendete Symbole haben keine Fläche und zählen nicht als gestaucht.
        const svg = element.querySelector('svg')
        const icon = svg?.getClientRects().length ? svg.getBoundingClientRect().width : null
        return { name, left, right, top, bottom, icon }
      })
      .filter((part) => part.right > part.left)
      .sort((a, b) => a.left - b.left),
  )
}

/** Kontrast zweier CSS-Farben; der Browser rechnet sie in Pixel um. */
function readContrast(page, foreground, surface) {
  return page.evaluate(
    ([textSelector, surfaceSelector]) => {
      const context = document
        .createElement('canvas')
        .getContext('2d', { willReadFrequently: true })
      const paint = (...colors) => {
        context.clearRect(0, 0, 1, 1)
        for (const color of colors) {
          context.fillStyle = color
          context.fillRect(0, 0, 1, 1)
        }
        return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3)
      }
      const luminance = (rgb) => {
        const [r, g, b] = rgb.map((value) => {
          const share = value / 255
          return share <= 0.03928 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4
        })
        return 0.2126 * r + 0.7152 * g + 0.0722 * b
      }
      const text = document.querySelector(textSelector)
      const base = window.getComputedStyle(document.body).backgroundColor
      const layers = [
        base,
        window.getComputedStyle(document.querySelector(surfaceSelector)).backgroundColor,
      ]
      const button = text.closest('button')
      if (button) layers.push(window.getComputedStyle(button).backgroundColor)
      const [a, b] = [
        luminance(paint(...layers, window.getComputedStyle(text).color)),
        luminance(paint(...layers)),
      ].sort((x, y) => y - x)
      return (a + 0.05) / (b + 0.05)
    },
    [foreground, surface],
  )
}

const browser = await chromium.launch({
  executablePath: chromePath,
  headless: false,
  args: ['--no-first-run'],
})
try {
  const context = await browser.newContext({ viewport: { width: 1440, height }, locale: 'de-AT' })
  await context.addInitScript(() => {
    localStorage.setItem('stockportfolio.locale', localStorage.getItem('check.locale') ?? 'de')
    localStorage.setItem('stockportfolio.theme', localStorage.getItem('check.theme') ?? 'mangolila')
  })
  const page = await context.newPage()
  const session = await context.newCDPSession(page)
  const { windowId } = await session.send('Browser.getWindowForTarget')
  await session.send('Browser.setWindowBounds', { windowId, bounds: { left: 100, top: 0 } })

  /** Lädt die Seite mit anderer Sprache oder anderem Theme neu. */
  async function reloadWith(settings) {
    await page.evaluate((values) => {
      for (const [key, value] of Object.entries(values)) localStorage.setItem(`check.${key}`, value)
    }, settings)
    await page.reload()
    await page.locator('.ux-topbar__actions button').last().waitFor({ timeout: 20000 })
    await page.evaluate(() => document.fonts.ready)
  }

  await signIn(page, credentials, 'admin', credentialsPath)
  if (await page.locator('.dashboard__empty').isVisible()) {
    await page.getByRole('button', { name: 'Beispiel-Depot laden' }).click()
    await page.locator('.dashboard__kpis').waitFor({ timeout: 30000 })
  }
  await page.locator('.topbar__age').waitFor({ timeout: 30000 })

  // 1 · Nichts überdeckt sich. Der lange Name kommt nur im Browser dazu.
  let role = 'admin'
  await page.route('**/api/auth/session', async (route) => {
    const response = await route.fetch()
    const body = await response.json()
    return route.fulfill({ response, json: { user: { ...body.user, role, username: longName } } })
  })
  const variants = ['admin', 'user'].flatMap((name) => ['de', 'en'].map((locale) => [name, locale]))
  for (const [variantRole, locale] of variants) {
    await check(`Kopfzeile ${variantRole} ${locale}`, async (label) => {
      role = variantRole
      await reloadWith({ locale })
      const iconGaps = new Set()
      for (const width of widths) {
        await page.setViewportSize({ width, height })
        await page.waitForTimeout(150)
        const parts = await readParts(page)
        if (parts.length < 7) fail(label, `${width} px: nur ${parts.length} Teile gefunden`)
        parts.forEach((part, index) => {
          const next = parts[index + 1]
          if (next && part.right > next.left + 0.5) {
            const overlap = Math.round(part.right - next.left)
            fail(label, `${width} px: „${part.name}“ überdeckt „${next.name}“ um ${overlap} px`)
          }
          if (part.icon !== null && part.icon < 12)
            fail(
              label,
              `${width} px: Symbol von „${part.name}“ auf ${Math.round(part.icon)} px gestaucht`,
            )
          if (part.right > width) fail(label, `${width} px: „${part.name}“ ragt über den Rand`)
        })
        const buttons = await page.locator('.ux-topbar__actions button').evaluateAll((elements) =>
          elements.map((element) => {
            const box = element.getBoundingClientRect()
            const icon = element.querySelector('svg').getBoundingClientRect()
            return {
              text: element.innerText.trim(),
              title: element.title,
              name: element.getAttribute('aria-label'),
              left: icon.left - box.left,
              right: box.right - icon.right,
            }
          }),
        )
        const [refreshTitle, accountTitle] = buttonTitles[locale]
        for (const [index, title] of [refreshTitle, accountTitle].entries()) {
          const button = buttons[index]
          if (button.text) fail(label, `${width} px: Knopf zeigt „${button.text}“`)
          if (button.title !== title || button.name !== title)
            fail(label, `${width} px: Tooltip „${button.title}“, Name „${button.name}“`)
          const gaps = `${button.left.toFixed(1)}/${button.right.toFixed(1)}`
          if (Math.abs(button.left - button.right) > 0.5)
            fail(label, `${width} px: Symbol von „${title}“ nicht mittig, links/rechts ${gaps} px`)
          iconGaps.add(gaps)
        }
        if (imageDir) {
          await page
            .locator('.ux-topbar')
            .screenshot({ path: resolve(imageDir, `topbar-${variantRole}-${locale}-${width}.png`) })
        }
      }
      return `${widths.join(', ')} px; Symbolabstand links/rechts ${[...iconGaps].join(', ')} px`
    })
  }
  await page.unroute('**/api/auth/session')
  await page.setViewportSize({ width: 1440, height })

  // 2 · Kontrast in jedem Theme, das die Einstellungen anbieten.
  await check('Kontrast', async (label) => {
    const measured = []
    for (const theme of themes) {
      await reloadWith({ locale: 'de', theme })
      const applied = await page.evaluate(() => document.documentElement.dataset.theme)
      if (applied !== theme) fail(label, `${theme}: angewendet ist „${applied}“`)
      const account = await readContrast(page, '.topbar__account-icon', '.ux-topbar')
      const refresh = await readContrast(
        page,
        '.ux-topbar__actions .n-button__icon svg',
        '.ux-topbar',
      )
      for (const [what, value] of Object.entries({
        Konto: account,
        Aktualisieren: refresh,
      })) {
        if (value < minimumContrast) fail(label, `${theme}: ${what} nur ${value.toFixed(2)}:1`)
      }
      measured.push(`${theme} ${account.toFixed(1)}`)
      if (imageDir) {
        await page
          .locator('.ux-topbar')
          .screenshot({ path: resolve(imageDir, `topbar-theme-${theme}.png`) })
      }
    }
    return measured.join(', ')
  })

  // 6 · Menüreihenfolge und Herkunft der Assets, mit und ohne Adresse.
  const originTexts = {
    de: ['Entnahme', 'Assets', 'Die Assets kommen aus StockInfo.'],
    en: ['Withdrawal', 'Assets', 'Assets come from StockInfo.'],
  }
  for (const [locale, [withdrawal, assets, origin]] of Object.entries(originTexts)) {
    await check(`Menü und Herkunft ${locale}`, async (label) => {
      await reloadWith({ locale, theme: 'mangolila' })
      const names = (await readParts(page)).map((part) => part.name)
      const position = names.indexOf(withdrawal)
      if (position < 0 || names[position + 1] !== assets)
        fail(label, `Reihenfolge ist ${names.join(', ')}`)

      await page.locator('.ux-topbar__nav').getByRole('link', { name: assets }).click()
      const intro = page.locator('.instruments__intro')
      await intro.waitFor({ timeout: 20000 })
      const text = await intro.innerText()
      if (!text.includes(origin)) fail(label, `Herkunft fehlt in „${text}“`)
      const { dashboardUrl } = await page.evaluate(() =>
        fetch('/api/stockinfo-target').then((response) => response.json()),
      )
      const link = intro.getByRole('link', { name: 'StockInfo' })
      const href = (await link.count()) ? await link.getAttribute('href') : null
      if (!dashboardUrl || href !== dashboardUrl)
        fail(label, `Link führt zu ${href} statt ${dashboardUrl}`)
      else if (
        !(await link.evaluate((element) =>
          window.getComputedStyle(element).textDecorationLine.includes('underline'),
        ))
      )
        fail(label, 'Link ist nicht als Link erkennbar')
      if (imageDir)
        await page.screenshot({ path: resolve(imageDir, `assets-origin-${locale}.png`) })

      await page.route('**/api/stockinfo-target', (route) => route.abort())
      await reloadWith({ locale })
      await intro.waitFor({ timeout: 20000 })
      if (!(await intro.innerText()).includes(origin)) fail(label, 'ohne Adresse fehlt der Hinweis')
      if (await intro.getByRole('link').count()) fail(label, 'ohne Adresse steht ein Link da')
      await page.unroute('**/api/stockinfo-target')
      return `${withdrawal} vor ${assets}, Link zu ${href}, ohne Adresse nur Text`
    })
  }
  await page.evaluate(() => {
    window.location.hash = '#/'
  })

  // 4 · Meldung und Kopfzeile. Fehlende Kurse lösen eine Meldung aus.
  await check('Meldung und Knöpfe', async (label) => {
    await reloadWith({ locale: 'de', theme: 'mangolila' })
    await page.route('**/api/stockinfo/quote/**', (route) =>
      route.fulfill({ status: 502, json: { error: 'stockinfo_unreachable' } }),
    )
    await page.route('**/api/stockinfo/refresh/**', (route) =>
      route.fulfill({ status: 502, json: { error: 'stockinfo_unreachable' } }),
    )
    const refresh = page.locator('.ux-topbar__actions button').first()
    await refresh.click()
    const toast = page.locator('.n-notification').first()
    await toast.waitFor({ timeout: 20000 }).catch(async (error) => {
      if (imageDir) await page.screenshot({ path: resolve(imageDir, 'topbar-no-toast.png') })
      throw error
    })
    const gaps = []
    for (const width of widths) {
      await page.setViewportSize({ width, height })
      await page.waitForTimeout(400)
      if (!(await toast.isVisible())) {
        await refresh.click()
        await toast.waitFor({ timeout: 20000 })
        await page.waitForTimeout(400)
      }
      const box = await toast.boundingBox()
      const buttons = (await readParts(page)).filter((part) => part.right > box.x)
      const lowest = Math.max(...buttons.map((part) => part.bottom))
      const gap = Math.round(box.y - lowest)
      if (gap < 0) fail(label, `${width} px: Meldung überdeckt die Kopfzeile um ${-gap} px`)
      gaps.push(`${width}: ${gap}`)
      if (imageDir && [390, 1440].includes(width)) {
        await page.screenshot({ path: resolve(imageDir, `topbar-toast-${width}.png`) })
      }
    }
    const request = page.waitForRequest('**/api/stockinfo/**', { timeout: 10000 })
    await Promise.all([request, refresh.click({ timeout: 5000 })])
    if (!(await toast.isVisible())) fail(label, 'Meldung stand beim Klick nicht mehr')
    return `Abstand unter den Knöpfen in px (${gaps.join(', ')}); Klick kommt an`
  })

  // 5 · Text der Meldung. Ein Papier scheitert aus einem anderen Grund; die
  // übrigen beantwortet weiter die Ausfallantwort aus Schritt 4.
  const otherIsin = 'DE000A0S9GB0'
  await page.route(`**/api/stockinfo/{quote,refresh}/${otherIsin}`, (route) =>
    route.fulfill({
      status: 404,
      json: { code: 'instrument_not_stored', params: { identifier: otherIsin } },
    }),
  )
  const reasons = {
    de: [
      'StockInfo ist vom StockPortfolio-Server aus nicht erreichbar. Prüfe STOCKINFO_API_URL und ob StockInfo läuft.',
      `${otherIsin} ist nicht im Bestand von StockInfo.`,
    ],
    en: [
      'StockInfo cannot be reached from the StockPortfolio server. Check STOCKINFO_API_URL and whether StockInfo is running.',
      `${otherIsin} is not among the instruments stored in StockInfo.`,
    ],
  }
  for (const [locale, [shared, other]] of Object.entries(reasons)) {
    await check(`Meldungstext ${locale}`, async (label) => {
      await page.setViewportSize({ width: 390, height })
      await reloadWith({ locale, theme: 'mangolila' })
      // Vor dem geladenen Depot hätte „Aktualisieren“ nichts abzurufen.
      await page.locator('.dashboard__kpis').waitFor({ timeout: 20000 })
      await page.locator('.ux-topbar__actions button').first().click()
      const toast = page
        .locator('.n-notification')
        .filter({ hasText: locale === 'de' ? 'Kurse fehlen' : 'Prices missing' })
      const expectDetails = async (step, symbols) => {
        const expected = `— ${symbols.join(', ')}: ${shared} · 4GLD.DE: ${other}`
        await toast.waitFor({ timeout: 20000 }).catch(async (error) => {
          if (imageDir) await page.screenshot({ path: resolve(imageDir, 'no-notice.png') })
          throw error
        })
        await page.waitForTimeout(600)
        const text = await toast.innerText()
        if (!text.includes(expected)) fail(label, `${step}: „${text}“ statt „${expected}“`)
      }
      await expectDetails('Sammellauf', ['VGWL.DE', 'EQQQ.DE', 'IUSN.DE', 'IS3M.DE'])
      const size = await toast.boundingBox()
      if (imageDir)
        await page.screenshot({ path: resolve(imageDir, `quotes-missing-${locale}.png`) })

      // Den Einzel-Refresh gibt es nur in der Tabelle, also ab der breiten Ansicht.
      await page.setViewportSize({ width: 1440, height })
      await page.locator('tr', { hasText: 'VGWL.DE' }).first().click()
      const single = page.waitForResponse('**/api/stockinfo/refresh/IE00B3RBWM25')
      await page.locator('.drill__refresh').first().click()
      await single
      // Der Einzelabruf rückt den Ausfall ans Ende der Liste.
      await expectDetails('Einzel-Refresh', ['EQQQ.DE', 'IUSN.DE', 'IS3M.DE', 'VGWL.DE'])
      return `Grund je einmal, bei 390 px ${Math.round(size.height)} px hoch`
    })
  }

  // 7 · Seitenanfang ohne Titel, überall im selben Abstand.
  await check('Seitenanfang', async (label) => {
    const pages = {
      dashboard: '/',
      reb: '/rebalancing',
      withdrawal: '/withdrawal',
      instruments: '/assets',
      settings: '/settings',
      'user-admin': '/admin/users',
    }
    const summary = []
    await reloadWith({ locale: 'de', theme: 'mangolila' })
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height })
      const starts = {}
      for (const [name, path] of Object.entries(pages)) {
        await page.goto(`${testStackOrigin}/#${path}`)
        const root = page.locator(`.${name}`).first()
        await root.waitFor({ timeout: 20000 })
        await page.waitForLoadState('networkidle')
        await page.waitForTimeout(300)
        starts[name] = await root.evaluate((element) => {
          const bar = document.querySelector('.ux-topbar').getBoundingClientRect()
          return Math.round(element.firstElementChild.getBoundingClientRect().top - bar.bottom)
        })
        if (await page.locator('h1').count()) fail(label, `${name}: Seitentitel vorhanden`)
        if (name === 'instruments') {
          const count = await page.locator('.instruments__count').innerText()
          if (!/\d+ von \d+/.test(count)) fail(label, `Anzahl der Assets fehlt: „${count}“`)
        }
        if (imageDir)
          await page.screenshot({ path: resolve(imageDir, `start-${name}-${width}.png`) })
      }
      if (new Set(Object.values(starts)).size !== 1)
        fail(label, `${width} px: Abstand ${JSON.stringify(starts)}`)
      summary.push(`${width} px: ${starts.dashboard}`)
    }
    return summary.join(', ')
  })

  // 3 · Kontomenü: nennt das Konto ganz, lesbar in den Farben des Inhalts,
  //     Abmelden wirkt.
  await check('Kontomenü', async (label) => {
    const header = '.n-dropdown-option-body--group .n-dropdown-option-body__label'
    const action =
      '.n-dropdown-option-body:not(.n-dropdown-option-body--group) .n-dropdown-option-body__label'
    const account = page.locator('.ux-topbar__actions button').last()
    const readings = []
    await page.route('**/api/auth/session', async (route) => {
      const response = await route.fetch()
      const body = await response.json()
      return route.fulfill({ response, json: { user: { ...body.user, username: longName } } })
    })
    const openMenu = async () => {
      await account.click()
      await page.locator(header).waitFor({ timeout: 5000 })
      await page.waitForTimeout(400)
    }
    for (const [locale, width, expected] of [
      ['en', 390, `Signed in as ${longName}`],
      ['de', 1440, `Angemeldet als ${longName}`],
    ]) {
      await page.setViewportSize({ width, height })
      await reloadWith({ locale, theme: 'mangolila' })
      await openMenu()
      const text = await page.locator(header).innerText()
      if (text !== expected) fail(label, `${width} px: Menü zeigt „${text}“`)
      const box = await page.locator('.n-dropdown-menu').boundingBox()
      if (box.x < 0 || box.x + box.width > width) fail(label, `${width} px: Menü ragt hinaus`)
      if (imageDir) await page.screenshot({ path: resolve(imageDir, `topbar-menu-${width}.png`) })
    }
    for (const theme of themes) {
      await reloadWith({ locale: 'de', theme })
      await openMenu()
      const contrasts = [
        ['Konto', await readContrast(page, header, '.n-dropdown-menu')],
        ['Abmelden', await readContrast(page, action, '.n-dropdown-menu')],
      ]
      for (const [what, contrast] of contrasts)
        if (contrast < minimumContrast)
          fail(label, `${theme}: ${what} nur ${contrast.toFixed(2)}:1`)
      readings.push(`${theme} ${contrasts.map(([, contrast]) => contrast.toFixed(1)).join('/')}`)
    }
    await page.locator(action).filter({ hasText: 'Abmelden' }).click()
    await page.locator('input[type="password"]').first().waitFor({ timeout: 20000 })
    return `${readings.join(', ')}; Abmelden führt zur Anmeldung`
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
console.log('Kopfzeile wie erwartet.')
