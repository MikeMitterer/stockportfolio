// Anmeldung im Teststack für die Prüfskripte unter frontend/scripts/. Nur
// importieren, nicht direkt aufrufen.
//
// Meldet ein Konto aus demo-accounts.json an und erledigt einen erzwungenen
// Passwortwechsel; das neue Passwort wird in die Datei zurückgeschrieben,
// damit der nächste Lauf es kennt.
import { writeFileSync } from 'node:fs'
import { testStackOrigin } from './address.mjs'

/**
 * Meldet `account` (etwa `credentials.admin`) auf `page` an und wartet auf das
 * Dashboard.
 *
 * @param page            Playwright-Seite.
 * @param credentials     Inhalt von demo-accounts.json; wird bei einem
 *                        Passwortwechsel angepasst.
 * @param account         Schlüssel des Kontos in `credentials`.
 * @param credentialsPath Pfad der Datei, in die ein neues Passwort kommt.
 * @param origin          Herkunft der App; ohne Angabe die des Teststacks.
 */
export async function signIn(
  page,
  credentials,
  account,
  credentialsPath,
  origin = testStackOrigin,
) {
  const entry = credentials[account]
  await page.goto(origin)
  await page.locator('form [role="checkbox"]').waitFor({ timeout: 20000 })
  await page.locator('input[type="text"]').first().fill(entry.username)
  await page.locator('input[type="password"]').first().fill(entry.password)
  await page.locator('form [role="checkbox"]').click()
  await page
    .locator('form')
    .first()
    .evaluate((form) => form.requestSubmit())
  await page.waitForFunction(
    () =>
      document.querySelector('.dashboard__kpis, .dashboard__empty') ||
      document.body.textContent?.includes('Passwort speichern'),
    undefined,
    { timeout: 20000 },
  )
  const changeButton = page.getByRole('button', { name: 'Passwort speichern' })
  if (await changeButton.isVisible()) {
    const nextPassword = `${entry.password}2`
    await page.locator('input[type="password"]').first().fill(nextPassword)
    await changeButton.click()
    entry.password = nextPassword
    writeFileSync(credentialsPath, JSON.stringify(credentials))
  }
  await page.locator('.dashboard__kpis, .dashboard__empty').first().waitFor({ timeout: 20000 })
}
