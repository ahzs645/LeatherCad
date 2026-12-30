import { expect, test, type Page } from '@playwright/test'

// Names of pieces, hardware and seams, each where it lies on no other text and no symbol.

const at = (x: number, y: number) => ({ x, y })

/** Two pockets close to each other, with hardware right where their names would go. */
function drawing() {
  const piece = (id: string, name: string, x: number) => {
    const corners = [at(x, 0), at(x + 55, 0), at(x + 55, 110), at(x, 110)]
    return {
      objects: corners.map((start, index) => ({ id: `${id}-${index}`, type: 'line', layerId: 'layer-1', lineTypeId: 'type-cut', start, end: corners[(index + 1) % 4] })),
      piece: { id, name, boundaryShapeId: `${id}-0`, layerId: 'layer-1', quantity: 1 },
      label: { id: `${id}-label`, pieceId: id, visible: true, kind: 'piece', textTemplate: '{{name}} x{{quantity}}', rotationDeg: 0, anchor: 'center', offsetX: 0, offsetY: 0, fontSizeMm: 6 },
      seam: { id: `${id}-seam`, pieceId: id, enabled: true, defaultOffsetMm: 4, edgeOverrides: [] },
      snap: { id: `${id}-snap`, layerId: 'layer-1', point: at(x + 27, 54), kind: 'snap', label: `Snap of the ${name.toLowerCase()}`, holeDiameterMm: 3.8, spacingMm: 0, visible: true },
    }
  }
  const pieces = [piece('front', 'Front pocket', 0), piece('back', 'Back pocket', 66)]
  return {
    version: 1, units: 'mm', documentName: 'Labels',
    layers: [{ id: 'layer-1', name: 'Pattern', visible: true, locked: false }], activeLayerId: 'layer-1',
    lineTypes: [{ id: 'type-cut', name: 'Cut', role: 'cut', style: 'solid', color: '#0f766e', visible: true }], activeLineTypeId: 'type-cut',
    objects: pieces.flatMap(({ objects }) => objects), patternPieces: pieces.map(({ piece: entry }) => entry),
    pieceLabels: pieces.map(({ label }) => label), seamAllowances: pieces.map(({ seam }) => seam), hardwareMarkers: pieces.map(({ snap }) => snap),
    foldLines: [], stitchHoles: [], showAnnotations: true,
  }
}

const labels = (page: Page) => page.locator('.canvas-label')

/** Pairs of texts, or of a text and a marker's cross, that lie on each other. */
const overlaps = (page: Page) => page.evaluate(() => {
  const texts = Array.from(document.querySelectorAll('.canvas-label'))
  const boxes = texts.concat(Array.from(document.querySelectorAll('g.hardware-marker circle'))).map((element) => ({ name: element.textContent, box: element.getBoundingClientRect(), isText: texts.includes(element) }))
  return boxes.flatMap((a, index) => boxes.slice(index + 1).flatMap((b) => ((a.isText || b.isText)
    && a.box.left < b.box.right - 1 && b.box.left < a.box.right - 1 && a.box.top < b.box.bottom - 3 && b.box.top < a.box.bottom - 3 ? [`${a.name} on ${b.name}`] : [])))
})

test('no text lies on another, at any zoom', async ({ page }) => {
  await page.goto('/')
  await page.locator('svg.canvas').waitFor()
  await page.locator('input[accept*=".lcad"]').first().setInputFiles({ name: 'labels.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(drawing())) })
  await page.getByRole('button', { name: 'Replace current drawing', exact: true }).click()
  await expect(labels(page).filter({ hasText: 'Front pocket x1' })).toBeVisible()
  await expect(labels(page).filter({ hasText: 'Back pocket x1' })).toBeVisible()
  expect(await overlaps(page)).toEqual([])

  const canvas = (await page.locator('svg.canvas').boundingBox())!
  await page.mouse.move(canvas.x + canvas.width / 2, canvas.y + canvas.height / 2)
  for (const step of [-240, -240, 240, 240, 240, 240, 240]) {
    await page.keyboard.down('Control')
    await page.mouse.wheel(0, step)
    await page.keyboard.up('Control')
    await page.waitForTimeout(150)
    expect(await overlaps(page)).toEqual([])
  }
})
