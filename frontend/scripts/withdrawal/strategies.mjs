// Strategien und ihr Vergleich.
// Teil von withdrawal-check.mjs; nur importieren, nicht direkt aufrufen.

/** Inflationsanpassung und Quote der x%-Strategie. */
export async function checkStrategy(view) {
  const { page, check, fail, fillNumber, firstWithdrawal, withdrawalMedian } = view

  await check('Strategie', async (label) => {
    const caption = page.locator('.strategy__switch .switch-field__label')
    const switchState = async () =>
      (await page.locator('.strategy__switch [role="switch"]').getAttribute('aria-checked')) ===
      'true'
    if (!(await switchState())) await caption.click()
    let ys = await withdrawalMedian()
    if (!(ys[1] < ys[0])) fail(label, 'mit Anpassung steigt die Entnahme nicht')
    await caption.click()
    await page.waitForTimeout(300)
    if (await switchState()) fail(label, 'Klick auf den Text schaltet nicht')
    if (!(await page.locator('.strategy').innerText()).includes('Jedes Jahr derselbe Betrag'))
      fail(label, 'Hinweis ohne Anpassung fehlt')
    ys = await withdrawalMedian()
    if (Math.abs(ys[1] - ys[0]) > 0.05) fail(label, 'ohne Anpassung ändert sich die Entnahme')
    await fillNumber(page.locator('.strategy__rate input'), '5')
    const raised = await firstWithdrawal()
    if (!raised.includes('25.000')) fail(label, `bei 5 % „${raised}“ statt 25.000`)
    await fillNumber(page.locator('.strategy__rate input'), '4')
    await caption.click()
    return `Anpassung an/aus über den Text, 5 % → ${raised}`
  })
}

/** Wählt eine Strategie oder den Vergleich. */
const choose = (page, name) => page.locator('.strategy__choice .n-radio', { hasText: name }).click()

/** Kennzahlen einer Strategie als ein Text. */
async function figures(page, strategy) {
  const texts = await page
    .locator(`.withdrawal__kpis--${strategy}`)
    .locator('.withdrawal-kpis__share, .withdrawal-kpis__grid')
    .allInnerTexts()
  return texts.join(' ').replace(/\s+/g, ' ')
}

/** Beide Strategien stehen in Hauptaussage, Diagrammen und Legende. */
async function checkBothShown(view, label) {
  const { page, fail } = view

  for (const [strategy, sinks] of [
    ['fixed', false],
    ['dynamic', true],
  ]) {
    const lead = page.locator(`.withdrawal__kpis--${strategy} .withdrawal-kpis__lead`)
    if ((await lead.innerText()).includes('kann dabei in schwachen Jahren sinken') !== sinks)
      fail(label, `${strategy}: Hinweis auf sinkende Entnahme falsch`)
  }
  for (const chart of ['value', 'withdrawal']) {
    const root = page.locator(`.withdrawal__chart--${chart}`)
    for (const tone of ['primary', 'secondary'])
      for (const part of ['area', 'median'])
        if (!(await root.locator(`.band-chart__${part}--${tone}`).getAttribute('d')))
          fail(label, `Diagramm ${chart}: ${part} ${tone} fehlt`)
    const legend = await root.locator('.band-chart__legend').innerText()
    for (const name of ['x%-Strategie: Median', 'Vanguard Dynamic Spending: Median'])
      if (!legend.includes(name)) fail(label, `Legende ${chart} ohne „${name}“`)
  }
}

/** Mit Grenzen von 0 % gleichen sich die Strategien; die Vorgaben kommen zurück. */
async function checkLimits(view, label) {
  const { page, fail, capture, fillNumber } = view

  const ceiling = page.locator('.strategy__ceiling input')
  const floor = page.locator('.strategy__floor input')
  const reset = page.getByRole('button', { name: 'Vorgaben wiederherstellen' })
  const byDefault = await figures(page, 'dynamic')
  if (!byDefault.toLowerCase().includes('entnahme im schnitt pro jahr'))
    fail(label, 'Entnahme im Schnitt pro Jahr fehlt')
  if (!byDefault.includes('Median in heutiger Kaufkraft; in schlechten Verläufen'))
    fail(label, 'Wert für schlechte Verläufe fehlt')
  if (byDefault === (await figures(page, 'fixed')))
    fail(label, 'mit Vorgaben gleichen sich beide Strategien')

  await fillNumber(ceiling, '0')
  await fillNumber(floor, '0')
  const [fixed, dynamic] = [await figures(page, 'fixed'), await figures(page, 'dynamic')]
  if (fixed !== dynamic) fail(label, `Grenzen 0 %: „${dynamic}“ statt „${fixed}“`)

  await reset.click()
  await page.waitForTimeout(300)
  const limits = [await ceiling.inputValue(), await floor.inputValue()]
  if (limits[0] !== '5,0' || limits[1] !== '2,5')
    fail(label, `Vorgaben nach Wiederherstellen: ${limits.join(' / ')}`)
  if (await reset.isVisible()) fail(label, 'Knopf bleibt trotz Vorgaben stehen')
  if ((await figures(page, 'dynamic')) !== byDefault)
    fail(label, 'Wiederherstellen ergibt andere Kennzahlen')
  await capture(page.locator('.withdrawal'), 'withdrawal-compare.png')
}

/** Einzeln gewählt steht nur diese Strategie da, auch nach dem Neuladen. */
async function checkSingleStrategy(view, label) {
  const { page, fail, openWithdrawal } = view

  await choose(page, 'Dynamic Spending')
  await page.waitForTimeout(300)
  await openWithdrawal()
  await page.reload()
  await page.locator('.withdrawal__kpis--dynamic').waitFor({ timeout: 30000 })
  if (await page.locator('.withdrawal__kpis--fixed').count())
    fail(label, 'einzeln gewählt steht die x%-Strategie noch da')
  if (await page.locator('.strategy__rate').count())
    fail(label, 'einzeln gewählt stehen die Felder der x%-Strategie noch da')
  await choose(page, 'Vergleich')
  await page.locator('.withdrawal__kpis--fixed').waitFor({ timeout: 10000 })
}

/** Vergleich beider Strategien und Dynamic Spending mit geänderten Grenzen. */
export async function checkComparison(view) {
  const { page, check } = view

  await check('Vergleich', async (label) => {
    const reset = page.getByRole('button', { name: 'Vorgaben wiederherstellen' })
    await choose(page, 'Vergleich')
    if (await reset.isVisible()) await reset.click()
    await page.locator('.withdrawal__kpis--dynamic').waitFor({ timeout: 10000 })
    await checkBothShown(view, label)
    await checkLimits(view, label)
    await checkSingleStrategy(view, label)
    return 'beide Strategien, Grenzen 0 % gleich, Vorgaben zurück'
  })
}
