import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

const panel = (page: Page) => page.locator('.making-steps')
const bar = (page: Page) => page.getByRole('group', { name: 'Making steps' })
const titles = (page: Page) => panel(page).locator('.making-step-title')

test('walks through the steps on the model, and keeps what is changed about them', async ({ page }) => {
  await page.goto('./')
  await page.locator('input[type="file"][accept*="application/json"]').first().setInputFiles('docs/fixtures/trifold-wallet.doc.json')
  await page.getByRole('button', { name: 'Replace current drawing', exact: true }).click()
  await page.getByRole('button', { name: '3D assembly', exact: true }).click()
  await panel(page).locator('> summary').click()

  // One after the other on the model.
  await panel(page).getByRole('button', { name: 'Show from the start' }).click()
  await expect(bar(page).getByRole('status')).toContainText('Cut out the pieces')
  await expect(bar(page).getByRole('button', { name: 'Back' })).toBeDisabled()
  await bar(page).getByRole('button', { name: 'Next' }).click()
  await expect(bar(page).getByRole('status')).not.toContainText('Cut out the pieces')
  const glue = titles(page).filter({ hasText: 'Glue Card pocket onto Body' })
  await glue.click()
  await expect(bar(page).getByRole('status')).toContainText('Glue Card pocket onto Body')
  const note = panel(page).getByRole('textbox', { name: 'Note for this step' })
  await note.fill('Keep glue off the mouth')
  await note.blur()

  // Its own step goes last, and the holes can wait until the glue holds.
  await panel(page).getByRole('textbox', { name: 'A step of your own' }).fill('Rub in some balm')
  await panel(page).getByRole('button', { name: 'Add', exact: true }).click()
  await expect(titles(page).filter({ hasText: 'Rub in some balm' })).toHaveCount(1)

  // A tool that is there is remembered.
  await panel(page).getByTestId('tool-list').locator('summary').click()
  await panel(page).getByRole('checkbox', { name: 'Awl' }).check()
  await expect(panel(page).getByTestId('tool-list').locator('summary')).toContainText('to get')
  await bar(page).getByRole('button', { name: 'Finished piece' }).click()
  await expect(bar(page)).toHaveCount(0)

  // In the instructions.
  await panel(page).getByRole('button', { name: 'Instructions…' }).click()
  const dialog = page.getByRole('dialog', { name: 'Making instructions' })
  const sheets = dialog.getByRole('group', { name: 'The pages as they print' }).or(dialog.getByRole('group', { name: 'The page as it prints' })).getByRole('img')
  await expect(sheets.first()).toHaveAccessibleName(/What you have/, { timeout: 20_000 })
  const said = (await sheets.evaluateAll((images) => images.map((image) => image.getAttribute('alt')).join(' '))).replace(/\s+/g, '')
  for (const text of ['Keep glue off the mouth', 'Rub in some balm', 'Fold it shut and press the folds']) expect(said).toContain(text.replace(/\s+/g, ''))
  await page.keyboard.press('Escape')

  // One step back per change, and all of it in the file.
  await page.getByTestId('topbar-undo').or(page.getByRole('button', { name: 'Undo', exact: true })).first().click()
  await expect(titles(page).filter({ hasText: 'Rub in some balm' })).toHaveCount(0)
  const saved = page.waitForEvent('download')
  await page.getByTestId('ribbon-tab-output').click()
  await page.getByTestId('ribbon-command-save-json').click()
  const doc = JSON.parse(await readFile(await (await saved).path(), 'utf8')) as { making?: { changes?: Record<string, { note?: string }> } }
  expect(Object.values(doc.making?.changes ?? {})).toEqual([{ note: 'Keep glue off the mouth' }])
})
