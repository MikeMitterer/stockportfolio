// Auslosen, Nachladen und Klappen im Bereich „Simulation“.
// Teil von withdrawal-check.mjs; nur importieren, nicht direkt aufrufen.
import { viewport } from './page.mjs'

/** Durchläufe neu auslosen (T-205, T-207). */
export async function checkRedraw(view) {
  const { page, check, fail, capture, fillNumber } = view

  await check('Neu auslosen', async (label) => {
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
      fail(label, 'Knopf ist kein Symbol mit Tooltip')
    await button.focus()
    await page.keyboard.press('Enter')
    const second = await drawing()
    for (const part of Object.keys(first))
      if (!first[part] || first[part] === second[part])
        fail(label, `„${part}“ bleibt nach dem Auslosen gleich`)
    await capture(page.locator('.withdrawal__course'), 'withdrawal-redraw.png')

    await fillNumber(rate, '5')
    const changed = await drawing()
    if (changed.bars !== second.bars) {
      const back = changed.bars === first.bars ? ', die Seite zeigt wieder die erste Auslosung' : ''
      fail(label, `geänderte Quote ändert die Börsenjahre${back}`)
    }
    if (changed.course === second.course) fail(label, 'geänderte Quote wirkt nicht')
    await fillNumber(rate, '4')
    await page.waitForTimeout(600)
    await page.reload()
    await page.locator('.course-chart__bar').first().waitFor({ timeout: 30000 })
    const reloaded = await drawing()
    for (const part of Object.keys(first))
      if (reloaded[part] !== first[part])
        fail(label, `„${part}“ ist nach dem Neuladen nicht wie anfangs`)
    return 'alles neu, Quote ändert die Börse nicht, Neuladen wie anfangs'
  })
}

/** Nachladen und Änderung im zweiten Reiter überschreiben keine Eingabe (T-212). */
export async function checkReloadDuringInput(view) {
  const { page, origin, check, fail, fillNumber } = view

  const settingsRoute = '**/api/data/settings/current'
  await check('Eingabe während des Nachladens', async (label) => {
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
      if (!held) fail(label, 'Die App hat nicht nachgeladen')
      if ((await rate.inputValue()) !== '4,0')
        fail(label, `Quote springt auf „${await rate.inputValue()}“ zurück`)
      await page.unroute(settingsRoute)

      const second = await page.context().newPage()
      await second.goto(`${origin}/#/withdrawal?view=simulate`)
      const secondRate = second.locator('.strategy__rate input')
      await secondRate.waitFor({ timeout: 20000 })
      if ((await secondRate.inputValue()) !== '4,0') fail(label, 'gespeichert ist nicht 4 %')
      await secondRate.fill('6')
      await secondRate.press('Tab')
      await second.waitForTimeout(2000)
      if ((await rate.inputValue()) !== '6,0')
        fail(label, 'Änderung aus dem zweiten Reiter kommt nicht an')
      await second.close()
      await page.bringToFront()
      await fillNumber(rate, '4')
      await page.waitForTimeout(800)
      return 'bleibt stehen, der zweite Reiter kommt weiter an'
    } finally {
      await page.unroute(settingsRoute)
    }
  })
}

/** Karten und Fenstergruppen klappen (T-203). */
export async function checkFolding(view) {
  const { page, check, fail, capture } = view

  await check(
    'Ein- und Ausklappen',
    async (label) => {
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
            fail(label, `${when}: „${name}“ meldet nicht aria-expanded=${open}`)
          if (!(await toggle(name).isVisible())) fail(label, `${when}: Kopf „${name}“ fehlt`)
          if ((await page.locator(contents[index]).first().isVisible()) !== open)
            fail(label, `${when}: Inhalt von „${name}“ ist ${open ? 'versteckt' : 'sichtbar'}`)
        }
        for (const note of ['.withdrawal__basis-line', '.withdrawal__gaps'])
          if (!(await page.locator(note).isVisible())) fail(label, `${when}: ${note} fehlt`)
      }
      await page.locator('.withdrawal-kpis').first().waitFor({ timeout: 10000 })
      await expectAll(true, 'anfangs')
      for (const name of names) {
        await toggle(name).focus()
        await page.keyboard.press('Enter')
      }
      await expectAll(false, 'nach Enter')
      await capture(page, 'withdrawal-folded.png')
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
        if (Math.abs(drawn - space) > 2) fail(label, `${chart}: ${drawn} statt ${space} px breit`)
      }
      await page.setViewportSize(viewport)
      await capture(page.locator('.withdrawal'), 'withdrawal-cards.png')
      return `${cards.length} Karten, ${groups.length} Gruppen`
    },
    () => page.setViewportSize(viewport),
  )
}
