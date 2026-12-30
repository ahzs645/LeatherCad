import { devices, expect, test, type Page } from '@playwright/test'

// A patch pocket sewn on a panel and a tab riveted to it, made by clicking in the
// drawing, closed in 3D, and taken back with one undo each.

type Pair = [number, number]

function drawing() {
  const at = ([x, y]: Pair) => ({ x, y })
  const line = (id: string, lineTypeId: string, start: Pair, end: Pair) =>
    ({ id, type: 'line', layerId: 'layer-1', lineTypeId, start: at(start), end: at(end) })
  const piece = (id: string, x: number, y: number, width: number, height: number) => {
    const corners: Pair[] = [[x, y], [x + width, y], [x + width, y + height], [x, y + height]]
    return corners.map((corner, index) => line(`${id}-${index}`, 'type-cut', corner, corners[(index + 1) % 4]))
  }
  const named = (id: string, name: string) => ({ id, name, boundaryShapeId: `${id}-0`, layerId: 'layer-1', quantity: 1 })
  return {
    version: 1, units: 'mm', documentName: 'Pocket and tab',
    layers: [{ id: 'layer-1', name: 'Pattern', visible: true, locked: false }],
    activeLayerId: 'layer-1',
    lineTypes: [
      { id: 'type-cut', name: 'Cut', role: 'cut', style: 'solid', color: '#0f766e', visible: true },
      { id: 'type-stitch', name: 'Stitch', role: 'stitch', style: 'dashed', color: '#b45309', visible: true },
    ],
    activeLineTypeId: 'type-cut',
    objects: [
      ...piece('panel', 0, 0, 200, 150), ...piece('pocket', 240, 0, 80, 70), ...piece('tab', 240, 100, 80, 24),
      line('sew-left', 'type-stitch', [60, 50], [60, 120]), line('sew-low', 'type-stitch', [60, 120], [140, 120]), line('sew-right', 'type-stitch', [140, 120], [140, 50]),
    ],
    patternPieces: [named('panel', 'Panel'), named('pocket', 'Pocket'), named('tab', 'Tab')],
    foldLines: [], stitchHoles: [],
  }
}

async function open(page: Page) {
  await page.goto('/')
  await page.locator('svg.canvas').waitFor()
  await page.locator('input[accept*=".lcad"]').first().setInputFiles({
    name: 'pocket.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(drawing())),
  })
  await page.getByRole('button', { name: 'Replace current drawing', exact: true }).click()
  await expect(page.locator('svg.canvas .shape-line')).toHaveCount(15)
}

/** Click a spot given in the drawing's millimetres. */
async function clickAt(page: Page, x: number, y: number) {
  const spot = await page.locator('#canvas-scene').evaluate((scene: SVGGraphicsElement, [px, py]) => {
    const { x: left, y: top } = new DOMPoint(px, py).matrixTransform(scene.getScreenCTM()!)
    return { left, top }
  }, [x, y])
  await page.mouse.click(spot.left, spot.top)
}

const letters = (page: Page) => page.locator('.face-join-letter')

async function sewPocket(page: Page) {
  // Three edges of the pocket, then the lines they go on in the same order.
  for (const [x, y] of [[240, 35], [280, 70], [320, 35], [60, 85], [100, 120], [140, 85]]) await clickAt(page, x, y)
}

test('a pocket is sewn on and a tab riveted by clicking, and both close in 3D', async ({ page }) => {
  await open(page)
  await page.getByRole('tab', { name: 'Piece', exact: true }).first().click()
  await page.getByTestId('ribbon-command-tool-face-sew').click()
  await sewPocket(page)
  await expect(letters(page)).toHaveCount(2)

  await page.getByTestId('ribbon-command-tool-face-fixing').click()
  await page.getByTestId('face-join-kind').selectOption('rivet')
  for (const [x, y] of [[250, 112], [20, 20], [262, 112], [32, 20]]) await clickAt(page, x, y)
  await expect(letters(page)).toHaveCount(6)

  // One undo takes a rivet away with both its markers.
  await page.keyboard.press('Control+z')
  await expect(letters(page)).toHaveCount(4)
  await expect(page.locator('g.hardware-marker')).toHaveCount(2)
  await page.keyboard.press('Control+y')
  await expect(letters(page)).toHaveCount(6)

  await page.getByTestId('workspace-mode-both').click()
  await page.getByRole('button', { name: 'Show the pieces joined' }).click()
  // Joined pieces are laid as soon as they are joined.
  await expect(page.locator('.seam-gap-closed').first()).toHaveText('All 3 joins are closed', { timeout: 30_000 })
})

test('a join is picked by its letter, put on the back and deleted', async ({ page }) => {
  await open(page)
  await page.keyboard.press('Shift+U')
  await sewPocket(page)
  await page.keyboard.press('Escape')
  await letters(page).first().click()
  await expect(page.locator('.face-join-letter.is-lit')).toHaveCount(0)
  await letters(page).first().click()
  await expect(page.locator('.face-join-letter.is-lit')).toHaveCount(2)
  await expect(page.getByTestId('face-join-selected')).toHaveText('A Pocket on Panel')
  await page.getByTestId('face-join-side').selectOption('back')
  await expect(page.getByTestId('face-join-side')).toHaveValue('back')
  await page.keyboard.press('Control+z')
  await expect(page.getByTestId('face-join-side')).toHaveValue('front')
  await page.keyboard.press('Delete')
  await expect(letters(page)).toHaveCount(0)
  await page.keyboard.press('Control+z')
  await expect(letters(page)).toHaveCount(2)
})

test.describe('on a phone', () => {
  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices['iPhone 13']
  test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch })

  test('the same pocket is sewn with taps and listed with the pieces', async ({ page }) => {
    await open(page)
    await page.locator('select.tool-select-mobile').selectOption('face-sew')
    const bar = page.getByRole('toolbar', { name: 'Face join' })
    await expect(bar).toBeVisible()
    await page.getByRole('button', { name: 'Fit', exact: true }).click()
    await sewPocket(page)
    await expect(letters(page)).toHaveCount(2)
    await page.locator('select.tool-select-mobile').selectOption('pan')
    await expect(bar).toContainText('Pocket on Panel')
  })
})
