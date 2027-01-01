import { expect, test } from '@playwright/test'

test('presents the wallet as slides, about one piece too, and leaves it as it was', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('./')
  await page.locator('input[type="file"][accept*="application/json"]').first().setInputFiles('docs/fixtures/trifold-wallet.doc.json')
  await page.getByRole('button', { name: 'Replace current drawing', exact: true }).click()
  await page.getByRole('button', { name: '3D assembly', exact: true }).click()
  await page.getByRole('button', { name: 'Present', exact: true }).first().click()

  const show = page.getByRole('dialog').filter({ has: page.getByRole('button', { name: 'Leave the presentation' }) })
  const said = show.getByRole('status').getByRole('heading')
  await expect(said).toHaveText('The finished piece', { timeout: 20_000 })
  await show.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(said).toHaveText(/^The \d+ pieces$/)
  await page.keyboard.press('ArrowLeft')
  await expect(said).toHaveText('The finished piece')

  // About one piece: where it sits, and it alone.
  await show.getByRole('button', { name: 'Card pocket', exact: true }).first().click()
  await page.keyboard.press('ArrowRight')
  await expect(said).toHaveText('Where Card pocket sits')
  await page.keyboard.press('ArrowRight')
  await expect(said).toHaveText('Card pocket on its own')
  await page.keyboard.press('Escape')
  await expect(show).toHaveCount(0)

  await page.getByTestId('interface-language').first().selectOption('ja')
  await page.getByRole('button', { name: 'プレゼンテーション', exact: true }).first().click()
  await expect(page.getByRole('dialog').getByRole('heading', { name: '完成した作品' })).toBeVisible()
  expect(errors).toEqual([])
})
