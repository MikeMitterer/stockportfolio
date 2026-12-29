// Ziel der Entnahme und die dafür mögliche Quote.
// Teil von withdrawal-check.mjs; nur importieren, nicht direkt aufrufen.
import { mobileViewport, horizontalOverflow } from './page.mjs'

/** Depoterhalt statt Depotverzehr (T-217). */
export async function checkGoal(view) {
  const { page, check, fail, capture } = view

  await check('Ziel', async (label) => {
    const choose = (name) => page.locator('.goal .n-radio', { hasText: name }).click()
    const text = async (locator) => (await locator.innerText()).replace(/\s+/g, ' ')
    const outcome = page.locator('.withdrawal__outcome')
    const leads = page.locator('.withdrawal-kpis__lead')
    const chart = page.locator('.withdrawal__chart--value')
    const target = chart.locator('.band-chart__target')
    if (!(await page.locator('.goal .n-radio--checked').innerText()).includes('Depotverzehr'))
      fail(label, 'Vorgabe ist nicht Depotverzehr')
    if (await target.count()) fail(label, 'Linie zum Erhalt schon beim Depotverzehr')
    const before = await text(outcome)
    const lasting = await leads.allInnerTexts()

    await choose('Depoterhalt')
    await target.waitFor({ timeout: 10000 })
    await page.waitForTimeout(800)
    await page.reload()
    await target.waitFor({ timeout: 30000 })
    const kept = await leads.allInnerTexts()
    if (kept.length !== 2) fail(label, `${kept.length} statt 2 Hauptaussagen`)
    for (const [index, lead] of kept.entries()) {
      if (!/^\d+ % der Durchläufe erhalten das Depot bis 95\./.test(lead.replace(/\s+/g, ' ')))
        fail(label, `Hauptaussage „${lead}“`)
      if (parseInt(lead) > parseInt(lasting[index])) fail(label, 'Erhalt gelingt öfter als Verzehr')
    }
    if (
      !(await text(chart.locator('.band-chart__legend'))).includes(
        'Wert, der erhalten bleiben soll',
      )
    )
      fail(label, 'Legende ohne den Wert, der erhalten bleiben soll')
    // Der Betrag steht an der Kennzahl und im Tooltip des letzten Jahres.
    const needed = /erhalten ist das Depot ab (€ [\d.]+)/.exec(await text(outcome))?.[1]
    const svg = chart.locator('.band-chart__svg')
    await svg.scrollIntoViewIfNeeded()
    const { width } = await svg.boundingBox()
    await svg.hover({ position: { x: width - 17, y: 100 } })
    const tip = await text(chart.locator('.band-chart__tip'))
    if (!needed || !tip.includes(`Wert, der erhalten bleiben soll ${needed}`))
      fail(label, `Tooltip „${tip}“ ohne ${needed}`)
    await capture(chart, 'withdrawal-goal-chart.png')
    await capture(page.locator('.withdrawal'), 'withdrawal-goal.png')
    await page.mouse.move(0, 0)

    const wide = page.viewportSize()
    await page.setViewportSize(mobileViewport)
    await page.reload()
    await target.waitFor({ timeout: 30000 })
    const overflow = () => horizontalOverflow(page)
    if ((await overflow()) > 0) fail(label, 'Telefon: waagrechtes Scrollen im Ergebnis')
    await capture(chart, 'withdrawal-goal-chart-mobile.png')
    await page.getByRole('button', { name: 'Parameter anzeigen' }).click()
    await page.locator('.goal').waitFor({ timeout: 10000 })
    if ((await overflow()) > 0) fail(label, 'Telefon: waagrechtes Scrollen im Fenster')
    await capture(page, 'withdrawal-goal-mobile.png')
    await page.setViewportSize(wide)
    await page.reload()
    await target.waitFor({ timeout: 30000 })

    await choose('Depotverzehr')
    await target.waitFor({ state: 'detached', timeout: 10000 })
    await page.waitForTimeout(800)
    if ((await text(outcome)) !== before)
      fail(label, 'zurück beim Depotverzehr stehen andere Zahlen')
    return `${kept.map((lead) => parseInt(lead)).join(' / ')} % erhalten ab ${needed}`
  })
}

/** Millisekunden je Reglerschritt, bis das neue Bild steht. */
async function measurePace(view, label) {
  const { page, fail } = view

  const pace = {}
  for (const field of ['rate', 'ceiling']) {
    const handle = page.locator(`.strategy__${field} [role="slider"]`)
    await handle.focus()
    pace[field] = await handle.evaluate(async (element) => {
      const start = window.performance.now()
      for (let step = 0; step < 20; step += 1) {
        const code = step % 2 ? 'ArrowLeft' : 'ArrowRight'
        element.dispatchEvent(
          new window.KeyboardEvent('keydown', { key: code, code, bubbles: true }),
        )
        const before = element.getAttribute('aria-valuenow')
        await new Promise((done) => window.requestAnimationFrame(() => setTimeout(done)))
        if (element.getAttribute('aria-valuenow') === before) return Infinity
      }
      return Math.round((window.performance.now() - start) / 20)
    })
    if (pace[field] > 200) fail(label, `Regler ${field}: ${pace[field]} ms je Schritt`)
  }
  return pace
}

/** Mögliche Entnahmequote für das gewählte Ziel (T-219). */
export async function checkPossibleRate(view) {
  const { page, check, fail, capture, fillNumber } = view

  await check('Mögliche Quote', async (label) => {
    const goal = (name) => page.locator('.goal .n-radio', { hasText: name }).click()
    const certainty = page.locator('.certainty input')
    const kpis = page.locator('.withdrawal__kpis--fixed')
    const rate = page.locator('.strategy__rate input')
    const line = async (strategy = 'fixed') =>
      (await page.locator(`.withdrawal__kpis--${strategy} .possible-rate`).innerText()).replace(
        /\s+/g,
        ' ',
      )
    const share = async () => parseInt(await kpis.locator('.withdrawal-kpis__share').innerText())
    const pattern =
      /^Damit (\d+) % der Durchläufe das Ziel erreichen, sind höchstens (\d+,\d) % Entnahme möglich: € ([\d.]+) im ersten Jahr\./
    const read = async (strategy) => {
      const text = await line(strategy)
      const [, asked, found, amount] = pattern.exec(text) ?? []
      if (!found) throw new Error(`„${text}“`)
      return { asked, rate: found, amount }
    }
    if ((await certainty.inputValue()) !== '90')
      fail(label, `Vorgabe ${await certainty.inputValue()} statt 90`)

    const depleting = await read('fixed')
    await read('dynamic')
    // 500.000 € Basisbetrag aus dem Schritt davor.
    const amount = Math.round(5000 * parseFloat(depleting.rate.replace(',', '.')))
    if (Number(depleting.amount.replaceAll('.', '')) !== amount)
      fail(label, `Betrag ${depleting.amount} passt nicht zu ${depleting.rate} %`)
    await kpis.getByRole('button', { name: 'Quote übernehmen' }).click()
    await page.waitForTimeout(400)
    if ((await rate.inputValue()) !== depleting.rate)
      fail(label, `übernommen ${await rate.inputValue()} statt ${depleting.rate}`)
    if ((await share()) < 90) fail(label, `nur ${await share()} % nach der Übernahme`)
    if (!(await line()).includes('Das ist deine eingestellte Quote.'))
      fail(label, 'übernommene Quote wird nicht als eingestellt genannt')
    await capture(
      page.locator('.withdrawal__outcome .settings__card').first(),
      'withdrawal-possible.png',
    )
    const next = (parseFloat(depleting.rate.replace(',', '.')) + 0.1).toFixed(1).replace('.', ',')
    await fillNumber(rate, next)
    const missed = await kpis.locator('.withdrawal-kpis__note').innerText()
    const failures = Number(/In ([\d\s]+) von/.exec(missed)?.[1].replace(/\s/g, ''))
    if (!(failures > 200)) fail(label, `${next} % erreicht die 90 % auch: „${missed}“`)
    await fillNumber(rate, '4')

    // Regler bleiben flüssig: Zeit je Schritt, bis das neue Bild steht. Die Quote
    // löst keine Suche aus, die Obergrenze schon (T-219).
    const pace = await measurePace(view, label)

    // Weniger Sicherheit erlaubt mehr; die Wahl übersteht das Neuladen.
    await fillNumber(certainty, '50')
    await page.waitForTimeout(800)
    await page.reload()
    await kpis.waitFor({ timeout: 30000 })
    const relaxed = await read('fixed')
    if (relaxed.asked !== '50' || !(parseFloat(relaxed.rate) >= parseFloat(depleting.rate)))
      fail(label, `50 %: ${JSON.stringify(relaxed)}`)

    // Depoterhalt in jedem Durchlauf: Das schafft mit diesen Kursen keine Quote.
    await goal('Depoterhalt')
    await fillNumber(certainty, '100')
    await page.waitForTimeout(300)
    if (!(await line()).startsWith('Mit keiner Entnahmequote erreichen 100 % der Durchläufe'))
      fail(label, `ohne mögliche Quote: „${await line()}“`)

    const wide = page.viewportSize()
    await page.waitForTimeout(800)
    await page.setViewportSize(mobileViewport)
    for (const [asked, name] of [
      ['100', 'none'],
      ['50', 'rate'],
    ]) {
      await page.reload()
      await kpis.waitFor({ timeout: 30000 })
      const overflow = await horizontalOverflow(page)
      if (overflow > 0) fail(label, `Telefon, ${asked} %: waagrechtes Scrollen`)
      await capture(
        page.locator('.withdrawal__outcome .settings__card').first(),
        `withdrawal-possible-${name}-mobile.png`,
      )
      await page.getByRole('button', { name: 'Parameter anzeigen' }).click()
      await fillNumber(certainty, '50')
      await page.waitForTimeout(800)
    }
    await fillNumber(certainty, '90')
    await goal('Depotverzehr')
    await page.waitForTimeout(800)
    await page.setViewportSize(wide)
    await page.reload()
    await kpis.waitFor({ timeout: 30000 })
    return `${depleting.rate} % bei 90 %, ${relaxed.rate} % bei 50 %, keine beim Erhalt mit 100 %, Regler ${pace.rate} und ${pace.ceiling} ms je Schritt`
  })
}
