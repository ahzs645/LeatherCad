import { expect, test, type Page } from '@playwright/test'

// The layer menu, leather covered by clicking and the grid options, each checked
// on the startup wallet: what it changes, and that one undo takes it back.

async function boot(page: Page) {
  await page.goto('/')
  await page.locator('svg.canvas').waitFor()
  await expect(page.locator('.workbench-inspector-dock')).toContainText(/[1-9]\d* shapes across/)
}

const layers = (page: Page) => page.locator('[data-testid^="browser-node-layer:"]')

async function layerMenu(page: Page, index: number, name: string) {
  await layers(page).nth(index).click({ button: 'right' })
  await page.getByRole('menuitem', { name, exact: true }).click()
}

test('a layer can be shown alone, copied to a new one and merged, with one undo each', async ({ page }) => {
  await boot(page)
  const count = await layers(page).count()
  const shown = page.getByRole('button', { name: /^Hide layer: / })

  await layerMenu(page, 1, 'Show only this layer')
  await expect(shown).toHaveCount(1)
  await page.keyboard.press('Control+z')
  await expect(shown).toHaveCount(count)

  await layerMenu(page, 0, 'Select everything on it')
  await layerMenu(page, 0, 'Copy the selection to a new layer')
  await expect(layers(page)).toHaveCount(count + 1)
  await page.keyboard.press('Control+z')
  await expect(layers(page)).toHaveCount(count)

  await layerMenu(page, 0, 'Merge into the layer below')
  await expect(layers(page)).toHaveCount(count - 1)
  await page.keyboard.press('Control+z')
  await expect(layers(page)).toHaveCount(count)
})

test('an ignored layer stays in view but cannot be selected', async ({ page }) => {
  await boot(page)
  const all = page.locator('svg.canvas .canvas-editable-geometry-layer .shape-line')
  const total = await all.count()
  await layerMenu(page, 0, 'Show it, but ignore it when picking')
  await page.keyboard.press('Control+a')
  const selected = await page.locator('svg.canvas .canvas-editable-geometry-layer .shape-selected').count()
  expect(selected).toBeGreaterThan(0)
  expect(selected).toBeLessThan(total)
  await expect(all).toHaveCount(total)
})

test('leather covers an outline on a click, moves on a drag and comes off on a second click', async ({ page }) => {
  await boot(page)
  await page.getByRole('tab', { name: 'Document', exact: true }).click()
  await page.getByTestId('leather-add-color').click()
  await page.getByTestId('leather-fill-areas').click()
  const area = page.getByTestId('leather-area').last()
  const fills = page.getByTestId('leather-fill')
  await area.click()
  await expect(fills).toHaveCount(1)
  await area.click()
  await expect(fills).toHaveCount(0)

  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg=='
  await page.getByTestId('leather-import').setInputFiles({ name: 'hide.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') })
  await expect(page.getByRole('option', { name: 'hide.png' })).toBeVisible()
  await area.click()
  await expect(fills).toHaveCount(1)
  const pattern = page.locator('svg.canvas pattern[id^="leather-fill"]').first()
  const placed = await pattern.getAttribute('patternTransform')
  const box = (await area.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + 30, box.y + box.height / 2 + 20, { steps: 5 })
  await page.mouse.up()
  await expect(pattern).not.toHaveAttribute('patternTransform', placed!)
  await page.keyboard.press('Control+z')
  await expect(pattern).toHaveAttribute('patternTransform', placed!)
  await page.getByTestId('edit-command-done').click()
  await expect(page.getByTestId('leather-area')).toHaveCount(0)
})

test('the grid options open from the status bar and Escape closes only them', async ({ page }) => {
  await boot(page)
  await page.getByTestId('grid-options-button').click()
  const options = page.getByRole('dialog', { name: 'Grid and snapping options' })
  await options.getByTestId('grid-snap').click()
  await expect(options.getByTestId('grid-snap-midpoints')).toBeDisabled()
  await options.getByTestId('grid-snap').click()
  await expect(options.getByTestId('grid-snap-midpoints')).toBeEnabled()
  await page.keyboard.press('Escape')
  await expect(options).toHaveCount(0)
})
