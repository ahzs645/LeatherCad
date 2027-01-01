import { devices, expect, test, type Page } from '@playwright/test'

const studio = (page: Page) => page.getByTestId('wallet-studio-window')
const action = (page: Page, name: string) => studio(page).getByRole('button', { name, exact: true })

async function enter(page: Page, withDrawing = false) {
  await page.goto('/')
  // The startup sample loads asynchronously. A blank canvas opens a new
  // wallet directly and has no existing work to confirm replacing.
  if (withDrawing) await expect(page.locator('.workbench-inspector-dock')).toContainText(/[1-9]\d* shapes across/)
  await page.getByTestId('ribbon-tab-draft').click()
  await page.getByTestId('ribbon-command-wallet-studio').click()
  await expect(studio(page)).toBeVisible()
}

test('two independent designs, recipe round-trip and export without replacing the current work', async ({ page }) => {
  await enter(page, true)
  const modal = studio(page)
  const width = modal.getByLabel('Closed width (mm)')
  await expect(width).toHaveValue('102')
  await width.fill('109.5')
  await width.press('Enter')
  await action(page, 'Left').click()
  await modal.getByRole('button', { name: /Book trifold/ }).click()
  await expect(width).toHaveValue('95')
  await action(page, 'Fit & build').click()
  await expect(modal.getByText('14 / 14')).toBeVisible()
  await modal.getByRole('button', { name: /Mini trifold/ }).click()
  await expect(width).toHaveValue('109.5')
  await expect(action(page, 'Left')).toHaveAttribute('aria-pressed', 'true')
  const pending = page.waitForEvent('download')
  await action(page, 'Save recipe').click()
  const download = await pending
  expect(download.suggestedFilename()).toMatch(/trifold-left-109.5x75\.wallet\.json$/)
  await action(page, 'Reset').click()
  await expect(width).toHaveValue('102')
  await modal.getByLabel('Wallet recipe').setInputFiles(await download.path())
  await expect(width).toHaveValue('109.5')
  await modal.getByLabel('Wallet recipe').setInputFiles({
    name: 'broken.wallet.json', mimeType: 'application/json', buffer: Buffer.from('{"unexpected":true}'),
  })
  await expect(modal.locator('.wr-notice')).toContainText('Unknown')
  await expect(width).toHaveValue('109.5')
  await action(page, 'Pattern').click()
  const svgDownload = page.waitForEvent('download')
  await action(page, 'Download full-size SVG').click()
  expect((await svgDownload).suggestedFilename()).toMatch(/\.svg$/)
  await action(page, 'Open in editor').click()
  await action(page, 'Keep drawing').click()
  await action(page, 'Close').click()
  await expect(modal).toBeHidden()
  await expect(page.locator('.workbench-inspector-dock')).toContainText(/[1-9]\d* shapes across/)
  await page.getByTestId('ribbon-command-pattern-library').click()
  await page.getByRole('dialog', { name: 'Pattern library' }).getByRole('button', { name: 'Wallet studio' }).click()
  await expect(width).toHaveValue('109.5')
})

// Both fixtures depict an 85.6 mm line 428 px long and a 106 mm line 530 px long.
async function measureLines(page: Page) {
  const modal = studio(page)
  const svg = modal.locator('.photo-trace-stage > svg').first()
  await expect(svg).toBeVisible()
  for (const [x, y] of [[100, 100], [528, 100], [100, 300], [630, 300]]) {
    const point = await svg.evaluate((el, p) => {
      const v = new DOMPoint(p.x, p.y).matrixTransform((el as SVGSVGElement).getScreenCTM()!)
      return { x: v.x, y: v.y }
    }, { x, y })
    await page.mouse.click(point.x, point.y)
  }
  await action(page, 'Apply measurement').click()
  const value = Number(await modal.getByLabel('Closed width (mm)').inputValue())
  expect(Math.abs(value - 106)).toBeLessThan(1)
  return value
}

test('a local video can seek back to saved marks and keeps different frames separate', async ({ page }) => {
  await enter(page)
  await action(page, 'Measure').click()
  const modal = studio(page)
  // Silent VP8 WebM with two flat bars, generated for this test. No external codecs or source footage needed.
  await modal.getByLabel('Reference image or video').setInputFiles('e2e/fixtures/wallet-ruler.webm')
  const timeline = modal.getByRole('slider', { name: 'Video position' })
  await expect(timeline).toBeEnabled()
  await action(page, 'Find clear frames').click()
  const suggestions = modal.getByRole('group', { name: 'Video frame suggestions' }).getByRole('button')
  await expect(suggestions).toHaveCount(6, { timeout: 20000 })
  await expect(timeline).toHaveValue('0')
  await suggestions.last().click()
  await expect.poll(async () => Number(await timeline.inputValue())).toBeGreaterThan(2.49)
  await timeline.press('Home')
  await timeline.press('ArrowRight')
  await timeline.press('ArrowRight')
  await expect(timeline).toHaveValue('0.02')
  await action(page, 'Use frame').click()
  const measured = await measureLines(page)
  await action(page, 'Change frame').click()
  await timeline.press('Home')
  await expect(timeline).toHaveValue('0')
  await action(page, 'Use frame').click()
  const restore = action(page, `Restore closed width · ${measured} mm`)
  await expect(restore).toHaveCount(0)
  await action(page, 'Change frame').click()
  await action(page, 'Closed width · 0.02 s').click()
  await action(page, 'Use frame').click()
  await restore.click()
  await expect(modal.locator('.wr-capture-reading')).toContainText(measured.toFixed(2))
})

test('a local image drives an editable width and can be pinned next to the model', async ({ page }) => {
  await enter(page)
  await action(page, 'Measure').click()
  const modal = studio(page)
  // A known edge 428 px long and an unknown one 530 px long, both in a flat plane.
  const png = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 800
    canvas.height = 500
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#d5cbba'
    ctx.fillRect(0, 0, 800, 500)
    ctx.fillStyle = '#6f4638'
    ctx.fillRect(100, 100, 428, 35)
    ctx.fillRect(100, 300, 530, 35)
    return canvas.toDataURL().split(',')[1]
  })
  await modal.getByLabel('Reference image or video').setInputFiles({
    name: 'test-panel.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64'),
  })
  const value = await measureLines(page)
  await action(page, 'Compare in 3D').click()
  await expect(modal.getByRole('img', { name: 'test-panel.png' })).toBeVisible()
  await action(page, 'Remove reference from 3D').click()
  await action(page, 'Fit & build').click()
  await expect(modal.locator('.wr-record')).toContainText('test-panel.png')
  await action(page, 'Undo').click()
  await expect(modal.getByLabel('Closed width (mm)')).toHaveValue('102')
  await expect(modal.locator('.wr-record')).toHaveCount(0)
  await action(page, 'Measure').click()
  await action(page, 'Trace flat piece').click()
  const trace = page.getByRole('dialog', { name: 'Photo to lines' })
  await trace.getByRole('button', { name: /find the lines/ }).click()
  await expect(trace.getByRole('checkbox', { name: 'Keep the photo under the lines' })).not.toBeChecked()
  await expect(trace.getByTestId('photo-trace-findings')).toContainText('closed outlines', { timeout: 20000 })
  await trace.getByRole('button', { name: 'Cancel' }).click()
  await expect(modal.locator('.wr-capture-reading')).toContainText(value.toFixed(2))
})

test('follows the page seam from the cutting layout into 3D and back', async ({ page }) => {
  await enter(page)
  const modal = studio(page)
  await modal.getByRole('button', { name: /Book trifold/ }).click()
  await action(page, 'Pattern').click()
  const part = modal.locator('.wr-draft-fields select').first()
  const seam = modal.locator('.wr-draft-fields select').last()
  await part.selectOption('page-pocket')
  await seam.selectOption('band-seam')
  await action(page, 'Inspect in 3D').click()
  const legend = modal.getByRole('group', { name: 'Highlighted pattern pieces' })
  await expect(legend).toContainText('Two-card band')
  await expect(legend).toContainText('Turning divider')
  await action(page, 'Clear piece highlights').click()
  await expect(legend).toBeHidden()
  await action(page, 'Pouch').click()
  await action(page, 'Inserts').click()
  await expect(action(page, 'ID slot')).toHaveAttribute('aria-pressed', 'false')
  await action(page, 'ID slot').click()
  await expect(action(page, 'ID slot')).toHaveAttribute('aria-pressed', 'true')
  await expect(modal.locator('.wr-preview-size')).toContainText('With inserts')
  await action(page, 'Pattern').click()
  await expect(part).toHaveValue('page-pocket')
  await expect(seam).toHaveValue('band-seam')
})

test('the book wallet opens in the native editor, with undo back to the previous drawing', async ({ page }) => {
  await enter(page, true)
  const count = await page.locator('svg.canvas .shape-line').count()
  await studio(page).getByRole('button', { name: /Book trifold/ }).click()
  await action(page, 'Open in editor').click()
  await action(page, 'Open as new project').click()
  await expect(studio(page)).toBeHidden()
  await page.getByTestId('workspace-mode-3d').click()
  await expect(page.locator('body')).toContainText('| 14 pieces', { timeout: 20000 })
  await page.getByTestId('workspace-mode-2d').click()
  await expect(page.locator('svg.canvas .shape-line')).not.toHaveCount(count)
  await page.keyboard.press('Control+z')
  await expect(page.locator('svg.canvas .shape-line')).toHaveCount(count)
})

test.describe('phone', () => {
  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices['iPhone 13']
  test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch })
  test('opens via File, switches designs and exposes the 2D print controls', async ({ page }) => {
    await page.goto('/')
    await page.locator('select.tool-select-mobile').waitFor()
    await page.getByRole('button', { name: 'Options', exact: true }).click()
    await page.getByRole('button', { name: 'File', exact: true }).click()
    await page.locator('select:has(option[value="wallet-studio"])').selectOption('wallet-studio')
    await page.getByRole('button', { name: 'Apply', exact: true }).first().click()
    await action(page, 'Design').click()
    await studio(page).getByRole('button', { name: /Book trifold/ }).click()
    await action(page, 'Pattern').click()
    await expect(studio(page).getByLabel('Print pattern at actual size')).toBeVisible()
    await expect(studio(page).locator('.wr-draft')).toContainText('95')
    expect(await studio(page).locator('.wallet-studio').evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
  })
})
