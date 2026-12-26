// Liest Diagramme aus `UxLineChart` in den Prüfskripten unter frontend/scripts/.
// Nur importieren, nicht direkt aufrufen.
//
// Ein Canvas hat keine Elemente, die sich abfragen lassen. Gelesen werden
// deshalb die Texte, die chart.js zuletzt gemalt hat, und die Linien, die die
// App dem Diagramm gegeben hat (nur im Dev-Server von Vite erreichbar).

/**
 * Merkt sich auf jedem Canvas die Texte des letzten Bilds. chart.js leert den
 * Canvas vor jedem Bild mit `clearRect`. Vor dem Öffnen der Seite aufrufen.
 */
export async function recordCanvasTexts(context) {
  await context.addInitScript(() => {
    const { clearRect, fillText } = window.CanvasRenderingContext2D.prototype
    window.CanvasRenderingContext2D.prototype.clearRect = function (...args) {
      this.canvas.drawnTexts = []
      return clearRect.apply(this, args)
    }
    window.CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
      ;(this.canvas.drawnTexts ??= []).push(String(text))
      return fillText.call(this, text, ...args)
    }
  })
}

/** Texte des letzten Bilds; die Einblendung dauert eine Sekunde. */
export async function readCanvasTexts(page, canvas) {
  await page.waitForTimeout(1500)
  return canvas.evaluate((element) => element.drawnTexts ?? [])
}

/** Die Linien eines Diagramms (`.ux-line-chart`): Kennung, Name und Punkte. */
export function readChartLines(chart) {
  return chart.evaluate((element) =>
    element.__vueParentComponent.props.lines.map(({ id, label, points }) => ({
      id,
      label,
      points: points.map(({ x, y }) => ({ x, y })),
    })),
  )
}
