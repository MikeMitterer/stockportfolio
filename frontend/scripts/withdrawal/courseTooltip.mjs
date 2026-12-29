// Tooltip des einzelnen Verlaufs, Jahr für Jahr nachgerechnet (T-214).
// Teil von withdrawal-check.mjs; nur importieren, nicht direkt aufrufen.

/** Anfang der Begründung je Fall, in dem Dynamic Spending entnimmt. */
const cases = {
  ceiling: '▲ Obergrenze erreicht',
  floor: '▼ Untergrenze erreicht',
  within: 'Innerhalb des Bandes',
  first: 'Erstes Jahr',
}

/** Beträge sind auf ganze Euro gerundet; verglichen wird mit Spielraum. */
const near = (a, b, tolerance) => Math.abs(a - b) <= tolerance

/** Begründung und Zeilen je Strategie, Beträge und Anteile als Zahlen. */
function readTip(area) {
  return area.locator('.course-chart__tip').evaluate((tip) => {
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
}

/** Welcher Fall nach den gezeigten Beträgen vorliegt. */
function caseOf({ floor, ceiling, rate }) {
  if (!floor) return 'first'
  if (rate.amount > ceiling.amount) return 'ceiling'
  return rate.amount < floor.amount ? 'floor' : 'within'
}

/** Am Übergang sind gerundete Grenze und Quote nicht zu unterscheiden. */
function isClearCase({ floor, ceiling, rate }) {
  if (!floor) return true
  return !near(rate.amount, ceiling.amount, 1) && !near(rate.amount, floor.amount, 1)
}

/** Quote, tatsächlicher Anteil und beide Grenzen passen zu Depotwert und Vorjahr. */
function addsUp({ value, previous, floor, ceiling, rate, withdrawal }) {
  const limits =
    !floor ||
    (near(floor.amount, previous.amount * 0.975, 2) &&
      near(ceiling.amount, previous.amount * 1.05, 2))
  return (
    limits &&
    near(rate.amount, value.amount * 0.04, 1) &&
    near(withdrawal.share, (withdrawal.amount / value.amount) * 100, 0.06)
  )
}

/** x%-Strategie: Quote und Inflationszuschlag ergeben die Entnahme. */
function verifyFixed(fail, label, where, { reason, rows }) {
  const { rate, surcharge, withdrawal } = rows
  if (withdrawal && !reason && !near(rate.amount + surcharge.amount, withdrawal.amount, 2))
    fail(label, `${where}: Quote und Inflationszuschlag ergeben nicht die Entnahme`)
}

/** Dynamic Spending: liefert den Fall, oder nichts, wenn das Depot nicht reicht. */
function verifyDynamic(fail, label, where, { reason, rows }) {
  const { floor, ceiling, rate, withdrawal } = rows
  if (!withdrawal || reason.startsWith('Das Depot reicht nicht')) return undefined
  const kind = caseOf(rows)
  const due = { first: rate, ceiling, floor, within: rate }[kind]
  if (isClearCase(rows) && !reason.startsWith(cases[kind]))
    fail(label, `${where}: „${reason}“ statt „${cases[kind]}“`)
  if (!near(withdrawal.amount, due.amount, 1))
    fail(label, `${where}: Entnahme ${withdrawal.amount} statt ${due.amount}`)
  if (!addsUp(rows)) fail(label, `${where} rechnet falsch: ${JSON.stringify(rows)}`)
  return kind
}

/** Der Tooltip steht neben oder unter der Linie und ragt nicht hinaus. */
async function verifyPlacement(fail, label, where, area) {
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
    fail(label, `${where} verdeckt die Linie oder ragt hinaus`)
}

/** Rechnet jedes Jahr aller drei Verläufe nach, bis jeder Fall vorkam. */
export async function checkTooltips(view, label) {
  const { page, fail, capture } = view

  const area = page.locator('.withdrawal__course')
  const years = area.getByRole('slider', { name: 'Börsenrendite, Depotwert und Entnahme' })
  const seen = new Set()
  for (const name of ['Gut', 'Mittel', 'Schlecht']) {
    await area.locator('.n-radio', { hasText: name }).click()
    await page.waitForTimeout(200)
    await years.focus()
    await years.press('Home')
    const last = Number(await years.getAttribute('aria-valuemax'))
    for (;;) {
      const current = Number(await years.getAttribute('aria-valuenow'))
      const [fixed, dynamic] = await readTip(area)
      const where = `Tooltip „${name}“ mit ${current}`
      verifyFixed(fail, label, where, fixed)
      const kind = verifyDynamic(fail, label, where, dynamic)
      if (kind && !seen.has(kind)) await capture(area, `withdrawal-tip-${kind}.png`)
      if (kind) seen.add(kind)
      await verifyPlacement(fail, label, where, area)
      if (current >= last) break
      await years.press('ArrowRight')
    }
  }
  for (const [kind, reason] of Object.entries(cases))
    if (!seen.has(kind)) fail(label, `Tooltip: Fall „${reason}“ kam nicht vor`)
  await years.press('Home')
  await years.press('ArrowRight')
  const spoken = (await years.getAttribute('aria-valuetext')) ?? ''
  for (const part of ['Inflationszuschlag seit Beginn', 'Vorjahr samt Inflation', '% vom Depot'])
    if (!spoken.includes(part)) fail(label, `vorgelesen wird „${spoken}“`)
}
