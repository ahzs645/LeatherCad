import { devices, expect, test, type Download, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'

async function openWallet(page: Page) {
  await page.context().addInitScript(() => { window.print = () => {} })
  await page.goto('./')
  await page.locator('input[type="file"][accept*="application/json"]').first().setInputFiles('docs/fixtures/trifold-wallet.doc.json')
  await page.getByRole('button', { name: 'Replace current drawing', exact: true }).click()
}
const dialog = (page: Page) => page.getByRole('dialog', { name: 'Cutting list' })
/** The pages are pictures from the layout that makes the PDF; what they say is their text alternative. */
const sheets = (page: Page) => dialog(page).getByRole('group', { name: 'The page as it prints' }).getByRole('img')
const words = (text: string) => text.replace(/\s+/g, '')
const PIECES = ['Body', 'Card pocket', 'Divider', 'Coin pocket front', 'Flap facing']

async function pdfText(download: Download) {
  const pdf = await getDocument({ data: new Uint8Array(await readFile(await download.path())) }).promise
  const page = await pdf.getPage(1)
  const { items } = await page.getTextContent()
  return { pages: pdf.numPages, size: page.view.slice(2), text: items.map((item) => ('str' in item ? item.str : '')).join(' ') }
}

test('lists what the wallet takes, adds up the cost and prints on one page', async ({ page }) => {
  await openWallet(page)
  await page.getByTestId('ribbon-tab-output').click()
  await page.getByTestId('ribbon-command-cutting-list').click()
  await expect(sheets(page)).toHaveCount(1)
  for (const [index, name] of PIECES.entries()) await expect(sheets(page)).toHaveAccessibleName(new RegExp(`${index + 1} ${name} 1 × `))
  await expect(sheets(page)).not.toHaveAccessibleName(/Total/)
  // The picture is there and has the shape of the paper.
  const shape = await sheets(page).evaluate((image: HTMLImageElement) => image.decode().then(() => image.naturalWidth / image.naturalHeight))
  expect(shape).toBeCloseTo(215.9 / 279.4, 2)

  await dialog(page).getByLabel('Leather, per dm²').fill('2,50')
  await expect(dialog(page).getByRole('status')).toContainText('Total so far')
  await expect(sheets(page)).toHaveAccessibleName(/Total so far/)
  const said = (await sheets(page).getAttribute('alt'))!
  const [, amount, cost] = said.match(/([\d.]+) dm²\s+\$([\d.]+)/)!.map(Number)
  // The amount is rounded up to a tenth; the cost is not.
  expect(cost).toBeLessThanOrEqual(amount * 2.5 + 0.005)
  expect(cost).toBeGreaterThan((amount - 0.1) * 2.5 - 0.005)

  const saved = page.waitForEvent('download')
  await dialog(page).getByRole('button', { name: 'Save PDF' }).click()
  const pdf = await saved
  expect(pdf.suggestedFilename()).toBe('Trifold wallet - Cutting list.pdf')
  const file = await pdfText(pdf)
  expect(file).toMatchObject({ pages: 1, size: [612, 792] })
  // The same words as on the page shown; the numbers in the picture come first in the file.
  const sorted = (text: string) => [...words(text)].sort().join('')
  expect(sorted(file.text)).toBe(sorted(said.replace(/^.*\n/, '')))

  const word = page.waitForEvent('download')
  await dialog(page).getByRole('button', { name: 'Save for Word' }).click()
  const docx = await word
  expect(docx.suggestedFilename()).toBe('Trifold wallet - Cutting list.docx')
  expect((await readFile(await docx.path())).subarray(0, 2).toString()).toBe('PK')

  const opened = page.waitForEvent('popup')
  await dialog(page).getByRole('button', { name: 'Print', exact: true }).click()
  const printed = await opened
  await expect(printed.locator('.page > svg')).toBeVisible()
  await expect(printed).toHaveTitle('Trifold wallet - Cutting list')
  expect(await printed.evaluate(() => document.documentElement.scrollHeight <= (279.4 / 25.4) * 96)).toBe(true)
  // Printed by the browser, it is one sheet of the paper chosen.
  const onPaper = await printed.pdf({ preferCSSPageSize: true })
  const sheet = await getDocument({ data: new Uint8Array(onPaper) }).promise
  expect(sheet.numPages).toBe(1)
  expect((await sheet.getPage(1)).view.slice(2).map(Math.round)).toEqual([612, 792])
  await printed.close()

  // Typed once, known next time.
  await dialog(page).getByRole('button', { name: 'Close' }).click()
  await page.getByTestId('ribbon-command-cutting-list').click()
  await expect(dialog(page).getByLabel('Leather, per dm²')).toHaveValue('2.5')
})

test('is in Japanese, on A4, with fonts from this site only', async ({ page }) => {
  const fonts: string[] = []
  // The dev server sends the address of a font as a script; that is not the font.
  page.on('request', (request) => { if (request.resourceType() !== 'script' && /\.(?:ttf|otf|woff2?)/.test(request.url())) fonts.push(new URL(request.url()).origin + new URL(request.url()).pathname.replace(/^.*\//, ' ')) })
  await openWallet(page)
  await page.getByTestId('interface-language').first().selectOption('ja')
  await page.getByTestId('ribbon-tab-output').click()
  expect(fonts).toEqual([])
  await page.getByTestId('ribbon-command-cutting-list').click()
  const list = page.getByRole('dialog', { name: '裁断リスト' })
  await list.getByRole('combobox', { name: /^用紙/ }).selectOption('a4')
  await expect(list.getByRole('img')).toHaveAccessibleName(/組み立て/)
  const saved = page.waitForEvent('download')
  await list.getByRole('button', { name: 'PDF を保存' }).click()
  const file = await pdfText(await saved)
  expect(file.pages).toBe(1)
  expect(file.size.map(Math.round)).toEqual([595, 842])
  expect(file.text).toContain('パーツを裁断する')
  const { origin } = new URL(page.url())
  expect(new Set(fonts)).toEqual(new Set(['SourceSans3-Regular', 'SourceSans3-SemiBold', 'NotoSansJP-Regular'].map((name) => `${origin} ${name}.ttf`)))
})

test('says what is missing while nothing is a piece', async ({ page }) => {
  await page.goto('./')
  await page.getByTestId('ribbon-tab-output').click()
  await page.getByTestId('ribbon-command-cutting-list').click()
  await expect(dialog(page)).toContainText('There are no pattern pieces with a closed outline yet.')
  await page.keyboard.press('Escape')
  await expect(dialog(page)).toHaveCount(0)
})

test.describe('on a phone', () => {
  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices['iPhone 13']
  test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch })

  test('the same list is under Options, File', async ({ page }) => {
    await openWallet(page)
    await page.locator('select.tool-select-mobile').waitFor()
    await page.getByRole('button', { name: 'Options', exact: true }).click()
    await page.getByRole('button', { name: 'File', exact: true }).click()
    await page.locator('select:has(option[value="cutting-list"])').selectOption('cutting-list')
    await page.getByRole('button', { name: 'Apply', exact: true }).first().click()
    await expect(sheets(page)).toHaveCount(1)
    for (const name of PIECES) await expect(sheets(page)).toHaveAccessibleName(new RegExp(name))
    const width = await dialog(page).evaluate((element) => element.scrollWidth - element.clientWidth)
    expect(width).toBeLessThanOrEqual(1)
  })
})
