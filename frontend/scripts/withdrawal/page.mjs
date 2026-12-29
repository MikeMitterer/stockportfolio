// Feste Angaben und Handgriffe für alle Themen der Prüfung „Entnahme“.
// Teil von withdrawal-check.mjs; nur importieren, nicht direkt aufrufen.

export const viewport = { width: 1440, height: 1000 }
export const mobileViewport = { width: 390, height: 844 }

/** Papier mit langer Geschichte und eines mit 60 Tagen im Testdienst. */
export const longBasis = 'T177 Langreihe Welt'
export const shortBasis = 'Vanguard FTSE All-World'

// So tippt man es in der deutschen Oberfläche; gespeichert wird `1961-06-15`.
export const birthDate = '15.06.1961'
export const lifeExpectancy = '95'

/** Senkrechte Lage der Punkte eines SVG-Pfads `M x y L x y …`. */
function pathYs(path) {
  return [...(path ?? '').matchAll(/[ML]\s*-?[\d.]+\s+(-?[\d.]+)/g)].map((match) =>
    Number(match[1]),
  )
}

/** Um wie viele Pixel die Seite breiter ist als das Fenster. */
export function horizontalOverflow(page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
}

/**
 * Handgriffe auf der Seite „Entnahme“ in einem angemeldeten Fenster.
 *
 * @param stack Ergebnis von `prepareCheck`.
 * @param page  Seite, auf der alle Themen nacheinander laufen.
 */
export function createWithdrawalView(stack, page) {
  const { origin, fail } = stack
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
    const overflow = await horizontalOverflow(page)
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

  return {
    ...stack,
    page,
    birthHint,
    birthInput,
    expectancyInput,
    result,
    openLife,
    reloadLife,
    openWithdrawal,
    openCurrent,
    removePlan,
    expectBeside,
    expectRoundingHint,
    fillNumber,
    chooseBasis,
    firstWithdrawal,
    withdrawalMedian,
  }
}
