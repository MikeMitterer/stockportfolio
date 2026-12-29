// Ausgangslage und Lebensdaten.
// Teil von withdrawal-check.mjs; nur importieren, nicht direkt aufrufen.
import { loadSamplePortfolio } from '../teststack/session.mjs'
import { birthDate, lifeExpectancy } from './page.mjs'

/** Beispiel-Depot, ohne Plan, Lebensdaten und Renditebasis. */
export async function resetAccount(view) {
  const {
    page,
    check,
    fail,
    birthInput,
    expectancyInput,
    openLife,
    reloadLife,
    openWithdrawal,
    openCurrent,
    removePlan,
    fillNumber,
  } = view

  await check('Ausgangslage', async (label) => {
    await loadSamplePortfolio(page)
    await openCurrent()
    if (await page.getByRole('button', { name: 'Plan löschen' }).isVisible()) await removePlan()
    await openLife()
    await birthInput.fill('')
    await birthInput.press('Enter')
    await fillNumber(expectancyInput, '')
    await openWithdrawal()
    const clear = page.locator('.withdrawal__basis .n-base-clear')
    await page.locator('.withdrawal__basis .n-base-selection').hover()
    if (await clear.isVisible()) await clear.click()
    await page.waitForLoadState('networkidle')
    await openLife()
    await reloadLife()
    if ((await birthInput.inputValue()) || (await expectancyInput.inputValue()))
      fail(label, 'Lebensdaten ließen sich nicht leeren')
    return 'Beispiel-Depot, Lebensdaten und Renditebasis leer'
  })
}

/** Ohne Lebensdaten nennt die Seite beide und führt zu den Einstellungen. */
export async function checkMissingLife(view) {
  const { page, check, fail, birthInput, result, openWithdrawal } = view

  await check('Fehlende Lebensdaten', async (label) => {
    await openWithdrawal()
    const alert = page.locator('.n-alert', { hasText: 'fehlen noch Angaben' })
    await alert.waitFor({ timeout: 20000 })
    const text = await alert.innerText()
    for (const expected of ['Geburtsdatum', 'Lebenserwartung (90. Perzentil)'])
      if (!text.includes(expected)) fail(label, `„${expected}“ fehlt im Hinweis`)
    if (!(await result.innerText()).includes('Sobald die Lebensdaten stehen'))
      fail(label, 'Ergebnis nennt die fehlenden Lebensdaten nicht')
    await alert.getByRole('button', { name: 'Lebensdaten eintragen' }).click()
    await birthInput.waitFor({ timeout: 20000 })
    if (!page.url().includes('tab=life')) fail(label, `Knopf führt zu ${page.url()}`)
    return 'beide genannt, Knopf führt hin'
  })
}

/** Eingetragene Lebensdaten überstehen Neuladen und gelten in einem zweiten Browser. */
export async function checkLifeData(view) {
  const {
    page,
    origin,
    check,
    fail,
    capture,
    openWindow,
    signIn,
    birthHint,
    birthInput,
    expectancyInput,
    reloadLife,
    fillNumber,
  } = view

  await check('Lebensdaten speichern', async (label) => {
    await birthInput.fill(birthDate)
    await birthInput.press('Enter')
    await fillNumber(expectancyInput, lifeExpectancy)
    const advice = await page.locator('.life__expectancy').innerText()
    for (const part of ['nicht mit der durchschnittlichen', 'jede zehnte Person'])
      if (!advice.includes(part)) fail(label, `Beschreibung ohne „${part}“`)
    await capture(page, 'withdrawal-life.png')
    if (!(await birthHint.innerText()).includes('Heute bist du'))
      fail(label, 'Alter wird nicht genannt')
    await reloadLife()
    const stored = [await birthInput.inputValue(), await expectancyInput.inputValue()]
    if (stored[0] !== birthDate || stored[1] !== lifeExpectancy)
      fail(label, `nach Neuladen ${stored.join(' / ')}`)

    const second = await openWindow()
    await signIn(second.page)
    await second.page.goto(`${origin}/#/settings?tab=life`)
    const secondBirth = second.page.locator('.life__birth-date input')
    await secondBirth.waitFor({ timeout: 20000 })
    await second.page.waitForLoadState('networkidle')
    const elsewhere = [
      await secondBirth.inputValue(),
      await second.page.locator('.life__expectancy input').inputValue(),
    ]
    if (elsewhere[0] !== birthDate || elsewhere[1] !== lifeExpectancy)
      fail(label, `im zweiten Browser ${elsewhere.join(' / ')}`)
    await second.context.close()
    return `${stored.join(' / ')}, auch nach Neuladen und anderswo`
  })
}
