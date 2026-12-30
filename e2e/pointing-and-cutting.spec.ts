import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

async function boot(page: Page) {
  await page.goto('/?mode=2d')
  await page.locator('svg.canvas').waitFor()
  await expect(page.locator('.workbench-inspector-dock')).toContainText(/[1-9]\d* shapes across/)
  page.once('dialog', (dialog) => void dialog.accept())
  await page.getByTestId('ribbon-tab-output').click()
  await page.getByTestId('ribbon-command-new-drawing').click()
  await expect(page.locator('.workbench-inspector-dock')).toContainText('0 shapes across')
}

async function command(page: Page, ...entries: string[]) {
  const input = page.getByLabel('CAD command input')
  for (const entry of entries) {
    await input.fill(entry)
    await input.press('Enter')
  }
}

async function clickAt(page: Page, x: number, y: number) {
  const at = await page.evaluate(([px, py]) => {
    const matrix = document.querySelector<SVGGElement>('#canvas-scene')!.getScreenCTM()!
    return { x: matrix.a * px + matrix.e, y: matrix.d * py + matrix.f }
  }, [x, y])
  await page.mouse.move(at.x - 3, at.y - 3)
  await page.mouse.move(at.x, at.y)
  await page.mouse.click(at.x, at.y)
}

const ribbon = async (page: Page, tab: string, id: string) => {
  await page.getByTestId(`ribbon-tab-${tab}`).click()
  await page.getByTestId(`ribbon-command-${id}`).click()
}

test('mirrors across a line pointed at, and takes a point back with Escape', async ({ page }) => {
  await boot(page)
  await command(page, 'l', '0,0', '30,20')
  await page.keyboard.press('Escape')
  await command(page, 'l', '50,-10', '50,40')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Fit', exact: true }).last().click()
  await ribbon(page, 'modify', 'mirror-line')
  await clickAt(page, 15, 10)
  // A first point of the mirror line, taken back: the command goes on, and a line is picked instead.
  await clickAt(page, 40, 30)
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('edit-command-done')).toBeVisible()
  await clickAt(page, 50, 25)
  await expect(page.locator('.workbench-inspector-dock')).toContainText('3 shapes across')
  await page.getByTestId('edit-command-done').click()
  await page.locator('.workbench-statusbar').click({ position: { x: 4, y: 4 } })
  await page.keyboard.press('Control+z')
  await expect(page.locator('.workbench-inspector-dock')).toContainText('2 shapes across')
})

test('exports a rectangle of four lines to a cutter as one closed cut at true size', async ({ page }) => {
  await boot(page)
  await command(page, 'l', '0,0', '40,0')
  await page.keyboard.press('Escape')
  await command(page, 'l', '40,20', '40,0')
  await page.keyboard.press('Escape')
  await command(page, 'l', '40,20', '0,20')
  await page.keyboard.press('Escape')
  await command(page, 'l', '0,0', '0,20')
  await page.keyboard.press('Escape')
  await command(page, 'fold', '20,0', '20,20')
  await page.getByTestId('ribbon-tab-output').click()
  await page.getByTestId('ribbon-command-export-center').click()
  const modal = page.getByRole('dialog', { name: 'Export center' })
  await modal.locator('select').selectOption('laser-svg')
  await expect(modal.getByTestId('copy-svg')).toBeVisible()
  const download = page.waitForEvent('download')
  await modal.getByRole('button', { name: 'Export SVG for a cutter' }).click()
  const svg = readFileSync(await (await download).path(), 'utf8')
  expect(svg).toContain('width="40mm" height="20mm"')
  expect(svg).not.toContain('<rect')
  expect(svg.match(/<path /g)).toHaveLength(1)
  expect(svg).toMatch(/<path d="M [^"]+ Z"/)
  expect([...svg.matchAll(/inkscape:label="([^"]+)"/g)].map((match) => match[1])).toEqual(['Folds', 'Cuts'])
})
