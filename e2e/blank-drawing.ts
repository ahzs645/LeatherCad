import { expect, type Page } from '@playwright/test'

// The default workspace loads a wallet asynchronously, including its own
// creases and preview mode. Start drawing only on the new, empty document.
export async function openBlankDrawing(page: Page) {
  await page.goto('./?mode=2d')
  await page.locator('svg.canvas').waitFor()
  const inspector = page.locator('.workbench-inspector-dock')
  await expect(inspector).toContainText(/[1-9]\d* shapes across/)
  page.once('dialog', dialog => void dialog.accept())
  await page.getByTestId('ribbon-tab-output').click()
  await page.getByTestId('ribbon-command-new-drawing').click()
  await expect(inspector).toContainText('0 shapes across')
}
