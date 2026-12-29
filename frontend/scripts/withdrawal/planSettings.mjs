// Bevorzugte Strategie, Info-Links und eigene Werte des Entnahmeplans.
// Teil von withdrawal-check.mjs; nur importieren, nicht direkt aufrufen.

/** Die bevorzugte Strategie steht allein da, die andere auf Wunsch. */
export async function checkPreferredStrategy(view, label) {
  const { page, origin, fail, capture, openWithdrawal, openCurrent } = view

  // Bevorzugte Strategie: allein sichtbar, die andere auf Wunsch.
  const prefer = async (name) => {
    await page.goto(`${origin}/#/settings?tab=life`)
    const card = page.locator('.preferred-strategy')
    await card.locator('.n-radio', { hasText: name }).click()
    await page.waitForLoadState('networkidle')
    await capture(page, 'withdrawal-preferred-settings.png')
  }
  const shownStrategies = async () => [
    (await page.locator('.plan__fixed, .plan__dynamic').allInnerTexts()).length,
    await page.locator('.plan__table thead th').count(),
  ]
  await prefer('Dynamic Spending')
  await openCurrent()
  await page.reload()
  await page.locator('.plan__row').first().waitFor({ timeout: 20000 })
  if ((await shownStrategies()).join() !== '1,5' || !(await page.locator('.plan__dynamic').count()))
    fail(label, `bevorzugte Strategie nicht allein: ${await shownStrategies()}`)
  if (
    (await page.locator('.plan-rules__rate').count()) ||
    !(await page.locator('.plan-rules__floor').count())
  )
    fail(label, 'Werte des Plans passen nicht zur bevorzugten Strategie')
  await capture(page, 'withdrawal-preferred.png')
  await page.getByRole('button', { name: 'Andere Strategie anzeigen' }).click()
  if ((await shownStrategies()).join() !== '2,6')
    fail(label, `andere Strategie nicht eingeblendet: ${await shownStrategies()}`)
  if (!(await page.locator('.plan__dynamic').textContent()).includes('bevorzugt'))
    fail(label, 'Vermerk „bevorzugt“ fehlt in der Karte')
  await capture(page, 'withdrawal-preferred-both.png')
  await page.getByRole('button', { name: 'Andere Strategie ausblenden' }).click()
  if ((await shownStrategies()).join() !== '1,5') fail(label, 'Ausblenden wirkt nicht')
  await openWithdrawal()
  const marked = page.locator('.withdrawal__kpis--dynamic', { hasText: 'bevorzugt' })
  await marked.waitFor({ timeout: 30000 })
  if (!(await page.locator('.withdrawal__kpis--fixed').count()))
    fail(label, '„Simulation“ zeigt nicht mehr beide Strategien')
  await capture(page, 'withdrawal-preferred-simulate.png')
  await prefer('Keine festgelegt')
}

/** Info-Link je Strategie: abgewiesen, gespeichert, verlinkt, geleert. */
export async function checkInfoLinks(view, label) {
  const { page, origin, fail, capture, openWithdrawal, openCurrent } = view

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
  if (!(await rejection.isVisible())) fail(label, 'javascript: wird nicht abgewiesen')
  await capture(page, 'withdrawal-info-link-settings.png')
  await page.reload()
  await infoField.waitFor({ timeout: 20000 })
  // Die Einstellungen kommen kurz nach dem Aufbau der Seite.
  for (let tries = 0; tries < 20 && !(await infoField.inputValue()); tries += 1)
    await page.waitForTimeout(250)
  if ((await infoField.inputValue()) !== infoUrl)
    fail(label, `Info-Link nach Neuladen „${await infoField.inputValue()}“`)
  for (const [area, open] of [
    ['Dieses Jahr', openCurrent],
    ['Simulation', openWithdrawal],
  ]) {
    await open()
    await infoLinks.first().waitFor({ timeout: 20000 })
    const targets = await infoLinks.evaluateAll((links) => links.map((link) => link.href))
    if (targets.join() !== infoUrl) fail(label, `${area}: Info-Links „${targets}“`)
    await capture(page, `withdrawal-info-link-${area === 'Simulation' ? 2 : 1}.png`)
  }
  await page.goto(`${origin}/#/settings?tab=life`)
  await enterLink('')
  await openCurrent()
  if (await infoLinks.count()) fail(label, 'Info-Link steht nach dem Leeren noch da')
}

/** „Simulation“ verändert den Plan nicht. */
export async function checkSimulationSeparate(view, label, plan) {
  const { page, openWithdrawal, openCurrent, fillNumber } = view
  const { expectAmounts } = plan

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
}

/** Eigene Werte rechts oben; der Knopf kopiert sie in die Simulation (T-208). */
export async function checkOwnRules(view, label, plan) {
  const { page, fail, capture, openWithdrawal, openCurrent, fillNumber } = view
  const { expectAmounts } = plan

  const planRate = page.locator('.plan-rules__rate input')
  const simulated = page.locator('.strategy__rate input')
  const card = await page.locator('.plan__current').boundingBox()
  const own = await page.locator('.plan__own-rules').boundingBox()
  if (own.x < card.x + card.width || Math.abs(own.y - card.y) > 1)
    fail(label, 'Werte des Plans stehen nicht rechts oben')
  // Auf Deutsch getippt: Das Komma zählt als Dezimalzeichen.
  await fillNumber(planRate, '5,5')
  if ((await planRate.inputValue()) !== '5,5')
    fail(label, `Quote mit Komma: „${await planRate.inputValue()}“`)
  await fillNumber(planRate, '5')
  await expectAmounts('Quote des Plans', '25.500', '10.710')
  await page.waitForTimeout(400)
  await openWithdrawal()
  if (!(await simulated.inputValue()).startsWith('6'))
    fail(label, 'geänderter Plan ändert die Simulation')
  await openCurrent()
  await page.reload()
  await page.locator('.plan__row').first().waitFor({ timeout: 20000 })
  await expectAmounts('Quote des Plans nach Neuladen', '25.500', '10.710')
  await page.getByRole('button', { name: 'Werte in die Simulation übernehmen' }).focus()
  await page.keyboard.press('Enter')
  await page.locator('.plan-rules__copy').getByText('Übernommen').waitFor({ timeout: 5000 })
  await capture(page.locator('.withdrawal'), 'withdrawal-plan-rules.png')
  await page.waitForTimeout(400)
  await openWithdrawal()
  if (!(await simulated.inputValue()).startsWith('5'))
    fail(label, `Simulation nach Übernahme „${await simulated.inputValue()}“`)
  await fillNumber(simulated, '4')
  await page.waitForTimeout(400)
  await openCurrent()
  await expectAmounts('Simulation nach Übernahme geändert', '25.500', '10.710')
}
