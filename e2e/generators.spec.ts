import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'

const shapes = (page: Page) => page.locator('svg.canvas .canvas-editable-geometry-layer > *')
const field = (page: Page, key: string) => page.getByTestId(`generator-${key}`)

async function openGenerators(page: Page) {
  await page.getByTestId('ribbon-tab-output').click()
  await page.getByTestId('ribbon-command-pattern-wizard').click()
}

async function start(page: Page, content: string) {
  await page.locator('input[type="file"][accept*="application/json"]').first().setInputFiles({ name: 'strap.json', mimeType: 'application/json', buffer: Buffer.from(content) })
  await page.getByRole('button', { name: 'Replace current drawing', exact: true }).click()
}

const empty = JSON.stringify({
  layers: [{ id: 'main', name: 'Main', visible: true, locked: false }], activeLayerId: 'main',
  lineTypes: [{ id: 'cut', name: 'Cut', role: 'cut', style: 'solid', color: '#0f172a', visible: true }], activeLineTypeId: 'cut',
  objects: [], foldLines: [], stitchHoles: [], documentName: 'Strap',
})

test('a generator shows its pattern while typing, and makes it again from the drawing', async ({ page }) => {
  await page.goto('./')
  await page.locator('svg.canvas').waitFor()
  await start(page, empty)
  await expect(shapes(page)).toHaveCount(0)

  await openGenerators(page)
  const outline = page.locator('.generator-outline')
  const before = await outline.getAttribute('d')
  await field(page, 'lugInnerWidth').fill('26')
  await expect(outline).not.toHaveAttribute('d', before!)
  await expect(page.locator('.generator-preview .dimension-label')).toHaveText('26.00')
  await field(page, 'holeCount').fill('19')
  await expect(field(page, 'holeCount')).toHaveValue('19')
  await field(page, 'holeSpacing').fill('9')
  await expect(page.getByText('The holes run off the buckle end. Use 12 or less.')).toBeVisible()
  await expect(page.getByTestId('generator-create')).toBeDisabled()
  await field(page, 'holeCount').fill('4')
  await page.getByTestId('generator-create').click()
  // Seven edges, four round holes of four arcs, and the keeper.
  await expect(shapes(page)).toHaveCount(27)

  await page.getByTestId('tool-options-bar').getByRole('button', { name: 'Edit in generator' }).click()
  await expect(field(page, 'lugInnerWidth')).toHaveValue('26')
  await field(page, 'holeCount').fill('2')
  await page.getByTestId('generator-create').click()
  await expect(shapes(page)).toHaveCount(19)
  // Undo pressed within about 50 ms of any edit still sees the history from before it, and goes back two steps.
  await page.waitForTimeout(300)
  await page.keyboard.press('Control+z')
  await expect(shapes(page)).toHaveCount(27)
  await page.keyboard.press('Control+y')
  await expect(shapes(page)).toHaveCount(19)

  const saved = page.waitForEvent('download')
  await page.getByTestId('ribbon-tab-output').click()
  await page.getByTestId('ribbon-command-save-json').click()
  const file = await readFile(await (await saved).path(), 'utf8')
  await page.reload()
  await page.locator('svg.canvas').waitFor()
  await openGenerators(page)
  await expect(field(page, 'lugInnerWidth')).toHaveValue('26')
  await expect(field(page, 'holeCount')).toHaveValue('4')
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()

  await start(page, file)
  await expect(shapes(page)).toHaveCount(19)
  await page.keyboard.press('Control+a')
  await page.getByTestId('tool-options-bar').getByRole('button', { name: 'Edit in generator' }).click()
  await expect(field(page, 'holeCount')).toHaveValue('2')
  await expect(field(page, 'holeSpacing')).toHaveValue('9')
})
