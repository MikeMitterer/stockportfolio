// Anmeldung und Ausgangslage im Teststack für die Prüfskripte unter frontend/scripts/. Nur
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
      /Passwort speichern|Save password/.test(document.body.textContent ?? ''),
    undefined,
    { timeout: 20000 },
  )
  const changeButton = page.getByRole('button', { name: /^(Passwort speichern|Save password)$/ })
  if (await changeButton.isVisible()) {
    const nextPassword = `${entry.password}2`
    await page.locator('input[type="password"]').first().fill(nextPassword)
    const changed = page.waitForResponse((response) =>
      response.url().endsWith('/api/auth/change-password'),
    )
    await changeButton.click()
    const status = (await changed).status()
    if (status !== 200) throw new Error(`Konto ${account}: Passwortwechsel ergab ${status}`)
    entry.password = nextPassword
    writeFileSync(credentialsPath, JSON.stringify(credentials))
  }
  await page.locator('.dashboard__kpis, .dashboard__empty').first().waitFor({ timeout: 20000 })
}

/** Lädt das Beispiel-Depot, falls das Konto noch keines hat; liefert, ob es nötig war. */
export async function loadSamplePortfolio(page) {
  const empty = await page.locator('.dashboard__empty').isVisible()
  // Sprachunabhängig: Die zweite Schaltfläche lädt das Beispiel-Depot.
  if (empty) await page.locator('.dashboard__empty-buttons button').nth(1).click()
  await page.locator('.dashboard__kpis').waitFor({ timeout: 30000 })
  return empty
}

/** Ersetzt das aktive Depot durch eine Backup-Datei und wartet, bis die App neu geladen hat. */
export async function restoreBackup(page, backupPath, origin = testStackOrigin) {
  await page.goto(`${origin}/#/settings?tab=backup`)
  await page.locator('.backup input[type="file"]').setInputFiles(backupPath)
  await page.getByRole('button', { name: 'Jetzt ersetzen' }).click()
  // Nach dem Einspielen lädt die App neu; auf genau diese Navigation warten.
  await Promise.all([
    page.waitForEvent('framenavigated', { timeout: 30000 }),
    page.locator('.ux-confirm__confirm').click(),
  ])
  await page.waitForLoadState('networkidle')
}
