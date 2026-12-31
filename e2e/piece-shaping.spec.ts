import { expect, test, type Page } from '@playwright/test'

// Slash and spread, and darts, on two panels sewn edge to edge: what the bar says the
// click will do, what it does, one undo each, and that the darts close in 3D.

const line = (id: string, start: [number, number], end: [number, number]) =>
  ({ id, type: 'line', layerId: 'leather', lineTypeId: 'cut', start: { x: start[0], y: start[1] }, end: { x: end[0], y: end[1] } })
const box = (id: string, y: number) => [
  line(`${id}-top`, [0, y], [100, y]), line(`${id}-right`, [100, y], [100, y + 100]),
  line(`${id}-bottom`, [100, y + 100], [0, y + 100]), line(`${id}-left`, [0, y + 100], [0, y]),
]
const piece = (id: string) => ({
  id, name: id, boundaryShapeId: `${id}-top`, internalShapeIds: [], layerId: 'leather', quantity: 1, onFold: false, orientation: 'any', allowFlip: true, includeInLayout: true, locked: false,
})
const drawing = {
  schemaVersion: 1, units: 'mm', activeLayerId: 'leather', activeLineTypeId: 'cut',
  layers: [{ id: 'leather', name: 'Leather', visible: true, locked: false, stackLevel: 0 }],
  lineTypes: [
    { id: 'cut', name: 'Cut', role: 'cut', style: 'solid', color: '#0f172a', visible: true },
    { id: 'stitch', name: 'Stitch', role: 'stitch', style: 'dashed', color: '#c2410c', visible: true },
  ],
  objects: [...box('Front', 0), ...box('Back', -120)],
  patternPieces: [piece('Front'), piece('Back')],
  foldLines: [], stitchHoles: [],
  seamConnections: [{
    id: 'seam', kind: 'sewn', from: { pieceId: 'Front', edgeIndex: 0, boundaryShapeId: 'Front-top' }, to: { pieceId: 'Back', edgeIndex: 2, boundaryShapeId: 'Back-bottom' },
  }],
}

async function boot(page: Page) {
  await page.goto('/')
  await page.locator('svg.canvas').waitFor()
  await page.locator('input[accept*=".lcad"]').first().setInputFiles({ name: 'panels.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(drawing)) })
  await page.getByRole('button', { name: 'Replace current drawing', exact: true }).click()
  await expect(inspector(page)).toContainText('8 shapes')
  await page.getByTestId('ribbon-tab-piece').click()
}

/** Starts a command, and fits the drawing in what its settings leave free. */
async function start(page: Page, command: string) {
  await page.getByRole('button', { name: command, exact: true }).click()
  await expect(note(page)).toBeVisible()
  await page.getByRole('button', { name: 'Fit', exact: true }).first().click()
}

const inspector = (page: Page) => page.locator('.workbench-inspector-dock')
const note = (page: Page) => page.locator('.edit-command-bar > .tool-option-note')

/** Where a place in the drawing, in mm, is on screen. */
async function pointAt(page: Page, x: number, y: number) {
  const at = await page.locator('#canvas-scene').evaluate((scene, [dx, dy]) => {
    const { x: left, y: top } = new DOMPoint(dx, dy).matrixTransform((scene as unknown as SVGGElement).getScreenCTM()!)
    return { x: left, y: top }
  }, [x, y])
  await page.mouse.move(at.x - 4, at.y)
  await page.mouse.move(at.x, at.y)
  return at
}

async function click(page: Page, x: number, y: number) {
  const at = await pointAt(page, x, y)
  await page.mouse.click(at.x, at.y)
}

test('a cut opened 10 mm makes the edge 10 mm longer, and the edge sewn to it as well', async ({ page }) => {
  await boot(page)
  await start(page, 'Spread')
  await click(page, 50, 100)
  await pointAt(page, 50, 0)
  await expect(note(page)).toContainText('edge 100 mm becomes 110 mm')
  await expect(note(page)).toContainText('Back')
  await expect(inspector(page)).toContainText('8 shapes')
  await click(page, 50, 0)
  await expect(inspector(page)).not.toContainText('8 shapes')

  // Measured by the next aim: both edges of the seam are 110 mm now.
  for (const [pivotY, edgeY] of [[100, 0], [-120, -20]]) {
    await click(page, 50, pivotY)
    await pointAt(page, 50, edgeY)
    await expect(note(page)).toContainText('edge 110 mm becomes 120 mm')
    await page.keyboard.press('Escape')
  }
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await page.keyboard.press('Control+z')
  await expect(inspector(page)).toContainText('8 shapes')
})

test('darts are cut and undone as one, and close in 3D', async ({ page }) => {
  await boot(page)
  await start(page, 'Darts')
  await page.getByTestId('dart-count').fill('2')
  await page.getByTestId('dart-width').fill('8')
  await page.getByTestId('dart-depth').fill('140')
  await pointAt(page, 30, 0)
  await expect(note(page)).toContainText(/The most that works here is \d+(\.\d+)? mm deep/)
  await page.getByTestId('dart-depth').fill('30')
  await pointAt(page, 30, 0)
  await expect(note(page)).toContainText('edge 100 mm becomes 84 mm once sewn')
  await page.getByTestId('dart-keep').check()
  await pointAt(page, 30, 0)
  await expect(note(page)).toContainText('edge stays 100 mm once sewn')
  await click(page, 30, 0)
  const darts = page.getByTestId(/^browser-node-seam:/).filter({ hasText: /Dart \d/ })
  await expect(darts).toHaveCount(2)
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await page.keyboard.press('Control+z')
  await expect(darts).toHaveCount(0)
  await expect(inspector(page)).toContainText('8 shapes')
  await page.keyboard.press('Control+Shift+z')
  await expect(darts).toHaveCount(2)

  await page.getByTestId('workspace-mode-3d').click()
  await page.locator('select').filter({ has: page.locator('option[value="assembled"]') }).first().selectOption('assembled')
  await page.locator('.workbench-three-seams').getByRole('button', { name: 'Close seams', exact: true }).click()
  await expect(page.getByText('All 3 seams are closed').first()).toBeVisible({ timeout: 30_000 })
})
