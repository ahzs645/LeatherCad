import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'

async function openWallet(page: Page) {
  await page.goto('./')
  await page.locator('svg.canvas').waitFor()
  await page.locator('input[type="file"][accept*="application/json"]').first().setInputFiles('docs/fixtures/trifold-wallet.doc.json')
  await page.getByRole('button', { name: 'Replace current drawing', exact: true }).click()
  await page.getByRole('button', { name: '3D Assembly', exact: true }).click()
  await expect(page.getByLabel('How far closed')).toBeVisible()
}

test('a finished wallet opens and closes with the slider and the button', async ({ page }) => {
  await openWallet(page)
  const slider = page.getByLabel('How far closed')
  const bar = page.getByRole('group', { name: 'Open and close' })
  await expect(slider).toHaveValue('1')
  const seams = page.locator('.workbench-three-seams')
  await expect(seams).toContainText('of 5 joins')
  const asClosed = await seams.innerText()
  await slider.fill('0.5')
  await expect(bar.locator('output')).toHaveText('50% closed')
  await slider.fill('0')
  await expect(bar.locator('output')).toHaveText('Open')
  await bar.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(bar.locator('output')).toHaveText('Closed', { timeout: 60_000 })
  // Every join is where it was before it was opened.
  await expect(seams).toHaveText(asClosed, { useInnerText: true })
})

test('bills, cards and coins go into the pockets, and it says when the wallet stops closing', async ({ page }) => {
  await openWallet(page)
  await page.getByTestId('inspector-tab-preview3d').click()
  await page.locator('.what-fits > summary').click()
  const verdict = page.locator('.what-fits').getByRole('status')
  await expect(verdict).toContainText('of contents')
  await expect(page.locator('.what-fits-pocket')).toHaveCount(3)
  // A phone goes nowhere in a wallet this size.
  await expect(page.getByLabel('Phone, 6.1 inch in Divider', { exact: true })).toBeDisabled()

  await page.getByLabel('US bill in Divider', { exact: true }).fill('5')
  await page.getByRole('button', { name: 'Put in one Bank card, Card pocket' }).click()
  await expect(verdict).toContainText('Closes flat')
  await page.getByLabel('Bank card in Card pocket', { exact: true }).fill('9')
  await expect(verdict).toContainText('bulges')
  await expect(verdict).toContainText('more between')
  await page.getByLabel('US bill in Divider', { exact: true }).fill('40')
  await expect(verdict).toContainText('Does not close')

  // They are part of the project: saved with it, and undone like any other change.
  const saving = page.waitForEvent('download')
  await page.getByRole('tab', { name: 'Output', exact: true }).click()
  await page.getByTestId('ribbon-command-save-json').click()
  const saved = JSON.parse(await readFile(await (await saving).path(), 'utf8')) as { threePreviewSettings: { contents: unknown } }
  expect(saved.threePreviewSettings.contents).toEqual([
    { pocketId: 'divider seam', itemId: 'usd', count: 40 }, { pocketId: 'pocket sides', itemId: 'card', count: 9 },
  ])
  await page.getByRole('button', { name: 'Take everything out' }).click()
  await expect(verdict).toContainText('of contents')
  await expect(page.getByLabel('US bill in Divider', { exact: true })).toHaveValue('0')
})
