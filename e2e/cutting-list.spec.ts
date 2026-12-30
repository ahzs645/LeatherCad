import { devices, expect, test, type Page } from '@playwright/test'

async function openWallet(page: Page) {
  await page.addInitScript(() => { window.print = () => {} })
  await page.goto('./')
  await page.locator('input[type="file"][accept*="application/json"]').first().setInputFiles('docs/fixtures/trifold-wallet.doc.json')
  await page.getByRole('button', { name: 'Replace current drawing', exact: true }).click()
}
const dialog = (page: Page) => page.getByRole('dialog', { name: 'Cutting list' })

test('lists what the wallet takes, adds up the cost and prints on one page', async ({ page }) => {
  await openWallet(page)
  await page.getByTestId('ribbon-tab-output').click()
  await page.getByTestId('ribbon-command-cutting-list').click()
  const sheet = dialog(page).frameLocator('iframe')
  await expect(sheet.locator('.pieces tbody tr')).toHaveCount(5)
  await expect(sheet.locator('.materials')).not.toContainText('Total')

  await dialog(page).getByLabel('Leather, per dm²').fill('2,50')
  await expect(dialog(page).getByRole('status')).toContainText('Total so far')
  const amount = Number((await sheet.locator('.materials tbody tr').first().innerText()).match(/([\d.]+) dm²/)![1])
  const cost = Number((await sheet.locator('.materials tbody tr').first().innerText()).match(/\$([\d.]+)/)![1])
  // The amount is rounded up to a tenth; the cost is not.
  expect(cost).toBeLessThanOrEqual(amount * 2.5 + 0.005)
  expect(cost).toBeGreaterThan((amount - 0.1) * 2.5 - 0.005)

  const opened = page.waitForEvent('popup')
  await dialog(page).getByRole('button', { name: 'Print or save as PDF' }).click()
  const printed = await opened
  await expect(printed.locator('h1')).toBeVisible()
  expect(await printed.evaluate(() => document.querySelector('.sheet')!.scrollHeight <= (279.4 / 25.4) * 96)).toBe(true)
  await printed.close()

  // Typed once, known next time.
  await dialog(page).getByRole('button', { name: 'Done' }).click()
  await page.getByTestId('ribbon-command-cutting-list').click()
  await expect(dialog(page).getByLabel('Leather, per dm²')).toHaveValue('2.5')
})

test('says what is missing while nothing is a piece', async ({ page }) => {
  await page.goto('./')
  await page.getByTestId('ribbon-tab-output').click()
  await page.getByTestId('ribbon-command-cutting-list').click()
  await expect(dialog(page)).toContainText('There are no pattern pieces with a closed outline yet.')
  await page.keyboard.press('Escape')
  await expect(dialog(page)).toHaveCount(0)
})

test.describe('on a phone', () => {
  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices['iPhone 13']
  test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch })

  test('the same list is under Options, File', async ({ page }) => {
    await openWallet(page)
    await page.locator('select.tool-select-mobile').waitFor()
    await page.getByRole('button', { name: 'Options', exact: true }).click()
    await page.getByRole('button', { name: 'File', exact: true }).click()
    await page.locator('select:has(option[value="cutting-list"])').selectOption('cutting-list')
    await page.getByRole('button', { name: 'Apply', exact: true }).first().click()
    await expect(dialog(page).frameLocator('iframe').locator('.pieces tbody tr')).toHaveCount(5)
    const width = await dialog(page).evaluate((element) => element.scrollWidth - element.clientWidth)
    expect(width).toBeLessThanOrEqual(1)
  })
})
