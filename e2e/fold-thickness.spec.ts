import { expect, test } from '@playwright/test'

test('a new fold is as thick as the leather, passes the check, and goes along with it in one undo', async ({ page }) => {
  await page.goto('./')
  page.once('dialog', (dialog) => void dialog.accept())
  await page.getByTestId('ribbon-tab-output').click()
  await page.getByTestId('ribbon-command-new-drawing').click()
  const type = async (text: string) => {
    const line = page.getByPlaceholder(/^l, rect, offset/)
    await line.fill(text)
    await line.press('Enter')
  }
  for (const text of ['rect', '0,0', '100,150', 'fold', '0,75', '100,75']) await type(text)
  await page.keyboard.press('Escape')

  await page.getByTestId('workspace-mode-3d').click()
  await page.locator('label.field-row', { hasText: /^Mode/ }).locator('select').first().selectOption('assembled')
  const field = (label: string | RegExp) => page.locator('label.field-row', { hasText: label }).locator('input')
  const [leather, thickness, radius] = [field(/^Thickness \(mm\)/), field('Material thickness (mm)'), field('Fold radius (mm)')]
  await expect(thickness).toHaveValue('1.8')
  await expect(radius).toHaveValue('2.7')
  await expect(page.getByText(/Fold radius is too tight/)).toHaveCount(0)

  await leather.fill('1.2')
  await leather.press('Enter')
  await expect(thickness).toHaveValue('1.2')
  await expect(radius).toHaveValue('1.8')

  await radius.fill('4')
  await leather.fill('1.5')
  await leather.press('Enter')
  await expect(thickness).toHaveValue('1.5')
  await expect(radius).toHaveValue('4')

  await page.getByTitle(/^Undo/).first().click()
  await expect(leather).toHaveValue('1.2')
  await expect(thickness).toHaveValue('1.2')
})

test('a fold is moved across itself and deleted from its card, each in one undo', async ({ page }) => {
  await page.goto('./')
  page.once('dialog', (dialog) => void dialog.accept())
  await page.getByTestId('ribbon-tab-output').click()
  await page.getByTestId('ribbon-command-new-drawing').click()
  for (const text of ['rect', '0,0', '100,150', 'fold', '0,75', '100,75']) {
    const line = page.getByPlaceholder(/^l, rect, offset/)
    await line.fill(text)
    await line.press('Enter')
  }
  await page.keyboard.press('Escape')
  await page.getByTestId('workspace-mode-both').click()
  await page.getByTestId('inspector-tab-preview3d').click()

  // Where the fold is can be read off the canvas.
  const heights = () => page.locator('svg.canvas line').evaluateAll((lines) => lines.map((line) => Number(line.getAttribute('y1'))).filter((y) => y === 75 || y === 85))
  await expect.poll(heights).toContain(75)
  await page.getByTestId('fold-move').fill('10')
  await page.getByTestId('fold-move').press('Enter')
  await expect.poll(heights).not.toContain(75)
  await expect.poll(heights).toContain(85)
  await expect(page.getByTestId('fold-move')).toHaveValue('')
  await page.getByTitle(/^Undo/).first().click()
  await expect.poll(heights).toContain(75)

  await page.getByTestId('fold-delete').click()
  await expect(page.getByTestId('fold-delete')).toHaveCount(0)
  await expect.poll(heights).toEqual([])
  await page.getByTitle(/^Undo/).first().click()
  await expect(page.getByTestId('fold-delete')).toHaveCount(1)
})
