import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'

const cut = { layerId: 'main', lineTypeId: 'type-cut' }
const drawing = {
  layers: [{ id: 'main', name: 'Main', visible: true, locked: false }], activeLayerId: 'main',
  lineTypes: [
    { id: 'type-cut', name: 'Cut', role: 'cut', style: 'solid', color: '#0f172a', visible: true },
    { id: 'type-mark', name: 'Mark', role: 'mark', style: 'solid', color: '#0ea5e9', visible: true },
  ],
  activeLineTypeId: 'type-cut',
  objects: [
    { id: 'edge', type: 'line', ...cut, start: { x: 0, y: 0 }, end: { x: 80, y: 0 } },
    { id: 'hole', type: 'ellipse', ...cut, center: { x: 40, y: 50 }, radiusX: 25, radiusY: 25, rotationDeg: 0, startAngleDeg: 0, sweepDeg: 360 },
  ],
  foldLines: [], stitchHoles: [], documentName: 'Dimensions',
}

async function open(page: Page, content: string) {
  await page.locator('input[type="file"][accept*="application/json"]').first().setInputFiles({ name: 'dimensions.json', mimeType: 'application/json', buffer: Buffer.from(content) })
  await page.getByRole('button', { name: 'Replace current drawing', exact: true }).click()
  await expect(page.locator('svg.canvas .canvas-editable-geometry-layer [data-primitive="ellipse"]')).toHaveCount(1)
}

/** Clicks a point given in millimetres of the drawing. */
async function clickAt(page: Page, x: number, y: number) {
  const at = await page.locator('svg.canvas .canvas-editable-geometry-layer').evaluate((layer, point) => {
    const matrix = (layer as unknown as { getScreenCTM(): { a: number; d: number; e: number; f: number } }).getScreenCTM()
    return { x: matrix.a * point.x + matrix.e, y: matrix.d * point.y + matrix.f }
  }, { x, y })
  await page.mouse.move(at.x - 4, at.y)
  await page.mouse.move(at.x, at.y)
  await page.mouse.click(at.x, at.y)
}

const select = (page: Page) => page.locator('.workbench-tool-rail button').first().click()

/** Undo pressed within about 50 ms of any edit still sees the history from before it, and goes back two steps. */
async function undo(page: Page) {
  await page.waitForTimeout(300)
  await page.keyboard.press('Control+z')
}

test('dimensions follow what they measure, through undo, saving and export', async ({ page }) => {
  await page.goto('./')
  await page.locator('svg.canvas').waitFor()
  await open(page, JSON.stringify(drawing))
  await page.getByTestId('ribbon-command-fit-view').click()
  const numbers = page.locator('svg.canvas .dimension-label')

  await page.getByTestId('ribbon-command-tool-dimension').click()
  await clickAt(page, 0, 0)
  await clickAt(page, 80, 0)
  await clickAt(page, 40, 8)
  await expect(numbers).toHaveText(['80.00'])
  await clickAt(page, 65, 50)
  await clickAt(page, 45, 55)
  await expect(numbers).toHaveText(['80.00', '⌀50.00'])

  await select(page)
  await clickAt(page, 15, 50)
  await page.getByLabel('Radius X (mm)').fill('30')
  await page.getByLabel('Radius Y (mm)').fill('30')
  await page.getByRole('button', { name: 'Apply geometry', exact: true }).click()
  await expect(numbers).toHaveText(['80.00', '⌀60.00'])
  await undo(page)
  await expect(numbers).toHaveText(['80.00', '⌀50.00'])

  await page.keyboard.press('Escape')
  await clickAt(page, 20, 0)
  await page.keyboard.press('Delete')
  await expect(page.locator('.dimension-loose')).toHaveCount(1)
  await undo(page)
  await expect(page.locator('.dimension-loose')).toHaveCount(0)

  await page.getByTestId('ribbon-tab-output').click()
  const svg = page.waitForEvent('download')
  await page.getByTestId('ribbon-command-export-svg').click()
  const markup = await readFile(await (await svg).path(), 'utf8')
  expect(markup).toContain('>80.00</text>')
  expect(markup).toContain('>⌀50.00</text>')

  const saved = page.waitForEvent('download')
  await page.getByTestId('ribbon-command-save-json').click()
  const file = await readFile(await (await saved).path(), 'utf8')
  await page.reload()
  await page.locator('svg.canvas').waitFor()
  await open(page, file)
  await page.getByTestId('ribbon-tab-draft').click()
  await page.getByTestId('ribbon-command-fit-view').click()
  await clickAt(page, 15, 50)
  await page.getByLabel('Radius X (mm)').fill('10')
  await page.getByLabel('Radius Y (mm)').fill('10')
  await page.getByRole('button', { name: 'Apply geometry', exact: true }).click()
  await expect(numbers).toHaveText(['80.00', '⌀20.00'])
})
