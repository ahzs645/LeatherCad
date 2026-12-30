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

/** Four lines that cross like a noughts-and-crosses board and a fifth down the middle, on an otherwise empty drawing. */
async function drawCrossingLines(page: Page) {
  await page.keyboard.press('Control+a')
  await page.keyboard.press('Delete')
  const shapes = page.locator('svg.canvas .canvas-editable-geometry-layer .shape-line')
  await expect(shapes).toHaveCount(0)
  const box = (await page.locator('svg.canvas').boundingBox())!
  const at = (x: number, y: number) => [box.x + box.width / 2 + x, box.y + box.height / 2 + y] as const
  const lines = [[-160, -60, 160, -60], [-160, 60, 160, 60], [-60, -160, -60, 160], [60, -160, 60, 160], [0, -110, 0, 110]]
  for (const [index, [x1, y1, x2, y2]] of lines.entries()) {
    await page.keyboard.press('l')
    await page.mouse.click(...at(x1, y1))
    await page.mouse.click(...at(x2, y2))
    await page.keyboard.press('Escape')
    await expect(shapes).toHaveCount(index + 1)
  }
  return { shapes, leftHalf: at(-30, 0) }
}

test('an area that only crossing lines enclose can be covered and offset, with one undo each', async ({ page }) => {
  await boot(page)
  const { shapes, leftHalf } = await drawCrossingLines(page)

  await page.getByRole('tab', { name: 'Document', exact: true }).click()
  await page.getByTestId('leather-add-color').click()
  await page.getByTestId('leather-fill-areas').click()
  const areas = page.getByTestId('leather-area')
  // No joined outline accounts for these areas, so they are offered either way.
  await page.getByTestId('area-mode').selectOption('outline')
  await expect(areas).toHaveCount(2)
  await page.getByTestId('area-mode').selectOption('between')
  await expect(areas).toHaveCount(2)
  await page.mouse.click(...leftHalf)
  const fills = page.getByTestId('leather-fill')
  await expect(fills).toHaveCount(1)
  await page.keyboard.press('Control+z')
  await expect(fills).toHaveCount(0)
  await page.getByTestId('edit-command-done').click()

  await page.keyboard.press('o')
  await page.getByTestId('area-mode').selectOption('between')
  await page.mouse.click(...leftHalf)
  await expect.poll(() => shapes.count()).toBeGreaterThan(5)
  await page.keyboard.press('Control+z')
  await expect(shapes).toHaveCount(5)
})

test('leather stays when its outline is outside the view', async ({ page }) => {
  await boot(page)
  await page.getByRole('tab', { name: 'Document', exact: true }).click()
  await page.getByTestId('leather-add-color').click()
  await page.getByTestId('leather-fill-areas').click()
  await page.getByTestId('leather-area').first().click({ position: { x: 20, y: 8 } })
  const fills = page.getByTestId('leather-fill')
  await expect(fills).toHaveCount(1)
  const lines = page.locator('svg.canvas .canvas-editable-geometry-layer .shape-line')
  const drawn = await lines.count()
  await page.locator('svg.canvas').hover()
  for (let turn = 0; turn < 14; turn += 1) await page.mouse.wheel(0, -400)
  await expect.poll(() => lines.count()).toBeLessThan(drawn)
  await expect(fills).toHaveCount(1)
})

/** How much of the 3D view is clearly green, which nothing in it is until green leather is laid. */
async function greenShare(page: Page) {
  const shot = await page.locator('canvas.three-preview-canvas').screenshot()
  return page.evaluate(async (source) => {
    const image = new Image()
    image.src = source
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const context = canvas.getContext('2d')!
    context.drawImage(image, 0, 0)
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
    let green = 0
    for (let at = 0; at < data.length; at += 4) if (data[at + 1] > 60 && data[at + 1] > data[at] * 1.25 && data[at + 1] > data[at + 2] * 1.25) green += 1
    return green / (data.length / 4)
  }, `data:image/png;base64,${shot.toString('base64')}`)
}

test('leather laid on the pattern is on the 3D model, and comes off with it', async ({ page }) => {
  await boot(page)
  await page.getByRole('tab', { name: 'Document', exact: true }).click()
  await page.locator('.leather-color input[type="color"]').fill('#00c020')
  await page.getByTestId('leather-add-color').click()
  await page.getByTestId('leather-fill-areas').click()
  await page.getByTestId('leather-area').first().click({ position: { x: 20, y: 8 } })
  await expect(page.getByTestId('leather-fill')).toHaveCount(1)
  await page.getByTestId('edit-command-done').click()
  await page.getByTestId('workspace-mode-3d').click()
  await expect.poll(() => greenShare(page), { timeout: 20_000 }).toBeGreaterThan(0.02)
  await page.keyboard.press('Control+z')
  await expect.poll(() => greenShare(page), { timeout: 20_000 }).toBeLessThan(0.001)
})
