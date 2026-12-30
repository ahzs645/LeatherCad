import { expect, test, type Page } from '@playwright/test'

async function openWhatFits(page: Page) {
  await page.goto('./')
  await page.locator('svg.canvas').waitFor()
  await page.locator('input[type="file"][accept*="application/json"]').first().setInputFiles('docs/fixtures/trifold-wallet.doc.json')
  await page.getByRole('button', { name: 'Replace current drawing', exact: true }).click()
  await page.getByRole('button', { name: '3D assembly', exact: true }).click()
  await page.getByTestId('inspector-tab-preview3d').click()
  await page.locator('.what-fits > summary').click()
  await expect(page.locator('.what-fits-pocket')).toHaveCount(3)
}

test('one button widens the strips until an overfull wallet closes flat, and one undo takes it back', async ({ page }) => {
  await openWhatFits(page)
  const verdict = page.locator('.what-fits').getByRole('status')
  const seams = page.locator('.workbench-three-seams')
  await expect(seams).toContainText('of 5 joins')
  const widest = /[\d.]+ mm at \w/.exec(await seams.innerText())![0]
  await page.getByLabel('US bill in Divider', { exact: true }).fill('40')
  await expect(verdict).toContainText('Does not close')
  const widen = page.getByRole('button', { name: 'Widen until it closes flat' })
  await widen.click()
  await expect(verdict).toContainText('Closes flat')
  await expect(verdict).toContainText('Widened between spine-')
  await expect(widen).toHaveCount(0)
  // Every join meets as well as it did, and with the bills in it all of them do.
  await expect(seams).toContainText(`All 5 joins are closed with what is in it · ${widest}`)

  await page.getByRole('button', { name: 'Undo' }).first().click()
  await expect(verdict).toContainText('Does not close')
  await expect(verdict).not.toContainText('Widened')
  await expect(page.getByLabel('US bill in Divider', { exact: true })).toHaveValue('40')
})

test('the wallet is sized for the money of another country, its bills with it', async ({ page }) => {
  await openWhatFits(page)
  const verdict = page.locator('.what-fits').getByRole('status')
  await page.getByLabel('US bill in Divider', { exact: true }).fill('3')
  await page.getByLabel('Money', { exact: true }).selectOption('euro')
  await expect(page.getByLabel('Drawn for')).toHaveValue('us')
  await page.getByRole('button', { name: 'Size it for Euro money' }).click()
  await expect(verdict).toContainText('Sized for Euro money')
  await expect(verdict).toContainText('11.0 mm taller, the width stays')
  await expect(verdict).toContainText('Closes flat')
  await expect(page.getByLabel('€200 in Divider', { exact: true })).toHaveValue('3')
  await expect(page.getByLabel('Drawn for')).toHaveCount(0)

  await page.getByRole('button', { name: 'Undo' }).first().click()
  await expect(verdict).not.toContainText('Sized for')
  await page.getByLabel('Money', { exact: true }).selectOption('us')
  await expect(page.getByLabel('US bill in Divider', { exact: true })).toHaveValue('3')
})
