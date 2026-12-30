import { expect, test } from '@playwright/test'

test('a line type is drawn with, given to the selection, edited, hidden and reset', async ({ page }) => {
  await page.goto('/')
  await page.locator('svg.canvas').waitFor()
  await page.getByTestId('inspector-tab-document').click()
  const palette = page.locator('.line-palette-grid')
  await expect(palette.getByRole('button')).toHaveCount(40)
  const status = page.getByTestId('statusbar-line-type')

  // The number keys, as well as pressing one.
  await page.keyboard.press('Escape')
  await page.keyboard.press('4')
  await expect(status).toHaveText('Line type 4 · Yellow Dashed')
  const second = palette.getByRole('button', { name: /^2 · / })
  await second.click()
  await expect(second).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')
  await page.keyboard.press('r')
  const canvas = (await page.locator('svg.canvas').boundingBox())!
  await page.mouse.click(canvas.x + 200, canvas.y + 200)
  await page.mouse.click(canvas.x + 400, canvas.y + 350)
  await page.keyboard.press('Escape')
  await page.keyboard.press('a')

  // Everything drawn with it is selected, and becomes another one: a single step to undo.
  await second.click({ button: 'right' })
  const all = page.getByRole('menuitem', { name: /Select all its shapes/ })
  const count = Number(/\((\d+)\)/.exec(await all.innerText())![1])
  expect(count).toBeGreaterThan(0)
  await all.click()
  await expect(status).toHaveText(/^Line type 2 · [\d.]+ mm$/)
  const ninth = palette.getByRole('button', { name: /^9 · / })
  const before = await ninth.getAttribute('aria-label')
  await page.keyboard.press('9')
  await expect(status).toHaveText(/^Line type 9 · /)
  await page.getByRole('button', { name: 'Undo' }).first().click()
  await expect(ninth).toHaveAttribute('aria-label', before!)

  // Its own name, colour and style.
  await page.keyboard.press('Escape')
  await palette.getByRole('button', { name: /^14 · / }).dblclick()
  const editor = page.locator('.line-type-edit-grid')
  await editor.getByLabel('Name').fill('Pocket edge')
  await editor.getByLabel('Style').selectOption('dash-dot')
  await editor.getByLabel('Color code').fill('#aa3311')
  const named = palette.getByRole('button', { name: /^14 · Cut line · Pocket edge/ })
  await expect(named.locator('line')).toHaveAttribute('stroke', '#aa3311')
  await editor.getByRole('button', { name: 'Reset this line type' }).click()
  await expect(named).toHaveCount(0)

  await second.click({ modifiers: ['ControlOrMeta'] })
  await expect(palette.getByRole('button', { name: /^2 · .*hidden/ })).toBeVisible()
  await page.getByRole('button', { name: 'Show all line types' }).click()
  await expect(palette.getByRole('button', { name: /hidden/ })).toHaveCount(0)
})
