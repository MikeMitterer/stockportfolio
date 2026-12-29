// Basisbetrag und Renditebasis.
// Teil von withdrawal-check.mjs; nur importieren, nicht direkt aufrufen.
import { longBasis } from './page.mjs'

/** Vorschlag aus dem gerundeten Depotwert; liefert ihn. */
async function checkSuggestion(view, label) {
  const { page, fail, capture, openWithdrawal, expectRoundingHint } = view

  await openWithdrawal()
  const base = page.locator('.withdrawal__base')
  const restore = base.getByRole('button', { name: 'Depotwert übernehmen' })
  if (await restore.isVisible()) await restore.click()
  // Ein Endalter aus einem abgebrochenen Lauf zurücknehmen.
  const restoreAge = page.getByRole('button', { name: 'Lebenserwartung übernehmen' })
  if (await restoreAge.isVisible()) await restoreAge.click()
  if (!(await base.innerText()).includes('Vorschlag: aktueller Depotwert'))
    fail(label, 'kein Vorschlag aus dem Depotwert')
  const suggested = await base.locator('input').inputValue()
  if (!suggested || suggested === '0') fail(label, `Vorschlag „${suggested}“`)
  // Das Fragezeichen erklärt die Rundung (T-220).
  if (Number(suggested.replace(/\D/g, '')) % 1000) fail(label, `${suggested} nicht gerundet`)
  await expectRoundingHint(base.locator('.ux-hint__trigger'), label)
  await capture(page, 'withdrawal-rounded-base.png')
  await page.mouse.move(0, 0)
  return suggested
}

/** Zahl und Text der Hauptaussage stimmen überein. */
async function checkLeadSentence(view, label) {
  const { page, fail } = view

  // Zahl und Text bilden einen Satz, und beide nennen dieselbe Auszählung (T-211).
  const success = (
    await page.locator('.withdrawal__kpis--fixed .withdrawal-kpis__lead').innerText()
  ).replace(/\s+/g, ' ')
  const [, share, depleted] =
    /^(\d+) % der Durchläufe reichen bis 95\. In (\S+(?: \d{3})?)(?: von| der) 2 000 Durchläufen? war das Geld vorher aufgebraucht\./.exec(
      success,
    ) ?? []
  const missed = depleted === 'keinem' ? 0 : Number((depleted ?? '').replace(' ', ''))
  if (Math.floor(100 - missed / 20 + 1e-9) !== Number(share) || success.includes('ausgezahlt'))
    fail(label, `Hauptaussage „${success}“`)
}

/** Ohne Basis bittet die Seite um eine Wahl; danach stehen Kennzahlen und Diagramme. */
async function checkReturnBasis(view, label) {
  const { page, fail, result, chooseBasis } = view

  // Erst der geladene Katalog sagt, ob stattdessen ein Index gilt.
  await result.getByText('Wähle ein Wertpapier').waitFor({ timeout: 20000 })

  await chooseBasis(longBasis)
  await page.locator('.withdrawal-kpis').first().waitFor({ timeout: 30000 })
  const line = await page.locator('.withdrawal__basis-line').innerText()
  if (!line.includes(longBasis) || !line.includes('Durchläufe')) fail(label, `Datenbasis „${line}“`)
  if ((await result.innerText()).includes('weniger als 15 Jahre'))
    fail(label, 'Warnung trotz 25 Jahren Geschichte')
  const gapNote = page.locator('.withdrawal__gaps')
  if (!(await gapNote.count()) || !(await gapNote.innerText()).includes('für 1 Monat.'))
    fail(label, 'fehlender Monat der Langreihe wird nicht genannt')
  for (const chart of ['value', 'withdrawal']) {
    const area = await page
      .locator(`.withdrawal__chart--${chart} .band-chart__area--primary`)
      .getAttribute('d')
    const median = await page
      .locator(`.withdrawal__chart--${chart} .band-chart__median--primary`)
      .getAttribute('d')
    if (!area || !median) fail(label, `Diagramm ${chart}: Fläche oder Median fehlt`)
  }
  await checkLeadSentence(view, label)
  return line
}

/** Das Symbol „Depotwert übernehmen“ stellt den Vorschlag wieder her. */
async function checkRestoreButton(view, label, suggested) {
  const { page, fail, capture } = view

  const base = page.locator('.withdrawal__base')
  const restore = base.getByRole('button', { name: 'Depotwert übernehmen' })
  // Das Symbol steht rechts neben der Beschriftung und nennt sich im Tooltip.
  const caption = await base.locator('.settings__label').boundingBox()
  const icon = await restore.boundingBox()
  const middle = icon.y + icon.height / 2
  if (
    icon.x < caption.x + caption.width ||
    middle < caption.y ||
    middle > caption.y + caption.height
  )
    fail(label, 'Symbol steht nicht rechts neben der Beschriftung')
  if ((await restore.innerText()).trim()) fail(label, 'Knopf zeigt Text statt Symbol')
  if ((await restore.getAttribute('title')) !== 'Depotwert übernehmen')
    fail(label, 'Symbol ohne Tooltip')
  await capture(base, 'withdrawal-base.png')
  await restore.focus()
  // Erst jetzt gemessen: Aufnahme und Fokus rollen das Fenster zum Feld.
  const inputTop = (await base.locator('input').boundingBox()).y
  await page.keyboard.press('Enter')
  await page.waitForTimeout(300)
  if (Math.abs((await base.locator('input').boundingBox()).y - inputTop) > 0.5)
    fail(label, 'Feld springt, wenn das Symbol verschwindet')
  if (!(await base.innerText()).includes('Vorschlag: aktueller Depotwert'))
    fail(label, 'Vorschlag nicht wiederhergestellt')
  if ((await base.locator('input').inputValue()) !== suggested)
    fail(label, `nach Wiederherstellen ${await base.locator('input').inputValue()}`)
}

/** Ein überschriebener Betrag gilt für die Rechnung; liefert die erste Entnahme. */
async function checkOverride(view, label, suggested) {
  const { page, fail, capture, fillNumber, firstWithdrawal } = view

  const base = page.locator('.withdrawal__base')
  // Überschreiben gilt für die Rechnung, „Depotwert übernehmen“ stellt zurück.
  // Mit Tausenderpunkt getippt (T-225).
  await fillNumber(base.locator('input'), '500.000')
  if (!(await base.innerText()).includes('Selbst festgelegt'))
    fail(label, 'Überschreiben wird nicht genannt')
  await fillNumber(page.locator('.strategy__rate input'), '4')
  const first = await firstWithdrawal()
  if (!first.includes('20.000')) fail(label, `erste Entnahme „${first}“ statt 20.000`)
  await capture(page.locator('.withdrawal'), 'withdrawal.png')
  await checkRestoreButton(view, label, suggested)
  await fillNumber(base.locator('input'), '500000')
  return first
}

/** Basisbetrag und Renditebasis; danach gelten 500.000 und die Langreihe. */
export async function checkBase(view) {
  const { check } = view

  await check('Basisbetrag', async (label) => {
    const suggested = await checkSuggestion(view, label)
    await check('Renditebasis', (basisLabel) => checkReturnBasis(view, basisLabel))
    const first = await checkOverride(view, label, suggested)
    return `Vorschlag ${suggested}, überschrieben 500000 → ${first}`
  })
}
