// Prüft die Seite „Entnahme“ sichtbar im Browser (T-177, T-178).
//
// Erwartet wird der Teststack mit synthetischen Konten, ohne --demo-details —
// der Lauf braucht das Papier „T177 Langreihe Welt“ mit 25 Jahren
// Kursgeschichte, das es nur im normalen Start gibt:
//   1. Ein leeres Depot bekommt das Beispiel-Depot, damit es einen Depotwert
//      als Vorschlag gibt. Lebensdaten und Renditebasis aus einem früheren
//      Lauf werden geleert.
//   2. Ohne Lebensdaten nennt die Seite beide fehlenden Angaben und führt mit
//      einem Knopf zu Einstellungen → Lebensdaten.
//   3. Dort werden Geburtsdatum und Lebenserwartung eingetragen; sie stehen
//      nach dem Neuladen und in einem zweiten, frisch angemeldeten Browser
//      noch da.
//   4. Der Basisbetrag schlägt den Depotwert vor; ein überschriebener Betrag
//      gilt (erste Entnahme 4 % davon), „Depotwert übernehmen“ stellt den
//      Vorschlag wieder her.
//   5. Ohne Renditebasis bittet die Seite um eine Wahl; mit der Langreihe
//      erscheinen Kennzahlen, Datenbasis und beide Banddiagramme, ohne Warnung
//      zu kurzer Geschichte. Der eine fehlende Monat der Langreihe wird
//      genannt, und die Erfolgsquote nennt die Zahl der Durchläufe.
//   6. Inflationsanpassung aus: Die Entnahme bleibt gleich; an: Sie steigt.
//      Eine höhere Quote ändert die erste Entnahme.
//   7. Vergleich: Beide Strategien stehen in Kennzahlen, Diagrammen und Legende.
//      Mit Ober- und Untergrenze 0 % ist Dynamic Spending die x%-Strategie mit
//      Inflationsanpassung; gleiche Kennzahlen belegen dieselben Durchläufe.
//      Die Vorgaben lassen sich wiederherstellen, einzeln gewählt zeigt die
//      Seite nur diese Strategie, und die Wahl übersteht das Neuladen.
//   8. Ein Papier mit 60 Tagen Geschichte wird als zu kurz abgewiesen.
//   9. Mobilansicht im Vergleich: kein waagrechtes Scrollen.
//  10. Der Browser fragt während des ganzen Laufs nur StockPortfolio an.
// Bei jeder Abweichung endet das Skript mit Exit-Code 1.
//
// Voraussetzung:
//   scripts/test-stack.py --stack --run --demo-accounts --stockinfo-root ../StockInfo
//   npm --prefix frontend run check:withdrawal -- <data_dir>/demo-accounts.json [Bildordner]
//
// Ohne Bildordner entstehen keine Bilder. Deutsche Oberfläche; der Browser
// läuft sichtbar auf dem Hauptmonitor, links bleiben 100 px frei.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright-core'
import { testStackOrigin } from './teststack/address.mjs'
import { signIn } from './teststack/session.mjs'

const origin = testStackOrigin
const chromePath =
  process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const viewport = { width: 1440, height: 1000 }
const mobileViewport = { width: 390, height: 844 }
const credentialsPath = process.argv[2]
const imageDir = process.argv[3] ? resolve(process.argv[3]) : undefined
if (!credentialsPath) {
  console.error(
    'Aufruf: npm --prefix frontend run check:withdrawal -- <data_dir>/demo-accounts.json [Bildordner]',
  )
  process.exit(2)
}
const credentials = JSON.parse(readFileSync(credentialsPath, 'utf8'))

/** Papier mit langer Geschichte und eines mit 60 Tagen im Testdienst. */
const longBasis = 'T177 Langreihe Welt'
const shortBasis = 'Vanguard FTSE All-World'

// So tippt man es in der deutschen Oberfläche; gespeichert wird `1961-06-15`.
const birthDate = '15.06.1961'
const lifeExpectancy = '95'

const failures = []
function fail(label, message) {
  failures.push(`${label}: ${message}`)
}
function passed(label) {
  return !failures.some((failure) => failure.startsWith(`${label}:`))
}

/** Senkrechte Lage der Punkte eines SVG-Pfads `M x y L x y …`. */
function pathYs(path) {
  return [...(path ?? '').matchAll(/[ML]\s*-?[\d.]+\s+(-?[\d.]+)/g)].map((match) =>
    Number(match[1]),
  )
}

/** Anfragen an andere Herkünfte als StockPortfolio (Schritt 10). */
const foreignRequests = new Set()

const browser = await chromium.launch({
  executablePath: chromePath,
  headless: false,
  args: ['--no-first-run'],
})

/** Neuer Browserkontext mit deutscher Oberfläche, Fenster rechts vom Dock. */
async function openWindow() {
  const context = await browser.newContext({ viewport, locale: 'de-AT' })
  await context.addInitScript(() => localStorage.setItem('stockportfolio.locale', 'de'))
  const page = await context.newPage()
  page.on('request', (request) => {
    const url = new URL(request.url())
    if ((url.protocol === 'http:' || url.protocol === 'https:') && url.origin !== origin) {
      foreignRequests.add(`${request.method()} ${url.origin}${url.pathname}`)
    }
  })
  const session = await context.newCDPSession(page)
  const { windowId } = await session.send('Browser.getWindowForTarget')
  await session.send('Browser.setWindowBounds', { windowId, bounds: { left: 100, top: 0 } })
  return { context, page }
}

try {
  const { page } = await openWindow()

  const birthHint = page.locator('.life__birth-date .settings__hint')
  const birthInput = page.locator('.life__birth-date input')
  const expectancyInput = page.locator('.life__expectancy input')
  const result = page.locator('.withdrawal__result')

  async function openLife() {
    await page.goto(`${origin}/#/settings?tab=life`)
    await birthInput.waitFor({ timeout: 20000 })
    await page.waitForLoadState('networkidle')
  }

  /** Lädt neu und wartet, bis die Einstellungen vom Server da sind. */
  async function reloadLife() {
    await page.reload()
    await birthInput.waitFor({ timeout: 20000 })
    await page.waitForLoadState('networkidle')
  }

  async function openWithdrawal() {
    await page.goto(`${origin}/#/withdrawal`)
    await page.locator('.withdrawal__assumptions').waitFor({ timeout: 20000 })
    await page.waitForLoadState('networkidle')
  }

  /** Setzt ein Zahlenfeld und verlässt es, damit der Wert übernommen wird. */
  async function fillNumber(locator, value) {
    await locator.fill(value)
    await locator.press('Tab')
    await page.waitForTimeout(300)
  }

  /** Wählt die Renditebasis über die Suche der Auswahlliste. */
  async function chooseBasis(name) {
    const select = page.locator('.withdrawal__basis .n-base-selection')
    await select.click()
    await page.locator('.n-base-select-menu').waitFor({ timeout: 10000 })
    // In das Suchfeld der Auswahl tippen, nicht blind auf die Tastatur.
    await select.locator('input').fill(name.split(' ')[1] ?? name)
    const option = page.locator('.n-base-select-option', { hasText: name }).first()
    await option.waitFor({ timeout: 10000 })
    await option.click()
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(300)
  }

  async function firstWithdrawal() {
    return (
      await page.locator('.withdrawal__kpis--fixed .kpi').nth(1).locator('.kpi__value').innerText()
    ).trim()
  }

  async function withdrawalMedian() {
    return pathYs(
      await page
        .locator('.withdrawal__chart--withdrawal .band-chart__median--primary')
        .getAttribute('d'),
    )
  }

  await signIn(page, credentials, 'admin', credentialsPath)

  // 1 · Beispiel-Depot und leere Lebensdaten als Ausgangslage.
  const setupLabel = 'Ausgangslage'
  try {
    if (await page.locator('.dashboard__empty').isVisible()) {
      await page.getByRole('button', { name: 'Beispiel-Depot laden' }).click()
      await page.locator('.dashboard__kpis').waitFor({ timeout: 30000 })
    }
    await openLife()
    await birthInput.fill('')
    await birthInput.press('Enter')
    await fillNumber(expectancyInput, '')
    await openWithdrawal()
    const clear = page.locator('.withdrawal__basis .n-base-clear')
    await page.locator('.withdrawal__basis .n-base-selection').hover()
    if (await clear.isVisible()) await clear.click()
    await page.waitForLoadState('networkidle')
    await openLife()
    await reloadLife()
    if ((await birthInput.inputValue()) || (await expectancyInput.inputValue()))
      fail(setupLabel, 'Lebensdaten ließen sich nicht leeren')
    if (passed(setupLabel))
      console.log(`OK  ${setupLabel}: Beispiel-Depot, Lebensdaten und Renditebasis leer`)
  } catch (error) {
    fail(setupLabel, `Ablauf abgebrochen: ${String(error.message).split('\n')[0]}`)
  }

  // 2 · Ohne Lebensdaten: beide Angaben genannt, Knopf führt zu den Einstellungen.
  const missingLabel = 'Fehlende Lebensdaten'
  try {
    await openWithdrawal()
    const alert = page.locator('.n-alert', { hasText: 'fehlen noch Angaben' })
    await alert.waitFor({ timeout: 20000 })
    const text = await alert.innerText()
    for (const expected of ['Geburtsdatum', 'Lebenserwartung (90. Perzentil)'])
      if (!text.includes(expected)) fail(missingLabel, `„${expected}“ fehlt im Hinweis`)
    if (!(await result.innerText()).includes('Sobald die Lebensdaten stehen'))
      fail(missingLabel, 'Ergebnis nennt die fehlenden Lebensdaten nicht')
    await alert.getByRole('button', { name: 'Lebensdaten eintragen' }).click()
    await birthInput.waitFor({ timeout: 20000 })
    if (!page.url().includes('tab=life')) fail(missingLabel, `Knopf führt zu ${page.url()}`)
    if (passed(missingLabel)) console.log(`OK  ${missingLabel}: beide genannt, Knopf führt hin`)
  } catch (error) {
    fail(missingLabel, `Ablauf abgebrochen: ${String(error.message).split('\n')[0]}`)
  }

  // 3 · Eintragen; bleibt nach Neuladen und in einem zweiten Browser.
  const lifeLabel = 'Lebensdaten speichern'
  try {
    await birthInput.fill(birthDate)
    await birthInput.press('Enter')
    await fillNumber(expectancyInput, lifeExpectancy)
    if (!(await birthHint.innerText()).includes('Heute bist du'))
      fail(lifeLabel, 'Alter wird nicht genannt')
    await reloadLife()
    const stored = [await birthInput.inputValue(), await expectancyInput.inputValue()]
    if (stored[0] !== birthDate || stored[1] !== lifeExpectancy)
      fail(lifeLabel, `nach Neuladen ${stored.join(' / ')}`)

    const second = await openWindow()
    await signIn(second.page, credentials, 'admin', credentialsPath)
    await second.page.goto(`${origin}/#/settings?tab=life`)
    const secondBirth = second.page.locator('.life__birth-date input')
    await secondBirth.waitFor({ timeout: 20000 })
    await second.page.waitForLoadState('networkidle')
    const elsewhere = [
      await secondBirth.inputValue(),
      await second.page.locator('.life__expectancy input').inputValue(),
    ]
    if (elsewhere[0] !== birthDate || elsewhere[1] !== lifeExpectancy)
      fail(lifeLabel, `im zweiten Browser ${elsewhere.join(' / ')}`)
    await second.context.close()
    if (passed(lifeLabel))
      console.log(`OK  ${lifeLabel}: ${stored.join(' / ')}, auch nach Neuladen und anderswo`)
  } catch (error) {
    fail(lifeLabel, `Ablauf abgebrochen: ${String(error.message).split('\n')[0]}`)
  }

  // 4 + 5 · Basisbetrag und Renditebasis.
  const baseLabel = 'Basisbetrag'
  const basisLabel = 'Renditebasis'
  try {
    await openWithdrawal()
    const base = page.locator('.withdrawal__base')
    const restore = base.getByRole('button', { name: 'Depotwert übernehmen' })
    if (await restore.isVisible()) await restore.click()
    if (!(await base.innerText()).includes('Vorschlag: aktueller Depotwert'))
      fail(baseLabel, 'kein Vorschlag aus dem Depotwert')
    const suggested = await base.locator('input').inputValue()
    if (!suggested || suggested === '0') fail(baseLabel, `Vorschlag „${suggested}“`)

    // Ohne Basis bittet die Seite um eine Wahl.
    const resultText = await result.innerText()
    if (!resultText.includes('Wähle ein Wertpapier'))
      fail(basisLabel, `Ergebnis ohne Basis: „${resultText.slice(0, 120)}“`)

    await chooseBasis(longBasis)
    await page.locator('.withdrawal-kpis').first().waitFor({ timeout: 30000 })
    const line = await page.locator('.withdrawal__basis-line').innerText()
    if (!line.includes(longBasis) || !line.includes('Durchläufe'))
      fail(basisLabel, `Datenbasis „${line}“`)
    if ((await result.innerText()).includes('weniger als 15 Jahre'))
      fail(basisLabel, 'Warnung trotz 25 Jahren Geschichte')
    const gapNote = page.locator('.withdrawal__gaps')
    if (!(await gapNote.count()) || !(await gapNote.innerText()).includes('für 1 Monat.'))
      fail(basisLabel, 'fehlender Monat der Langreihe wird nicht genannt')
    for (const chart of ['value', 'withdrawal']) {
      const area = await page
        .locator(`.withdrawal__chart--${chart} .band-chart__area--primary`)
        .getAttribute('d')
      const median = await page
        .locator(`.withdrawal__chart--${chart} .band-chart__median--primary`)
        .getAttribute('d')
      if (!area || !median) fail(basisLabel, `Diagramm ${chart}: Fläche oder Median fehlt`)
    }
    // Die Beschriftung steht per CSS in Großbuchstaben; verglichen wird der Text.
    const success =
      (await page.locator('.withdrawal__kpis--fixed .kpi').first().textContent()) ?? ''
    if (!success.includes('Reicht bis 95') || !/von 2\s000 Durchläufen/.test(success))
      fail(basisLabel, `Kennzahl „${success.replace(/\s+/g, ' ')}“`)
    if (passed(basisLabel)) console.log(`OK  ${basisLabel}: ${line}`)

    // Überschreiben gilt für die Rechnung, „Depotwert übernehmen“ stellt zurück.
    await fillNumber(base.locator('input'), '500000')
    if (!(await base.innerText()).includes('Selbst festgelegt'))
      fail(baseLabel, 'Überschreiben wird nicht genannt')
    await fillNumber(page.locator('.strategy__rate input'), '4')
    const first = await firstWithdrawal()
    if (!first.includes('20.000')) fail(baseLabel, `erste Entnahme „${first}“ statt 20.000`)
    if (imageDir)
      await page.locator('.withdrawal').screenshot({ path: resolve(imageDir, 'withdrawal.png') })
    await restore.click()
    await page.waitForTimeout(300)
    if (!(await base.innerText()).includes('Vorschlag: aktueller Depotwert'))
      fail(baseLabel, 'Vorschlag nicht wiederhergestellt')
    if ((await base.locator('input').inputValue()) !== suggested)
      fail(baseLabel, `nach Wiederherstellen ${await base.locator('input').inputValue()}`)
    await fillNumber(base.locator('input'), '500000')
    if (passed(baseLabel))
      console.log(`OK  ${baseLabel}: Vorschlag ${suggested}, überschrieben 500000 → ${first}`)
  } catch (error) {
    fail(basisLabel, `Ablauf abgebrochen: ${String(error.message).split('\n')[0]}`)
  }

  // 6 · Inflationsanpassung und Quote.
  const strategyLabel = 'Strategie'
  try {
    const label = page.locator('.strategy__switch-label')
    const switchState = async () =>
      (await page.locator('.strategy__switch [role="switch"]').getAttribute('aria-checked')) ===
      'true'
    if (!(await switchState())) await label.click()
    let ys = await withdrawalMedian()
    if (!(ys[1] < ys[0])) fail(strategyLabel, 'mit Anpassung steigt die Entnahme nicht')
    await label.click()
    await page.waitForTimeout(300)
    if (await switchState()) fail(strategyLabel, 'Klick auf den Text schaltet nicht')
    if (!(await page.locator('.strategy').innerText()).includes('Jedes Jahr derselbe Betrag'))
      fail(strategyLabel, 'Hinweis ohne Anpassung fehlt')
    ys = await withdrawalMedian()
    if (Math.abs(ys[1] - ys[0]) > 0.05)
      fail(strategyLabel, 'ohne Anpassung ändert sich die Entnahme')
    await fillNumber(page.locator('.strategy__rate input'), '5')
    const raised = await firstWithdrawal()
    if (!raised.includes('25.000')) fail(strategyLabel, `bei 5 % „${raised}“ statt 25.000`)
    await fillNumber(page.locator('.strategy__rate input'), '4')
    await label.click()
    if (passed(strategyLabel))
      console.log(`OK  ${strategyLabel}: Anpassung an/aus über den Text, 5 % → ${raised}`)
  } catch (error) {
    fail(strategyLabel, `Ablauf abgebrochen: ${String(error.message).split('\n')[0]}`)
  }

  // 7 · Vergleich und Dynamic Spending mit geänderten Grenzen.
  const compareLabel = 'Vergleich'
  try {
    const choose = (name) => page.locator('.strategy__choice .n-radio', { hasText: name }).click()
    const ceiling = page.locator('.strategy__ceiling input')
    const floor = page.locator('.strategy__floor input')
    const reset = page.getByRole('button', { name: 'Vorgaben wiederherstellen' })
    const figures = async (strategy) =>
      (
        await page.locator(`.withdrawal__kpis--${strategy} .withdrawal-kpis__grid`).innerText()
      ).replace(/\s+/g, ' ')

    await choose('Vergleich')
    if (await reset.isVisible()) await reset.click()
    await page.locator('.withdrawal__kpis--dynamic').waitFor({ timeout: 10000 })
    for (const chart of ['value', 'withdrawal']) {
      const root = page.locator(`.withdrawal__chart--${chart}`)
      for (const tone of ['primary', 'secondary'])
        for (const part of ['area', 'median'])
          if (!(await root.locator(`.band-chart__${part}--${tone}`).getAttribute('d')))
            fail(compareLabel, `Diagramm ${chart}: ${part} ${tone} fehlt`)
      const legend = await root.locator('.band-chart__legend').innerText()
      for (const name of ['x%-Strategie: Median', 'Vanguard Dynamic Spending: Median'])
        if (!legend.includes(name)) fail(compareLabel, `Legende ${chart} ohne „${name}“`)
    }
    const byDefault = await figures('dynamic')
    if (!byDefault.toLowerCase().includes('spanne der jahresentnahme'))
      fail(compareLabel, 'Spanne der Jahresentnahme fehlt')
    if (byDefault === (await figures('fixed')))
      fail(compareLabel, 'mit Vorgaben gleichen sich beide Strategien')

    await fillNumber(ceiling, '0')
    await fillNumber(floor, '0')
    const [fixed, dynamic] = [await figures('fixed'), await figures('dynamic')]
    if (fixed !== dynamic) fail(compareLabel, `Grenzen 0 %: „${dynamic}“ statt „${fixed}“`)

    await reset.click()
    await page.waitForTimeout(300)
    const limits = [await ceiling.inputValue(), await floor.inputValue()]
    if (Number(limits[0]) !== 5 || Number(limits[1]) !== 2.5)
      fail(compareLabel, `Vorgaben nach Wiederherstellen: ${limits.join(' / ')}`)
    if (await reset.isVisible()) fail(compareLabel, 'Knopf bleibt trotz Vorgaben stehen')
    if ((await figures('dynamic')) !== byDefault)
      fail(compareLabel, 'Wiederherstellen ergibt andere Kennzahlen')
    if (imageDir)
      await page
        .locator('.withdrawal')
        .screenshot({ path: resolve(imageDir, 'withdrawal-compare.png') })

    await choose('Dynamic Spending')
    await page.waitForTimeout(300)
    await openWithdrawal()
    await page.reload()
    await page.locator('.withdrawal__kpis--dynamic').waitFor({ timeout: 30000 })
    if (await page.locator('.withdrawal__kpis--fixed').count())
      fail(compareLabel, 'einzeln gewählt steht die x%-Strategie noch da')
    if (await page.locator('.strategy__rate').count())
      fail(compareLabel, 'einzeln gewählt stehen die Felder der x%-Strategie noch da')
    await choose('Vergleich')
    await page.locator('.withdrawal__kpis--fixed').waitFor({ timeout: 10000 })
    if (passed(compareLabel))
      console.log(`OK  ${compareLabel}: beide Strategien, Grenzen 0 % gleich, Vorgaben zurück`)
  } catch (error) {
    fail(compareLabel, `Ablauf abgebrochen: ${String(error.message).split('\n')[0]}`)
  }

  // 8 · Zu kurze Geschichte.
  const shortLabel = 'Kurze Geschichte'
  try {
    await chooseBasis(shortBasis)
    await page.waitForFunction(
      () => document.querySelector('.withdrawal__note')?.textContent?.includes('zu kurz'),
      undefined,
      { timeout: 20000 },
    )
    if (await page.locator('.withdrawal-kpis').count()) fail(shortLabel, 'Kennzahlen trotzdem da')
    await chooseBasis(longBasis)
    await page.locator('.withdrawal-kpis').first().waitFor({ timeout: 30000 })
    if (passed(shortLabel)) console.log(`OK  ${shortLabel}: ${shortBasis} abgewiesen`)
  } catch (error) {
    fail(shortLabel, `Ablauf abgebrochen: ${String(error.message).split('\n')[0]}`)
  }

  // 9 · Mobilansicht.
  const mobileLabel = 'Mobilansicht'
  try {
    await page.setViewportSize(mobileViewport)
    await openWithdrawal()
    await page.locator('.withdrawal-kpis').first().waitFor({ timeout: 30000 })
    await page.waitForTimeout(500)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    if (overflow > 0) fail(mobileLabel, `${overflow} px waagrechtes Scrollen`)
    if (imageDir)
      await page
        .locator('.withdrawal')
        .screenshot({ path: resolve(imageDir, 'withdrawal-mobile.png') })
    if (passed(mobileLabel)) console.log(`OK  ${mobileLabel}: kein waagrechtes Scrollen`)
  } catch (error) {
    fail(mobileLabel, `Ablauf abgebrochen: ${String(error.message).split('\n')[0]}`)
  }
} catch (error) {
  fail('Ablauf', String(error.message).split('\n')[0])
} finally {
  await browser.close()
}

// 10 · Nur Anfragen an StockPortfolio.
const requestLabel = 'Anfragen des Browsers'
for (const entry of foreignRequests) fail(requestLabel, `nicht an StockPortfolio: ${entry}`)
if (passed(requestLabel)) console.log(`OK  ${requestLabel}: nur ${origin}`)

if (failures.length > 0) {
  for (const failure of failures) console.error(`FEHLER  ${failure}`)
  process.exit(1)
}
console.log('Entnahmeseite wie erwartet.')
