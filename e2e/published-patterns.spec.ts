import { expect, test } from '@playwright/test'

// Samples rebuilt from published measurements. Each opens from the template list,
// and its seams meet in 3D when Close seams is pressed.
const SAMPLES = [
  ['five-pocket-card-holder', 6, 7],
  ['passport-wallet', 4, 3],
  ['round-pencil-case', 7, 2],
  ['watch-strap', 5, 3],
  ['knife-slip-sheath', 3, 2],
] as const

for (const [id, pieces, seams] of SAMPLES) {
  test(`${id} opens and closes in 3D`, async ({ page }) => {
    await page.goto('/')
    await page.locator('svg.canvas').waitFor()
    await expect(page.locator('.workbench-inspector-dock')).toContainText(/[1-9]\d* shapes across/)
    await page.getByTestId('ribbon-tab-output').click()
    await page.getByTestId('ribbon-command-template-repository').click()
    await page.getByRole('tab', { name: 'Presets' }).click()
    await page.getByRole('dialog').getByLabel('Workspace preset').selectOption(id)
    await page.getByRole('button', { name: 'Load Preset' }).click()
    await page.keyboard.press('Escape')

    await page.getByTestId('workspace-mode-3d').click()
    await expect(page.locator('body')).toContainText(`| ${pieces} pieces`)
    const readout = page.locator('.workbench-three-seams')
    await expect(readout).toContainText(`${seams} of ${seams} seams open`)
    await readout.getByRole('button', { name: 'Close seams' }).click()
    await expect(readout).toContainText(`All ${seams} seams are closed`, { timeout: 20_000 })
  })
}
