import { devices, expect, test, type Page } from '@playwright/test'

// A photo becomes lines at their real size. The photo is drawn here: a brown panel of
// 120 × 80 mm with a hole of 16 mm on a sheet of A4, on a dark table, seen at a tilt.

type Spot = { x: number; y: number }

const seen = ({ x, y }: Spot): Spot => {
  const depth = 700 - (y - 105) * 0.3
  return { x: 1000 + (3300 * (x - 148.5)) / depth, y: 750 + (3300 * (y - 105) * Math.sqrt(0.91)) / depth }
}
const SHEET = [{ x: 0, y: 0 }, { x: 297, y: 0 }, { x: 297, y: 210 }, { x: 0, y: 210 }]
const PANEL = [{ x: 90, y: 60 }, { x: 210, y: 60 }, { x: 210, y: 140 }, { x: 90, y: 140 }]
const HOLE = Array.from({ length: 180 }, (_, k) => ({ x: 170 + 8 * Math.cos((k * Math.PI) / 90), y: 100 + 8 * Math.sin((k * Math.PI) / 90) }))

async function photograph(page: Page) {
  const base64 = await page.evaluate((shapes) => {
    const canvas = document.createElement('canvas')
    canvas.width = 2000
    canvas.height = 1500
    const context = canvas.getContext('2d')!
    context.fillStyle = '#3a3634'
    context.fillRect(0, 0, canvas.width, canvas.height)
    for (const { points, colour } of shapes) {
      context.fillStyle = colour
      context.beginPath()
      for (const p of points) context.lineTo(p.x, p.y)
      context.fill()
    }
    return canvas.toDataURL('image/jpeg', 0.95).split(',')[1]
  }, [{ points: SHEET.map(seen), colour: '#e8e6e0' }, { points: PANEL.map(seen), colour: '#8a5a30' }, { points: HOLE.map(seen), colour: '#e8e6e0' }])
  return { name: 'panel.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(base64, 'base64') }
}

async function pickSheet(page: Page) {
  await page.getByTestId('photo-trace-file').setInputFiles(await photograph(page))
  const next = page.getByRole('button', { name: 'Next: find the lines' })
  await expect(page.getByRole('button', { name: 'Corner 1' })).toBeVisible()
  await expect(next).toBeDisabled()
  for (const [k, corner] of SHEET.map(seen).entries()) {
    const handle = page.getByRole('button', { name: `Corner ${k + 1}` }).locator('.photo-trace-knob')
    const box = (await handle.boundingBox())!
    const to = await page.locator('.photo-trace-stage > svg').first().evaluate((svg, p) => {
      const at = new DOMPoint(p.x, p.y).matrixTransform((svg as SVGSVGElement).getScreenCTM()!)
      return { x: at.x, y: at.y }
    }, corner)
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    // Two pixels off on the screen, which is several in the photo.
    await page.mouse.move(to.x + 2, to.y - 2, { steps: 4 })
    await expect(page.locator('.photo-trace-loupe')).toBeVisible()
    await page.mouse.up()
  }
  await expect(page.getByText('All four edges found.')).toBeVisible()
  await next.click()
}

const findings = (page: Page) => page.getByTestId('photo-trace-findings')

test('a tilted photo of a panel becomes closed outlines at their real size, in one step', async ({ page }) => {
  await page.goto('/')
  await page.locator('svg.canvas').waitFor()
  const layers = page.locator('[data-testid^="browser-node-layer:"]')
  const status = page.locator('body')
  await expect(page.locator('.workbench-inspector-dock')).toContainText(/[1-9]\d* shapes across/)
  const before = await layers.count()
  const shapes = Number((await status.innerText()).match(/Shapes (\d+)/)![1])
  const drawn = (count: number) => expect(status).toContainText(`Shapes ${count}`)

  await page.getByRole('tab', { name: 'Output' }).click()
  await page.getByRole('button', { name: 'Photo In' }).click()
  await pickSheet(page)
  await expect(findings(page)).toContainText('Shapes: 5 · closed outlines: 2', { timeout: 20000 })
  await expect(findings(page)).toContainText(/largest error 0\.[01]\dmm/)

  // Without holes there is one outline, and the preview follows.
  await page.getByLabel('Holes too').uncheck()
  await expect(findings(page)).toContainText('Shapes: 4 · closed outlines: 1', { timeout: 20000 })
  await page.getByLabel('Holes too').check()
  await expect(findings(page)).toContainText('Shapes: 5', { timeout: 20000 })
  await page.getByRole('button', { name: 'Create the lines' }).click()
  await expect(page.locator('.photo-trace')).toHaveCount(0)

  await drawn(shapes + 5)
  await expect(layers).toHaveCount(before + 1)
  await expect(page.locator('.canvas-tracing-layer image')).toHaveCount(1)
  const size = async (name: string) => Number(await page.locator('.workbench-inspector-dock').getByRole('textbox', { name: `${name} mm`, exact: true }).inputValue())
  expect(Math.abs(await size('W') - 120)).toBeLessThan(0.3)
  expect(Math.abs(await size('H') - 80)).toBeLessThan(0.3)

  await page.keyboard.press('Control+z')
  await drawn(shapes)
  await expect(layers).toHaveCount(before)
  await expect(page.locator('.canvas-tracing-layer image')).toHaveCount(0)
  await page.keyboard.press('Control+Shift+z')
  await drawn(shapes + 5)
})

test('a file that is not a picture is refused in plain words', async ({ page }) => {
  await page.goto('/')
  await page.locator('svg.canvas').waitFor()
  await page.getByRole('tab', { name: 'Output' }).click()
  await page.getByRole('button', { name: 'Photo In' }).click()
  await page.getByTestId('photo-trace-file').setInputFiles({ name: 'notes.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('not a picture') })
  await expect(page.getByRole('alert')).toContainText('could not be read as a picture')
  await expect(page.getByRole('button', { name: 'Choose a photo, scan or PDF' })).toBeEnabled()
})

test.describe('on a phone', () => {
  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices['iPhone 13']
  test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch })

  test('the same dialog is under Options, File', async ({ page }) => {
    await page.goto('/')
    await page.locator('select.tool-select-mobile').waitFor()
    await page.getByRole('button', { name: 'Options', exact: true }).click()
    await page.getByRole('button', { name: 'File', exact: true }).click()
    await page.locator('select:has(option[value="photo-trace"])').selectOption('photo-trace')
    await page.getByRole('button', { name: 'Apply', exact: true }).first().click()
    await pickSheet(page)
    await expect(findings(page)).toContainText('Shapes: 5 · closed outlines: 2', { timeout: 20000 })
    await page.getByRole('button', { name: 'Create the lines' }).click()
    await expect(page.locator('.photo-trace')).toHaveCount(0)
    await expect(page.locator('.canvas-tracing-layer image')).toHaveCount(1)
  })
})
