// Prüft die Seite „Entnahme“ sichtbar im Browser (T-177, T-178, T-188, T-189, T-193, T-195, T-200, T-201, T-202, T-203, T-205, T-207, T-208, T-209, T-210, T-211, T-212, T-213, T-214, T-215, T-216, T-217, T-219, T-220, T-225).
//
// Erwartet wird der Teststack mit synthetischen Konten, ohne --demo-details —
// der Lauf braucht das Papier „T177 Langreihe Welt“ mit 25 Jahren
// Kurshistorie, das es nur im normalen Start gibt:
//   1. Ein leeres Depot bekommt das Beispiel-Depot, damit es einen Depotwert
//      als Vorschlag gibt. Lebensdaten und Renditebasis aus einem früheren
//      Lauf werden geleert.
//   2. Ohne Lebensdaten nennt die Seite beide fehlenden Angaben und führt mit
//      einem Knopf zu Einstellungen → Entnahme.
//   3. Dort werden Geburtsdatum und Lebenserwartung eingetragen; sie stehen
//      nach dem Neuladen und in einem zweiten, frisch angemeldeten Browser
//      noch da.
//   4. Der Basisbetrag schlägt den Depotwert vor; ein überschriebener Betrag
//      gilt (erste Entnahme 4 % davon), das Symbol „Depotwert übernehmen“ stellt den
//      Vorschlag wieder her. Ein Fragezeichen erklärt dort und unter „Dieses
//      Jahr“, dass der aktuelle Depotwert auf Tausender gerundet ist.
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
//      Mit dem Ziel Depoterhalt nennt die Hauptaussage den Anteil dafür, das
//      Diagramm zeigt den Wert, der erhalten bleiben soll, auch am Telefon; die
//      Wahl übersteht das Neuladen, zurück beim Verzehr gelten dieselben Zahlen.
//      Die mögliche Quote erreicht nach der Übernahme die verlangte Sicherheit,
//      0,1 Prozentpunkte mehr verfehlen sie; gibt es keine, sagt es die Seite.
//   8. Simulation: Das Endalter wirkt, ohne die Lebensdaten zu ändern; der
//      Schieberegler ändert die Quote. Der einzelne Verlauf zeigt Verlustjahre
//      und verschiedene Entnahmen, kennzeichnet die Jahre an der Untergrenze
//      und erklärt sie als Text, zeigt Depotwert und tatsächliche Quote
//      (Tastatur, Tooltip und Text; der Tooltip wird je Jahr nachgerechnet), die Schwankung nennt ihre Basis, und
//      das nicht modale Fenster „Parameter“ steht neben dem Ergebnis,
//      bleibt beim Scrollen da und lässt sich schließen.
//      „Neu auslosen“ ändert Verlauf, Kennzahlen und Bänder, eine Quote danach
//      nur die Entnahme; nach dem Neuladen steht die erste Auslosung da.
//      Lädt die App während einer Eingabe nach, bleibt die Eingabe stehen; eine
//      Änderung aus einem zweiten Reiter erscheint ohne Neuladen.
//      Karten und Fenstergruppen klappen mit der Tastatur zu, bleiben nach dem
//      Neuladen zu, lassen die Datenbasis stehen und zeichnen ihre Diagramme
//      nach dem Aufklappen in der aktuellen Breite.
//   9. Dieses Jahr: ohne Plan der Betrag, als begänne die Entnahme heute. Mit
//      Plan stimmen die Beträge an beiden Grenzen, bei fast leerem Depot und
//      nach einer abweichenden Entnahme; der Plan übersteht Neuladen. Seine
//      Werte stehen rechts oben, ändern die Simulation nur über den Knopf und
//      bleiben von ihr unberührt. Ohne Aufzeichnung bietet er den Januarwert als
//      Schätzung an und rechnet erst nach der Übernahme damit; ohne Kurse
//      bleibt er offen, und ein anderes Depot ändert ihn nicht. Ein früheres
//      Startjahr fragt nach seinem Startbetrag und nennt die Jahre ohne
//      Depotwert, und eine eingetragene Inflation wirkt. Eine in den
//      Einstellungen bevorzugte Strategie steht nach dem Neuladen allein da,
//      in Karte und Tabelle; die andere lässt sich ein- und ausblenden, und
//      „Simulation“ kennzeichnet die bevorzugte. Ein Info-Link je
//      Strategie wird nur als Webadresse angenommen, steht nach dem
//      Neuladen in beiden Bereichen und verschwindet mit der Adresse.
//      Die Prognose darunter nennt jedes Jahr bis zur Lebenserwartung, zeichnet
//      bekannte Jahre und Spanne und misst Dynamic Spending an der
//      eingetragenen Entnahme dieses Jahres; bei einem anderen Depot steht
//      statt ihrer ein Hinweis (T-222). Mit drei Jahren Tageswerten eines
//      halb so bewegten Depots nennt sie das Verhältnis und wird schmaler;
//      der Schalter nimmt die Anpassung zurück (T-223). Zuletzt wird der Plan
//      gelöscht.
//  10. Ein Papier mit 60 Tagen Geschichte wird als zu kurz abgewiesen; die
//      Warnung steht auch als Toast da. Dann führt StockInfo zwei Indizes
//      (untergeschoben, der Teststack hat keine): Die Seite rechnet mit dem
//      MSCI ACWI statt mit dem gewählten Papier, der Dividendenzuschlag wirkt,
//      die Wahl des anderen Index übersteht das Neuladen, und sein alter
//      letzter Kurs wird gemeldet. Ohne Index gilt wieder das Papier.
//      Der Index in USD wird mit den Wechselkursen des Teststacks umgerechnet:
//      Die Datenbasis nennt den kürzeren Zeitraum ab 1995 und erklärt
//      die Jahre vor dem Euro. Der Schalter für die Umrechnung zeigt den Index
//      in seiner Währung und übersteht das Neuladen. Ohne Wechselkurse ändern sich die Renditen, und der Hinweis auf
//      fehlende Wechselkursbewegungen erscheint. Zuschlag und Inflation lassen
//      die Börsenjahre des einzelnen Verlaufs stehen; liegt er danach woanders,
//      sagt es ein Hinweis, bis neu ausgelost wird.
//      Fehlt ein Kurs oder Wechselkurs, nennt ein Hinweis in beiden Bereichen
//      die Positionen, ein neuer Plan hält den Teilbetrag nicht fest, und nach
//      „Aktualisieren“ stimmen Depotwert und Entnahme wieder.
//  11. Tablet hoch und quer: Parameter neben dem Ergebnis, Eingaben wirken.
//      Mobilansicht beider Bereiche: kein waagrechtes Scrollen, Fenster
//      „Parameter“ zu; auch in der englischen Oberfläche. Antippen zeigt im
//      einzelnen Verlauf das Jahr unter dem Finger, und es bleibt stehen.
//  12. Der Browser fragt während des ganzen Laufs nur StockPortfolio an.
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

/** Schwankende Monatsschlüsse eines Index, der letzte Kurs `daysAgo` Tage alt. */
function monthlyCloses({ years, daysAgo }) {
  const last = new Date(Date.now() - daysAgo * 86_400_000)
  return Array.from({ length: years * 12 + 1 }, (_, index) => {
    const back = years * 12 - index
    const date = back
      ? new Date(Date.UTC(last.getUTCFullYear(), last.getUTCMonth() - back + 1, 0))
      : last
    const close = 100 * 1.06 ** (index / 12) * (1 + 0.2 * Math.sin(index / 9))
    return { date: date.toISOString().slice(0, 10), close }
  })
}

/** Anfragen an andere Herkünfte als StockPortfolio (Schritt 12). */
const foreignRequests = new Set()

/**
 * Drei Jahre importierte Tageswerte, die halb so stark schwanken wie diese
 * Monatskurse. Mittendrin verdoppelt eine Einzahlung das Depot.
 */
function calmDays(closes, portfolioId) {
  const day = 86_400_000
  const end = Date.now() - 100 * day
  const days = []
  let units = 1000
  let position = 0
  for (let time = end - 3 * 365 * day; time <= end; time += day) {
    const date = new Date(time).toISOString().slice(0, 10)
    while (closes[position + 1]?.date <= date) position += 1
    const price = Math.sqrt(closes[position].close)
    const deposit = days.length === 500 ? units * price : 0
    if (deposit) units *= 2
    days.push({
      key: `${portfolioId}::EUR::${date}`,
      portfolioId,
      date,
      currency: 'EUR',
      total: units * price,
      transfers: deposit,
      imported: true,
    })
  }
  return days
}

const browser = await chromium.launch({
  executablePath: chromePath,
  headless: false,
  args: ['--no-first-run'],
})

/** Neuer Browserkontext, Vorgabe deutsche Oberfläche, Fenster rechts vom Dock. */
async function openWindow(language = 'de', hasTouch = false) {
  const context = await browser.newContext({ viewport, locale: 'de-AT', hasTouch })
  await context.addInitScript(
    (value) => localStorage.setItem('stockportfolio.locale', value),
    language,
  )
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
    await page.goto(`${origin}/#/withdrawal?view=simulate`)
    await result.waitFor({ timeout: 20000 })
    await page.waitForLoadState('networkidle')
  }

  /** Öffnet den Bereich „Dieses Jahr“, die Vorgabe der Seite. */
  async function openCurrent() {
    await page.goto(`${origin}/#/withdrawal`)
    await page.locator('.plan__history').waitFor({ timeout: 20000 })
    await page.waitForLoadState('networkidle')
  }

  /** Löscht den Entnahmeplan über die Rückfrage. */
  async function removePlan() {
    await page.getByRole('button', { name: 'Plan löschen' }).click()
    await page.getByRole('button', { name: 'Löschen', exact: true }).click()
    await page.waitForTimeout(500)
  }

  /** Das Fenster verdeckt weder Ergebnis noch Kopfzeile, und jeder Parameter ist erreichbar. */
  async function expectBeside(label, where) {
    const panel = await page.locator('.withdrawal__parameters').boundingBox()
    const beside = await result.boundingBox()
    if (beside.x + beside.width > panel.x) fail(label, `${where}: Fenster verdeckt das Ergebnis`)
    const topbar = await page.locator('.ux-topbar').boundingBox()
    if (panel.y < topbar.y + topbar.height + 8)
      fail(label, `${where}: Fenster klebt an der Kopfzeile`)
    const last = page.locator('.strategy__floor')
    await page
      .locator('.side-panel__body')
      .evaluate((element) => element.scrollTo(0, element.scrollHeight))
    const [end, statusbar] = [
      await last.boundingBox(),
      await page.locator('.ux-statusbar').boundingBox(),
    ]
    if (end.y + end.height > statusbar.y) fail(label, `${where}: letzte Annahme unter Statusleiste`)
    await page.locator('.side-panel__body').evaluate((element) => element.scrollTo(0, 0))
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    if (overflow > 0) fail(label, `${where}: ${overflow} px waagrechtes Scrollen`)
  }

  /**
   * Zeigt mit der Maus auf das Fragezeichen, bis die Erklärung dasteht.
   * Rückt die Seite beim Nachladen, liegt es nicht mehr unter dem Zeiger.
   */
  async function expectRoundingHint(trigger, label) {
    const explanation = page.getByText('auf volle Tausender gerundet').last()
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await page.mouse.move(0, 0)
      await trigger.hover()
      const shown = await explanation.waitFor({ timeout: 1500 }).then(
        () => true,
        () => false,
      )
      if (shown) {
        // Der Hinweis blendet ein; erst danach ist er auf dem Bild lesbar.
        await page.waitForTimeout(300)
        return
      }
    }
    fail(label, 'Fragezeichen erklärt die Rundung nicht')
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
      await page.locator('.withdrawal__kpis--fixed .kpi').first().locator('.kpi__value').innerText()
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
    await openCurrent()
    if (await page.getByRole('button', { name: 'Plan löschen' }).isVisible()) await removePlan()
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
    const advice = await page.locator('.life__expectancy').innerText()
    for (const part of ['nicht mit der durchschnittlichen', 'jede zehnte Person'])
      if (!advice.includes(part)) fail(lifeLabel, `Beschreibung ohne „${part}“`)
    if (imageDir) await page.screenshot({ path: resolve(imageDir, 'withdrawal-life.png') })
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
    // Ein Endalter aus einem abgebrochenen Lauf zurücknehmen.
    const restoreAge = page.getByRole('button', { name: 'Lebenserwartung übernehmen' })
    if (await restoreAge.isVisible()) await restoreAge.click()
    if (!(await base.innerText()).includes('Vorschlag: aktueller Depotwert'))
      fail(baseLabel, 'kein Vorschlag aus dem Depotwert')
    const suggested = await base.locator('input').inputValue()
    if (!suggested || suggested === '0') fail(baseLabel, `Vorschlag „${suggested}“`)
    // Das Fragezeichen erklärt die Rundung (T-220).
    if (Number(suggested.replace(/\D/g, '')) % 1000) fail(baseLabel, `${suggested} nicht gerundet`)
    await expectRoundingHint(base.locator('.ux-hint__trigger'), baseLabel)
    if (imageDir) await page.screenshot({ path: resolve(imageDir, 'withdrawal-rounded-base.png') })
    await page.mouse.move(0, 0)

    // Ohne Basis bittet die Seite um eine Wahl.
    // Erst der geladene Katalog sagt, ob stattdessen ein Index gilt.
    await result.getByText('Wähle ein Wertpapier').waitFor({ timeout: 20000 })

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
    // Zahl und Text bilden einen Satz, und beide nennen dieselbe Auszählung (T-211).
    const success = (
      await page.locator('.withdrawal__kpis--fixed .withdrawal-kpis__lead').innerText()
    ).replace(/\s+/g, ' ')
    const [, share, depleted] =
      /^(\d+) % der Durchläufe reichen bis 95\. In (\S+(?: \d{3})?)(?: von| der) 2 000 Durchläufen? war das Geld vorher aufgebraucht\./.exec(
        success,
      ) ?? []
    const missed = depleted === 'keinem' ? 0 : Number((depleted ?? '').replace(' ', ''))
    if (Math.floor(100 - missed / 20 + 1e-9) !== Number(share) || success.includes('ausgezahlt'))
      fail(basisLabel, `Hauptaussage „${success}“`)
    if (passed(basisLabel)) console.log(`OK  ${basisLabel}: ${line}`)

    // Überschreiben gilt für die Rechnung, „Depotwert übernehmen“ stellt zurück.
    // Mit Tausenderpunkt getippt (T-225).
    await fillNumber(base.locator('input'), '500.000')
    if (!(await base.innerText()).includes('Selbst festgelegt'))
      fail(baseLabel, 'Überschreiben wird nicht genannt')
    await fillNumber(page.locator('.strategy__rate input'), '4')
    const first = await firstWithdrawal()
    if (!first.includes('20.000')) fail(baseLabel, `erste Entnahme „${first}“ statt 20.000`)
    if (imageDir)
      await page.locator('.withdrawal').screenshot({ path: resolve(imageDir, 'withdrawal.png') })
    // Das Symbol steht rechts neben der Beschriftung und nennt sich im Tooltip.
    const caption = await base.locator('.settings__label').boundingBox()
    const icon = await restore.boundingBox()
    const middle = icon.y + icon.height / 2
    if (
      icon.x < caption.x + caption.width ||
      middle < caption.y ||
      middle > caption.y + caption.height
    )
      fail(baseLabel, 'Symbol steht nicht rechts neben der Beschriftung')
    if ((await restore.innerText()).trim()) fail(baseLabel, 'Knopf zeigt Text statt Symbol')
    if ((await restore.getAttribute('title')) !== 'Depotwert übernehmen')
      fail(baseLabel, 'Symbol ohne Tooltip')
    if (imageDir) await base.screenshot({ path: resolve(imageDir, 'withdrawal-base.png') })
    await restore.focus()
    // Erst jetzt gemessen: Aufnahme und Fokus rollen das Fenster zum Feld.
    const inputTop = (await base.locator('input').boundingBox()).y
    await page.keyboard.press('Enter')
    await page.waitForTimeout(300)
    if (Math.abs((await base.locator('input').boundingBox()).y - inputTop) > 0.5)
      fail(baseLabel, 'Feld springt, wenn das Symbol verschwindet')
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
    const label = page.locator('.strategy__switch .switch-field__label')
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
        await page
          .locator(`.withdrawal__kpis--${strategy}`)
          .locator('.withdrawal-kpis__share, .withdrawal-kpis__grid')
          .allInnerTexts()
      )
        .join(' ')
        .replace(/\s+/g, ' ')

    await choose('Vergleich')
    if (await reset.isVisible()) await reset.click()
    await page.locator('.withdrawal__kpis--dynamic').waitFor({ timeout: 10000 })
    for (const [strategy, sinks] of [
      ['fixed', false],
      ['dynamic', true],
    ]) {
      const lead = page.locator(`.withdrawal__kpis--${strategy} .withdrawal-kpis__lead`)
      if ((await lead.innerText()).includes('kann dabei in schwachen Jahren sinken') !== sinks)
        fail(compareLabel, `${strategy}: Hinweis auf sinkende Entnahme falsch`)
    }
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
    if (!byDefault.toLowerCase().includes('entnahme im schnitt pro jahr'))
      fail(compareLabel, 'Entnahme im Schnitt pro Jahr fehlt')
    if (!byDefault.includes('Median in heutiger Kaufkraft; in schlechten Verläufen'))
      fail(compareLabel, 'Wert für schlechte Verläufe fehlt')
    if (byDefault === (await figures('fixed')))
      fail(compareLabel, 'mit Vorgaben gleichen sich beide Strategien')

    await fillNumber(ceiling, '0')
    await fillNumber(floor, '0')
    const [fixed, dynamic] = [await figures('fixed'), await figures('dynamic')]
    if (fixed !== dynamic) fail(compareLabel, `Grenzen 0 %: „${dynamic}“ statt „${fixed}“`)

    await reset.click()
    await page.waitForTimeout(300)
    const limits = [await ceiling.inputValue(), await floor.inputValue()]
    if (limits[0] !== '5,0' || limits[1] !== '2,5')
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

  // 7 · Ziel: Depoterhalt statt Depotverzehr (T-217).
  const goalLabel = 'Ziel'
  try {
    const choose = (name) => page.locator('.goal .n-radio', { hasText: name }).click()
    const text = async (locator) => (await locator.innerText()).replace(/\s+/g, ' ')
    const result = page.locator('.withdrawal__outcome')
    const leads = page.locator('.withdrawal-kpis__lead')
    const chart = page.locator('.withdrawal__chart--value')
    const target = chart.locator('.band-chart__target')
    if (!(await page.locator('.goal .n-radio--checked').innerText()).includes('Depotverzehr'))
      fail(goalLabel, 'Vorgabe ist nicht Depotverzehr')
    if (await target.count()) fail(goalLabel, 'Linie zum Erhalt schon beim Depotverzehr')
    const before = await text(result)
    const lasting = await leads.allInnerTexts()

    await choose('Depoterhalt')
    await target.waitFor({ timeout: 10000 })
    await page.waitForTimeout(800)
    await page.reload()
    await target.waitFor({ timeout: 30000 })
    const kept = await leads.allInnerTexts()
    if (kept.length !== 2) fail(goalLabel, `${kept.length} statt 2 Hauptaussagen`)
    for (const [index, lead] of kept.entries()) {
      if (!/^\d+ % der Durchläufe erhalten das Depot bis 95\./.test(lead.replace(/\s+/g, ' ')))
        fail(goalLabel, `Hauptaussage „${lead}“`)
      if (parseInt(lead) > parseInt(lasting[index]))
        fail(goalLabel, 'Erhalt gelingt öfter als Verzehr')
    }
    if (
      !(await text(chart.locator('.band-chart__legend'))).includes(
        'Wert, der erhalten bleiben soll',
      )
    )
      fail(goalLabel, 'Legende ohne den Wert, der erhalten bleiben soll')
    // Der Betrag steht an der Kennzahl und im Tooltip des letzten Jahres.
    const needed = /erhalten ist das Depot ab (€ [\d.]+)/.exec(await text(result))?.[1]
    const svg = chart.locator('.band-chart__svg')
    await svg.scrollIntoViewIfNeeded()
    const { width } = await svg.boundingBox()
    await svg.hover({ position: { x: width - 17, y: 100 } })
    const tip = await text(chart.locator('.band-chart__tip'))
    if (!needed || !tip.includes(`Wert, der erhalten bleiben soll ${needed}`))
      fail(goalLabel, `Tooltip „${tip}“ ohne ${needed}`)
    if (imageDir) {
      await chart.screenshot({ path: resolve(imageDir, 'withdrawal-goal-chart.png') })
      await page
        .locator('.withdrawal')
        .screenshot({ path: resolve(imageDir, 'withdrawal-goal.png') })
    }
    await page.mouse.move(0, 0)

    const wide = page.viewportSize()
    await page.setViewportSize(mobileViewport)
    await page.reload()
    await target.waitFor({ timeout: 30000 })
    const overflow = () =>
      page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
    if ((await overflow()) > 0) fail(goalLabel, 'Telefon: waagrechtes Scrollen im Ergebnis')
    if (imageDir)
      await chart.screenshot({ path: resolve(imageDir, 'withdrawal-goal-chart-mobile.png') })
    await page.getByRole('button', { name: 'Parameter anzeigen' }).click()
    await page.locator('.goal').waitFor({ timeout: 10000 })
    if ((await overflow()) > 0) fail(goalLabel, 'Telefon: waagrechtes Scrollen im Fenster')
    if (imageDir) await page.screenshot({ path: resolve(imageDir, 'withdrawal-goal-mobile.png') })
    await page.setViewportSize(wide)
    await page.reload()
    await target.waitFor({ timeout: 30000 })

    await choose('Depotverzehr')
    await target.waitFor({ state: 'detached', timeout: 10000 })
    await page.waitForTimeout(800)
    if ((await text(result)) !== before)
      fail(goalLabel, 'zurück beim Depotverzehr stehen andere Zahlen')
    if (passed(goalLabel))
      console.log(
        `OK  ${goalLabel}: ${kept.map((lead) => parseInt(lead)).join(' / ')} % erhalten ab ${needed}`,
      )
  } catch (error) {
    fail(goalLabel, `Ablauf abgebrochen: ${String(error.message).split('\n')[0]}`)
  }

  // 7 · Mögliche Entnahmequote für das gewählte Ziel (T-219).
  const possibleLabel = 'Mögliche Quote'
  try {
    const goal = (name) => page.locator('.goal .n-radio', { hasText: name }).click()
    const certainty = page.locator('.certainty input')
    const kpis = page.locator('.withdrawal__kpis--fixed')
    const rate = page.locator('.strategy__rate input')
    const line = async (strategy = 'fixed') =>
      (await page.locator(`.withdrawal__kpis--${strategy} .possible-rate`).innerText()).replace(
        /\s+/g,
        ' ',
      )
    const share = async () => parseInt(await kpis.locator('.withdrawal-kpis__share').innerText())
    const pattern =
      /^Damit (\d+) % der Durchläufe das Ziel erreichen, sind höchstens (\d+,\d) % Entnahme möglich: € ([\d.]+) im ersten Jahr\./
    const read = async (strategy) => {
      const text = await line(strategy)
      const [, asked, found, amount] = pattern.exec(text) ?? []
      if (!found) throw new Error(`„${text}“`)
      return { asked, rate: found, amount }
    }
    if ((await certainty.inputValue()) !== '90')
      fail(possibleLabel, `Vorgabe ${await certainty.inputValue()} statt 90`)

    const depleting = await read('fixed')
    await read('dynamic')
    // 500.000 € Basisbetrag aus dem Schritt davor.
    const amount = Math.round(5000 * parseFloat(depleting.rate.replace(',', '.')))
    if (Number(depleting.amount.replaceAll('.', '')) !== amount)
      fail(possibleLabel, `Betrag ${depleting.amount} passt nicht zu ${depleting.rate} %`)
    await kpis.getByRole('button', { name: 'Quote übernehmen' }).click()
    await page.waitForTimeout(400)
    if ((await rate.inputValue()) !== depleting.rate)
      fail(possibleLabel, `übernommen ${await rate.inputValue()} statt ${depleting.rate}`)
    if ((await share()) < 90) fail(possibleLabel, `nur ${await share()} % nach der Übernahme`)
    if (!(await line()).includes('Das ist deine eingestellte Quote.'))
      fail(possibleLabel, 'übernommene Quote wird nicht als eingestellt genannt')
    if (imageDir)
      await page
        .locator('.withdrawal__outcome .settings__card')
        .first()
        .screenshot({ path: resolve(imageDir, 'withdrawal-possible.png') })
    const next = (parseFloat(depleting.rate.replace(',', '.')) + 0.1).toFixed(1).replace('.', ',')
    await fillNumber(rate, next)
    const missed = await kpis.locator('.withdrawal-kpis__note').innerText()
    const failures = Number(/In ([\d\s]+) von/.exec(missed)?.[1].replace(/\s/g, ''))
    if (!(failures > 200)) fail(possibleLabel, `${next} % erreicht die 90 % auch: „${missed}“`)
    await fillNumber(rate, '4')

    // Regler bleiben flüssig: Zeit je Schritt, bis das neue Bild steht. Die Quote
    // löst keine Suche aus, die Obergrenze schon (T-219).
    const pace = {}
    for (const field of ['rate', 'ceiling']) {
      const handle = page.locator(`.strategy__${field} [role="slider"]`)
      await handle.focus()
      pace[field] = await handle.evaluate(async (element) => {
        const start = window.performance.now()
        for (let step = 0; step < 20; step += 1) {
          const code = step % 2 ? 'ArrowLeft' : 'ArrowRight'
          element.dispatchEvent(
            new window.KeyboardEvent('keydown', { key: code, code, bubbles: true }),
          )
          const before = element.getAttribute('aria-valuenow')
          await new Promise((done) => window.requestAnimationFrame(() => setTimeout(done)))
          if (element.getAttribute('aria-valuenow') === before) return Infinity
        }
        return Math.round((window.performance.now() - start) / 20)
      })
      if (pace[field] > 200) fail(possibleLabel, `Regler ${field}: ${pace[field]} ms je Schritt`)
    }

    // Weniger Sicherheit erlaubt mehr; die Wahl übersteht das Neuladen.
    await fillNumber(certainty, '50')
    await page.waitForTimeout(800)
    await page.reload()
    await kpis.waitFor({ timeout: 30000 })
    const relaxed = await read('fixed')
    if (relaxed.asked !== '50' || !(parseFloat(relaxed.rate) >= parseFloat(depleting.rate)))
      fail(possibleLabel, `50 %: ${JSON.stringify(relaxed)}`)

    // Depoterhalt in jedem Durchlauf: Das schafft mit diesen Kursen keine Quote.
    await goal('Depoterhalt')
    await fillNumber(certainty, '100')
    await page.waitForTimeout(300)
    if (!(await line()).startsWith('Mit keiner Entnahmequote erreichen 100 % der Durchläufe'))
      fail(possibleLabel, `ohne mögliche Quote: „${await line()}“`)

    const wide = page.viewportSize()
    await page.waitForTimeout(800)
    await page.setViewportSize(mobileViewport)
    for (const [asked, name] of [
      ['100', 'none'],
      ['50', 'rate'],
    ]) {
      await page.reload()
      await kpis.waitFor({ timeout: 30000 })
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      if (overflow > 0) fail(possibleLabel, `Telefon, ${asked} %: waagrechtes Scrollen`)
      if (imageDir)
        await page
          .locator('.withdrawal__outcome .settings__card')
          .first()
          .screenshot({ path: resolve(imageDir, `withdrawal-possible-${name}-mobile.png`) })
      await page.getByRole('button', { name: 'Parameter anzeigen' }).click()
      await fillNumber(certainty, '50')
      await page.waitForTimeout(800)
    }
    await fillNumber(certainty, '90')
    await goal('Depotverzehr')
    await page.waitForTimeout(800)
    await page.setViewportSize(wide)
    await page.reload()
    await kpis.waitFor({ timeout: 30000 })
    if (passed(possibleLabel))
      console.log(
        `OK  ${possibleLabel}: ${depleting.rate} % bei 90 %, ${relaxed.rate} % bei 50 %, keine beim Erhalt mit 100 %, Regler ${pace.rate} und ${pace.ceiling} ms je Schritt`,
      )
  } catch (error) {
    fail(possibleLabel, `Ablauf abgebrochen: ${String(error.message).split('\n')[0]}`)
  }

  // 8 · Zeitraum, Schieberegler, einzelner Verlauf und Schwankung.
  const courseLabel = 'Simulation'
  try {
    const age = page.locator('.withdrawal__end-age')
    const ageInput = age.locator('input')
    const success = async () =>
      await page.locator('.withdrawal__kpis--fixed .withdrawal-kpis__lead').innerText()
    await fillNumber(ageInput, '80')
    if (!(await success()).includes('reichen bis 80')) fail(courseLabel, 'Endalter 80 wirkt nicht')
    if (!(await age.innerText()).includes(`laut Einstellungen: ${lifeExpectancy}`))
      fail(courseLabel, 'Lebenserwartung der Einstellungen wird nicht genannt')
    await age.getByRole('button', { name: 'Lebenserwartung übernehmen' }).click()
    await page.waitForTimeout(300)
    if (!(await success()).includes(`reichen bis ${lifeExpectancy}`))
      fail(courseLabel, 'Lebenserwartung nicht wiederhergestellt')

    // Über den Namen gesucht: So findet ihn auch ein Screenreader.
    const slider = page
      .locator('.strategy__rate')
      .getByRole('slider', { name: 'Entnahmequote (%)', exact: true })
    await slider.focus()
    for (let step = 0; step < 10; step += 1) await slider.press('ArrowRight')
    await page.waitForTimeout(600)
    const moved = await firstWithdrawal()
    if (!moved.includes('25.000')) fail(courseLabel, `Regler auf 5 %: „${moved}“ statt 25.000`)
    await fillNumber(page.locator('.strategy__rate input'), '4')

    const area = page.locator('.withdrawal__course')
    const pickCourse = async (name) => {
      await area.locator('.n-radio', { hasText: name }).click()
      await page.waitForTimeout(200)
      return {
        bars: await area.locator('.course-chart__bar').count(),
        losses: await area.locator('.course-chart__bar--loss').count(),
        fixed: await area.locator('.course-chart__line--primary').getAttribute('d'),
        dynamic: await area.locator('.course-chart__line--secondary').getAttribute('d'),
      }
    }
    const poor = await pickCourse('Schlecht')
    const good = await pickCourse('Gut')
    if (poor.bars === 0 || poor.losses === 0) fail(courseLabel, 'Verlauf ohne Verlustjahre')
    if (poor.fixed === poor.dynamic) fail(courseLabel, 'beide Strategien entnehmen gleich viel')
    if (poor.dynamic === good.dynamic) fail(courseLabel, 'schlechter und guter Verlauf sind gleich')
    if ((await area.locator('.withdrawal__course-notes li').count()) !== 2)
      fail(courseLabel, 'Spanne je Strategie fehlt')
    await pickCourse('Schlecht')
    const floorMarks = await area.locator('.course-chart__svg .course-chart__mark--floor').count()
    const courseText = await area.innerText()
    if (floorMarks === 0) fail(courseLabel, 'Jahre an der Untergrenze sind nicht gekennzeichnet')
    for (const part of ['Untergrenze mit', 'Untergrenze greift', 'Kaufkraft', '−0,55'])
      if (!courseText.includes(part)) fail(courseLabel, `Untergrenze ohne „${part}“ erklärt`)

    // Depotwert je Strategie, und die Quote im Tooltip ergibt sich aus beiden Beträgen.
    const values = await area.locator('.course-chart__area').count()
    if (values !== 2) fail(courseLabel, `Depotwert für ${values} statt 2 Strategien`)
    // Flächen liegen im Dokument vor den Linien, verdecken also keine Entnahme (T-210).
    const layers = await area
      .locator('.course-chart__area, .course-chart__line')
      .evaluateAll((all) => all.map((path) => path.classList[0].split('__')[1]).join())
    if (layers !== 'area,area,line,line') fail(courseLabel, `Reihenfolge „${layers}“`)
    if ((await area.locator('.course-chart__area--secondary + path[fill^="url"]').count()) !== 1)
      fail(courseLabel, 'zweite Fläche ist nur an der Farbe zu erkennen')
    const axes = await area.locator('.course-chart__axis').allTextContents()
    for (const name of ['Depotwert', 'Entnahme'])
      if (!axes.some((text) => text.trim() === name)) fail(courseLabel, `Achse „${name}“ fehlt`)
    for (const part of [
      'So rechnet die Simulation',
      'Schlecht: Etwa einer von zehn',
      'Mittel: Etwa die Hälfte',
      'Gut: Etwa einer von zehn',
      'x%-Strategie: Depotwert (Fläche, linke Achse)',
      'x%-Strategie: Entnahme (Linie, rechte Achse)',
    ])
      if (!courseText.includes(part)) fail(courseLabel, `Erklärung „${part}“ fehlt`)
    const whole = await page.locator('.withdrawal').innerText()
    if (whole.split('So rechnet die Simulation').length !== 2)
      fail(courseLabel, 'Erklärung der Simulation steht nicht genau einmal da')
    for (const part of ['So könnte es Jahr für Jahr laufen', 'zu Jahresbeginn'])
      if (whole.includes(part)) fail(courseLabel, `„${part}“ steht noch da`)
    for (const [chart, start] of [
      ['value', 'Die Linie zeigt den Depotwert im Median'],
      ['withdrawal', 'Die Linie zeigt, wie viel du im Median pro Jahr'],
    ]) {
      const text = await page
        .locator(`.withdrawal__chart--${chart} .band-chart__explanation`)
        .innerText()
      if (!text.startsWith(start) || !text.includes('in guten und schlechten Verläufen'))
        fail(courseLabel, `Erklärung unter der Legende (${chart}): „${text}“`)
    }
    const years = area.getByRole('slider', { name: 'Börsenrendite, Depotwert und Entnahme' })
    await years.focus()
    // Jedes Jahr aller drei Verläufe nachrechnen, bis jeder Fall vorkam (T-214).
    const readTip = () =>
      area.locator('.course-chart__tip').evaluate((tip) => {
        const number = (text) =>
          Number(
            text
              .replace(/[^\d,−]/g, '')
              .replaceAll('−', '-')
              .replace(',', '.'),
          )
        return [...tip.querySelectorAll('.course-tip__block')].map((block) => ({
          reason: block.querySelector('.course-tip__reason')?.textContent ?? '',
          rows: Object.fromEntries(
            [...block.querySelectorAll('.course-tip__row')].map((row) => {
              const [, amount, note] = [...row.children].map((cell) => cell.textContent)
              return [
                row.className.split('--')[1],
                { amount: number(amount), share: number(note.replace(/^\D+/, '')) },
              ]
            }),
          ),
        }))
      })
    const near = (a, b, tolerance) => Math.abs(a - b) <= tolerance
    const seen = new Set()
    const cases = {
      ceiling: '▲ Obergrenze erreicht',
      floor: '▼ Untergrenze erreicht',
      within: 'Innerhalb des Bandes',
      first: 'Erstes Jahr',
    }
    for (const name of ['Gut', 'Mittel', 'Schlecht']) {
      await pickCourse(name)
      await years.focus()
      await years.press('Home')
      const last = Number(await years.getAttribute('aria-valuemax'))
      for (;;) {
        const current = Number(await years.getAttribute('aria-valuenow'))
        const [fixed, dynamic] = await readTip()
        const where = `Tooltip „${name}“ mit ${current}`
        const { rate, surcharge, withdrawal } = fixed.rows
        if (
          withdrawal &&
          !fixed.reason &&
          !near(rate.amount + surcharge.amount, withdrawal.amount, 2)
        )
          fail(courseLabel, `${where}: Quote und Inflationszuschlag ergeben nicht die Entnahme`)
        const { value, previous, floor, ceiling, rate: quota, withdrawal: paid } = dynamic.rows
        if (paid && !dynamic.reason.startsWith('Das Depot reicht nicht')) {
          const kind = !floor
            ? 'first'
            : quota.amount > ceiling.amount
              ? 'ceiling'
              : quota.amount < floor.amount
                ? 'floor'
                : 'within'
          const due = { first: quota, ceiling, floor, within: quota }[kind]
          // Auf ganze Euro gerundet sind Grenze und Quote am Übergang nicht zu unterscheiden.
          const clear =
            !floor ||
            Math.min(
              Math.abs(quota.amount - ceiling.amount),
              Math.abs(quota.amount - floor.amount),
            ) > 1
          if (clear && !dynamic.reason.startsWith(cases[kind]))
            fail(courseLabel, `${where}: „${dynamic.reason}“ statt „${cases[kind]}“`)
          if (!near(paid.amount, due.amount, 1))
            fail(courseLabel, `${where}: Entnahme ${paid.amount} statt ${due.amount}`)
          if (
            !near(quota.amount, value.amount * 0.04, 1) ||
            !near(paid.share, (paid.amount / value.amount) * 100, 0.06) ||
            (floor &&
              (!near(floor.amount, previous.amount * 0.975, 2) ||
                !near(ceiling.amount, previous.amount * 1.05, 2)))
          )
            fail(courseLabel, `${where} rechnet falsch: ${JSON.stringify(dynamic.rows)}`)
          if (!seen.has(kind) && imageDir)
            await area.screenshot({ path: resolve(imageDir, `withdrawal-tip-${kind}.png`) })
          seen.add(kind)
        }
        const [tipBox, cursorX, svgBox] = await Promise.all([
          area.locator('.course-chart__tip').boundingBox(),
          area.locator('.course-chart__cursor').getAttribute('x1'),
          area.locator('.course-chart__svg').boundingBox(),
        ])
        const line = svgBox.x + Number(cursorX)
        const beside = tipBox.x > line || tipBox.x + tipBox.width < line
        const below = tipBox.y >= svgBox.y + svgBox.height
        if (
          (!beside && !below) ||
          tipBox.x < svgBox.x ||
          tipBox.x + tipBox.width > svgBox.x + svgBox.width
        )
          fail(courseLabel, `${where} verdeckt die Linie oder ragt hinaus`)
        if (current >= last) break
        await years.press('ArrowRight')
      }
    }
    for (const kind of Object.keys(cases))
      if (!seen.has(kind)) fail(courseLabel, `Tooltip: Fall „${cases[kind]}“ kam nicht vor`)
    await years.press('Home')
    await years.press('ArrowRight')
    const spoken = (await years.getAttribute('aria-valuetext')) ?? ''
    for (const part of ['Inflationszuschlag seit Beginn', 'Vorjahr samt Inflation', '% vom Depot'])
      if (!spoken.includes(part)) fail(courseLabel, `vorgelesen wird „${spoken}“`)
    if (!courseText.includes('In diesen Jahren entnimmst du höchstens'))
      fail(courseLabel, 'höchste Quote an der Untergrenze fehlt im Text')
    if (imageDir) await area.screenshot({ path: resolve(imageDir, 'withdrawal-course.png') })
    await years.blur()
    if (imageDir) {
      const setTheme = (name) =>
        page.evaluate((theme) => (document.documentElement.dataset.theme = theme), name)
      const applied = await page.evaluate(() => document.documentElement.dataset.theme)
      for (const theme of ['slate', 'aurora', 'classic']) {
        await setTheme(theme)
        await area.screenshot({ path: resolve(imageDir, `withdrawal-course-${theme}.png`) })
      }
      await setTheme(applied)
    }

    const spread = (await page.locator('.withdrawal__spread').textContent()) ?? ''
    for (const name of [
      `Zwölf-Monats-Renditen von ${longBasis}`,
      'Volatilität',
      'Schlechteste zwölf Monate',
      'Verlustjahre',
    ])
      if (!spread.includes(name)) fail(courseLabel, `Schwankung ohne „${name}“`)

    // Das Fenster steht rechts neben dem Ergebnis, bleibt beim Scrollen da und
    // gibt den Platz frei, wenn es geschlossen wird.
    await expectBeside(courseLabel, '1440 px')
    const panel = page.locator('.withdrawal__parameters')
    const before = await result.boundingBox()
    await panel.getByText('Parameter', { exact: true }).waitFor({ timeout: 5000 })
    await page.getByRole('button', { name: 'Parameter ausblenden' }).waitFor({ timeout: 5000 })
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await page.waitForTimeout(300)
    if ((await panel.boundingBox()).y > 100) fail(courseLabel, 'Fenster scrollt mit der Seite weg')
    await page.evaluate(() => window.scrollTo(0, 0))
    const close = panel.getByRole('button', { name: 'Schließen' })
    if ((await close.innerText()).trim() || (await close.getAttribute('title')) !== 'Schließen')
      fail(courseLabel, 'Schließen ist kein Symbol mit Tooltip')
    await close.focus()
    await page.keyboard.press('Enter')
    await panel.waitFor({ state: 'detached', timeout: 5000 })
    if (await panel.count()) fail(courseLabel, 'Fenster schließt nicht')
    if ((await result.boundingBox()).width <= before.width)
      fail(courseLabel, 'Ergebnis nutzt den frei gewordenen Platz nicht')
    await page.getByRole('button', { name: 'Parameter anzeigen' }).click()
    await panel.waitFor({ timeout: 5000 })
    if (imageDir)
      await page
        .locator('.withdrawal')
        .screenshot({ path: resolve(imageDir, 'withdrawal-simulate.png') })
    if (passed(courseLabel))
      console.log(`OK  ${courseLabel}: Endalter, Regler ${moved}, ${poor.losses} Verlustjahre`)
  } catch (error) {
    fail(courseLabel, `Ablauf abgebrochen: ${String(error.message).split('\n')[0]}`)
  }

  // Durchläufe neu auslosen (T-205, T-207).
  const redrawLabel = 'Neu auslosen'
  try {
    const drawing = async () => {
      await page.waitForTimeout(600)
      const paths = (selector) =>
        page
          .locator(selector)
          .evaluateAll((all) => all.map((path) => path.getAttribute('d')).join())
      const bars = page.locator('.course-chart__bar')
      return {
        bars: await bars.evaluateAll((all) => all.map((bar) => bar.outerHTML).join()),
        course: await paths('.course-chart__line'),
        value: await paths('.withdrawal__chart--value svg path'),
        withdrawal: await paths('.withdrawal__chart--withdrawal svg path'),
        figures: (await page.locator('.withdrawal-kpis').allInnerTexts()).join(),
      }
    }
    const rate = page.locator('.strategy__rate input')
    const first = await drawing()
    const button = page.getByRole('button', { name: 'Neu auslosen', exact: true })
    if (
      (await button.innerText()).trim() ||
      (await button.getAttribute('title')) !== 'Neu auslosen'
    )
      fail(redrawLabel, 'Knopf ist kein Symbol mit Tooltip')
    await button.focus()
    await page.keyboard.press('Enter')
    const second = await drawing()
    for (const part of Object.keys(first))
      if (!first[part] || first[part] === second[part])
        fail(redrawLabel, `„${part}“ bleibt nach dem Auslosen gleich`)
    if (imageDir)
      await page
        .locator('.withdrawal__course')
        .screenshot({ path: resolve(imageDir, 'withdrawal-redraw.png') })

    await fillNumber(rate, '5')
    const changed = await drawing()
    if (changed.bars !== second.bars) {
      const back = changed.bars === first.bars ? ', die Seite zeigt wieder die erste Auslosung' : ''
      fail(redrawLabel, `geänderte Quote ändert die Börsenjahre${back}`)
    }
    if (changed.course === second.course) fail(redrawLabel, 'geänderte Quote wirkt nicht')
    await fillNumber(rate, '4')
    await page.waitForTimeout(600)
    await page.reload()
    await page.locator('.course-chart__bar').first().waitFor({ timeout: 30000 })
    const reloaded = await drawing()
    for (const part of Object.keys(first))
      if (reloaded[part] !== first[part])
        fail(redrawLabel, `„${part}“ ist nach dem Neuladen nicht wie anfangs`)
    if (passed(redrawLabel))
      console.log(
        `OK  ${redrawLabel}: alles neu, Quote ändert die Börse nicht, Neuladen wie anfangs`,
      )
  } catch (error) {
    fail(redrawLabel, `Ablauf abgebrochen: ${String(error.message).split('\n')[0]}`)
  }

  // Nachladen und Änderung im zweiten Reiter überschreiben keine Eingabe (T-212).
  const staleLabel = 'Eingabe während des Nachladens'
  const settingsRoute = '**/api/data/settings/current'
  try {
    const rate = page.locator('.strategy__rate input')
    await fillNumber(rate, '5')
    await page.waitForTimeout(800)
    let held = 0
    await page.route(settingsRoute, async (route) => {
      if (route.request().method() !== 'GET') return route.continue()
      const response = await route.fetch()
      held += 1
      await new Promise((done) => setTimeout(done, 1500))
      return route.fulfill({ response })
    })
    // Wie bei der Rückkehr in den Reiter: Die App lädt alles neu.
    const requested = page.waitForRequest(settingsRoute)
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    await requested
    await fillNumber(rate, '4')
    await page.waitForTimeout(4500)
    if (!held) fail(staleLabel, 'Die App hat nicht nachgeladen')
    if ((await rate.inputValue()) !== '4,0')
      fail(staleLabel, `Quote springt auf „${await rate.inputValue()}“ zurück`)
    await page.unroute(settingsRoute)

    const second = await page.context().newPage()
    await second.goto(`${origin}/#/withdrawal?view=simulate`)
    const secondRate = second.locator('.strategy__rate input')
    await secondRate.waitFor({ timeout: 20000 })
    if ((await secondRate.inputValue()) !== '4,0') fail(staleLabel, 'gespeichert ist nicht 4 %')
    await secondRate.fill('6')
    await secondRate.press('Tab')
    await second.waitForTimeout(2000)
    if ((await rate.inputValue()) !== '6,0')
      fail(staleLabel, 'Änderung aus dem zweiten Reiter kommt nicht an')
    await second.close()
    await page.bringToFront()
    await fillNumber(rate, '4')
    await page.waitForTimeout(800)
    if (passed(staleLabel))
      console.log(`OK  ${staleLabel}: bleibt stehen, der zweite Reiter kommt weiter an`)
  } catch (error) {
    fail(staleLabel, `Ablauf abgebrochen: ${String(error.message).split('\n')[0]}`)
  } finally {
    await page.unroute(settingsRoute)
  }

  // Karten und Fenstergruppen klappen (T-203).
  const foldLabel = 'Ein- und Ausklappen'
  try {
    const cards = [
      'Ergebnis',
      'Ein einzelner Verlauf',
      'Schwankung der Renditebasis',
      'Depotwert im Lauf der Jahre',
      'Entnahme pro Jahr',
    ]
    const groups = [
      'Ziel, Betrag und Zeitraum',
      'Renditen',
      'Strategie und Inflation',
      'x%-Strategie',
      'Vanguard Dynamic Spending',
    ]
    const names = [...cards, ...groups]
    const toggle = (name) => page.getByRole('button', { name, exact: true })
    const contents = [
      '.withdrawal-kpis',
      '.course-chart__svg',
      '.withdrawal__spread',
      '.withdrawal__chart--value',
      '.withdrawal__chart--withdrawal',
      '.withdrawal__base',
      '.withdrawal__basis',
      '.strategy__choice',
      '.strategy__rate',
      '.strategy__floor',
    ]
    const expectAll = async (open, when) => {
      for (const [index, name] of names.entries()) {
        if ((await toggle(name).getAttribute('aria-expanded')) !== String(open))
          fail(foldLabel, `${when}: „${name}“ meldet nicht aria-expanded=${open}`)
        if (!(await toggle(name).isVisible())) fail(foldLabel, `${when}: Kopf „${name}“ fehlt`)
        if ((await page.locator(contents[index]).first().isVisible()) !== open)
          fail(foldLabel, `${when}: Inhalt von „${name}“ ist ${open ? 'versteckt' : 'sichtbar'}`)
      }
      for (const note of ['.withdrawal__basis-line', '.withdrawal__gaps'])
        if (!(await page.locator(note).isVisible())) fail(foldLabel, `${when}: ${note} fehlt`)
    }
    await page.locator('.withdrawal-kpis').first().waitFor({ timeout: 10000 })
    await expectAll(true, 'anfangs')
    for (const name of names) {
      await toggle(name).focus()
      await page.keyboard.press('Enter')
    }
    await expectAll(false, 'nach Enter')
    if (imageDir) await page.screenshot({ path: resolve(imageDir, 'withdrawal-folded.png') })
    await page.reload()
    await page.locator('.withdrawal__basis-line').waitFor({ timeout: 30000 })
    await expectAll(false, 'nach dem Neuladen')

    // Schmaler werden, solange die Diagramme versteckt sind.
    await page.setViewportSize({ width: 1100, height: viewport.height })
    for (const name of names) await toggle(name).click()
    await page.waitForTimeout(300)
    await expectAll(true, 'wieder offen')
    for (const chart of ['.course-chart', '.withdrawal__chart--value']) {
      const drawn = (await page.locator(`${chart} svg`).first().boundingBox()).width
      const space = (
        await page.locator(`${chart}__canvas, ${chart} .band-chart__canvas`).first().boundingBox()
      ).width
      if (Math.abs(drawn - space) > 2) fail(foldLabel, `${chart}: ${drawn} statt ${space} px breit`)
    }
    await page.setViewportSize(viewport)
    if (imageDir)
      await page
        .locator('.withdrawal')
        .screenshot({ path: resolve(imageDir, 'withdrawal-cards.png') })
    if (passed(foldLabel))
      console.log(`OK  ${foldLabel}: ${cards.length} Karten, ${groups.length} Gruppen`)
  } catch (error) {
    fail(foldLabel, `Ablauf abgebrochen: ${String(error.message).split('\n')[0]}`)
    await page.setViewportSize(viewport)
  }

  // 9 · Betrag des laufenden Jahres und Entnahmeplan.
  const planLabel = 'Dieses Jahr'
  const forecastLabel = 'Prognose'
  try {
    const year = new Date().getFullYear()
    const plan = page.locator('.plan__history')
    const amount = async (strategy) =>
      (await page.locator(`.plan__${strategy} .kpi__value`).innerText()).trim()
    const cell = (rowYear, name) =>
      page.locator('.plan__row', { hasText: String(rowYear) }).locator(`.plan__cell-${name} input`)
    const expectAmounts = async (when, fixed, dynamic) => {
      const read = async () => [await amount('fixed'), await amount('dynamic')]
      const matches = ([a, b]) => a.includes(fixed) && b.includes(dynamic)
      let shown = await read()
      // Unter Last steht der neue Betrag erst nach der festen Wartezeit da.
      for (const end = Date.now() + 3000; !matches(shown) && Date.now() < end;) {
        await page.waitForTimeout(100)
        shown = await read()
      }
      const [shownFixed, shownDynamic] = shown
      if (!shownFixed.includes(fixed)) fail(planLabel, `${when}: x% „${shownFixed}“ statt ${fixed}`)
      if (!shownDynamic.includes(dynamic))
        fail(planLabel, `${when}: Dynamic „${shownDynamic}“ statt ${dynamic}`)
    }

    await openCurrent()
    if (!(await plan.innerText()).includes('Noch kein Plan'))
      fail(planLabel, 'Hinweis ohne Plan fehlt')
    const rounded = page.locator('.plan__value .ux-hint__trigger')
    await expectRoundingHint(rounded, planLabel)
    if (imageDir)
      await page.screenshot({ path: resolve(imageDir, 'withdrawal-rounded-current.png') })
    await page.mouse.move(0, 0)
    if ((await amount('fixed')) !== (await amount('dynamic')))
      fail(planLabel, 'ohne Plan sind die ersten Beträge verschieden')
    await plan.getByRole('button', { name: 'Plan mit heutigem Depotwert beginnen' }).click()
    await fillNumber(plan.locator('.plan__start-year input'), String(year - 1))
    // Der heutige Depotwert vom Anlegen darf nicht als Betrag des früheren
    // Jahres stehen bleiben.
    const startAmount = plan.locator('.plan__start-amount input')
    await page.getByText(`Für das Startjahr ${year - 1} fehlt`).waitFor({ timeout: 20000 })
    if ((await startAmount.inputValue()) !== '' || (await amount('fixed')) !== 'offen')
      fail(planLabel, 'Startbetrag eines anderen Jahres übernommen')
    await fillNumber(startAmount, '500000')
    if ((await page.locator('.plan__row').count()) !== 2) fail(planLabel, 'nicht zwei Planjahre')

    // Ohne Januarkurse bittet die Seite um den Eintrag. Im Januar selbst hat der
    // Teststack Kurse aus dem Monat, dann gibt es nichts zu bitten.
    if (new Date().getMonth() > 2) {
      await page.getByText(`Den Depotwert vom Januar ${year} kennt`).waitFor({ timeout: 20000 })
      if ((await amount('value')) !== 'offen' || (await amount('dynamic')) !== 'offen')
        fail(planLabel, 'heutiger Wert statt des unbekannten vom Januar')
      if (imageDir)
        await page
          .locator('.withdrawal')
          .screenshot({ path: resolve(imageDir, 'withdrawal-plan-open.png') })
    }
    // Januarwert ohne Aufzeichnung: Die Testkurse beginnen erst im Herbst, der
    // zweite Browser bekommt deshalb je Papier einen Januarkurs dazu.
    await page.waitForLoadState('networkidle')
    const summer = await openWindow()
    await summer.page.route(/\/api\/stockinfo\/quote\/.*\/daily\?period=max/, async (route) => {
      const response = await route.fetch()
      const points = await response.json()
      const january = { ...points[0], date: `${year}-01-02`, close: points[0].close / 2 }
      const later = points.filter((point) => point.date > january.date)
      await route.fulfill({ response, json: [january, ...later] })
    })
    await signIn(summer.page, credentials, 'admin', credentialsPath)
    // Gespeichert wird leicht verzögert; vorher darf das Fenster nicht zugehen.
    const planSaved = summer.page.waitForResponse(
      (response) =>
        response.request().method() === 'PUT' &&
        (response.request().postData() ?? '').includes('"estimated"'),
      { timeout: 20000 },
    )
    planSaved.catch(() => undefined)
    await summer.page.goto(`${origin}/#/withdrawal`)
    const valueCard = summer.page.locator('.plan__value')
    const estimate = summer.page.locator('.plan__estimate').first()
    await estimate.waitFor({ timeout: 20000 })
    if ((await valueCard.locator('.kpi__value').innerText()).trim() !== 'offen')
      fail(planLabel, 'Schätzung zählt schon vor der Übernahme')
    if (imageDir)
      await summer.page
        .locator('.withdrawal')
        .screenshot({ path: resolve(imageDir, 'withdrawal-plan-estimate.png') })
    await estimate.click()
    await valueCard.getByText('Januar').waitFor({ timeout: 20000 })
    const shownValue = await valueCard.locator('.kpi__value').innerText()
    const valueOrigin = await valueCard.locator('.kpi__hint').innerText()
    if (!valueOrigin.includes('heute') || valueOrigin.endsWith(shownValue.trim()))
      fail(planLabel, `Januarwert „${shownValue}“, Herkunft „${valueOrigin}“`)
    if (imageDir)
      await summer.page
        .locator('.withdrawal')
        .screenshot({ path: resolve(imageDir, 'withdrawal-plan-january.png') })
    if (!(await planSaved).ok()) fail(planLabel, 'Januarwert nicht gespeichert')
    await summer.context.close()

    // Festgehalten im Plan: Der erste Browser kennt keine Januarkurse und zeigt
    // trotzdem denselben Wert.
    await page.reload()
    const currentRow = page.locator('.plan__row', { hasText: String(year) }).first()
    await currentRow.getByText('geschätzt', { exact: true }).waitFor({ timeout: 20000 })
    const kept = await page.locator('.plan__value .kpi__value').innerText()
    if (kept !== shownValue)
      fail(planLabel, `festgehaltener Januarwert „${kept}“ statt „${shownValue}“`)

    // Der Plan gehört zu seinem Depot: Ein anderes ändert daran nichts.
    await page.goto(`${origin}/#/settings?tab=data`)
    const depots = page.locator('.depots__row')
    const ownerName = await depots.first().locator('.depots__name input').inputValue()
    await page.locator('.depots__add .depots__name input').fill('Zweitdepot')
    await page.locator('.depots__add').getByRole('button', { name: 'Anlegen' }).click()
    await depots.nth(1).waitFor({ timeout: 20000 })
    await openCurrent()
    await page.getByText(`Der Plan gehört zum Depot „${ownerName}“`).waitFor({ timeout: 20000 })
    if ((await amount('value')) !== kept.trim())
      fail(planLabel, 'anderes Depot ändert den festgehaltenen Januarwert')
    if (imageDir)
      await page
        .locator('.withdrawal')
        .screenshot({ path: resolve(imageDir, 'withdrawal-plan-other.png') })
    if (!(await page.locator('.forecast__missing').innerText()).includes('zu dem der Plan gehört'))
      fail(forecastLabel, 'anderes Depot: Hinweis statt Prognose fehlt')
    await page.goto(`${origin}/#/settings?tab=data`)
    await page.getByRole('button', { name: 'Wechseln' }).click()
    await page.waitForLoadState('networkidle')
    await page.locator('.depots__row').last().getByRole('button', { name: 'Löschen' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Löschen', exact: true }).click()
    await page.locator('.depots__row').nth(1).waitFor({ state: 'detached', timeout: 20000 })
    await openCurrent()

    await fillNumber(cell(year, 'value'), '400.000')
    await expectAmounts('Einbruch', '20.400', '19.890')
    if (await rounded.count()) fail(planLabel, 'eingetippter Depotwert gilt als gerundet')
    if (!(await page.locator('.plan__limit').innerText()).includes('Untergrenze'))
      fail(planLabel, 'greifende Untergrenze wird nicht genannt')
    await fillNumber(cell(year, 'value'), '700000')
    await expectAmounts('Anstieg', '20.400', '21.420')
    if (!(await page.locator('.plan__limit').innerText()).includes('Obergrenze'))
      fail(planLabel, 'greifende Obergrenze wird nicht genannt')
    await fillNumber(cell(year, 'value'), '10000')
    await expectAmounts('fast leeres Depot', '10.000', '10.000')
    if (!(await page.locator('.plan__limit').innerText()).includes('nur noch'))
      fail(planLabel, 'Deckelung durch den Depotwert wird nicht genannt')
    await fillNumber(cell(year, 'value'), '700000')
    await fillNumber(cell(year - 1, 'withdrawn'), '10.000')
    await expectAmounts('tatsächliche Entnahme', '20.400', '10.710')

    // Prognose (T-222): jedes Jahr bis zur Lebenserwartung, in Diagrammen und Tabelle.
    const forecast = page.locator('.forecast')
    const forecastRows = forecast.locator('.forecast__row')
    await forecastRows.first().waitFor({ timeout: 20000 })
    if ((await forecastRows.count()) !== 5) fail(forecastLabel, 'nicht zuerst fünf Jahre')
    await forecast.getByRole('button', { name: /^Alle Jahre bis/ }).click()
    // Das Jahr des Geburtstags, gleich ob er heuer schon war.
    const lastYear = Number(birthDate.split('.')[2]) + Number(lifeExpectancy)
    const rowYears = (await forecast.locator('.forecast__row th').allInnerTexts()).map(Number)
    if (rowYears[0] !== year + 1 || rowYears.at(-1) !== lastYear)
      fail(forecastLabel, `Jahre ${rowYears[0]} bis ${rowYears.at(-1)} statt bis ${lastYear}`)
    if (rowYears.length !== lastYear - year) fail(forecastLabel, `${rowYears.length} Jahre`)
    if (await forecast.locator('input').count()) fail(forecastLabel, 'Prognose ist bearbeitbar')
    const toNumber = (text) => Number(text.replace(/[^\d]/g, ''))
    // Nach einem vollen Börsenjahr; am Ende ist dieses kleine Depot aufgebraucht.
    const secondValue = forecastRows.nth(1).locator('.forecast__value').first()
    const [low, high] = (await secondValue.locator('.forecast__range').innerText())
      .split(' bis ')
      .map(toNumber)
    const median = toNumber(await secondValue.locator('.forecast__median').innerText())
    if (!(low < median && median < high))
      fail(forecastLabel, `Spanne ${year + 2}: ${low} / ${median} / ${high}`)
    // Zwei bekannte Jahre je Strategie, danach das Band.
    for (const name of ['value', 'withdrawal']) {
      const chart = forecast.locator(`.forecast__chart--${name}`)
      if ((await chart.locator('.band-chart__known').count()) !== 4)
        fail(forecastLabel, `Diagramm ${name}: bekannte Jahre fehlen`)
      if ((await chart.locator('.band-chart__area').count()) !== 2)
        fail(forecastLabel, `Diagramm ${name}: Spanne fehlt`)
    }
    if (!(await forecast.locator('.withdrawal__basis-line').innerText()).includes('Kurshistorie'))
      fail(forecastLabel, 'Datenbasis fehlt')
    if (imageDir) await forecast.screenshot({ path: resolve(imageDir, 'withdrawal-forecast.png') })

    // Dynamic Spending misst sich an dem, was dieses Jahr wirklich entnommen wurde.
    const nextWithdrawal = async () =>
      toNumber(
        await forecastRows
          .first()
          .locator('.forecast__withdrawal .forecast__median')
          .last()
          .innerText(),
      )
    const startText = forecast.locator('.forecast__start')
    if (!(await startText.innerText()).includes('noch keine Entnahme'))
      fail(forecastLabel, 'offene Entnahme wird nicht genannt')
    await fillNumber(cell(year, 'withdrawn'), '1000')
    await startText.getByText('ist eingetragen').waitFor({ timeout: 5000 })
    // 1.000 samt 2 % Inflation und 5 % Obergrenze.
    if ((await nextWithdrawal()) !== 1071)
      fail(forecastLabel, `Entnahme ${year + 1} nach 1.000: ${await nextWithdrawal()} statt 1071`)
    await fillNumber(cell(year, 'withdrawn'), '')
    await startText.getByText('noch keine Entnahme').waitFor({ timeout: 5000 })
    // Schwankung des Depots (T-223): ohne Tageswerte bleibt es bei der des Index,
    // und die Seite sagt es. Ein zweites Fenster bekommt drei Jahre importierte
    // Tageswerte, halb so bewegt wie die Langreihe und mit einer Einzahlung.
    const volatilityLabel = 'Schwankung des Depots'
    const plainHint = await forecast.locator('.withdrawal__volatility').innerText()
    if (!plainHint.includes('24 gemeinsame Monate') || !plainHint.includes(longBasis))
      fail(volatilityLabel, `ohne Tageswerte steht „${plainHint}“`)
    const calm = await openWindow()
    await signIn(calm.page, credentials, 'admin', credentialsPath)
    await calm.page.waitForLoadState('networkidle')
    const closes = await calm.page.evaluate(async () =>
      (await fetch('/api/stockinfo/quote/by-symbol/LONG.DE/daily?period=max')).json(),
    )
    await calm.page.route(/\/api\/data\/snapshots\//, async (route) => {
      // Nur lesen: Die erfundenen Werte dürfen nicht auf den Server.
      if (route.request().method() !== 'GET') return route.abort()
      const response = await route.fetch()
      const resource = await response.json()
      const value = calmDays(closes, resource.resourceId)
      return route.fulfill({ response, json: { ...resource, value } })
    })
    await calm.page.goto(`${origin}/#/withdrawal`)
    await calm.page.reload()
    const calmForecast = calm.page.locator('.forecast')
    const volatility = calmForecast.locator('.withdrawal__volatility')
    await volatility.waitFor({ timeout: 20000 })
    const expectHint = (text) =>
      volatility
        .getByText(text)
        .waitFor({ timeout: 10000 })
        .catch(async () =>
          fail(volatilityLabel, `„${text}“ fehlt: „${await volatility.innerText()}“`),
        )
    await expectHint(`etwa 50 % so stark wie ${longBasis}`)
    await expectHint('Ein- und Auszahlungen sind herausgerechnet')
    await expectHint('kann deshalb zu günstig sein')
    const width = async () => {
      const cellText = await calmForecast.locator('.forecast__range').first().innerText()
      const [from, to] = cellText.split(' bis ').map(toNumber)
      return to - from
    }
    const calmWidth = await width()
    if (imageDir)
      await calmForecast.screenshot({ path: resolve(imageDir, 'withdrawal-volatility.png') })
    await volatility.getByRole('switch').click()
    await expectHint('nicht wie dein Depot')
    const indexWidth = await width()
    if (!(calmWidth < indexWidth * 0.7))
      fail(volatilityLabel, `Spanne ${calmWidth} angepasst, ${indexWidth} wie der Index`)
    await volatility.getByRole('switch').click()
    await expectHint('etwa 50 %')
    await calm.page.waitForTimeout(1000)
    await calm.context.close()
    if (passed(volatilityLabel))
      console.log(`OK  ${volatilityLabel}: Spanne ${calmWidth} statt ${indexWidth}, abschaltbar`)

    if (passed(forecastLabel))
      console.log(`OK  ${forecastLabel}: bis ${lastYear}, Depotwert ${year + 2} ${low} bis ${high}`)
    if (imageDir)
      await page
        .locator('.withdrawal')
        .screenshot({ path: resolve(imageDir, 'withdrawal-plan.png') })

    // Inflation eines Jahres: 8 % statt der angenommenen 2 %.
    const rate = cell(year, 'inflation')
    const assumed = (await rate.getAttribute('placeholder')) ?? ''
    if (!assumed.includes('Annahme 2,0')) fail(planLabel, `geltende Inflation „${assumed}“`)
    await fillNumber(rate, '8,0')
    await expectAmounts('Inflation 8 %', '21.600', '11.340')
    if (!(await page.locator('.plan__rules').innerText()).includes('laut Tabelle'))
      fail(planLabel, '„Gerechnet mit“ nennt die eingetragene Inflation nicht')
    if (imageDir)
      await page
        .locator('.withdrawal')
        .screenshot({ path: resolve(imageDir, 'withdrawal-plan-inflation.png') })
    await fillNumber(rate, '')
    await expectAmounts('Inflation geleert', '20.400', '10.710')

    // Entnahme begann vor den eigenen Daten: Startbetrag und Jahre erfragen.
    const startYear = plan.locator('.plan__start-year input')
    await fillNumber(startYear, String(year - 4))
    await page
      .locator('.plan__open-years', { hasText: `${year - 4}–${year - 2}` })
      .waitFor({ timeout: 20000 })
    if (!(await page.locator('.plan__open-years').innerText()).includes('Depotauszug'))
      fail(planLabel, 'Fundstelle der fehlenden Depotwerte wird nicht genannt')
    if ((await startAmount.inputValue()) !== '') fail(planLabel, 'alter Startbetrag blieb stehen')
    if (imageDir)
      await page
        .locator('.withdrawal')
        .screenshot({ path: resolve(imageDir, 'withdrawal-plan-early.png') })
    // 4 % von 250.000, viermal 2 % Inflation.
    await fillNumber(startAmount, '250.000')
    const early = await amount('fixed')
    if (!early.includes('10.824')) fail(planLabel, `früher Beginn: x% „${early}“ statt 10.824`)
    await fillNumber(startYear, String(year - 1))
    await expectAmounts('Startjahr zurück', '20.400', '10.710')

    // Bevorzugte Strategie: allein sichtbar, die andere auf Wunsch.
    const prefer = async (name) => {
      await page.goto(`${origin}/#/settings?tab=life`)
      const card = page.locator('.preferred-strategy')
      await card.locator('.n-radio', { hasText: name }).click()
      await page.waitForLoadState('networkidle')
      if (imageDir)
        await page.screenshot({ path: resolve(imageDir, 'withdrawal-preferred-settings.png') })
    }
    const shownStrategies = async () => [
      (await page.locator('.plan__fixed, .plan__dynamic').allInnerTexts()).length,
      await page.locator('.plan__table thead th').count(),
    ]
    await prefer('Dynamic Spending')
    await openCurrent()
    await page.reload()
    await page.locator('.plan__row').first().waitFor({ timeout: 20000 })
    if (
      (await shownStrategies()).join() !== '1,5' ||
      !(await page.locator('.plan__dynamic').count())
    )
      fail(planLabel, `bevorzugte Strategie nicht allein: ${await shownStrategies()}`)
    if (
      (await page.locator('.plan-rules__rate').count()) ||
      !(await page.locator('.plan-rules__floor').count())
    )
      fail(planLabel, 'Werte des Plans passen nicht zur bevorzugten Strategie')
    if (imageDir) await page.screenshot({ path: resolve(imageDir, 'withdrawal-preferred.png') })
    await page.getByRole('button', { name: 'Andere Strategie anzeigen' }).click()
    if ((await shownStrategies()).join() !== '2,6')
      fail(planLabel, `andere Strategie nicht eingeblendet: ${await shownStrategies()}`)
    if (!(await page.locator('.plan__dynamic').textContent()).includes('bevorzugt'))
      fail(planLabel, 'Vermerk „bevorzugt“ fehlt in der Karte')
    if (imageDir)
      await page.screenshot({ path: resolve(imageDir, 'withdrawal-preferred-both.png') })
    await page.getByRole('button', { name: 'Andere Strategie ausblenden' }).click()
    if ((await shownStrategies()).join() !== '1,5') fail(planLabel, 'Ausblenden wirkt nicht')
    await openWithdrawal()
    const marked = page.locator('.withdrawal__kpis--dynamic', { hasText: 'bevorzugt' })
    await marked.waitFor({ timeout: 30000 })
    if (!(await page.locator('.withdrawal__kpis--fixed').count()))
      fail(planLabel, '„Simulation“ zeigt nicht mehr beide Strategien')
    if (imageDir)
      await page.screenshot({ path: resolve(imageDir, 'withdrawal-preferred-simulate.png') })
    await prefer('Keine festgelegt')

    // Info-Link je Strategie: abgewiesen, gespeichert, verlinkt, geleert.
    const infoUrl = 'https://example.org/dynamic-spending'
    const infoField = page.locator('.preferred-strategy__link--dynamic input')
    const rejection = page.locator('.preferred-strategy [role="status"]')
    const infoLinks = page.locator('.withdrawal a[target="_blank"]')
    const enterLink = async (value) => {
      await infoField.fill(value)
      await infoField.press('Tab')
      await page.waitForLoadState('networkidle')
    }
    await enterLink(infoUrl)
    await enterLink('javascript:alert(1)')
    if (!(await rejection.isVisible())) fail(planLabel, 'javascript: wird nicht abgewiesen')
    if (imageDir)
      await page.screenshot({ path: resolve(imageDir, 'withdrawal-info-link-settings.png') })
    await page.reload()
    await infoField.waitFor({ timeout: 20000 })
    // Die Einstellungen kommen kurz nach dem Aufbau der Seite.
    for (let tries = 0; tries < 20 && !(await infoField.inputValue()); tries += 1)
      await page.waitForTimeout(250)
    if ((await infoField.inputValue()) !== infoUrl)
      fail(planLabel, `Info-Link nach Neuladen „${await infoField.inputValue()}“`)
    for (const [area, open] of [
      ['Dieses Jahr', openCurrent],
      ['Simulation', openWithdrawal],
    ]) {
      await open()
      await infoLinks.first().waitFor({ timeout: 20000 })
      const targets = await infoLinks.evaluateAll((links) => links.map((link) => link.href))
      if (targets.join() !== infoUrl) fail(planLabel, `${area}: Info-Links „${targets}“`)
      if (imageDir)
        await page.screenshot({
          path: resolve(imageDir, `withdrawal-info-link-${area === 'Simulation' ? 2 : 1}.png`),
        })
    }
    await page.goto(`${origin}/#/settings?tab=life`)
    await enterLink('')
    await openCurrent()
    if (await infoLinks.count()) fail(planLabel, 'Info-Link steht nach dem Leeren noch da')

    // „Simulation“ verändert den Plan nicht.
    await openWithdrawal()
    // Erst nach dem Speichern neu laden, sonst geht die Eingabe unter Last verloren.
    const rateSaved = page.waitForResponse(
      (response) =>
        response.url().includes('/api/data/settings') && response.request().method() === 'PUT',
      { timeout: 10000 },
    )
    await fillNumber(page.locator('.strategy__rate input'), '6')
    await rateSaved
    await openCurrent()
    await page.reload()
    await page.locator('.plan__row').first().waitFor({ timeout: 20000 })
    await page.waitForLoadState('networkidle')
    await expectAmounts('nach Neuladen', '20.400', '10.710')

    // Eigene Werte rechts oben; der Knopf kopiert sie in die Simulation (T-208).
    const planRate = page.locator('.plan-rules__rate input')
    const simulated = page.locator('.strategy__rate input')
    const card = await page.locator('.plan__current').boundingBox()
    const own = await page.locator('.plan__own-rules').boundingBox()
    if (own.x < card.x + card.width || Math.abs(own.y - card.y) > 1)
      fail(planLabel, 'Werte des Plans stehen nicht rechts oben')
    // Auf Deutsch getippt: Das Komma zählt als Dezimalzeichen.
    await fillNumber(planRate, '5,5')
    if ((await planRate.inputValue()) !== '5,5')
      fail(planLabel, `Quote mit Komma: „${await planRate.inputValue()}“`)
    await fillNumber(planRate, '5')
    await expectAmounts('Quote des Plans', '25.500', '10.710')
    await page.waitForTimeout(400)
    await openWithdrawal()
    if (!(await simulated.inputValue()).startsWith('6'))
      fail(planLabel, 'geänderter Plan ändert die Simulation')
    await openCurrent()
    await page.reload()
    await page.locator('.plan__row').first().waitFor({ timeout: 20000 })
    await expectAmounts('Quote des Plans nach Neuladen', '25.500', '10.710')
    await page.getByRole('button', { name: 'Werte in die Simulation übernehmen' }).focus()
    await page.keyboard.press('Enter')
    await page.locator('.plan-rules__copy').getByText('Übernommen').waitFor({ timeout: 5000 })
    if (imageDir)
      await page
        .locator('.withdrawal')
        .screenshot({ path: resolve(imageDir, 'withdrawal-plan-rules.png') })
    await page.waitForTimeout(400)
    await openWithdrawal()
    if (!(await simulated.inputValue()).startsWith('5'))
      fail(planLabel, `Simulation nach Übernahme „${await simulated.inputValue()}“`)
    await fillNumber(simulated, '4')
    await page.waitForTimeout(400)
    await openCurrent()
    await expectAmounts('Simulation nach Übernahme geändert', '25.500', '10.710')

    await openCurrent()
    await removePlan()
    if (!(await plan.innerText()).includes('Noch kein Plan')) fail(planLabel, 'Plan nicht gelöscht')
    if (passed(planLabel))
      console.log(`OK  ${planLabel}: beide Grenzen, tatsächliche Entnahme, eigene Werte, gelöscht`)
  } catch (error) {
    fail(planLabel, `Ablauf abgebrochen: ${String(error.message).split('\n')[0]}`)
  }

  // 10 · Zu kurze Geschichte.
  const shortLabel = 'Kurze Geschichte'
  try {
    await openWithdrawal()
    await chooseBasis(shortBasis)
    await page.waitForFunction(
      () => document.querySelector('.withdrawal__note')?.textContent?.includes('zu kurz'),
      undefined,
      { timeout: 20000 },
    )
    if (await page.locator('.withdrawal-kpis').count()) fail(shortLabel, 'Kennzahlen trotzdem da')
    const toast = page.locator('.n-notification', { hasText: 'Zu wenig Kursdaten' })
    await toast.waitFor({ timeout: 5000 })
    if (!(await toast.innerText()).includes(shortBasis))
      fail(shortLabel, 'Toast nennt das Papier nicht')
    if (imageDir) await page.screenshot({ path: resolve(imageDir, 'withdrawal-toast.png') })
    await chooseBasis(longBasis)
    await page.locator('.withdrawal-kpis').first().waitFor({ timeout: 30000 })
    if (passed(shortLabel)) console.log(`OK  ${shortLabel}: ${shortBasis} abgewiesen`)
  } catch (error) {
    fail(shortLabel, `Ablauf abgebrochen: ${String(error.message).split('\n')[0]}`)
  }

  // 10 · Index aus StockInfo statt des gewählten Papiers.
  const indexLabel = 'Index als Renditebasis'
  try {
    const { page: indexPage, context } = await openWindow()
    await signIn(indexPage, credentials, 'admin', credentialsPath)
    const indexes = [
      { symbol: '^990100-USD-STRD', name: 'MSCI World', years: 50, daysAgo: 30 },
      { symbol: '^892400-USD-STRD', name: 'MSCI ACWI', years: 38, daysAgo: 1 },
    ]
    await indexPage.route('**/api/stockinfo/instruments', async (route) => {
      const response = await route.fetch()
      const papers = await response.json()
      const listings = indexes.map(({ symbol, name }) => ({
        ...papers[0],
        listing_id: symbol,
        identity: { kind: 'index', index_symbol: symbol },
        isin: null,
        symbol,
        name,
        type: 'index',
        currency: 'USD',
      }))
      return route.fulfill({ response, json: [...listings, ...papers] })
    })
    await indexPage.route('**/api/stockinfo/quote/by-symbol/*/daily*', (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname)
      const index = indexes.find(({ symbol }) => path.includes(symbol))
      return index ? route.fulfill({ json: monthlyCloses(index) }) : route.continue()
    })
    const line = indexPage.locator('.withdrawal__basis-line')
    const reload = async () => {
      await indexPage.goto(`${origin}/#/withdrawal?view=simulate`)
      await indexPage.reload()
      await line.waitFor({ timeout: 30000 })
    }
    await reload()
    const suggested = await line.innerText()
    if (!suggested.includes('MSCI ACWI') || suggested.includes(longBasis))
      fail(indexLabel, `Datenbasis „${suggested}“`)
    if (!suggested.includes('2,0 % Dividendenzuschlag'))
      fail(indexLabel, `Zuschlag fehlt: „${suggested}“`)
    const source = await indexPage.locator('.withdrawal__spread-source').innerText()
    for (const part of ['MSCI ACWI', 'Umgerechnet von USD in EUR', '2,0 % Dividendenzuschlag'])
      if (!source.includes(part)) fail(indexLabel, `Schwankung ohne „${part}“: „${source}“`)
    if (await indexPage.locator('.withdrawal__outdated').count())
      fail(indexLabel, 'Kurs von gestern gilt als veraltet')
    if (imageDir) await indexPage.screenshot({ path: resolve(imageDir, 'withdrawal-index.png') })

    const worst = indexPage.locator('.spread, .withdrawal__course').first()
    const before = await worst.innerText()

    // Wechselkurse des Teststacks beginnen im Januar 1995, der Index früher.
    if (!suggested.includes('Umgerechnet von USD in EUR'))
      fail(indexLabel, `Umrechnung fehlt: „${suggested}“`)
    if (
      !/Kurshistorie \d+\.0?1\.(19)?95 bis/.test(suggested) ||
      !suggested.includes('Kurse gibt es von')
    )
      fail(indexLabel, `verkürzter Zeitraum fehlt: „${suggested}“`)
    if (/[a-z]\.[A-Z]/.test(suggested)) fail(indexLabel, `Leerzeichen fehlt: „${suggested}“`)
    if (
      !suggested.includes('Vor 1999 gab es den Euro noch nicht') ||
      !suggested.includes('der D-Mark')
    )
      fail(indexLabel, `Zeit vor dem Euro wird nicht erklärt: „${suggested}“`)
    if ((await indexPage.locator('.withdrawal__result').innerText()).includes('DEM'))
      fail(indexLabel, 'Kürzel DEM steht noch da')
    const unconverted = indexPage.locator('.withdrawal__unconverted')
    if (await unconverted.count()) fail(indexLabel, 'Hinweis trotz Umrechnung')

    // Umrechnung abschalten: ganze Kurshistorie, keine Warnung, übersteht das Neuladen.
    const convert = indexPage.locator('.withdrawal__convert [role="switch"]')
    const setConversion = async (enabled) => {
      await convert.focus()
      await indexPage.keyboard.press('Space')
      await indexPage.waitForTimeout(1000)
      if ((await convert.getAttribute('aria-checked')) !== String(enabled))
        fail(indexLabel, `Umrechnung lässt sich nicht ${enabled ? 'ein' : 'aus'}schalten`)
    }
    await setConversion(false)
    await reload()
    const own = await line.innerText()
    if (!own.includes('Renditen in USD, ohne Wechselkurse') || own.includes('Umgerechnet'))
      fail(indexLabel, `ohne Umrechnung „${own}“`)
    if (!own.includes('(38 Jahre)')) fail(indexLabel, `Kurshistorie bleibt verkürzt: „${own}“`)
    if (await unconverted.count()) fail(indexLabel, 'abgeschaltete Umrechnung gilt als Fehler')
    if ((await worst.innerText()) === before) fail(indexLabel, 'Schalter ändert die Renditen nicht')
    if (imageDir)
      await indexPage.screenshot({ path: resolve(imageDir, 'withdrawal-index-own.png') })
    await setConversion(true)

    const fxRoute = '**/api/stockinfo/fx/history*'
    await indexPage.route(fxRoute, (route) =>
      route.fulfill({
        status: 404,
        json: { code: 'fx_pair_not_found', params: { base: 'USD', quote: 'EUR' } },
      }),
    )
    await reload()
    if (
      !(await unconverted.count()) ||
      !(await unconverted.innerText()).includes('keine Wechselkursbewegungen')
    )
      fail(indexLabel, 'ohne Wechselkurse fehlt der Hinweis')
    if (
      !(await indexPage.locator('.withdrawal__convert').innerText()).includes(
        'Liegen Wechselkurse vor',
      )
    )
      fail(indexLabel, 'Text am Schalter widerspricht dem Hinweis')
    if ((await line.innerText()).includes('Umgerechnet'))
      fail(indexLabel, 'Umrechnung genannt, obwohl Wechselkurse fehlen')
    if ((await worst.innerText()) === before)
      fail(indexLabel, 'Umrechnung ändert die Renditen nicht')
    if (imageDir)
      await indexPage.screenshot({ path: resolve(imageDir, 'withdrawal-index-unconverted.png') })
    await indexPage.unroute(fxRoute)
    await reload()
    if ((await worst.innerText()) !== before) fail(indexLabel, 'Umrechnung kommt nicht wieder')

    // Zuschlag und Inflation lassen die Börsenjahre stehen (T-213).
    const dividend = indexPage.locator('.withdrawal__dividend input')
    const inflation = indexPage.locator('.strategy__inflation input')
    const shift = indexPage.locator('.course__shift')
    const set = async (input, value) => {
      await input.fill(value)
      await input.press('Tab')
      await indexPage.waitForTimeout(400)
    }
    const showCourse = async (name) => {
      await indexPage.locator('.withdrawal__course .n-radio', { hasText: name }).click()
      await indexPage.waitForTimeout(200)
    }
    const returnBars = () =>
      indexPage
        .locator('.course-chart__bar')
        .evaluateAll((all) =>
          all.map(
            (bar) =>
              Number(bar.getAttribute('height')) *
              (bar.classList.contains('course-chart__bar--loss') ? -1 : 1),
          ),
        )
    /** Gleiche Börsenjahre: Alle Balken sind nur gemeinsam verschoben oder skaliert. */
    const sameYears = (a, b) => {
      const low = a.indexOf(Math.min(...a))
      const high = a.indexOf(Math.max(...a))
      const scale = (b[high] - b[low]) / (a[high] - a[low])
      return a.every((value, year) => Math.abs(b[low] + (value - a[low]) * scale - b[year]) < 1.5)
    }
    const shown = {}
    for (const name of ['Gut', 'Mittel', 'Schlecht']) {
      await showCourse(name)
      shown[name] = await returnBars()
    }
    if (sameYears(shown.Schlecht, shown.Gut))
      fail(indexLabel, 'Vergleich der Börsenjahre taugt nicht')
    await set(dividend, '2,1')
    if (!sameYears(shown.Schlecht, await returnBars()))
      fail(indexLabel, 'Zuschlag 2,1 statt 2,0 % ändert die Börsenjahre')
    if (await shift.count()) fail(indexLabel, 'Hinweis schon bei kleiner Änderung')
    await set(dividend, '4')
    await set(inflation, '10')
    const hints = []
    for (const name of ['Gut', 'Mittel', 'Schlecht']) {
      await showCourse(name)
      if (!sameYears(shown[name], await returnBars()))
        fail(indexLabel, `Zuschlag 4 % und Inflation 10 % ändern die Börsenjahre („${name}“)`)
      if (await shift.count()) hints.push(`${name}: ${await shift.innerText()}`)
    }
    if (!hints.length || !hints.every((text) => /tragen \d+\s%/.test(text)))
      fail(indexLabel, `Hinweis auf verschobenen Verlauf: „${hints.join(' | ')}“`)
    else await showCourse(hints[0].split(':')[0])
    if (imageDir)
      await indexPage
        .locator('.withdrawal__course')
        .screenshot({ path: resolve(imageDir, 'withdrawal-course-shift.png') })
    await indexPage.getByRole('button', { name: 'Neu auslosen', exact: true }).click()
    await indexPage.waitForTimeout(400)
    if (await shift.count()) fail(indexLabel, 'Hinweis bleibt nach dem Auslosen stehen')
    await set(inflation, '2')
    await dividend.fill('0')
    await dividend.press('Tab')
    await indexPage.waitForTimeout(500)
    if ((await line.innerText()).includes('Dividendenzuschlag'))
      fail(indexLabel, 'Zuschlag 0 wird weiter genannt')
    if ((await worst.innerText()) === before) fail(indexLabel, 'Zuschlag ändert die Renditen nicht')

    const select = indexPage.locator('.withdrawal__basis .n-base-selection')
    await select.click()
    const options = indexPage.locator('.n-base-select-option')
    await options.first().waitFor({ timeout: 10000 })
    if ((await options.count()) !== 2) fail(indexLabel, `${await options.count()} statt 2 zur Wahl`)
    await options.filter({ hasText: 'MSCI World' }).click()
    // Länger als die Wartezeit vor dem Speichern.
    await indexPage.waitForTimeout(1000)
    await reload()
    const chosen = await line.innerText()
    if (!chosen.includes('MSCI World')) fail(indexLabel, `nach dem Neuladen „${chosen}“`)
    const outdated = indexPage.locator('.withdrawal__outdated')
    if (!(await outdated.count()) || !(await outdated.innerText()).includes('veraltet'))
      fail(indexLabel, 'veralteter Index wird nicht gemeldet')
    if (imageDir)
      await indexPage.screenshot({ path: resolve(imageDir, 'withdrawal-index-outdated.png') })

    // Zurück zum Vorschlag, damit ein zweiter Lauf dieselbe Ausgangslage hat.
    await select.click()
    await options.filter({ hasText: 'MSCI ACWI' }).click()
    await indexPage.waitForTimeout(1000)

    await indexPage.unrouteAll({ behavior: 'wait' })
    await reload()
    const fallback = await line.innerText()
    if (await convert.count()) fail(indexLabel, 'Schalter trotz gleicher Währung')
    if (!fallback.includes(longBasis) || fallback.includes('Dividendenzuschlag'))
      fail(indexLabel, `ohne Index „${fallback}“`)
    await context.close()
    if (passed(indexLabel)) console.log(`OK  ${indexLabel}: ${suggested}`)
  } catch (error) {
    fail(indexLabel, `Ablauf abgebrochen: ${String(error.message).split('\n')[0]}`)
  }

  // 10 · Fehlender Kurs oder Wechselkurs: Der Depotwert ist nur ein Teilbetrag (T-216).
  const partialLabel = 'Unvollständiger Depotwert'
  try {
    // EQQQ aus dem Beispiel-Depot: einmal ohne Kurs, einmal in USD ohne Wechselkurs.
    const gapIsin = 'IE0032077012'
    const fixedKpis = '.withdrawal__kpis--fixed'
    const firstAmount = async (target) => {
      await target.locator(fixedKpis).waitFor({ timeout: 30000 })
      const value = target.locator(`${fixedKpis} .kpi__value`).first()
      return Number((await value.innerText()).replace(/\D/g, ''))
    }
    await openWithdrawal()
    const adopt = page.getByRole('button', { name: 'Depotwert übernehmen', exact: true })
    if (await adopt.count()) await adopt.click()
    await page.waitForTimeout(800)
    const complete = await firstAmount(page)
    if (await page.locator('.withdrawal__partial').count())
      fail(partialLabel, 'Hinweis trotz vollständiger Kurse')

    for (const [kind, reason] of [
      ['quote', 'Ohne Kurs: '],
      ['rate', 'Ohne Wechselkurs: '],
    ]) {
      // Frischer Browser: Er kennt noch keinen Kurs, der die Lücke verdeckt.
      const { page: gapPage, context } = await openWindow()
      let broken = true
      await gapPage.route(/\/api\/stockinfo\/fx\?/, (route) =>
        broken ? route.fulfill({ status: 503, json: {} }) : route.continue(),
      )
      const gapQuote = new RegExp(`/api/stockinfo/(quote|refresh)/${gapIsin}$`)
      await gapPage.route(gapQuote, async (route) => {
        if (!broken) return route.continue()
        if (kind === 'quote') return route.fulfill({ status: 404, json: {} })
        const response = await route.fetch()
        return route.fulfill({ response, json: { ...(await response.json()), currency: 'USD' } })
      })
      await signIn(gapPage, credentials, 'admin', credentialsPath)
      const notice = gapPage.locator('.withdrawal__partial')

      await gapPage.goto(`${origin}/#/withdrawal?view=simulate`)
      await notice.waitFor({ timeout: 30000 })
      const text = await notice.innerText()
      if (!text.includes(reason)) fail(partialLabel, `„${reason}“ fehlt: „${text}“`)
      const partial = await firstAmount(gapPage)
      if (!(partial > 0 && partial < complete))
        fail(partialLabel, `${kind}: ${partial} statt eines Teils von ${complete}`)
      await gapPage
        .locator('.withdrawal__parameters')
        .getByRole('button', { name: 'Schließen' })
        .click()
      if (!(await notice.isVisible())) fail(partialLabel, 'Hinweis hängt am Parameterfenster')
      if (imageDir)
        await gapPage.screenshot({ path: resolve(imageDir, `withdrawal-partial-${kind}.png`) })

      await gapPage.goto(`${origin}/#/withdrawal`)
      await notice.waitFor({ timeout: 30000 })
      if (!(await gapPage.getByRole('button', { name: 'Plan ohne Startbetrag beginnen' }).count()))
        fail(partialLabel, 'Plan hielte den Teilbetrag fest')
      await gapPage.setViewportSize(mobileViewport)
      const overflow = await gapPage.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      if (overflow > 0) fail(partialLabel, `390 px: ${overflow} px waagrechtes Scrollen`)
      if (imageDir)
        await gapPage.screenshot({
          path: resolve(imageDir, `withdrawal-partial-${kind}-mobile.png`),
        })
      await gapPage.setViewportSize(viewport)

      // Der Rat im Hinweis muss helfen: Aktualisieren macht den Depotwert vollständig.
      broken = false
      await gapPage.getByRole('button', { name: 'Aktualisieren', exact: true }).click()
      await notice.waitFor({ state: 'detached', timeout: 30000 })
      await gapPage.goto(`${origin}/#/withdrawal?view=simulate`)
      const repaired = await firstAmount(gapPage)
      if (repaired !== complete)
        fail(partialLabel, `${kind}: nach dem Aktualisieren ${repaired} statt ${complete}`)
      await context.close()
    }
    // Die folgenden Schritte rechnen wieder mit dem festen Betrag.
    await fillNumber(page.locator('.withdrawal__base input'), '500000')
    await page.waitForTimeout(800)
    if (passed(partialLabel))
      console.log(`OK  ${partialLabel}: genannt in beiden Bereichen, nach Aktualisieren weg`)
  } catch (error) {
    fail(partialLabel, `Ablauf abgebrochen: ${String(error.message).split('\n')[0]}`)
  }

  // 11 · Tablet hoch und quer.
  const tabletLabel = 'Tablet'
  try {
    for (const size of [
      { width: 768, height: 1024 },
      { width: 1024, height: 768 },
    ]) {
      const where = `${size.width} px`
      await page.setViewportSize(size)
      await openWithdrawal()
      await page.locator('.withdrawal-kpis').first().waitFor({ timeout: 30000 })
      await page.waitForTimeout(300)
      await expectBeside(tabletLabel, where)
      await fillNumber(page.locator('.strategy__rate input'), '5')
      const raised = await firstWithdrawal()
      if (!raised.includes('25.000')) fail(tabletLabel, `${where}: „${raised}“ statt 25.000`)
      await fillNumber(page.locator('.strategy__rate input'), '4')
      if (imageDir)
        await page.screenshot({ path: resolve(imageDir, `withdrawal-tablet-${size.width}.png`) })
    }
    if (passed(tabletLabel)) console.log(`OK  ${tabletLabel}: 768 und 1024 px nebeneinander`)
  } catch (error) {
    fail(tabletLabel, `Ablauf abgebrochen: ${String(error.message).split('\n')[0]}`)
  }

  // 11 · Mobilansicht.
  const mobileLabel = 'Mobilansicht'
  try {
    await page.setViewportSize(mobileViewport)
    await openWithdrawal()
    // Der Reload setzt den Anfangszustand für diese Breite.
    await page.reload()
    await page.locator('.withdrawal-kpis').first().waitFor({ timeout: 30000 })
    await page.waitForTimeout(500)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    if (overflow > 0) fail(mobileLabel, `${overflow} px waagrechtes Scrollen`)
    if (await page.locator('.withdrawal__parameters').count())
      fail(mobileLabel, 'Fenster verdeckt das Ergebnis schon beim Öffnen')
    if (imageDir)
      await page
        .locator('.withdrawal')
        .screenshot({ path: resolve(imageDir, 'withdrawal-mobile.png') })
    await openCurrent()
    await page.getByRole('button', { name: 'Plan mit heutigem Depotwert beginnen' }).click()
    await page.locator('.forecast__row').first().waitFor({ timeout: 20000 })
    const planOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    if (planOverflow > 0) fail(mobileLabel, `Plan: ${planOverflow} px waagrechtes Scrollen`)
    const tops = await page
      .locator('.plan__current, .plan__own-rules, .plan__history')
      .evaluateAll((cards) => cards.map((card) => card.getBoundingClientRect().top))
    if (tops.length !== 3 || tops[0] >= tops[1] || tops[1] >= tops[2])
      fail(mobileLabel, 'Werte des Plans stehen nicht zwischen Betrag und Tabelle')
    if (imageDir)
      await page
        .locator('.withdrawal')
        .screenshot({ path: resolve(imageDir, 'withdrawal-plan-mobile.png') })

    const english = await openWindow('en', true)
    await signIn(english.page, credentials, 'admin', credentialsPath)
    await english.page.setViewportSize(mobileViewport)
    for (const [query, heading, ready] of [
      ['', 'Possible withdrawal', '.plan__history'],
      ['', 'Show all years until', '.forecast__chart--withdrawal'],
      ['?view=simulate', 'A single course', '.withdrawal__course'],
      ['?view=simulate', 'Simulation', '.withdrawal__floor-reason'],
    ]) {
      await english.page.goto(`${origin}/#/withdrawal${query}`)
      await english.page.locator(ready).waitFor({ timeout: 30000 })
      if (!(await english.page.locator('.withdrawal').innerText()).includes(heading))
        fail(mobileLabel, `EN: „${heading}“ fehlt`)
      const excess = await english.page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      if (excess > 0) fail(mobileLabel, `EN ${heading}: ${excess} px waagrechtes Scrollen`)
      if (ready !== '.withdrawal__course') continue
      const chart = english.page.locator('.course-chart__svg')
      await chart.scrollIntoViewIfNeeded()
      const { width } = await chart.boundingBox()
      const titles = await english.page.locator('.course-chart__axis').evaluateAll((all) =>
        all
          .filter((text) => text.textContent.includes('(EUR)'))
          .map((text) => text.getBoundingClientRect())
          .map(({ left, right }) => ({ left, right })),
      )
      if (titles.length !== 2 || titles[0].right >= titles[1].left)
        fail(mobileLabel, `EN: Achsentitel überdecken sich: ${JSON.stringify(titles)}`)
      for (const share of [0.4, 0.6, 0.8]) {
        const x = Math.round(width * share)
        await chart.tap({ position: { x, y: 200 } })
        await english.page.waitForTimeout(200)
        const cursor = english.page.locator('.course-chart__cursor')
        const shown = (await cursor.count()) ? Number(await cursor.getAttribute('x1')) : null
        const tip = english.page.locator('.course-chart__tip')
        // Eine Jahresspalte ist am Telefon rund 10 px breit.
        if (shown === null || Math.abs(shown - x) > 10 || !(await tip.count()))
          fail(mobileLabel, `Antippen bei ${x} px zeigt das Jahr bei ${shown} px`)
        else if ((await tip.boundingBox()).y < (await chart.boundingBox()).y + 100)
          fail(mobileLabel, 'Tooltip verdeckt am Telefon das Diagramm')
        const over = await english.page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        )
        if (over > 0) fail(mobileLabel, `Tooltip: ${over} px waagrechtes Scrollen`)
      }
      if (imageDir) {
        await english.page
          .locator(ready)
          .screenshot({ path: resolve(imageDir, 'withdrawal-course-mobile.png') })
      }
    }
    if (!(await english.page.getByRole('button', { name: 'Draw again', exact: true }).count()))
      fail(mobileLabel, 'EN: „Draw again“ fehlt')
    // Klappköpfe sind mit dem Finger auch am Rand zu treffen (T-203).
    const heads = english.page.locator('.withdrawal__outcome .section__toggle')
    await english.page.getByRole('button', { name: 'Show parameters' }).tap()
    await english.page.getByRole('button', { name: 'Hide parameters' }).waitFor({ timeout: 5000 })
    await english.page
      .locator('.withdrawal__parameters')
      .getByText('Parameters', { exact: true })
      .waitFor({ timeout: 5000 })
    const groupHeads = english.page.locator('.withdrawal__parameters .section__toggle')
    for (const [locator, content] of [
      [groupHeads, '.withdrawal__base'],
      [heads, '.withdrawal-kpis'],
    ]) {
      await locator.first().waitFor({ timeout: 10000 })
      for (const head of await locator.all()) {
        const { height } = await head.boundingBox()
        if (height < 44)
          fail(mobileLabel, `Klappkopf „${await head.innerText()}“: ${height} px hoch`)
      }
      const first = locator.first()
      const body = english.page.locator(content).first()
      for (const [y, open] of [
        [2, false],
        [42, true],
      ]) {
        await first.tap({ position: { x: 60, y } })
        await english.page.waitForTimeout(200)
        if ((await body.isVisible()) !== open)
          fail(mobileLabel, `Tippen bei ${y} px klappt „${await first.innerText()}“ nicht`)
      }
      // Zugeklappte Köpfe liegen am engsten; ihre Trefferflächen überlappen nicht.
      for (const head of await locator.all()) await head.tap()
      const boxes = await Promise.all((await locator.all()).map((head) => head.boundingBox()))
      for (const [index, box] of boxes.slice(1).entries())
        if (box.y < boxes[index].y + boxes[index].height - 0.5)
          fail(mobileLabel, `Klappköpfe ${index + 1} und ${index + 2} überlappen`)
      if (imageDir)
        await english.page.screenshot({
          path: resolve(imageDir, `withdrawal-heads-${content.slice(1)}.png`),
        })
      if (locator === groupHeads)
        await english.page
          .locator('.withdrawal__parameters')
          .getByRole('button', { name: 'Close' })
          .tap()
    }
    await removePlan()
    await english.context.close()
    if (passed(mobileLabel))
      console.log(`OK  ${mobileLabel}: kein waagrechtes Scrollen, Klappköpfe mit dem Finger`)
  } catch (error) {
    fail(mobileLabel, `Ablauf abgebrochen: ${String(error.message).split('\n')[0]}`)
  }
} catch (error) {
  fail('Ablauf', String(error.message).split('\n')[0])
} finally {
  await browser.close()
}

// 12 · Nur Anfragen an StockPortfolio.
const requestLabel = 'Anfragen des Browsers'
for (const entry of foreignRequests) fail(requestLabel, `nicht an StockPortfolio: ${entry}`)
if (passed(requestLabel)) console.log(`OK  ${requestLabel}: nur ${origin}`)

if (failures.length > 0) {
  for (const failure of failures) console.error(`FEHLER  ${failure}`)
  process.exit(1)
}
console.log('Entnahmeseite wie erwartet.')
