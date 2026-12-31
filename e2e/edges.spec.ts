import { devices, expect, test, type Page } from '@playwright/test'

async function openWallet(page: Page) {
  await page.goto('./')
  await page.locator('input[type="file"][accept*="application/json"]').first().setInputFiles('docs/fixtures/trifold-wallet.doc.json')
  await page.getByRole('button', { name: 'Replace current drawing', exact: true }).click()
}
const finish = (page: Page) => page.getByLabel('Edge finish')
const colour = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

test('edges are finished, coloured and sealed, all at once or one piece at a time', async ({ page }) => {
  test.setTimeout(90_000)
  await openWallet(page)
  await page.getByRole('button', { name: '3D assembly', exact: true }).click()
  await page.getByTestId('inspector-tab-preview3d').click()
  await page.locator('.edge-panel > summary').click()
  await expect(finish(page)).toHaveValue('raw')
  await expect(page.getByLabel('Sealed with')).toHaveCount(0)

  await finish(page).selectOption('paint')
  await colour(page, 'Red').click()
  await page.getByLabel('Sealed with').selectOption('wax')

  await page.getByLabel('Edges of').selectOption({ label: 'Card pocket' })
  await expect(finish(page)).toHaveValue('paint')
  await colour(page, 'Navy').click()
  await expect(colour(page, 'Navy')).toHaveAttribute('aria-pressed', 'true')
  await page.getByLabel('Edges of').selectOption({ label: 'All pieces' })
  await expect(finish(page)).toHaveValue('')

  // One change is one step to undo.
  await page.getByRole('button', { name: /^Undo/ }).first().click()
  await expect(finish(page)).toHaveValue('paint')
  await expect(colour(page, 'Red')).toHaveAttribute('aria-pressed', 'true')

  await page.getByLabel('Another edge colour').fill('#336699')
  await expect(colour(page, 'Red')).toHaveAttribute('aria-pressed', 'false')
  await page.getByRole('button', { name: /^Undo/ }).first().click()
  await expect(colour(page, 'Red')).toHaveAttribute('aria-pressed', 'true')

  await page.getByTestId('ribbon-tab-output').click()
  await page.getByTestId('ribbon-command-cutting-list').click()
  const sheet = page.getByRole('dialog', { name: 'Cutting list' }).getByRole('img')
  await expect(sheet).toHaveAccessibleName(/Paint the edges \(Red\), then seal them with wax: [\d.]+ m/, { timeout: 30_000 })
})

test.describe('on a phone', () => {
  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices['iPhone 13']
  test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch })

  test('the same choices are in the 3D view', async ({ page }) => {
    await openWallet(page)
    await page.locator('select.tool-select-mobile').waitFor()
    await page.getByRole('button', { name: '3D', exact: true }).click()
    await page.getByRole('button', { name: 'Show Controls' }).click()
    await page.locator('.edge-panel > summary').click()
    await finish(page).selectOption('burnish')
    await expect(colour(page, 'Leather’s own')).toHaveAttribute('aria-pressed', 'true')
    await colour(page, 'Black').click()
    await page.getByLabel('Sealed with').selectOption('gum')
    await expect(colour(page, 'Black')).toHaveAttribute('aria-pressed', 'true')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  })
})
