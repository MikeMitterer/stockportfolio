// Prüft den Import der Depotentwicklung aus Portfolio Performance (T-224),
// sichtbar im Browser und mit erfundenen Beträgen.
//
// Eine fremde Datei und eine mit unlesbarem Betrag werden mit Grund
// abgewiesen, Abbrechen speichert nichts. Die Vorschau nennt Zeitraum, Zahl der
// Tage, Währung und den übersprungenen heutigen Tag und warnt, wenn die Werte
// nicht zum aufgezeichneten passen. Danach zeigt das Dashboard die Werte, der
// Entnahmeplan füllt fehlende Januarwerte daraus, das Backup enthält sie, und
// ein zweiter Import ändert die Zahl der Tage nicht. Auf Englisch und am
// Telefon steht dieselbe Vorschau ohne waagrechtes Scrollen da.
// Endet bei jeder Abweichung mit Exit-Code 1.
//
// Voraussetzung ist der Teststack mit synthetischen Konten:
//   scripts/test-stack.py --stack --run --demo-accounts --stockinfo-root ../StockInfo
//   npm --prefix frontend run check:performance-import -- <Testverzeichnis>/demo-accounts.json [Bildordner]
//
// Der Browser läuft sichtbar auf dem Hauptmonitor; links bleiben 100 px frei.
import { Buffer } from 'node:buffer'
import { readFileSync } from 'node:fs'
import { readChartLines } from './teststack/chart.mjs'
import { prepareCheck } from './teststack/check.mjs'
import { loadSamplePortfolio } from './teststack/session.mjs'

const {
  origin,
  capture,
  expect: check,
  openWindow,
  run,
  signIn,
} = prepareCheck({
  usage:
    'Aufruf: npm --prefix frontend run check:performance-import -- <demo-accounts.json> [Bildordner]',
  viewport: { width: 1280, height: 900 },
})

/** Tage von Anfang des vorletzten Jahres bis heute, der Wert steigt um 10 je Tag. */
const year = new Date().getFullYear()
const today = new Date(Date.UTC(year, new Date().getMonth(), new Date().getDate()))
const days = []
for (
  let day = new Date(Date.UTC(year - 2, 0, 1));
  day <= today;
  day = new Date(day.getTime() + 86_400_000)
)
  days.push({ date: day.toISOString().slice(0, 10), total: 50_000 + days.length * 10 })

const german = (value) => new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2 }).format(value)
const csv = {
  name: 'Performance-Diagramm_Gesamtportfolio.csv',
  mimeType: 'text/csv',
  buffer: Buffer.from(
    [
      'Datum;Wert;Zugänge;Abgänge;Delta in %;Kumulierte Performance in %',
      ...days.map(({ date, total }) => `${date};${german(total)};0,00;0,00;0,00;0,00`),
      '',
    ].join('\r\n'),
  ),
}
const broken = (text) => ({ ...csv, buffer: Buffer.from(text) })

async function openPage(language) {
  const { page } = await openWindow({ language })
  await signIn(page)
  return page
}

/** Dateien mit falschem Inhalt werden mit Grund abgewiesen, ohne Vorschau. */
async function checkRejections(panel) {
  const error = panel.locator('.performance-import__error')
  for (const [label, text, reason] of [
    ['Fremde Spalten', 'Datum;Gesamtportfolio\r\n2024-01-01;0,01\r\n', 'nicht die Spalten'],
    [
      'Unlesbarer Betrag',
      'Datum;Wert;Zugänge;Abgänge\r\n2024-01-01;1,00;0,00;0,00\r\n2024-01-02;***;0,00;0,00\r\n',
      'Zeile 3: „***“',
    ],
  ]) {
    await panel.locator('input[type="file"]').setInputFiles(broken(text))
    await error.waitFor({ timeout: 10000 })
    const shown = await error.innerText()
    check(
      label,
      shown.includes(reason) && !(await panel.locator('.performance-import__preview').count()),
      `Meldung „${shown}“`,
    )
  }
}

await run('Import der Depotentwicklung wie erwartet.', async () => {
  const page = await openPage('de')
  await loadSamplePortfolio(page)
  // Das Dashboard zeichnet den heutigen Tag auf.
  await page.waitForLoadState('networkidle')

  /** Gespeicherte Tageswerte des aktiven Depots, wie sie der Server liefert. */
  const stored = () =>
    page.evaluate(async () => {
      const { resources } = await (await fetch('/api/data/snapshots')).json()
      return resources.flatMap((entry) => entry.value)
    })
  const before = await stored()
  check('Ausgangslage', before.length === 1, `${before.length} statt einem aufgezeichneten Tag`)

  const panel = page.locator('.performance-import')
  const input = panel.locator('input[type="file"]')
  const preview = panel.locator('.performance-import__preview')
  const error = panel.locator('.performance-import__error')
  const openData = async () => {
    await page.goto(`${origin}/#/settings?tab=data`)
    await panel.waitFor({ timeout: 20000 })
  }
  await openData()

  await checkRejections(panel)

  await input.setInputFiles(csv)
  await preview.waitFor({ timeout: 10000 })
  const facts = await preview.innerText()
  const count = new Intl.NumberFormat('de-AT').format(days.length - 1)
  check(
    'Vorschau',
    /01\.01\.\d{4} bis/.test(facts) && facts.includes('EUR') && !(await error.count()),
    facts,
  )
  const taken = (await preview.locator('.performance-import__taken').innerText()).replace(/\D/g, '')
  check('Vorschau · Tage', taken === String(days.length - 1), `${taken} statt ${count}`)
  check(
    'Vorschau · eigener Tag',
    (await preview.locator('.performance-import__skipped').innerText()).startsWith('1 Tag:'),
    facts,
  )
  // Das Beispiel-Depot ist mehr wert als die erfundene Reihe.
  check(
    'Vorschau · Abweichung',
    await preview.locator('.performance-import__deviation').isVisible(),
    'keine Warnung',
  )
  await capture(panel, 'performance-import-preview.png')

  await preview.getByRole('button', { name: 'Abbrechen' }).click()
  await preview.waitFor({ state: 'detached', timeout: 5000 })
  check('Abbrechen', (await stored()).length === 1, 'es wurde gespeichert')

  const importFile = async () => {
    await input.setInputFiles(csv)
    await preview.getByRole('button', { name: 'Werte übernehmen' }).click()
    await panel.locator('.performance-import__done').waitFor({ timeout: 20000 })
  }
  await importFile()
  const after = await stored()
  check('Übernommen', after.length === days.length, `${after.length} Tage gespeichert`)
  const todayEntry = after.find((entry) => entry.date === before[0].date)
  check('Eigener Tag unverändert', todayEntry?.total === before[0].total, `${todayEntry?.total}`)
  await importFile()
  check('Zweiter Import', (await stored()).length === days.length, 'doppelte Tage')

  // Dashboard: Der Wertverlauf beginnt mit dem ersten importierten Tag.
  await page.goto(`${origin}/#/`)
  await page.locator('.dashboard__kpis').waitFor({ timeout: 20000 })
  await page.locator('.dashboard__kpis button').first().click()
  const chart = page.locator('.value-chart .ux-line-chart')
  await chart.waitFor({ timeout: 20000 })
  await page.getByRole('button', { name: 'Echt', exact: true }).click()
  const recorded = (await readChartLines(chart)).find((entry) => entry.id === 'snapshots')
  await page.waitForTimeout(1500)
  await capture(page, 'performance-import-dashboard.png')
  check(
    'Dashboard',
    recorded?.points.length === days.length && recorded.points[0].y === days[0].total,
    `${recorded?.points.length} Punkte, erster Wert ${recorded?.points[0]?.y}`,
  )

  // Entnahmeplan: Januarwerte kommen aus dem Import.
  await page.goto(`${origin}/#/withdrawal`)
  await page.getByRole('button', { name: 'Plan mit heutigem Depotwert beginnen' }).click()
  const startYear = page.locator('.plan__start-year input')
  await startYear.fill(String(year - 1))
  await startYear.press('Enter')
  const startAmount = page.locator('.plan__start-amount input')
  const january = days.find((day) => day.date === `${year - 1}-01-01`).total
  await page
    .waitForFunction(
      (expected) =>
        document.querySelector('.plan__start-amount input')?.value.replace(/\D/g, '') === expected,
      String(january),
      { timeout: 20000 },
    )
    .catch(() => undefined)
  const shownStart = (await startAmount.inputValue()).replace(/\D/g, '')
  check(
    'Entnahmeplan',
    shownStart === String(january),
    `Startbetrag ${shownStart} statt ${january}`,
  )
  const tag = page.locator('.plan__cell-value .plan__limit-tag').first()
  const source = (await tag.count()) ? (await tag.innerText()).trim() : ''
  const hint = await page.locator('.plan__hint').innerText()
  check(
    'Entnahmeplan · Herkunft',
    source === 'Tageswert' && hint.includes('Portfolio Performance'),
    `Kennzeichen „${source}“, Hinweis „${hint}“`,
  )

  // Backup.
  await page.goto(`${origin}/#/settings?tab=backup`)
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Backup', exact: true }).last().click(),
  ])
  const backup = JSON.parse(readFileSync(await download.path(), 'utf8'))
  check(
    'Backup',
    backup.valueHistory.length === days.length &&
      backup.valueHistory.filter((entry) => entry.imported).length === days.length - 1,
    `${backup.valueHistory.length} Tageswerte`,
  )

  const english = await openPage('en')
  await english.setViewportSize({ width: 390, height: 844 })
  await english.goto(`${origin}/#/settings?tab=data`)
  await english.locator('.performance-import input[type="file"]').setInputFiles(csv)
  const englishPreview = english.locator('.performance-import__preview')
  await englishPreview.waitFor({ timeout: 10000 })
  const overflow = await english.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  check(
    'Englisch am Telefon',
    (await englishPreview.innerText()).includes('does not name a currency') && overflow <= 0,
    `${overflow} px waagrechtes Scrollen`,
  )
  await capture(english.locator('.performance-import'), 'performance-import-mobile.png')
})
