import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'

async function openWallet(page: Page) {
  await page.goto('./')
  await page.locator('svg.canvas').waitFor()
  await page.locator('input[type="file"][accept*="application/json"]').first().setInputFiles('docs/fixtures/trifold-wallet.doc.json')
  await page.getByRole('button', { name: 'Replace current drawing', exact: true }).click()
  await page.getByRole('button', { name: '3D assembly', exact: true }).click()
  await expect(page.getByLabel('How far closed')).toBeVisible()
}

test('a finished wallet opens and closes with the slider and the button', async ({ page }) => {
  await openWallet(page)
  const slider = page.getByLabel('How far closed')
  const bar = page.getByRole('group', { name: 'Open and close' })
  await expect(slider).toHaveValue('1')
  const seams = page.locator('.workbench-three-seams')
  await expect(seams).toContainText('of 5 joins')
  const asClosed = await seams.innerText()
  await slider.fill('0.5')
  await expect(bar.locator('output')).toHaveText('50% closed')
  await slider.fill('0')
  await expect(bar.locator('output')).toHaveText('Open')
  await bar.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(bar.locator('output')).toHaveText('Closed', { timeout: 60_000 })
  // Every join is where it was before it was opened.
  await expect(seams).toHaveText(asClosed, { useInnerText: true })
})

test('bills, cards and coins go into the pockets, and it says when the wallet stops closing', async ({ page }) => {
  await openWallet(page)
  await page.getByTestId('inspector-tab-preview3d').click()
  await page.locator('.what-fits > summary').click()
  const verdict = page.locator('.what-fits').getByRole('status')
  await expect(verdict).toContainText('of contents')
  await expect(page.locator('.what-fits-pocket')).toHaveCount(3)
  // A phone goes nowhere in a wallet this size.
  await expect(page.getByLabel('Phone, 6.1 inch in Divider', { exact: true })).toBeDisabled()

  await page.getByLabel('US bill in Divider', { exact: true }).fill('5')
  await page.getByRole('button', { name: 'Put in one Bank card, Card pocket' }).click()
  await expect(verdict).toContainText('Closes flat')
  await page.getByLabel('Bank card in Card pocket', { exact: true }).fill('9')
  await expect(verdict).toContainText('bulges')
  await expect(verdict).toContainText('more between')
  await page.getByLabel('US bill in Divider', { exact: true }).fill('40')
  await expect(verdict).toContainText('Does not close')

  // They are part of the project: saved with it, and undone like any other change.
  const saving = page.waitForEvent('download')
  await page.getByRole('tab', { name: 'Output', exact: true }).click()
  await page.getByTestId('ribbon-command-save-json').click()
  const saved = JSON.parse(await readFile(await (await saving).path(), 'utf8')) as { threePreviewSettings: { contents: unknown } }
  expect(saved.threePreviewSettings.contents).toEqual([
    { pocketId: 'divider seam', itemId: 'usd', count: 40 }, { pocketId: 'pocket sides', itemId: 'card', count: 9 },
  ])
  await page.getByRole('button', { name: 'Take everything out' }).click()
  await expect(verdict).toContainText('of contents')
  await expect(page.getByLabel('US bill in Divider', { exact: true })).toHaveValue('0')
})

test('it fills the pockets by itself, shows where each one is, and keeps an ID in a slot', async ({ page }) => {
  await openWallet(page)
  await page.getByTestId('inspector-tab-preview3d').click()
  await page.locator('.what-fits > summary').click()
  const panel = page.locator('.what-fits')
  const cards = panel.getByRole('region', { name: 'Card pocket' })
  await expect(cards).toContainText('Good for notes, cards and IDs')
  await panel.getByRole('button', { name: 'Fill the pockets for me' }).click()
  await expect(panel.getByRole('status')).toContainText('Closes flat')
  await expect(page.getByLabel('ID or driving licence in Card pocket', { exact: true })).toHaveValue('1')
  await expect(page.getByLabel('US bill in Divider', { exact: true })).not.toHaveValue('0')

  await expect(cards).not.toHaveAttribute('aria-current')
  await panel.getByRole('button', { name: 'Show Card pocket on the model' }).click()
  await expect(cards).toHaveAttribute('aria-current', 'true')
})

test('a card that sticks out into a fold stops it closing, and it says why', async ({ page }) => {
  // The card pocket sewn 17 mm further in on both sides: a card only goes in standing up.
  type Line = { id: string; start: { x: number; y: number }; end: { x: number; y: number } }
  type Sewn = { id: string; lines: Array<{ shapeId: string }>; ontoLines: Array<{ shapeId: string }> }
  const doc = JSON.parse(await readFile('docs/fixtures/trifold-wallet.doc.json', 'utf8')) as { objects: Line[]; faceJoins: Sewn[] }
  const inwards: Record<string, number> = { 'card-pocket-2': -17, 'card-pocket-6': 17, 'body-4': -17, 'body-6': 17 }
  for (const [id, by] of Object.entries(inwards)) {
    const line = doc.objects.find((entry) => entry.id === id)!
    doc.objects.push({ ...line, id: `${id}-in`, start: { ...line.start, x: line.start.x + by }, end: { ...line.end, x: line.end.x + by } })
  }
  const seam = doc.faceJoins.find(({ id }) => id === 'pocket sides')!
  for (const line of [...seam.lines, ...seam.ontoLines]) line.shapeId += '-in'

  await page.goto('./')
  await page.locator('svg.canvas').waitFor()
  await page.locator('input[type="file"][accept*="application/json"]').first()
    .setInputFiles({ name: 'narrow.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(doc)) })
  await page.getByRole('button', { name: 'Replace current drawing', exact: true }).click()
  await page.getByRole('button', { name: '3D assembly', exact: true }).click()
  const bar = page.getByRole('group', { name: 'Open and close' })
  await expect(bar.locator('output')).toHaveText('Closed')
  await page.getByTestId('inspector-tab-preview3d').click()
  await page.locator('.what-fits > summary').click()
  await page.getByRole('button', { name: 'Put in one Bank card, Card pocket' }).click()
  await expect(page.locator('.what-fits').getByRole('status')).toContainText('Does not close')
  await expect(bar.locator('output')).toHaveText(/^Stops at \d+%$/, { timeout: 30_000 })
  await expect(bar.locator('p')).toContainText('Bank card')
  // It opens from there, and closes again only as far.
  await page.getByLabel('How far closed').fill('0')
  await expect(bar.locator('output')).toHaveText('Open')
  await page.getByLabel('How far closed').fill('1')
  await expect(bar.locator('output')).toHaveText(/^Stops at \d+%$/)
  await page.getByRole('button', { name: 'Take everything out' }).click()
  await expect(bar.locator('output')).toHaveText('Closed', { timeout: 30_000 })
})

test('a list of bank notes is loaded, tried in every pocket, and used to fill and size the wallet', async ({ page }) => {
  // Resolve the built-in list while the file picker is open. The input
  // that opened it must still be mounted when the file is chosen.
  let release!: () => void
  const ready = new Promise<void>(resolve => { release = resolve })
  await page.route('**/*bank-notes*.csv*', async route => {
    await ready
    await route.continue()
  })
  await openWallet(page)
  await page.getByTestId('inspector-tab-preview3d').click()
  await page.locator('.what-fits > summary').click()
  const rows = ['market_id,market,denomination,long_mm,short_mm,scope', 'AAA,Aland,5,120,62,Core', 'AAA,Aland,20,133,72,Core', 'BBB,Bigland,50,240,120,Core', 'AAA,Aland,1000,250,130,Review']
  const file = (text: string) => ({ name: 'my-notes.csv', mimeType: 'text/csv', buffer: Buffer.from(text) })
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('button', { name: 'Use my own list…' }).click(),
  ])
  release()
  await expect(page.getByText('Every bank note of the world')).toBeVisible()
  await expect(page.locator('.note-list-table tr')).toHaveCount(0)
  expect(await chooser.element().evaluate(input => input.isConnected)).toBe(true)
  await chooser.setFiles(file('country,size\nX,5'))
  await expect(page.locator('.note-list')).toContainText('No column for', { timeout: 30_000 })
  await expect(page.getByText(/No column for/)).toBeVisible()
  await page.getByLabel('Bank note list').setInputFiles(file(rows.join('\n')))
  const result = page.getByRole('status', { name: 'Notes that fit' })
  await expect(result).toContainText('2 of 3 notes fit')
  await expect(page.getByRole('row', { name: /Bigland/ })).toContainText('Too', { ignoreCase: true })
  await page.getByLabel('Which notes').selectOption('historical')
  await expect(result).toContainText('2 of 4 notes fit')
  await page.getByLabel('Which notes').selectOption('usual')
  await page.getByLabel('Countries', { exact: true }).fill('aland')
  await expect(result).toContainText('All 2 notes fit')

  // Picked in the table, its notes can be put in, and stay in the project by their size.
  await page.getByRole('button', { name: 'Aland', exact: true }).click()
  await expect(page.getByLabel('Money', { exact: true })).toHaveValue('list:AAA')
  await page.getByLabel('AAA 20 in Divider', { exact: true }).fill('4')
  await expect(page.locator('.what-fits-verdict').first()).toContainText('Closes flat')
  await page.getByLabel('Money', { exact: true }).selectOption('us')
  await expect(page.getByLabel('AAA 20 in Divider', { exact: true })).toHaveValue('4')

  await page.getByRole('button', { name: 'Back to the world list' }).click()
  await expect(page.getByText('Every bank note of the world')).toBeVisible()
  await expect(page.getByLabel('AAA 20 in Divider', { exact: true })).toHaveValue('4')
})

test('the bank notes that come with the app are tried in every pocket', async ({ page }) => {
  await openWallet(page)
  await page.getByTestId('inspector-tab-preview3d').click()
  await page.locator('.what-fits > summary').click()
  await page.getByText('Every bank note of the world').click()
  const result = page.getByRole('status', { name: 'Notes that fit' })
  await expect(result).toContainText('965')
  await page.getByLabel('Countries', { exact: true }).fill('iraq')
  await page.getByRole('button', { name: 'Iraq', exact: true }).click()
  await expect(page.getByLabel('Money', { exact: true })).toHaveValue('list:IQD')
  await page.getByLabel('IQD 25,000 in Divider', { exact: true }).fill('2')
  await expect(page.locator('.what-fits-verdict').first()).toContainText('Closes flat')
})
