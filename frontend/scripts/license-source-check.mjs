// Prüft sichtbar im Browser den Weg zu Lizenz und Quellcode (T-233).
//
//   1. „About“ nennt in DE und EN die AGPL 3.0 und führt zur Lizenzseite.
//   2. Alles, was die Lizenzseite vom eigenen Server verlinkt, ist auch ohne
//      Anmeldung abrufbar.
//   3. Das Quellarchiv trägt die Version, die die App in der Statusleiste nennt.
//
// Lizenztexte und Archiv entstehen erst im Produktionsbuild. Das Skript läuft
// deshalb gegen den Container; `docker/browser-check.sh` ruft es auf und setzt
// STOCKPORTFOLIO_ORIGIN. Bei jeder Abweichung endet es mit Exit-Code 1.
import { Buffer } from 'node:buffer'
import { execFileSync } from 'node:child_process'
import { prepareCheck } from './teststack/check.mjs'

const { origin, check, expect, openWindow, run, signIn } = prepareCheck({
  usage: 'Aufruf über ./docker/browser-check.sh (setzt STOCKPORTFOLIO_ORIGIN und Konten-Datei)',
  origin: process.env.STOCKPORTFOLIO_ORIGIN ?? '',
})

const languages = [
  { button: 'Deutsch', link: 'Lizenz und Quellcode dieser Version' },
  { button: 'English', link: 'License and source code of this version' },
]

/** Version aus der package.json im Archiv; tar liest es von der Standardeingabe. */
function versionIn(archive) {
  const manifest = execFileSync('tar', ['-xzOf', '-', 'frontend/package.json'], { input: archive })
  return JSON.parse(manifest).version
}

await run('Lizenz und Quellcode geprüft.', async () => {
  const { context, page } = await openWindow()
  await signIn(page)
  const status = await page.locator('.ux-statusbar').innerText()

  for (const { button, link } of languages) {
    await check(`About (${button})`, async () => {
      await page.goto(`${origin}/#/settings?tab=language`)
      await page.getByRole('button', { name: button, exact: true }).click()
      await page.goto(`${origin}/#/settings?tab=about`)
      const legalLink = page.getByRole('link', { name: link })
      await legalLink.waitFor()
      const text = await page.locator('body').innerText()
      if (!text.includes('GNU AGPL 3.0')) throw new Error('nennt die GNU AGPL 3.0 nicht')
      const target = await legalLink.evaluate((element) => element.href)
      if (target !== `${origin}/legal.html`) throw new Error(`Link führt zu ${target}`)
      return 'nennt die GNU AGPL 3.0 und führt zur Lizenzseite'
    })
  }

  await check('Lizenzseite', async () => {
    await context.clearCookies()
    await page.goto(`${origin}/legal.html`)
    const targets = await page
      .locator('a')
      .evaluateAll((links) => [...new Set(links.map((element) => element.href))])
    const own = targets.filter((href) => href.startsWith(origin))
    for (const target of own) {
      const response = await fetch(target)
      const body = Buffer.from(await response.arrayBuffer())
      // Eine fehlende Datei beantwortet der Server mit der Startseite.
      const found = response.ok && !body.subarray(0, 200).toString().includes('<!doctype html')
      expect(
        `${new URL(target).pathname} ohne Anmeldung abrufbar`,
        found,
        `Status ${response.status}`,
      )
      if (found && target.endsWith('.tgz')) {
        const version = versionIn(body)
        expect(`Quellcode trägt die laufende Version ${version}`, status.includes(version), status)
      }
    }
    return `${own.length} verlinkte Dateien geprüft`
  })
})
