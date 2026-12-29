// Unvollständiger Depotwert.
// Teil von withdrawal-check.mjs; nur importieren, nicht direkt aufrufen.
import { viewport, mobileViewport, horizontalOverflow } from './page.mjs'

/** Fehlt ein Kurs oder Wechselkurs, nennt die Seite den Teilbetrag (T-216). */
export async function checkPartialValue(view) {
  const { page, origin, check, fail, capture, openWindow, signIn, openWithdrawal, fillNumber } =
    view

  await check('Unvollständiger Depotwert', async (label) => {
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
      fail(label, 'Hinweis trotz vollständiger Kurse')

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
      await signIn(gapPage)
      const notice = gapPage.locator('.withdrawal__partial')

      await gapPage.goto(`${origin}/#/withdrawal?view=simulate`)
      await notice.waitFor({ timeout: 30000 })
      const text = await notice.innerText()
      if (!text.includes(reason)) fail(label, `„${reason}“ fehlt: „${text}“`)
      const partial = await firstAmount(gapPage)
      if (!(partial > 0 && partial < complete))
        fail(label, `${kind}: ${partial} statt eines Teils von ${complete}`)
      await gapPage
        .locator('.withdrawal__parameters')
        .getByRole('button', { name: 'Schließen' })
        .click()
      if (!(await notice.isVisible())) fail(label, 'Hinweis hängt am Parameterfenster')
      await capture(gapPage, `withdrawal-partial-${kind}.png`)

      await gapPage.goto(`${origin}/#/withdrawal`)
      await notice.waitFor({ timeout: 30000 })
      if (!(await gapPage.getByRole('button', { name: 'Plan ohne Startbetrag beginnen' }).count()))
        fail(label, 'Plan hielte den Teilbetrag fest')
      await gapPage.setViewportSize(mobileViewport)
      const overflow = await horizontalOverflow(gapPage)
      if (overflow > 0) fail(label, `390 px: ${overflow} px waagrechtes Scrollen`)
      await capture(gapPage, `withdrawal-partial-${kind}-mobile.png`)
      await gapPage.setViewportSize(viewport)

      // Der Rat im Hinweis muss helfen: Aktualisieren macht den Depotwert vollständig.
      broken = false
      await gapPage.getByRole('button', { name: 'Aktualisieren', exact: true }).click()
      await notice.waitFor({ state: 'detached', timeout: 30000 })
      await gapPage.goto(`${origin}/#/withdrawal?view=simulate`)
      const repaired = await firstAmount(gapPage)
      if (repaired !== complete)
        fail(label, `${kind}: nach dem Aktualisieren ${repaired} statt ${complete}`)
      await context.close()
    }
    // Die folgenden Schritte rechnen wieder mit dem festen Betrag.
    await fillNumber(page.locator('.withdrawal__base input'), '500000')
    await page.waitForTimeout(800)
    return 'genannt in beiden Bereichen, nach Aktualisieren weg'
  })
}
