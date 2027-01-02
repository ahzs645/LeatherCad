import { expect, test } from '@playwright/test'
import { openBlankDrawing } from './blank-drawing'

// WebGPU also runs against an explicitly enabled Chromium adapter on demand.
const engine = process.env.LEATHER_TEST_WEBGPU === '1' ? 'WebGPU' : 'CPU'

test(`the assembled ${engine} trial can cancel, restart and close without changing the drawing`, async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await openBlankDrawing(page)
  const line = page.getByLabel('CAD command input')
  for (const entry of ['rect', '0,0', '@80,60', 'p']) {
    await line.fill(entry)
    await line.press('Enter')
  }
  await page.getByRole('button', { name: 'Fit', exact: true }).last().click()
  const edge = await page.locator('#canvas-scene').evaluate(scene => {
    const point = new DOMPoint(40, 60).matrixTransform((scene as SVGGElement).getScreenCTM()!)
    return { x: point.x, y: point.y }
  })
  await page.mouse.click(edge.x, edge.y)
  await page.getByRole('tab', { name: 'Piece', exact: true }).first().click()
  await page.getByTestId('ribbon-command-create-piece').click()
  await page.getByTestId('workspace-mode-3d').click()
  const mode = page.locator('select').filter({ has: page.locator('option[value="assembled"]') }).first()
  await mode.selectOption('assembled')
  await page.getByText('Leather simulation (experimental)').click()
  const steps = page.getByRole('spinbutton', { name: 'Physical steps' })
  const run = page.getByRole('button', { name: engine === 'CPU' ? 'Run on the processor' : 'Run on the graphics card' })
  const other = page.getByRole('button', { name: engine === 'CPU' ? 'Run on the graphics card' : 'Run on the processor' })
  await expect(other).toBeEnabled()
  await steps.fill('100')
  await run.click()
  await expect(other).toBeDisabled()
  await page.getByRole('button', { name: 'Cancel trial' }).click()
  await expect(run).toBeEnabled()
  await steps.fill('2')
  const start = Date.now()
  await run.click()
  const report = page.getByRole('status').filter({ hasText: `${engine} · Nominal leather trial` })
  const error = page.getByRole('alert').first()
  await report.or(error).first().waitFor({ timeout: 60000 })
  await expect(error).toHaveCount(0)
  await expect(report).toContainText('2 steps')
  await expect(report).not.toContainText(/NaN|Infinity/)
  console.log(engine, 'trial', Date.now() - start, await report.textContent())
  await page.getByRole('button', { name: 'Close trial' }).click()
  await expect(report).toHaveCount(0)
  await expect(other).toBeEnabled()
  await expect(mode).toHaveValue('assembled')
  expect(errors).toEqual([])
})
