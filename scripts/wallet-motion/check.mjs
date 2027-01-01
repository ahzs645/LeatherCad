import { strict as assert } from 'node:assert'
import { readFileSync, mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium } from '@playwright/test'

if (!process.argv[2] || !process.argv[3])
  throw Error('Usage: node scripts/wallet-motion/check.mjs <viewer.html> <output directory>')
const folder = resolve(process.argv[3])
mkdirSync(folder, { recursive: true })
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1380, height: 920 }, acceptDownloads: true })
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message.slice(0, 150))
  })
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 150))
  })
  page.on('request', (r) => {
    if (r.url().startsWith('http') && !r.url().startsWith('https://wallet.local/')) errors.push('network!')
  })
  await page.route('https://wallet.local/**', (r) =>
    r.fulfill({ body: readFileSync(process.argv[2]), contentType: 'text/html;charset=utf-8' }),
  )
  await page.goto('https://wallet.local/')
  await page.evaluate(() => window.first)
  await page.screenshot({ path: join(folder, 'screen.png') })
  const info = () => page.evaluate(() => window.review.info())
  console.log('opened', await info())
  assert.equal((await info()).n, 38)
  const counts = await page.evaluate(() => {
    return Object.values(window.review.data).map((clip) => [
      clip.length,
      clip.filter((row) => row[2] && row[3]).length,
    ])
  })
  assert.deepEqual(counts, [
    [151, 104],
    [289, 287],
  ])
  await page.click('button[data-id=b]')
  await page.waitForFunction(() => window.review.info().ready)
  await page.screenshot({ path: join(folder, 'screen-b.png') })
  const before = await page.evaluate(() => window.review.stages[0].canvas.toDataURL().length)
  await page.click('#follow')
  await page.waitForFunction(() => window.review.info().ready)
  assert.notEqual(before, await page.evaluate(() => window.review.stages[0].canvas.toDataURL().length))
  await page.screenshot({ path: join(folder, 'follow.png') })
  await page.click('#follow')
  await page.waitForFunction(() => window.review.info().ready)
  await page.click('#prev')
  assert.equal((await info()).n, 162)
  await page.keyboard.press('ArrowRight')
  assert.equal((await info()).n, 163)
  const overlay = await page.locator('#overlay').boundingBox()
  await page.mouse.move(overlay.x + 180, overlay.y + 180)
  await page.mouse.down()
  await page.mouse.move(overlay.x + 200, overlay.y + 182)
  await page.mouse.up()
  assert(await page.isVisible('#status'))
  await page.click('#reset')
  assert(!(await page.isVisible('#status')))
  const model = await page.locator('#model').boundingBox()
  await page.mouse.move(model.x + 180, model.y + 180)
  await page.mouse.down()
  await page.mouse.move(model.x + 260, model.y + 240)
  await page.mouse.up()
  await page.waitForFunction(() => !window.review.info().rotating)
  console.log('rotate', await page.locator('#free').textContent())
  assert(await page.isVisible('#free'))
  assert.equal(await page.locator('#free').textContent(), 'Free view')
  await page.screenshot({ path: join(folder, 'orbit.png') })
  await page.click('#reset')
  const download = async (id, path) => {
    const [file] = await Promise.all([page.waitForEvent('download', { timeout: 12000 }), page.click('#' + id)])
    await file.saveAs(join(folder, path))
  }
  await download('glb', 'viewer-coin.glb')
  await download('image', 'still.png')
  await page.click('#play')
  await page.waitForFunction(() => window.review.info().n > 163)
  await page.click('#play')
  assert((await info()).n > 163)
  await page.evaluate(() => window.review.select('t', 110))
  assert(await page.locator('#glb').isDisabled())
  await page.evaluate(() => window.review.select('t', 38))
  await page.setViewportSize({ width: 390, height: 820 })
  await page.screenshot({ path: join(folder, 'phone.png') })
  await page.locator('.tabs button').last().click()
  assert(await page.isVisible('#model'))
  assert(!(await page.isVisible('#overlay')))
  assert(await page.evaluate(() => document.body.scrollWidth <= window.innerWidth))
  console.log('Desktop, playback, exports and mobile layout checked', counts)
  assert.equal(errors.length, 0)
} finally {
  await browser.close()
}
