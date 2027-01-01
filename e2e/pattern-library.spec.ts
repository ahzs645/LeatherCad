import { expect, test, type Page } from '@playwright/test'

// The pattern library: choosing what to start from, going back to what was open, and
// keeping one's own drawings in it.

const windowOf = (page: Page) => page.getByRole('dialog', { name: 'Pattern library' })
/** The model's own count, for the pattern that was asked for and no other. */
async function pieces(page: Page, count: number) {
  await page.getByTestId('workspace-mode-3d').click()
  await expect(page.locator('body')).toContainText(`| ${count} pieces`)
  await page.getByTestId('workspace-mode-2d').click()
}

async function openLibrary(page: Page) {
  await page.getByTestId('ribbon-tab-draft').click()
  await page.getByTestId('ribbon-command-pattern-library').click()
  await expect(windowOf(page)).toBeVisible()
}

test('a pattern is looked up, counted and opened, and undo brings the drawing back', async ({ page }) => {
  await page.goto('/')
  await page.locator('svg.canvas').waitFor()
  // The SVG shell is ready before the asynchronous starter drawing.
  await expect(page.locator('.workbench-inspector-dock')).toContainText(/[1-9]\d* shapes across/)
  const before = await page.locator('svg.canvas .shape-line').count()
  expect(before).toBeGreaterThan(0)
  await openLibrary(page)
  const library = windowOf(page)
  const cards = library.locator('[data-testid^="pattern-"][aria-pressed]')
  await expect(library.getByTestId('pattern-open')).toBeDisabled()

  await library.getByRole('button', { name: /^Bags and pouches/ }).click()
  await expect(cards).toHaveCount(2)
  await library.getByRole('button', { name: /^All patterns/ }).click()
  await library.getByRole('searchbox').fill('snap trifold hidden')
  await expect(cards).toHaveCount(2)
  await library.getByTestId('pattern-trifold-hidden-snap').click()
  await expect(library.locator('.fact-list')).toContainText('Pieces6')
  await expect(library.locator('.fact-list')).toContainText('Leather with waste')
  // Every picture is there.
  await library.getByRole('searchbox').fill('')
  await expect.poll(() => cards.locator('img').evaluateAll((all) => { all.forEach((image) => { (image as HTMLImageElement).loading = 'eager' }); return all.every((image) => (image as HTMLImageElement).naturalWidth > 0) })).toBe(true)

  await library.getByTestId('pattern-trifold-hidden-snap').click()
  await library.getByTestId('pattern-open').click()
  await expect(library).toBeHidden()
  await pieces(page, 6)
  await page.keyboard.press('Control+z')
  await expect(page.locator('svg.canvas .shape-line')).toHaveCount(before)
})

test('a drawing kept in the library is there after a reload, is replaced by name and can be removed', async ({ page }) => {
  await page.goto('/')
  await page.locator('svg.canvas').waitFor()
  await openLibrary(page)
  await windowOf(page).getByTestId('pattern-dice-cup').dblclick()
  await pieces(page, 2)

  await openLibrary(page)
  await windowOf(page).getByRole('button', { name: /^My patterns/ }).click()
  await expect(windowOf(page)).toContainText('Nothing here yet')
  await windowOf(page).getByLabel('Keep the open drawing as').fill('My cup')
  await windowOf(page).getByRole('button', { name: 'Keep it' }).click()
  await expect(windowOf(page).getByRole('button', { name: 'My cup' })).toHaveCount(1)
  await windowOf(page).getByRole('button', { name: 'Replace the kept one' }).click()
  await expect(windowOf(page).getByRole('button', { name: 'My cup' })).toHaveCount(1)

  await page.reload()
  await page.locator('svg.canvas').waitFor()
  await openLibrary(page)
  await windowOf(page).getByRole('searchbox').fill('my cup')
  await windowOf(page).getByRole('button', { name: 'My cup' }).click()
  await expect(windowOf(page).locator('.fact-list')).toContainText('Pieces2')
  await windowOf(page).getByTestId('pattern-open').click()
  await pieces(page, 2)

  await openLibrary(page)
  await windowOf(page).getByRole('button', { name: /^My patterns/ }).click()
  await windowOf(page).getByRole('button', { name: 'My cup' }).click()
  await windowOf(page).getByRole('button', { name: 'Remove', exact: true }).click()
  await windowOf(page).getByRole('button', { name: 'Remove it for good' }).click()
  await expect(windowOf(page)).toContainText('Nothing here yet')
})

test('the reference wallets open from Wallets and select their own studio designs', async ({ page }) => {
  await page.goto('/')
  await page.locator('svg.canvas').waitFor()
  const library = windowOf(page)
  const studio = page.getByTestId('wallet-studio-window')
  const width = studio.getByLabel('Closed width (mm)')
  for (const [id, query, count, mm] of [
    ['mini-trifold', 'whitestitch', 10, '102'],
    ['stra-mini', 'stra mini', 14, '95'],
  ] as const) {
    await openLibrary(page)
    await library.getByRole('button', { name: /^Wallets/ }).click()
    await library.getByRole('searchbox').fill(query)
    await library.getByTestId('pattern-' + id).click()
    await expect(library.locator('.fact-list')).toContainText('Pieces' + count)
    await library.getByTestId('pattern-customize-wallet').click()
    await expect(width).toHaveValue(mm)
    if (id === 'mini-trifold') {
      await width.fill('109')
      await width.press('Enter')
    }
    await studio.getByRole('button', { name: 'Close', exact: true }).click()
  }
  await openLibrary(page)
  await library.getByTestId('pattern-mini-trifold').click()
  await library.getByRole('button', { name: 'Wallet studio', exact: true }).click()
  await expect(width).toHaveValue('109')
  await studio.getByRole('button', { name: 'Close', exact: true }).click()
  await openLibrary(page)
  await library.getByTestId('pattern-stra-mini').click()
  await library.getByTestId('pattern-open').click()
  await pieces(page, 14)
})
