// Zeitraum, einzelner Verlauf und Schwankung.
// Teil von withdrawal-check.mjs; nur importieren, nicht direkt aufrufen.
import { checkTooltips } from './courseTooltip.mjs'
import { lifeExpectancy, longBasis } from './page.mjs'

/** Zeigt den schlechten, mittleren oder guten Verlauf und liest sein Diagramm. */
async function pickCourse(page, name) {
  const area = page.locator('.withdrawal__course')
  await area.locator('.n-radio', { hasText: name }).click()
  await page.waitForTimeout(200)
  return {
    bars: await area.locator('.course-chart__bar').count(),
    losses: await area.locator('.course-chart__bar--loss').count(),
    fixed: await area.locator('.course-chart__line--primary').getAttribute('d'),
    dynamic: await area.locator('.course-chart__line--secondary').getAttribute('d'),
  }
}

/** Endalter und Regler wirken; liefert die Entnahme bei 5 %. */
async function checkPeriod(view, label) {
  const { page, fail, fillNumber, firstWithdrawal } = view

  const age = page.locator('.withdrawal__end-age')
  const ageInput = age.locator('input')
  const success = () => page.locator('.withdrawal__kpis--fixed .withdrawal-kpis__lead').innerText()
  await fillNumber(ageInput, '80')
  if (!(await success()).includes('reichen bis 80')) fail(label, 'Endalter 80 wirkt nicht')
  if (!(await age.innerText()).includes(`laut Einstellungen: ${lifeExpectancy}`))
    fail(label, 'Lebenserwartung der Einstellungen wird nicht genannt')
  await age.getByRole('button', { name: 'Lebenserwartung übernehmen' }).click()
  await page.waitForTimeout(300)
  if (!(await success()).includes(`reichen bis ${lifeExpectancy}`))
    fail(label, 'Lebenserwartung nicht wiederhergestellt')

  // Über den Namen gesucht: So findet ihn auch ein Screenreader.
  const slider = page
    .locator('.strategy__rate')
    .getByRole('slider', { name: 'Entnahmequote (%)', exact: true })
  await slider.focus()
  for (let step = 0; step < 10; step += 1) await slider.press('ArrowRight')
  await page.waitForTimeout(600)
  const moved = await firstWithdrawal()
  if (!moved.includes('25.000')) fail(label, `Regler auf 5 %: „${moved}“ statt 25.000`)
  await fillNumber(page.locator('.strategy__rate input'), '4')
  return moved
}

/** Schlechter und guter Verlauf samt Jahren an der Untergrenze; liefert die Verlustjahre. */
async function checkCourses(view, label) {
  const { page, fail } = view

  const area = page.locator('.withdrawal__course')
  const poor = await pickCourse(page, 'Schlecht')
  const good = await pickCourse(page, 'Gut')
  if (poor.bars === 0 || poor.losses === 0) fail(label, 'Verlauf ohne Verlustjahre')
  if (poor.fixed === poor.dynamic) fail(label, 'beide Strategien entnehmen gleich viel')
  if (poor.dynamic === good.dynamic) fail(label, 'schlechter und guter Verlauf sind gleich')
  if ((await area.locator('.withdrawal__course-notes li').count()) !== 2)
    fail(label, 'Spanne je Strategie fehlt')
  await pickCourse(page, 'Schlecht')
  const floorMarks = await area.locator('.course-chart__svg .course-chart__mark--floor').count()
  const courseText = await area.innerText()
  if (floorMarks === 0) fail(label, 'Jahre an der Untergrenze sind nicht gekennzeichnet')
  for (const part of ['Untergrenze mit', 'Untergrenze greift', 'Kaufkraft', '−0,55'])
    if (!courseText.includes(part)) fail(label, `Untergrenze ohne „${part}“ erklärt`)
  return poor.losses
}

/** Depotwert je Strategie als Fläche hinter den Linien, beide Achsen benannt. */
async function checkLayers(view, label) {
  const { page, fail } = view

  const area = page.locator('.withdrawal__course')
  const values = await area.locator('.course-chart__area').count()
  if (values !== 2) fail(label, `Depotwert für ${values} statt 2 Strategien`)
  // Flächen liegen im Dokument vor den Linien, verdecken also keine Entnahme (T-210).
  const layers = await area
    .locator('.course-chart__area, .course-chart__line')
    .evaluateAll((all) => all.map((path) => path.classList[0].split('__')[1]).join())
  if (layers !== 'area,area,line,line') fail(label, `Reihenfolge „${layers}“`)
  if ((await area.locator('.course-chart__area--secondary + path[fill^="url"]').count()) !== 1)
    fail(label, 'zweite Fläche ist nur an der Farbe zu erkennen')
  const axes = await area.locator('.course-chart__axis').allTextContents()
  for (const name of ['Depotwert', 'Entnahme'])
    if (!axes.some((text) => text.trim() === name)) fail(label, `Achse „${name}“ fehlt`)
}

/** Texte rund um den Verlauf und unter den Diagrammen. */
async function checkExplanations(view, label) {
  const { page, fail } = view

  const courseText = await page.locator('.withdrawal__course').innerText()
  for (const part of [
    'So rechnet die Simulation',
    'Schlecht: Etwa einer von zehn',
    'Mittel: Etwa die Hälfte',
    'Gut: Etwa einer von zehn',
    'x%-Strategie: Depotwert (Fläche, linke Achse)',
    'x%-Strategie: Entnahme (Linie, rechte Achse)',
  ])
    if (!courseText.includes(part)) fail(label, `Erklärung „${part}“ fehlt`)
  const whole = await page.locator('.withdrawal').innerText()
  if (whole.split('So rechnet die Simulation').length !== 2)
    fail(label, 'Erklärung der Simulation steht nicht genau einmal da')
  for (const part of ['So könnte es Jahr für Jahr laufen', 'zu Jahresbeginn'])
    if (whole.includes(part)) fail(label, `„${part}“ steht noch da`)
  for (const [chart, start] of [
    ['value', 'Die Linie zeigt den Depotwert im Median'],
    ['withdrawal', 'Die Linie zeigt, wie viel du im Median pro Jahr'],
  ]) {
    const text = await page
      .locator(`.withdrawal__chart--${chart} .band-chart__explanation`)
      .innerText()
    if (!text.startsWith(start) || !text.includes('in guten und schlechten Verläufen'))
      fail(label, `Erklärung unter der Legende (${chart}): „${text}“`)
  }
  if (!courseText.includes('In diesen Jahren entnimmst du höchstens'))
    fail(label, 'höchste Quote an der Untergrenze fehlt im Text')
}

/** Bilder des Verlaufs in weiteren Themes. */
async function captureThemes(view) {
  const { page, capture } = view

  const setTheme = (name) =>
    page.evaluate((theme) => (document.documentElement.dataset.theme = theme), name)
  const applied = await page.evaluate(() => document.documentElement.dataset.theme)
  for (const theme of ['slate', 'aurora', 'classic']) {
    await setTheme(theme)
    await capture(page.locator('.withdrawal__course'), `withdrawal-course-${theme}.png`)
  }
  await setTheme(applied)
}

/** Die Schwankung nennt ihre Basis und ihre Kennzahlen. */
async function checkSpread(view, label) {
  const { page, fail } = view

  const spread = (await page.locator('.withdrawal__spread').textContent()) ?? ''
  for (const name of [
    `Zwölf-Monats-Renditen von ${longBasis}`,
    'Volatilität',
    'Schlechteste zwölf Monate',
    'Verlustjahre',
  ])
    if (!spread.includes(name)) fail(label, `Schwankung ohne „${name}“`)
}

/**
 * Das Fenster steht rechts neben dem Ergebnis, bleibt beim Scrollen da und gibt
 * den Platz frei, wenn es geschlossen wird.
 */
async function checkPanel(view, label) {
  const { page, fail, capture, result, expectBeside } = view

  await expectBeside(label, '1440 px')
  const panel = page.locator('.withdrawal__parameters')
  const before = await result.boundingBox()
  await panel.getByText('Parameter', { exact: true }).waitFor({ timeout: 5000 })
  await page.getByRole('button', { name: 'Parameter ausblenden' }).waitFor({ timeout: 5000 })
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await page.waitForTimeout(300)
  if ((await panel.boundingBox()).y > 100) fail(label, 'Fenster scrollt mit der Seite weg')
  await page.evaluate(() => window.scrollTo(0, 0))
  const close = panel.getByRole('button', { name: 'Schließen' })
  if ((await close.innerText()).trim() || (await close.getAttribute('title')) !== 'Schließen')
    fail(label, 'Schließen ist kein Symbol mit Tooltip')
  await close.focus()
  await page.keyboard.press('Enter')
  await panel.waitFor({ state: 'detached', timeout: 5000 })
  if (await panel.count()) fail(label, 'Fenster schließt nicht')
  if ((await result.boundingBox()).width <= before.width)
    fail(label, 'Ergebnis nutzt den frei gewordenen Platz nicht')
  await page.getByRole('button', { name: 'Parameter anzeigen' }).click()
  await panel.waitFor({ timeout: 5000 })
  await capture(page.locator('.withdrawal'), 'withdrawal-simulate.png')
}

/** Zeitraum, Schieberegler, einzelner Verlauf und Schwankung. */
export async function checkCourse(view) {
  const { page, imageDir, check, capture } = view

  await check('Simulation', async (label) => {
    const moved = await checkPeriod(view, label)
    const losses = await checkCourses(view, label)
    await checkLayers(view, label)
    await checkExplanations(view, label)
    await checkTooltips(view, label)
    await capture(page.locator('.withdrawal__course'), 'withdrawal-course.png')
    await page.locator('.withdrawal__course [role="slider"]').blur()
    if (imageDir) await captureThemes(view)
    await checkSpread(view, label)
    await checkPanel(view, label)
    return `Endalter, Regler ${moved}, ${losses} Verlustjahre`
  })
}
