// Prognose des Entnahmeplans und Schwankung des Depots.
// Teil von withdrawal-check.mjs; nur importieren, nicht direkt aufrufen.
import { birthDate, lifeExpectancy, longBasis } from './page.mjs'

/** Ganze Zahl aus einem formatierten Betrag. */
const toNumber = (text) => Number(text.replace(/[^\d]/g, ''))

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

/** Jedes Jahr bis zur Lebenserwartung, zuerst fünf; liefert das letzte. */
async function checkForecastYears(view, label, plan) {
  const { page, fail } = view
  const { year } = plan

  const forecast = page.locator('.forecast')
  const forecastRows = forecast.locator('.forecast__row')
  await forecastRows.first().waitFor({ timeout: 20000 })
  if ((await forecastRows.count()) !== 5) fail(label, 'nicht zuerst fünf Jahre')
  await forecast.getByRole('button', { name: /^Alle Jahre bis/ }).click()
  // Das Jahr des Geburtstags, gleich ob er heuer schon war.
  const lastYear = Number(birthDate.split('.')[2]) + Number(lifeExpectancy)
  const rowYears = (await forecast.locator('.forecast__row th').allInnerTexts()).map(Number)
  if (rowYears[0] !== year + 1 || rowYears.at(-1) !== lastYear)
    fail(label, `Jahre ${rowYears[0]} bis ${rowYears.at(-1)} statt bis ${lastYear}`)
  if (rowYears.length !== lastYear - year) fail(label, `${rowYears.length} Jahre`)
  if (await forecast.locator('input').count()) fail(label, 'Prognose ist bearbeitbar')
  return lastYear
}

/** Spanne, Median, Diagramme und Datenbasis; liefert die Spanne als Text. */
async function checkForecastValues(view, label, plan) {
  const { page, fail, capture } = view
  const { year } = plan

  const forecast = page.locator('.forecast')
  const forecastRows = forecast.locator('.forecast__row')
  // Nach einem vollen Börsenjahr; am Ende ist dieses kleine Depot aufgebraucht.
  const secondValue = forecastRows.nth(1).locator('.forecast__value').first()
  const [low, high] = (await secondValue.locator('.forecast__range').innerText())
    .split(' bis ')
    .map(toNumber)
  const median = toNumber(await secondValue.locator('.forecast__median').innerText())
  if (!(low < median && median < high))
    fail(label, `Spanne ${year + 2}: ${low} / ${median} / ${high}`)
  // Zwei bekannte Jahre je Strategie, danach das Band.
  for (const name of ['value', 'withdrawal']) {
    const chart = forecast.locator(`.forecast__chart--${name}`)
    if ((await chart.locator('.band-chart__known').count()) !== 4)
      fail(label, `Diagramm ${name}: bekannte Jahre fehlen`)
    if ((await chart.locator('.band-chart__area').count()) !== 2)
      fail(label, `Diagramm ${name}: Spanne fehlt`)
  }
  if (!(await forecast.locator('.withdrawal__basis-line').innerText()).includes('Kurshistorie'))
    fail(label, 'Datenbasis fehlt')
  await capture(forecast, 'withdrawal-forecast.png')
  return `Depotwert ${year + 2} ${low} bis ${high}`
}

/** Dynamic Spending misst sich an dem, was dieses Jahr wirklich entnommen wurde. */
async function checkNextWithdrawal(view, label, plan) {
  const { page, fail, fillNumber } = view
  const { year, cell } = plan

  const forecast = page.locator('.forecast')
  const forecastRows = forecast.locator('.forecast__row')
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
    fail(label, 'offene Entnahme wird nicht genannt')
  await fillNumber(cell(year, 'withdrawn'), '1000')
  await startText.getByText('ist eingetragen').waitFor({ timeout: 5000 })
  // 1.000 samt 2 % Inflation und 5 % Obergrenze.
  if ((await nextWithdrawal()) !== 1071)
    fail(label, `Entnahme ${year + 1} nach 1.000: ${await nextWithdrawal()} statt 1071`)
  await fillNumber(cell(year, 'withdrawn'), '')
  await startText.getByText('noch keine Entnahme').waitFor({ timeout: 5000 })
}

/** Prognose (T-222): in Diagrammen und Tabelle, aus der eingetragenen Entnahme. */
export async function checkForecast(view, plan) {
  await view.check('Prognose', async (label) => {
    const lastYear = await checkForecastYears(view, label, plan)
    const spread = await checkForecastValues(view, label, plan)
    await checkNextWithdrawal(view, label, plan)
    return `bis ${lastYear}, ${spread}`
  })
}

/** Ein zweites Fenster, dessen Depot drei Jahre importierte Tageswerte hat. */
async function openCalmPortfolio({ openWindow, signIn }) {
  const { context, page } = await openWindow()
  await signIn(page)
  await page.waitForLoadState('networkidle')
  const closes = await page.evaluate(async () =>
    (
      await fetch('/api/stockinfo/quote/by-symbol/LONG.DE/daily?period=max', {
        headers: { 'X-StockInfo-Client': 'check' },
      })
    ).json(),
  )
  await page.route(/\/api\/data\/snapshots\//, async (route) => {
    // Nur lesen: Die erfundenen Werte dürfen nicht auf den Server.
    if (route.request().method() !== 'GET') return route.abort()
    const response = await route.fetch()
    const resource = await response.json()
    const value = calmDays(closes, resource.resourceId)
    return route.fulfill({ response, json: { ...resource, value } })
  })
  return { context, page }
}

/**
 * Schwankung des Depots (T-223): ohne Tageswerte bleibt es bei der des Index,
 * und die Seite sagt es; mit ihnen wird die Spanne schmaler.
 */
export async function checkVolatility(view) {
  const { page, origin, check, fail, capture } = view

  await check('Schwankung des Depots', async (label) => {
    const plainHint = await page.locator('.withdrawal__volatility').innerText()
    if (!plainHint.includes('24 gemeinsame Monate') || !plainHint.includes(longBasis))
      fail(label, `ohne Tageswerte steht „${plainHint}“`)
    const calm = await openCalmPortfolio(view)
    await calm.page.goto(`${origin}/#/withdrawal`)
    await calm.page.reload()
    const calmForecast = calm.page.locator('.forecast')
    const volatility = calmForecast.locator('.withdrawal__volatility')
    await volatility.waitFor({ timeout: 20000 })
    const expectHint = (text) =>
      volatility
        .getByText(text)
        .waitFor({ timeout: 10000 })
        .catch(async () => fail(label, `„${text}“ fehlt: „${await volatility.innerText()}“`))
    await expectHint(`etwa 50 % so stark wie ${longBasis}`)
    await expectHint('Ein- und Auszahlungen sind herausgerechnet')
    await expectHint('kann deshalb zu günstig sein')
    const width = async () => {
      const cellText = await calmForecast.locator('.forecast__range').first().innerText()
      const [from, to] = cellText.split(' bis ').map(toNumber)
      return to - from
    }
    const calmWidth = await width()
    await capture(calmForecast, 'withdrawal-volatility.png')
    await volatility.getByRole('switch').click()
    await expectHint('nicht wie dein Depot')
    const indexWidth = await width()
    if (!(calmWidth < indexWidth * 0.7))
      fail(label, `Spanne ${calmWidth} angepasst, ${indexWidth} wie der Index`)
    await volatility.getByRole('switch').click()
    await expectHint('etwa 50 %')
    await calm.page.waitForTimeout(1000)
    await calm.context.close()
    return `Spanne ${calmWidth} statt ${indexWidth}, abschaltbar`
  })
}
