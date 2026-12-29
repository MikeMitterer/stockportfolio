// Tablet und Mobilansicht.
// Teil von withdrawal-check.mjs; nur importieren, nicht direkt aufrufen.
import { mobileViewport, horizontalOverflow } from './page.mjs'

/** Tablet hoch und quer: Parameter neben dem Ergebnis, Eingaben wirken. */
export async function checkTablet(view) {
  const { page, check, fail, capture, openWithdrawal, expectBeside, fillNumber, firstWithdrawal } =
    view

  await check('Tablet', async (label) => {
    for (const size of [
      { width: 768, height: 1024 },
      { width: 1024, height: 768 },
    ]) {
      const where = `${size.width} px`
      await page.setViewportSize(size)
      await openWithdrawal()
      await page.locator('.withdrawal-kpis').first().waitFor({ timeout: 30000 })
      await page.waitForTimeout(300)
      await expectBeside(label, where)
      await fillNumber(page.locator('.strategy__rate input'), '5')
      const raised = await firstWithdrawal()
      if (!raised.includes('25.000')) fail(label, `${where}: „${raised}“ statt 25.000`)
      await fillNumber(page.locator('.strategy__rate input'), '4')
      await capture(page, `withdrawal-tablet-${size.width}.png`)
    }
    return '768 und 1024 px nebeneinander'
  })
}

/** Beide Bereiche am Telefon ohne waagrechtes Scrollen; beginnt einen Plan. */
async function checkGermanPhone(view, label) {
  const { page, fail, capture, openWithdrawal, openCurrent } = view

  await page.setViewportSize(mobileViewport)
  await openWithdrawal()
  // Der Reload setzt den Anfangszustand für diese Breite.
  await page.reload()
  await page.locator('.withdrawal-kpis').first().waitFor({ timeout: 30000 })
  await page.waitForTimeout(500)
  const overflow = await horizontalOverflow(page)
  if (overflow > 0) fail(label, `${overflow} px waagrechtes Scrollen`)
  if (await page.locator('.withdrawal__parameters').count())
    fail(label, 'Fenster verdeckt das Ergebnis schon beim Öffnen')
  await capture(page.locator('.withdrawal'), 'withdrawal-mobile.png')
  await openCurrent()
  await page.getByRole('button', { name: 'Plan mit heutigem Depotwert beginnen' }).click()
  await page.locator('.forecast__row').first().waitFor({ timeout: 20000 })
  const planOverflow = await horizontalOverflow(page)
  if (planOverflow > 0) fail(label, `Plan: ${planOverflow} px waagrechtes Scrollen`)
  const tops = await page
    .locator('.plan__current, .plan__own-rules, .plan__history')
    .evaluateAll((cards) => cards.map((card) => card.getBoundingClientRect().top))
  if (tops.length !== 3 || tops[0] >= tops[1] || tops[1] >= tops[2])
    fail(label, 'Werte des Plans stehen nicht zwischen Betrag und Tabelle')
  await capture(page.locator('.withdrawal'), 'withdrawal-plan-mobile.png')
}

/** Die Achsentitel des Verlaufs überdecken sich nicht. */
async function checkAxisTitles(view, label, page) {
  const { fail } = view

  const chart = page.locator('.course-chart__svg')
  await chart.scrollIntoViewIfNeeded()
  const titles = await page.locator('.course-chart__axis').evaluateAll((all) =>
    all
      .filter((text) => text.textContent.includes('(EUR)'))
      .map((text) => text.getBoundingClientRect())
      .map(({ left, right }) => ({ left, right })),
  )
  if (titles.length !== 2 || titles[0].right >= titles[1].left)
    fail(label, `EN: Achsentitel überdecken sich: ${JSON.stringify(titles)}`)
}

/** Antippen zeigt das Jahr unter dem Finger, und der Tooltip steht unter dem Diagramm. */
async function checkChartTaps(view, label, page) {
  const { fail, capture } = view

  const chart = page.locator('.course-chart__svg')
  const { width } = await chart.boundingBox()
  for (const share of [0.4, 0.6, 0.8]) {
    const x = Math.round(width * share)
    await chart.tap({ position: { x, y: 200 } })
    await page.waitForTimeout(200)
    const cursor = page.locator('.course-chart__cursor')
    const shown = (await cursor.count()) ? Number(await cursor.getAttribute('x1')) : null
    const tip = page.locator('.course-chart__tip')
    // Eine Jahresspalte ist am Telefon rund 10 px breit.
    if (shown === null || Math.abs(shown - x) > 10 || !(await tip.count()))
      fail(label, `Antippen bei ${x} px zeigt das Jahr bei ${shown} px`)
    else if ((await tip.boundingBox()).y < (await chart.boundingBox()).y + 100)
      fail(label, 'Tooltip verdeckt am Telefon das Diagramm')
    const over = await horizontalOverflow(page)
    if (over > 0) fail(label, `Tooltip: ${over} px waagrechtes Scrollen`)
  }
  await capture(page.locator('.withdrawal__course'), 'withdrawal-course-mobile.png')
}

/** Beide Bereiche auf Englisch, ohne waagrechtes Scrollen. */
async function checkEnglishPages(view, label, page) {
  const { origin, fail } = view

  for (const [query, heading, ready] of [
    ['', 'Possible withdrawal', '.plan__history'],
    ['', 'Show all years until', '.forecast__chart--withdrawal'],
    ['?view=simulate', 'A single course', '.withdrawal__course'],
    ['?view=simulate', 'Simulation', '.withdrawal__floor-reason'],
  ]) {
    await page.goto(`${origin}/#/withdrawal${query}`)
    await page.locator(ready).waitFor({ timeout: 30000 })
    if (!(await page.locator('.withdrawal').innerText()).includes(heading))
      fail(label, `EN: „${heading}“ fehlt`)
    const excess = await horizontalOverflow(page)
    if (excess > 0) fail(label, `EN ${heading}: ${excess} px waagrechtes Scrollen`)
    if (ready === '.withdrawal__course') {
      await checkAxisTitles(view, label, page)
      await checkChartTaps(view, label, page)
    }
  }
  if (!(await page.getByRole('button', { name: 'Draw again', exact: true }).count()))
    fail(label, 'EN: „Draw again“ fehlt')
}

/** Klappköpfe sind hoch genug, am Rand zu treffen und überlappen zugeklappt nicht. */
async function checkSectionHeads(view, label, page, locator, content) {
  const { fail, capture } = view

  await locator.first().waitFor({ timeout: 10000 })
  for (const head of await locator.all()) {
    const { height } = await head.boundingBox()
    if (height < 44) fail(label, `Klappkopf „${await head.innerText()}“: ${height} px hoch`)
  }
  const first = locator.first()
  const body = page.locator(content).first()
  for (const [y, open] of [
    [2, false],
    [42, true],
  ]) {
    await first.tap({ position: { x: 60, y } })
    await page.waitForTimeout(200)
    if ((await body.isVisible()) !== open)
      fail(label, `Tippen bei ${y} px klappt „${await first.innerText()}“ nicht`)
  }
  // Zugeklappte Köpfe liegen am engsten; ihre Trefferflächen überlappen nicht.
  for (const head of await locator.all()) await head.tap()
  const boxes = await Promise.all((await locator.all()).map((head) => head.boundingBox()))
  for (const [index, box] of boxes.slice(1).entries())
    if (box.y < boxes[index].y + boxes[index].height - 0.5)
      fail(label, `Klappköpfe ${index + 1} und ${index + 2} überlappen`)
  await capture(page, `withdrawal-heads-${content.slice(1)}.png`)
}

/** Mobilansicht auf Deutsch und Englisch. */
export async function checkMobile(view) {
  const { check, openWindow, signIn, removePlan } = view

  await check('Mobilansicht', async (label) => {
    await checkGermanPhone(view, label)
    const { context, page } = await openWindow({ language: 'en', hasTouch: true })
    await signIn(page)
    await page.setViewportSize(mobileViewport)
    await checkEnglishPages(view, label, page)
    // Klappköpfe sind mit dem Finger auch am Rand zu treffen (T-203).
    const heads = page.locator('.withdrawal__outcome .section__toggle')
    await page.getByRole('button', { name: 'Show parameters' }).tap()
    await page.getByRole('button', { name: 'Hide parameters' }).waitFor({ timeout: 5000 })
    await page
      .locator('.withdrawal__parameters')
      .getByText('Parameters', { exact: true })
      .waitFor({ timeout: 5000 })
    const groupHeads = page.locator('.withdrawal__parameters .section__toggle')
    await checkSectionHeads(view, label, page, groupHeads, '.withdrawal__base')
    await page.locator('.withdrawal__parameters').getByRole('button', { name: 'Close' }).tap()
    await checkSectionHeads(view, label, page, heads, '.withdrawal-kpis')
    await removePlan()
    await context.close()
    return 'kein waagrechtes Scrollen, Klappköpfe mit dem Finger'
  })
}
