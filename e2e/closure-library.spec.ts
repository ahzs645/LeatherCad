import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'

// Magnets from the library: found by size, put along an edge and into the two halves of a
// flap, changed for others, and named on the cutting list with what is there already.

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

const library = (page: Page) => page.getByRole('dialog', { name: 'Magnets and closures' })

async function openLibrary(page: Page) {
  await page.getByRole('tab', { name: 'Piece', exact: true }).first().click()
  await page.getByTestId('ribbon-command-closure-library').click()
  await expect(library(page).getByTestId('closure-count')).toContainText('of 375')
}

async function pick(page: Page, text: string, model: string) {
  await library(page).getByRole('searchbox', { name: 'Search' }).fill(text)
  await library(page).getByRole('button', { name: model }).click()
  await expect(library(page).getByRole('heading', { name: model })).toBeVisible()
}

test('puts magnets evenly along an edge, as one step', async ({ page }) => {
  await open(page)
  await clickAt(page, 50, 170)
  await openLibrary(page)
  await pick(page, '12x2 supermagnete', 'S-12-02-N')
  await expect(library(page).getByTestId('closure-where')).toHaveValue('0')
  await library(page).getByTestId('closure-count-in').fill('9')
  await expect(library(page).getByTestId('closure-put')).toBeDisabled()
  await library(page).getByTestId('closure-count-in').fill('3')
  await library(page).getByTestId('closure-put').click()
  await expect(library(page)).toHaveCount(0)
  await expect(markers(page)).toHaveCount(3)
  await expect(markers(page).nth(1)).toContainText('S-12-02-N, on the flap (⌀12 × 2 mm)')
  await expect(markers(page).nth(1).locator('circle').first()).toHaveAttribute('cy', '159')
  await page.keyboard.press('Control+z')
  await expect(markers(page)).toHaveCount(0)
})

test('closes a flap with a pair, changes both halves, and counts them against the drawer', async ({ page }) => {
  await open(page)
  await page.getByRole('tab', { name: 'Piece', exact: true }).first().click()
  await page.getByTestId('ribbon-command-tool-face-fixing').click()
  await page.getByTestId('face-join-kind').selectOption('magnet')
  await page.getByTestId('face-join-side').selectOption('back')
  await page.getByTestId('hardware-library').first().click()
  await pick(page, 'S-10-01-N', 'S-10-01-N')
  await library(page).getByTestId('closure-next').click()
  await clickAt(page, 50, 20)
  await clickAt(page, 50, 110)
  await expect(markers(page).filter({ hasText: 'S-10-01-N' })).toHaveCount(2)

  await page.keyboard.press('Escape')
  await page.getByTestId('workspace-mode-both').click()
  await clickAt(page, 50, 20)
  await expect(page.getByTestId('closure-fit')).toContainText('Of 0.54 kgf on bare metal')

  await page.getByTestId('hardware-library').first().click()
  await library(page).getByRole('checkbox', { name: 'Only what fits where the selected magnet is' }).check()
  await pick(page, 'Q-20-10-02-N', 'Q-20-10-02-N')
  await expect(library(page).getByTestId('closure-fits')).toHaveText('It fits where the selected magnet is.')
  await library(page).getByTestId('closure-have').fill('1')
  await library(page).getByTestId('closure-use-here').click()
  await expect(markers(page).filter({ hasText: '20 × 10 × 2 mm' })).toHaveCount(2)

  // Saved with what to buy.
  await page.getByTestId('ribbon-tab-output').click()
  const saved = page.waitForEvent('download')
  await page.getByTestId('ribbon-command-save-json').click()
  const doc = JSON.parse(await readFile(await (await saved).path(), 'utf8')) as { hardwareMarkers: Array<{ outline?: string; product?: { model: string } }> }
  expect(doc.hardwareMarkers.map(({ outline, product }) => [outline, product?.model])).toEqual([['bar', 'Q-20-10-02-N'], ['bar', 'Q-20-10-02-N']])
  await page.getByTestId('ribbon-command-cutting-list').click()
  await expect(page.getByRole('dialog', { name: 'Cutting list' })).toContainText('1 in your drawer, 1 to buy')
})
