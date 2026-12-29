// „Dieses Jahr“ und Entnahmeplan.
// Teil von withdrawal-check.mjs; nur importieren, nicht direkt aufrufen.
import { checkForecast, checkVolatility } from './forecast.mjs'
import {
  checkInfoLinks,
  checkOwnRules,
  checkPreferredStrategy,
  checkSimulationSeparate,
} from './planSettings.mjs'

/** Felder und Handgriffe des Entnahmeplans. */
function createPlan({ page, fail }, label) {
  const year = new Date().getFullYear()
  const history = page.locator('.plan__history')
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
    if (!shownFixed.includes(fixed)) fail(label, `${when}: x% „${shownFixed}“ statt ${fixed}`)
    if (!shownDynamic.includes(dynamic))
      fail(label, `${when}: Dynamic „${shownDynamic}“ statt ${dynamic}`)
  }
  return {
    year,
    history,
    startAmount: history.locator('.plan__start-amount input'),
    rounded: page.locator('.plan__value .ux-hint__trigger'),
    amount,
    cell,
    expectAmounts,
  }
}

/** Ohne Plan gilt der Betrag, als begänne die Entnahme heute; dann beginnt einer im Vorjahr. */
async function beginPlan(view, label, plan) {
  const { page, fail, capture, openCurrent, expectRoundingHint, fillNumber } = view
  const { year, history, startAmount, amount, rounded } = plan

  await openCurrent()
  if (!(await history.innerText()).includes('Noch kein Plan'))
    fail(label, 'Hinweis ohne Plan fehlt')
  await expectRoundingHint(rounded, label)
  await capture(page, 'withdrawal-rounded-current.png')
  await page.mouse.move(0, 0)
  if ((await amount('fixed')) !== (await amount('dynamic')))
    fail(label, 'ohne Plan sind die ersten Beträge verschieden')
  await history.getByRole('button', { name: 'Plan mit heutigem Depotwert beginnen' }).click()
  await fillNumber(history.locator('.plan__start-year input'), String(year - 1))
  // Der heutige Depotwert vom Anlegen darf nicht als Betrag des früheren
  // Jahres stehen bleiben.
  await page.getByText(`Für das Startjahr ${year - 1} fehlt`).waitFor({ timeout: 20000 })
  if ((await startAmount.inputValue()) !== '' || (await amount('fixed')) !== 'offen')
    fail(label, 'Startbetrag eines anderen Jahres übernommen')
  await fillNumber(startAmount, '500000')
  if ((await page.locator('.plan__row').count()) !== 2) fail(label, 'nicht zwei Planjahre')
}

/**
 * Ohne Januarkurse bittet die Seite um den Eintrag. Im Januar selbst hat der
 * Teststack Kurse aus dem Monat, dann gibt es nichts zu bitten.
 */
async function checkOpenJanuary(view, label, plan) {
  const { page, fail, capture } = view
  const { year, amount } = plan

  if (new Date().getMonth() <= 2) return
  await page.getByText(`Den Depotwert vom Januar ${year} kennt`).waitFor({ timeout: 20000 })
  if ((await amount('value')) !== 'offen' || (await amount('dynamic')) !== 'offen')
    fail(label, 'heutiger Wert statt des unbekannten vom Januar')
  await capture(page.locator('.withdrawal'), 'withdrawal-plan-open.png')
}

/** Übernimmt den geschätzten Januarwert in einem zweiten Browser; liefert ihn. */
async function adoptJanuaryValue(view, label, plan) {
  const { page, origin, fail, capture, openWindow, signIn } = view
  const { year } = plan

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
  await signIn(summer.page)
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
    fail(label, 'Schätzung zählt schon vor der Übernahme')
  await capture(summer.page.locator('.withdrawal'), 'withdrawal-plan-estimate.png')
  await estimate.click()
  await valueCard.getByText('Januar').waitFor({ timeout: 20000 })
  const shownValue = await valueCard.locator('.kpi__value').innerText()
  const valueOrigin = await valueCard.locator('.kpi__hint').innerText()
  if (!valueOrigin.includes('heute') || valueOrigin.endsWith(shownValue.trim()))
    fail(label, `Januarwert „${shownValue}“, Herkunft „${valueOrigin}“`)
  await capture(summer.page.locator('.withdrawal'), 'withdrawal-plan-january.png')
  if (!(await planSaved).ok()) fail(label, 'Januarwert nicht gespeichert')
  await summer.context.close()
  return shownValue
}

/** Der erste Browser zeigt den festgehaltenen Wert auch ohne Januarkurse; liefert ihn. */
async function checkKeptValue(view, label, plan, shownValue) {
  const { page, fail } = view
  const { year } = plan

  await page.reload()
  const currentRow = page.locator('.plan__row', { hasText: String(year) }).first()
  await currentRow.getByText('geschätzt', { exact: true }).waitFor({ timeout: 20000 })
  const kept = await page.locator('.plan__value .kpi__value').innerText()
  if (kept !== shownValue) fail(label, `festgehaltener Januarwert „${kept}“ statt „${shownValue}“`)
  return kept.trim()
}

/** Der Plan gehört zu seinem Depot: Ein anderes ändert daran nichts. */
async function checkOtherPortfolio(view, label, plan, kept) {
  const { page, origin, fail, capture, openCurrent } = view
  const { amount } = plan

  await page.goto(`${origin}/#/settings?tab=data`)
  const depots = page.locator('.depots__row')
  const ownerName = await depots.first().locator('.depots__name input').inputValue()
  await page.locator('.depots__add .depots__name input').fill('Zweitdepot')
  await page.locator('.depots__add').getByRole('button', { name: 'Anlegen' }).click()
  await depots.nth(1).waitFor({ timeout: 20000 })
  await openCurrent()
  await page.getByText(`Der Plan gehört zum Depot „${ownerName}“`).waitFor({ timeout: 20000 })
  if ((await amount('value')) !== kept)
    fail(label, 'anderes Depot ändert den festgehaltenen Januarwert')
  await capture(page.locator('.withdrawal'), 'withdrawal-plan-other.png')
  if (!(await page.locator('.forecast__missing').innerText()).includes('zu dem der Plan gehört'))
    fail('Prognose', 'anderes Depot: Hinweis statt Prognose fehlt')
  await page.goto(`${origin}/#/settings?tab=data`)
  await page.getByRole('button', { name: 'Wechseln' }).click()
  await page.waitForLoadState('networkidle')
  await page.locator('.depots__row').last().getByRole('button', { name: 'Löschen' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Löschen', exact: true }).click()
  await page.locator('.depots__row').nth(1).waitFor({ state: 'detached', timeout: 20000 })
  await openCurrent()
}

/** Beide Grenzen, ein fast leeres Depot und eine abweichende Entnahme. */
async function checkLimits(view, label, plan) {
  const { page, fail, fillNumber } = view
  const { year, cell, expectAmounts, rounded } = plan

  await fillNumber(cell(year, 'value'), '400.000')
  await expectAmounts('Einbruch', '20.400', '19.890')
  if (await rounded.count()) fail(label, 'eingetippter Depotwert gilt als gerundet')
  if (!(await page.locator('.plan__limit').innerText()).includes('Untergrenze'))
    fail(label, 'greifende Untergrenze wird nicht genannt')
  await fillNumber(cell(year, 'value'), '700000')
  await expectAmounts('Anstieg', '20.400', '21.420')
  if (!(await page.locator('.plan__limit').innerText()).includes('Obergrenze'))
    fail(label, 'greifende Obergrenze wird nicht genannt')
  await fillNumber(cell(year, 'value'), '10000')
  await expectAmounts('fast leeres Depot', '10.000', '10.000')
  if (!(await page.locator('.plan__limit').innerText()).includes('nur noch'))
    fail(label, 'Deckelung durch den Depotwert wird nicht genannt')
  await fillNumber(cell(year, 'value'), '700000')
  await fillNumber(cell(year - 1, 'withdrawn'), '10.000')
  await expectAmounts('tatsächliche Entnahme', '20.400', '10.710')
}

/** Inflation eines Jahres: 8 % statt der angenommenen 2 %. */
async function checkInflation(view, label, plan) {
  const { page, fail, capture, fillNumber } = view
  const { year, cell, expectAmounts } = plan

  const rate = cell(year, 'inflation')
  const assumed = (await rate.getAttribute('placeholder')) ?? ''
  if (!assumed.includes('Annahme 2,0')) fail(label, `geltende Inflation „${assumed}“`)
  await fillNumber(rate, '8,0')
  await expectAmounts('Inflation 8 %', '21.600', '11.340')
  if (!(await page.locator('.plan__rules').innerText()).includes('laut Tabelle'))
    fail(label, '„Gerechnet mit“ nennt die eingetragene Inflation nicht')
  await capture(page.locator('.withdrawal'), 'withdrawal-plan-inflation.png')
  await fillNumber(rate, '')
  await expectAmounts('Inflation geleert', '20.400', '10.710')
}

/** Entnahme begann vor den eigenen Daten: Startbetrag und Jahre erfragen. */
async function checkEarlyStart(view, label, plan) {
  const { page, fail, capture, fillNumber } = view
  const { year, history, startAmount, amount, expectAmounts } = plan

  const startYear = history.locator('.plan__start-year input')
  await fillNumber(startYear, String(year - 4))
  await page
    .locator('.plan__open-years', { hasText: `${year - 4}–${year - 2}` })
    .waitFor({ timeout: 20000 })
  if (!(await page.locator('.plan__open-years').innerText()).includes('Depotauszug'))
    fail(label, 'Fundstelle der fehlenden Depotwerte wird nicht genannt')
  if ((await startAmount.inputValue()) !== '') fail(label, 'alter Startbetrag blieb stehen')
  await capture(page.locator('.withdrawal'), 'withdrawal-plan-early.png')
  // 4 % von 250.000, viermal 2 % Inflation.
  await fillNumber(startAmount, '250.000')
  const early = await amount('fixed')
  if (!early.includes('10.824')) fail(label, `früher Beginn: x% „${early}“ statt 10.824`)
  await fillNumber(startYear, String(year - 1))
  await expectAmounts('Startjahr zurück', '20.400', '10.710')
}

/** Betrag des laufenden Jahres und Entnahmeplan; zuletzt wird er gelöscht. */
export async function checkPlan(view) {
  const { page, check, fail, capture, openCurrent, removePlan } = view

  await check('Dieses Jahr', async (label) => {
    const plan = createPlan(view, label)
    await beginPlan(view, label, plan)
    await checkOpenJanuary(view, label, plan)
    const shownValue = await adoptJanuaryValue(view, label, plan)
    const kept = await checkKeptValue(view, label, plan, shownValue)
    await checkOtherPortfolio(view, label, plan, kept)
    await checkLimits(view, label, plan)
    await checkForecast(view, plan)
    await checkVolatility(view)
    await capture(page.locator('.withdrawal'), 'withdrawal-plan.png')
    await checkInflation(view, label, plan)
    await checkEarlyStart(view, label, plan)
    await checkPreferredStrategy(view, label)
    await checkInfoLinks(view, label)
    await checkSimulationSeparate(view, label, plan)
    await checkOwnRules(view, label, plan)
    await openCurrent()
    await removePlan()
    if (!(await plan.history.innerText()).includes('Noch kein Plan'))
      fail(label, 'Plan nicht gelöscht')
    return 'beide Grenzen, tatsächliche Entnahme, eigene Werte, gelöscht'
  })
}
