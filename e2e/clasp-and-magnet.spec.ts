import { readFile } from 'node:fs/promises'
import { devices, expect, test, type Page } from '@playwright/test'

// A flap folded over a body, closed with a turn-lock clasp or two magnets that are
// put on by clicking, seen in 3D closed and open, and exported.

type Pair = [number, number]

/** One strip, folded once, so that its flap comes down on the back of its body. */
function drawing() {
  const at = ([x, y]: Pair) => ({ x, y })
  const corners: Pair[] = [[0, 0], [100, 0], [100, 170], [0, 170]]
  return {
    version: 1, units: 'mm', documentName: 'Flap',
    layers: [{ id: 'layer-1', name: 'Pattern', visible: true, locked: false }],
    activeLayerId: 'layer-1',
    lineTypes: [{ id: 'type-cut', name: 'Cut', role: 'cut', style: 'solid', color: '#0f766e', visible: true }],
    activeLineTypeId: 'type-cut',
    objects: corners.map((corner, index) =>
      ({ id: `body-${index}`, type: 'line', layerId: 'layer-1', lineTypeId: 'type-cut', start: at(corner), end: at(corners[(index + 1) % 4]) })),
    patternPieces: [{ id: 'body', name: 'Body', boundaryShapeId: 'body-0', layerId: 'layer-1', quantity: 1 }],
    foldLines: [{ id: 'fold', name: 'Flap', start: at([0, 65]), end: at([100, 65]), angleDeg: 180, maxAngleDeg: 180, direction: 'valley' }],
    stitchHoles: [],
    threePreviewSettings: { mode: 'assembled', thicknessMm: 1.5 },
  }
}

async function open(page: Page, file = JSON.stringify(drawing())) {
  await page.goto('/')
  await page.locator('svg.canvas').waitFor()
  await page.locator('input[accept*=".lcad"]').first().setInputFiles({
    name: 'flap.json', mimeType: 'application/json', buffer: Buffer.from(file),
  })
  await page.getByRole('button', { name: 'Replace current drawing', exact: true }).click()
  await expect(page.locator('svg.canvas .shape-line')).toHaveCount(4)
}

/** Click a spot given in the drawing's millimetres. */
async function clickAt(page: Page, x: number, y: number) {
  const spot = await page.locator('#canvas-scene').evaluate((scene: SVGGraphicsElement, [px, py]) => {
    const { x: left, y: top } = new DOMPoint(px, py).matrixTransform(scene.getScreenCTM()!)
    return { left, top }
  }, [x, y])
  await page.mouse.click(spot.left, spot.top)
}

const markers = (page: Page) => page.locator('g.hardware-marker')

test('a clasp goes on with two clicks, says what the post has to pass, and is one undo', async ({ page }) => {
  await open(page)
  await page.getByRole('tab', { name: 'Piece', exact: true }).first().click()
  await page.getByTestId('ribbon-command-tool-face-fixing').click()
  await page.getByTestId('face-join-kind').selectOption('clasp')
  await page.getByTestId('face-join-side').selectOption('back')
  await clickAt(page, 50, 20)
  await clickAt(page, 50, 110)
  await expect(markers(page)).toHaveCount(2)
  // The first click takes the window, the second the post.
  await expect(markers(page).nth(0)).toContainText('window plate (28 × 16 mm)')
  await expect(markers(page).nth(1)).toContainText('post (28 × 16 mm)')
  await page.keyboard.press('Control+z')
  await expect(markers(page)).toHaveCount(0)
  await page.keyboard.press('Control+y')
  await expect(markers(page)).toHaveCount(2)

  await page.keyboard.press('Escape')
  await page.getByTestId('workspace-mode-both').click()
  await clickAt(page, 50, 20)
  await expect(page.getByTestId('hardware-half').first()).toHaveValue('flap')
  await expect(page.getByTestId('closure-fit')).toHaveText('Flap 1.5 mm thick here; the post goes through 2.5 mm.')
  // Both halves come in one size, and that is one step back too.
  await page.getByTestId('hardware-size').first().selectOption({ label: '38 × 22 mm' })
  await expect(markers(page).nth(1)).toContainText('38 × 22 mm')
  await page.keyboard.press('Control+z')
  await expect(markers(page).nth(0)).toContainText('28 × 16 mm')
  await expect(markers(page).nth(1)).toContainText('28 × 16 mm')

  await page.getByRole('slider', { name: 'How far closed' }).fill('0')
  await expect(page.locator('.open-close-bar output')).toHaveText('Open')
})

test('magnets are marked and never cut, a window is cut', async ({ page }) => {
  await open(page)
  await page.keyboard.press('Shift+H')
  await page.getByTestId('face-join-kind').selectOption('magnet')
  await clickAt(page, 30, 20)
  await clickAt(page, 30, 110)
  await page.getByTestId('face-join-kind').selectOption('clasp')
  await clickAt(page, 70, 20)
  await clickAt(page, 70, 110)
  await expect(markers(page)).toHaveCount(4)
  await page.keyboard.press('Escape')
  await page.getByTestId('ribbon-tab-output').click()
  const saved = page.waitForEvent('download')
  await page.getByTestId('ribbon-command-save-json').click()
  const file = await readFile(await (await saved).path(), 'utf8')
  await page.getByTestId('ribbon-command-export-center').click()
  const center = page.getByRole('dialog', { name: 'Export center' })
  await center.getByLabel('Format').selectOption('laser-svg')
  const download = page.waitForEvent('download')
  await center.getByRole('button', { name: 'Export SVG for a cutter' }).click()
  const svg = await readFile(await (await download).path(), 'utf8')
  const group = (id: string) => svg.slice(svg.indexOf(`<g id="${id}"`)).split('</g>')[0]
  // A window, four slits for its prongs and two for the post's.
  expect(group('Holes').match(/<path/g)).toHaveLength(7)
  expect(group('Holes').match(/ Z"/g)).toHaveLength(1)
  // Two discs, the plate and the base.
  expect(group('Marks').match(/<path/g)).toHaveLength(4)

  // What was saved opens as it was.
  await page.reload()
  await open(page, file)
  await expect(markers(page)).toHaveCount(4)
  await expect(markers(page).nth(1)).toContainText('under the flap (⌀12 × 2 mm)')
  await expect(page.locator('.face-join-letter')).toHaveCount(4)
})

test.describe('on a phone', () => {
  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices['iPhone 13']
  test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch })

  test('the clasp is chosen, placed and resized with taps', async ({ page }) => {
    await open(page)
    await page.locator('select.tool-select-mobile').selectOption('face-fixing')
    const bar = page.getByRole('toolbar', { name: 'Face join' })
    await page.getByTestId('face-join-kind').selectOption('clasp')
    await expect(bar.getByTestId('hardware-size')).toBeVisible()
    await page.getByRole('button', { name: 'Fit', exact: true }).click()
    await clickAt(page, 50, 20)
    await clickAt(page, 50, 110)
    await expect(markers(page)).toHaveCount(2)
    await page.locator('select.tool-select-mobile').selectOption('pan')
    await clickAt(page, 50, 110)
    await expect(bar.getByTestId('hardware-half')).toHaveValue('body')
    await bar.getByTestId('hardware-size').selectOption({ label: '33 × 18 mm' })
    await expect(markers(page).nth(0)).toContainText('33 × 18 mm')
  })
})
