// Index aus StockInfo als Renditebasis statt des gewählten Papiers.
// Teil von withdrawal-check.mjs; nur importieren, nicht direkt aufrufen.
import { longBasis } from './page.mjs'

/** Schwankende Monatsschlüsse eines Index, der letzte Kurs `daysAgo` Tage alt. */
function monthlyCloses({ years, daysAgo }) {
  const last = new Date(Date.now() - daysAgo * 86_400_000)
  return Array.from({ length: years * 12 + 1 }, (_, index) => {
    const back = years * 12 - index
    const date = back
      ? new Date(Date.UTC(last.getUTCFullYear(), last.getUTCMonth() - back + 1, 0))
      : last
    const close = 100 * 1.06 ** (index / 12) * (1 + 0.2 * Math.sin(index / 9))
    return { date: date.toISOString().slice(0, 10), close }
  })
}

/** Gleiche Börsenjahre: Alle Balken sind nur gemeinsam verschoben oder skaliert. */
function sameYears(a, b) {
  const low = a.indexOf(Math.min(...a))
  const high = a.indexOf(Math.max(...a))
  const scale = (b[high] - b[low]) / (a[high] - a[low])
  // Balken sind mindestens 1 px hoch: Ein Jahr nahe null springt mit dem Vorzeichen um 2 px.
  return a.every((value, year) => Math.abs(b[low] + (value - a[low]) * scale - b[year]) < 2.5)
}

/** Schiebt zwei Indizes unter; der Teststack hat keine. */
async function serveIndexes(page) {
  const indexes = [
    { symbol: '^990100-USD-STRD', name: 'MSCI World', years: 50, daysAgo: 30 },
    { symbol: '^892400-USD-STRD', name: 'MSCI ACWI', years: 38, daysAgo: 1 },
  ]
  await page.route('**/api/stockinfo/instruments', async (route) => {
    const response = await route.fetch()
    const papers = await response.json()
    const listings = indexes.map(({ symbol, name }) => ({
      ...papers[0],
      listing_id: symbol,
      identity: { kind: 'index', index_symbol: symbol },
      isin: null,
      symbol,
      name,
      type: 'index',
      currency: 'USD',
    }))
    return route.fulfill({ response, json: [...listings, ...papers] })
  })
  await page.route('**/api/stockinfo/quote/by-symbol/*/daily*', (route) => {
    const path = decodeURIComponent(new URL(route.request().url()).pathname)
    const index = indexes.find(({ symbol }) => path.includes(symbol))
    return index ? route.fulfill({ json: monthlyCloses(index) }) : route.continue()
  })
}

/** Die Seite schlägt den Index mit aktuellem Kurs vor und nennt den Zuschlag. */
async function checkSuggestedIndex(view, label, index) {
  const { fail, capture } = view
  const { page, line } = index

  const suggested = await line.innerText()
  if (!suggested.includes('MSCI ACWI') || suggested.includes(longBasis))
    fail(label, `Datenbasis „${suggested}“`)
  if (!suggested.includes('2,0 % Dividendenzuschlag')) fail(label, `Zuschlag fehlt: „${suggested}“`)
  const source = await page.locator('.withdrawal__spread-source').innerText()
  for (const part of ['MSCI ACWI', 'Umgerechnet von USD in EUR', '2,0 % Dividendenzuschlag'])
    if (!source.includes(part)) fail(label, `Schwankung ohne „${part}“: „${source}“`)
  if (await page.locator('.withdrawal__outdated').count())
    fail(label, 'Kurs von gestern gilt als veraltet')
  await capture(page, 'withdrawal-index.png')
  return suggested
}

/** Umrechnung aus USD: verkürzter Zeitraum und die Zeit vor dem Euro. */
async function checkConversion(view, label, index, suggested) {
  const { fail } = view
  const { page } = index

  // Wechselkurse des Teststacks beginnen im Januar 1995, der Index früher.
  if (!suggested.includes('Umgerechnet von USD in EUR'))
    fail(label, `Umrechnung fehlt: „${suggested}“`)
  if (
    !/Kurshistorie \d+\.0?1\.(19)?95 bis/.test(suggested) ||
    !suggested.includes('Kurse gibt es von')
  )
    fail(label, `verkürzter Zeitraum fehlt: „${suggested}“`)
  if (/[a-z]\.[A-Z]/.test(suggested)) fail(label, `Leerzeichen fehlt: „${suggested}“`)
  if (
    !suggested.includes('Vor 1999 gab es den Euro noch nicht') ||
    !suggested.includes('der D-Mark')
  )
    fail(label, `Zeit vor dem Euro wird nicht erklärt: „${suggested}“`)
  if ((await page.locator('.withdrawal__result').innerText()).includes('DEM'))
    fail(label, 'Kürzel DEM steht noch da')
  const unconverted = page.locator('.withdrawal__unconverted')
  if (await unconverted.count()) fail(label, 'Hinweis trotz Umrechnung')
}

/** Umrechnung abschalten: ganze Kurshistorie, keine Warnung, übersteht das Neuladen. */
async function checkConversionSwitch(view, label, index) {
  const { fail, capture } = view
  const { page, line, worst, reload, before, unconverted } = index

  const convert = page.locator('.withdrawal__convert [role="switch"]')
  const setConversion = async (enabled) => {
    await convert.focus()
    await page.keyboard.press('Space')
    await page.waitForTimeout(1000)
    if ((await convert.getAttribute('aria-checked')) !== String(enabled))
      fail(label, `Umrechnung lässt sich nicht ${enabled ? 'ein' : 'aus'}schalten`)
  }
  await setConversion(false)
  await reload()
  const own = await line.innerText()
  if (!own.includes('Renditen in USD, ohne Wechselkurse') || own.includes('Umgerechnet'))
    fail(label, `ohne Umrechnung „${own}“`)
  if (!own.includes('(38 Jahre)')) fail(label, `Kurshistorie bleibt verkürzt: „${own}“`)
  if (await unconverted.count()) fail(label, 'abgeschaltete Umrechnung gilt als Fehler')
  if ((await worst.innerText()) === before) fail(label, 'Schalter ändert die Renditen nicht')
  await capture(page, 'withdrawal-index-own.png')
  await setConversion(true)
}

/** Ohne Wechselkurse erscheint der Hinweis, und die Renditen ändern sich. */
async function checkMissingRates(view, label, index) {
  const { fail, capture } = view
  const { page, line, worst, reload, before, unconverted } = index

  const fxRoute = '**/api/stockinfo/fx/history*'
  await page.route(fxRoute, (route) =>
    route.fulfill({
      status: 404,
      json: { code: 'fx_pair_not_found', params: { base: 'USD', quote: 'EUR' } },
    }),
  )
  await reload()
  if (
    !(await unconverted.count()) ||
    !(await unconverted.innerText()).includes('keine Wechselkursbewegungen')
  )
    fail(label, 'ohne Wechselkurse fehlt der Hinweis')
  if (!(await page.locator('.withdrawal__convert').innerText()).includes('Liegen Wechselkurse vor'))
    fail(label, 'Text am Schalter widerspricht dem Hinweis')
  if ((await line.innerText()).includes('Umgerechnet'))
    fail(label, 'Umrechnung genannt, obwohl Wechselkurse fehlen')
  if ((await worst.innerText()) === before) fail(label, 'Umrechnung ändert die Renditen nicht')
  await capture(page, 'withdrawal-index-unconverted.png')
  await page.unroute(fxRoute)
  await reload()
  if ((await worst.innerText()) !== before) fail(label, 'Umrechnung kommt nicht wieder')
}

/** Felder und Handgriffe rund um den einzelnen Verlauf. */
function courseControls(page) {
  const dividend = page.locator('.withdrawal__dividend input')
  const inflation = page.locator('.strategy__inflation input')
  const shift = page.locator('.course__shift')
  const set = async (input, value) => {
    await input.fill(value)
    await input.press('Tab')
    await page.waitForTimeout(400)
  }
  const showCourse = async (name) => {
    await page.locator('.withdrawal__course .n-radio', { hasText: name }).click()
    await page.waitForTimeout(200)
  }
  const returnBars = () =>
    page
      .locator('.course-chart__bar')
      .evaluateAll((all) =>
        all.map(
          (bar) =>
            Number(bar.getAttribute('height')) *
            (bar.classList.contains('course-chart__bar--loss') ? -1 : 1),
        ),
      )
  return { dividend, inflation, shift, set, showCourse, returnBars }
}

/** Zuschlag und Inflation lassen die Börsenjahre stehen (T-213). */
async function checkStableYears(view, label, index) {
  const { fail, capture } = view
  const { page } = index

  const { dividend, inflation, shift, set, showCourse, returnBars } = courseControls(page)
  const shown = {}
  for (const name of ['Gut', 'Mittel', 'Schlecht']) {
    await showCourse(name)
    shown[name] = await returnBars()
  }
  if (sameYears(shown.Schlecht, shown.Gut)) fail(label, 'Vergleich der Börsenjahre taugt nicht')
  await set(dividend, '2,1')
  if (!sameYears(shown.Schlecht, await returnBars()))
    fail(label, 'Zuschlag 2,1 statt 2,0 % ändert die Börsenjahre')
  if (await shift.count()) fail(label, 'Hinweis schon bei kleiner Änderung')
  await set(dividend, '4')
  await set(inflation, '10')
  const hints = []
  for (const name of ['Gut', 'Mittel', 'Schlecht']) {
    await showCourse(name)
    if (!sameYears(shown[name], await returnBars()))
      fail(label, `Zuschlag 4 % und Inflation 10 % ändern die Börsenjahre („${name}“)`)
    if (await shift.count()) hints.push(`${name}: ${await shift.innerText()}`)
  }
  if (!hints.length || !hints.every((text) => /tragen \d+\s%/.test(text)))
    fail(label, `Hinweis auf verschobenen Verlauf: „${hints.join(' | ')}“`)
  else await showCourse(hints[0].split(':')[0])
  await capture(page.locator('.withdrawal__course'), 'withdrawal-course-shift.png')
}

/** Neu auslosen nimmt den Hinweis weg; ohne Zuschlag ändern sich die Renditen. */
async function checkWithoutDividend(view, label, index) {
  const { fail } = view
  const { page, line, worst, before } = index

  const { dividend, inflation, shift, set } = courseControls(page)
  await page.getByRole('button', { name: 'Neu auslosen', exact: true }).click()
  await page.waitForTimeout(400)
  if (await shift.count()) fail(label, 'Hinweis bleibt nach dem Auslosen stehen')
  await set(inflation, '2')
  await dividend.fill('0')
  await dividend.press('Tab')
  await page.waitForTimeout(500)
  if ((await line.innerText()).includes('Dividendenzuschlag'))
    fail(label, 'Zuschlag 0 wird weiter genannt')
  if ((await worst.innerText()) === before) fail(label, 'Zuschlag ändert die Renditen nicht')
}

/** Die Wahl des anderen Index übersteht das Neuladen; sein alter Kurs wird gemeldet. */
async function checkOtherIndex(view, label, index) {
  const { fail, capture } = view
  const { page, line, reload } = index

  const select = page.locator('.withdrawal__basis .n-base-selection')
  await select.click()
  const options = page.locator('.n-base-select-option')
  await options.first().waitFor({ timeout: 10000 })
  if ((await options.count()) !== 2) fail(label, `${await options.count()} statt 2 zur Wahl`)
  await options.filter({ hasText: 'MSCI World' }).click()
  // Länger als die Wartezeit vor dem Speichern.
  await page.waitForTimeout(1000)
  await reload()
  const chosen = await line.innerText()
  if (!chosen.includes('MSCI World')) fail(label, `nach dem Neuladen „${chosen}“`)
  const outdated = page.locator('.withdrawal__outdated')
  if (!(await outdated.count()) || !(await outdated.innerText()).includes('veraltet'))
    fail(label, 'veralteter Index wird nicht gemeldet')
  await capture(page, 'withdrawal-index-outdated.png')

  // Zurück zum Vorschlag, damit ein zweiter Lauf dieselbe Ausgangslage hat.
  await select.click()
  await options.filter({ hasText: 'MSCI ACWI' }).click()
  await page.waitForTimeout(1000)
}

/** Rechnet mit dem Index, bis er wieder weg ist. */
export async function checkIndexBasis(view) {
  const { origin, check, fail, openWindow, signIn } = view

  await check('Index als Renditebasis', async (label) => {
    const { page, context } = await openWindow()
    await signIn(page)
    await serveIndexes(page)
    const line = page.locator('.withdrawal__basis-line')
    const reload = async () => {
      await page.goto(`${origin}/#/withdrawal?view=simulate`)
      await page.reload()
      await line.waitFor({ timeout: 30000 })
    }
    await reload()
    const worst = page.locator('.spread, .withdrawal__course').first()
    const index = {
      page,
      line,
      reload,
      worst,
      before: await worst.innerText(),
      convert: page.locator('.withdrawal__convert [role="switch"]'),
      unconverted: page.locator('.withdrawal__unconverted'),
    }
    const suggested = await checkSuggestedIndex(view, label, index)
    await checkConversion(view, label, index, suggested)
    await checkConversionSwitch(view, label, index)
    await checkMissingRates(view, label, index)
    await checkStableYears(view, label, index)
    await checkWithoutDividend(view, label, index)
    await checkOtherIndex(view, label, index)

    await page.unrouteAll({ behavior: 'wait' })
    await reload()
    const fallback = await line.innerText()
    if (await index.convert.count()) fail(label, 'Schalter trotz gleicher Währung')
    if (!fallback.includes(longBasis) || fallback.includes('Dividendenzuschlag'))
      fail(label, `ohne Index „${fallback}“`)
    await context.close()
    return suggested
  })
}
