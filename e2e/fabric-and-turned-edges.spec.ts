import { expect, test } from '@playwright/test'
import { openBlankDrawing } from './blank-drawing'

test('a piece is lined with fabric: it takes up room and is on the cutting list', async ({ page }) => {
  await page.goto('./')
  await page.locator('svg.canvas').waitFor()
  await page.locator('input[type="file"][accept*="application/json"]').first().setInputFiles('docs/fixtures/trifold-wallet.doc.json')
  await page.getByRole('button', { name: 'Replace current drawing', exact: true }).click()
  await page.getByRole('button', { name: '3D assembly', exact: true }).click()
  await page.getByTestId('inspector-tab-preview3d').click()
  await page.locator('.what-fits > summary').click()
  const verdict = page.locator('.what-fits').getByRole('status')
  await expect(verdict).toContainText('of contents')
  const roomMm = async () => Number(/([\d.]+) mm/.exec(await verdict.innerText())![1])
  const bare = await roomMm()

  await page.locator('[data-testid^="browser-node-piece:"]').filter({ hasText: 'Divider' }).first().click()
  await page.getByTestId('inspector-tab-piece').click()
  await page.getByLabel('Lined with').selectOption('canvas')
  await expect(page.getByLabel('Lining thickness (mm)')).toHaveValue('0.6')
  await page.getByRole('group', { name: 'Lining colour' }).getByRole('button', { name: 'Navy' }).click()
  await page.getByTestId('inspector-tab-preview3d').click()
  await expect.poll(roomMm).toBeCloseTo(bare - 0.6, 1)

  await page.getByRole('tab', { name: 'Output', exact: true }).click()
  await page.getByTestId('ribbon-command-cutting-list').click()
  await expect(page.getByLabel(/^Canvas/)).toBeVisible()
  await expect(page.getByRole('group', { name: 'The page as it prints' }).getByRole('img')).toHaveAccessibleName(/Canvas \(Navy\), 0\.6 mm/)
})

test('an edge folds under, and a closed line inside a new piece is a hole', async ({ page }) => {
  await openBlankDrawing(page)
  const command = page.getByLabel('CAD command input')
  const run = async (...lines: string[]) => { for (const line of lines) { await command.fill(line); await command.press('Enter') } }
  await run('rect', '0,0', '@80,60', 'c', '40,35', '8', 'fold', '-2,10', '82,10', 'p')
  await page.getByRole('button', { name: 'Fit', exact: true }).last().click()
  const at = await page.evaluate(() => {
    const m = document.querySelector<SVGGElement>('#canvas-scene')!.getScreenCTM()!
    return { x: m.a * 40 + m.e, y: m.d * 60 + m.f }
  })
  await page.mouse.click(at.x, at.y)
  await page.getByRole('tab', { name: 'Piece', exact: true }).first().click()
  await page.getByTestId('ribbon-command-create-piece').click()
  await page.getByTestId('inspector-tab-piece').click()
  await expect(page.locator('.pattern-toggle-grid').first().getByRole('checkbox', { checked: true })).toHaveCount(1)

  await page.getByRole('button', { name: '3D assembly', exact: true }).click()
  await page.getByTestId('inspector-tab-preview3d').click()
  await page.locator('label.field-row', { hasText: /^Mode/ }).locator('select').first().selectOption('assembled')
  await expect(page.getByTestId('fold-turns-under')).toHaveCount(1)
  await page.getByTestId('fold-turns-under').check()
  await expect(page.getByTestId('fold-turned-note')).toContainText('lies under the piece')
})
