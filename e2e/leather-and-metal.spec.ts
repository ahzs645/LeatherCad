import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

type Doc = { hardwareMarkers?: unknown[] }

async function open(page: Page, change: (doc: Doc) => Doc = (doc) => doc) {
  const doc = JSON.parse(readFileSync('docs/fixtures/billfold.doc.json', 'utf8')) as Doc
  await page.goto('./')
  await page.locator('svg.canvas').waitFor()
  await page.locator('input[type="file"][accept*="application/json"]').first().setInputFiles({
    name: 'billfold.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(change(doc))),
  })
  await page.getByRole('button', { name: 'Replace current drawing', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Replace current drawing', exact: true })).toHaveCount(0)
}

const plate = {
  id: 'plate', layerId: 'layer-1', point: { x: 40, y: 40 }, kind: 'plate', label: 'Hidden plate', holeDiameterMm: 0, spacingMm: 0, visible: true,
  half: 'flap', lengthMm: 50, widthMm: 8, thicknessMm: 0.5, reachMm: 0, rotationDeg: 0, face: 'front',
}

async function clickAt(page: Page, x: number, y: number) {
  const spot = await page.locator('#canvas-scene').evaluate((scene: SVGGraphicsElement, [px, py]) => {
    const { x: left, y: top } = new DOMPoint(px, py).matrixTransform(scene.getScreenCTM()!)
    return { left, top }
  }, [x, y])
  await page.mouse.click(spot.left, spot.top)
}

test('hidden metal is made as long as goes in, and gets a filler and a wrapper that are cut', async ({ page }) => {
  await open(page, (doc) => ({ ...doc, hardwareMarkers: [plate] }))
  await clickAt(page, 40, 40)
  const hidden = page.getByTestId('hidden-metal')
  await expect(hidden).toHaveCount(1)
  await expect(page.getByTestId('hidden-metal-note')).toContainText('show through')
  const marker = page.locator('g.hardware-marker')

  await page.getByTestId('hardware-metal').last().selectOption('aluminium')
  await expect(marker).toContainText('50 × 8 × 0.8 mm, Aluminium')
  await page.getByTestId('hidden-longest').click()
  await expect(marker).toContainText(/8[345] × 8 × 0\.8 mm/)
  await expect(page.getByTestId('hidden-longest')).toHaveCount(0)

  const lines = page.locator('svg.canvas .shape-line')
  const before = await lines.count()
  await page.getByTestId('hidden-filler').click()
  await expect(page.getByTestId('hidden-metal-note')).toContainText('on the cutting list')
  await expect(lines).toHaveCount(before + 8)
  // Made and taken back in one step.
  await page.keyboard.press('Control+z')
  await expect(lines).toHaveCount(before)
  await page.keyboard.press('Control+y')
  await expect(lines).toHaveCount(before + 8)
  // Undoing lets go of what was picked.
  await clickAt(page, 47.5, 40)
  await expect(page.getByTestId('hidden-filler-remove')).toHaveCount(1)
  await page.getByTestId('hidden-wrapper').click()
  await expect(lines).toHaveCount(before + 12)
  await page.getByTestId('hidden-wrapper-remove').click()
  await expect(lines).toHaveCount(before + 8)
})

test('it says how many bills and cards go in, and puts them in', async ({ page }) => {
  test.setTimeout(120_000)
  await open(page)
  await page.getByRole('button', { name: '3D Assembly', exact: true }).click()
  await page.getByTestId('inspector-tab-preview3d').click()
  await page.locator('.what-fits > summary').click()
  const bills = page.locator('.what-fits-pocket', { hasText: 'Bill lining' }).locator('li', { hasText: 'US bill' })
  await expect(bills).toContainText('Up to 26 flat, 34 bulging', { timeout: 60_000 })
  await bills.getByRole('button', { name: 'Put in 26 US bill, Bill lining' }).click()
  const verdict = page.locator('.what-fits').getByRole('status')
  await expect(verdict).toContainText('Closes flat')
  await bills.getByRole('spinbutton').fill('27')
  await expect(verdict).toContainText('bulges')
  // What the bills take, the cards no longer have.
  const cards = page.locator('.what-fits-pocket', { hasText: 'Left card slot' }).locator('li', { hasText: 'Bank card' })
  await expect(cards).toContainText('and it bulges', { timeout: 60_000 })
})

test('the leather bends or folds exactly, as firm as it is set', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: '3D Assembly', exact: true }).click()
  await page.getByTestId('inspector-tab-preview3d').click()
  const [folds, firm] = [page.getByLabel('Folds', { exact: true }), page.getByLabel('Leather is', { exact: true })]
  await expect(folds).toHaveValue('bending')
  await firm.selectOption('firm')
  await expect(firm).toHaveValue('firm')
  await page.getByLabel('How far closed').fill('0.5')
  await expect(page.locator('.open-close-bar output')).toHaveText('50% closed')
  await folds.selectOption('exact')
  await expect(firm).toHaveCount(0)
  await folds.selectOption('bending')
  await expect(firm).toHaveValue('firm')
})

test('a video is set up once and stays that way', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: '3D Assembly', exact: true }).click()
  await page.getByTestId('inspector-tab-preview3d').click()
  const panel = page.locator('.film-panel')
  await panel.locator('> summary').click()
  const length = panel.locator('.hint', { hasText: 'seconds long' })
  const usual = await length.innerText()
  await panel.getByLabel('Speed', { exact: true }).selectOption({ index: 0 })
  await panel.getByLabel('Seconds it stays open').fill('3')
  await expect(length).not.toHaveText(usual)
  const picked = await panel.getByLabel('Speed', { exact: true }).inputValue()
  await page.reload()
  await open(page)
  await page.getByRole('button', { name: '3D Assembly', exact: true }).click()
  await page.getByTestId('inspector-tab-preview3d').click()
  await panel.locator('> summary').click()
  await expect(panel.getByLabel('Speed', { exact: true })).toHaveValue(picked)
  await panel.getByRole('button', { name: 'Usual settings' }).click()
  await expect(length).toHaveText(usual)
})
