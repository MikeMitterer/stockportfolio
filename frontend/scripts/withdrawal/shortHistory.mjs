// Papier mit zu kurzer Geschichte.
// Teil von withdrawal-check.mjs; nur importieren, nicht direkt aufrufen.
import { longBasis, shortBasis } from './page.mjs'

/** Die Seite weist das Papier ab, auch als Toast. */
export async function checkShortHistory(view) {
  const { page, check, fail, capture, openWithdrawal, chooseBasis } = view

  await check('Kurze Geschichte', async (label) => {
    await openWithdrawal()
    await chooseBasis(shortBasis)
    await page.waitForFunction(
      () => document.querySelector('.withdrawal__note')?.textContent?.includes('zu kurz'),
      undefined,
      { timeout: 20000 },
    )
    if (await page.locator('.withdrawal-kpis').count()) fail(label, 'Kennzahlen trotzdem da')
    const toast = page.locator('.n-notification', { hasText: 'Zu wenig Kursdaten' })
    await toast.waitFor({ timeout: 5000 })
    if (!(await toast.innerText()).includes(shortBasis)) fail(label, 'Toast nennt das Papier nicht')
    await capture(page, 'withdrawal-toast.png')
    await chooseBasis(longBasis)
    await page.locator('.withdrawal-kpis').first().waitFor({ timeout: 30000 })
    return `${shortBasis} abgewiesen`
  })
}
