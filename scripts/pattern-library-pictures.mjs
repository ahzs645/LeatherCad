/**
 * Takes the pictures of the pattern library from the running app.
 *
 *   pnpm dev --port 5199                              # in one terminal
 *   node scripts/pattern-library-pictures.mjs [id …]  # in another; all of them without an id
 *
 * Studio wallets use a fitted 3D pose or a step of the studio's tour, so what is inside is visible.
 * Other patterns use the editor's 3D view. Use `--base-url=…` for a different dev server.
 */

import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { chromium } from '@playwright/test'
import { openPattern } from './open-pattern.mjs'

const args = process.argv.slice(2)
const baseUrl = args.find((arg) => arg.startsWith('--base-url='))?.split('=')[1] ?? 'http://127.0.0.1:5199'
const wanted = args.filter((arg) => !arg.startsWith('--'))
const out = path.resolve('public/patterns')
/** How far a wallet is closed in its picture: far enough to stand, and its inside still shows. */
const CLOSED = 0.42
const studioPoses = new Map([['mini-trifold', ['t', 66]]])
/** Studio wallets that are shown as the pattern makes them, at a step of the tour. */
const tourSteps = new Map([['stra-mini', ['Book trifold', 8]]])
const [WIDTH, HEIGHT] = [480, 360]

fs.mkdirSync(out, { recursive: true })
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 })
await context.addInitScript(() => localStorage.setItem('leathercad.interface-preferences.v1', JSON.stringify({ tourCompleted: true })))
const page = await context.newPage()
page.setDefaultTimeout(60_000)
await page.goto(baseUrl)
await page.locator('svg.canvas').waitFor()
// Only the model is wanted, not what is written over it.
await page.addStyleTag({ content: `.workbench-three-canvas-wrap > :not(canvas) { opacity: 0 }
  .wallet-studio .wr-preview-scene { background: #dcdee3 !important } .wr-preview-scene > :not(.wr-preview-viewport) { opacity: 0 }` })

await page.getByTestId('ribbon-tab-draft').click()
await page.getByTestId('ribbon-command-pattern-library').click()
await page.getByTestId('pattern-open').waitFor()
const ids = wanted.length > 0 ? wanted : await page.locator('[data-testid^="pattern-"][aria-pressed]').evaluateAll((cards) => cards.map((card) => card.dataset.testid.replace('pattern-', '')))
await page.keyboard.press('Escape')

/** How much of the view what was made takes up, and the picture cropped to it. */
const madeIn = (shot, isCropped = false) => page.evaluate(async ({ source, width, height, isCropped: crop }) => {
  const image = new Image()
  image.src = source
  await image.decode()
  const sheet = new OffscreenCanvas(image.width, image.height)
  const pen = sheet.getContext('2d')
  pen.drawImage(image, 0, 0)
  // The table and its grid are pale and grey. What was made is darker or has a colour.
  const { data } = pen.getImageData(0, 0, image.width, image.height)
  const isMade = (at) => {
    if (data[at + 3] < 64) return false
    const [r, g, b] = [data[at], data[at + 1], data[at + 2]]
    return Math.max(r, g, b) < 110 || (r - b > 24 && r > g)
  }
  const [columns, rows] = [new Uint32Array(image.width), new Uint32Array(image.height)]
  for (let y = 0; y < image.height; y += 1) for (let x = 0; x < image.width; x += 1) if (isMade((y * image.width + x) * 4)) { columns[x] += 1; rows[y] += 1 }
  const ends = (line) => [line.findIndex((many) => many > 3), line.length - 1 - [...line].reverse().findIndex((many) => many > 3)]
  const [[left, right], [top, bottom]] = [ends(columns), ends(rows)]
  // From the middle, for the camera comes nearer to what is there.
  const reach = (from, to, size) => (2 * Math.max(size / 2 - from, to - size / 2)) / size
  const share = Math.max(reach(left, right, image.width), reach(top, bottom, image.height))
  if (!crop) return { share }
  const wide = Math.max((right - left) * 1.16, ((bottom - top) * 1.16 * width) / height)
  const high = (wide * height) / width
  const small = new OffscreenCanvas(width, height)
  const drawn = small.getContext('2d')
  drawn.fillStyle = '#dcdee3'
  drawn.fillRect(0, 0, width, height)
  drawn.imageSmoothingQuality = 'high'
  drawn.drawImage(image, (left + right - wide) / 2, (top + bottom - high) / 2, wide, high, 0, 0, width, height)
  const blob = await small.convertToBlob({ type: 'image/webp', quality: 0.82 })
  return { share, picture: [...new Uint8Array(await blob.arrayBuffer())] }
}, { source: `data:image/png;base64,${shot.toString('base64')}`, width: WIDTH, height: HEIGHT, isCropped })

async function pictureOf(id) {
  const pose = studioPoses.get(id)
  if (pose) {
    const png = await page.evaluate(async ([clip, index]) => {
      const { createMotionStage } = await import('/scripts/wallet-motion/stage.js')
      const stage = createMotionStage()
      try { return await stage.frame(clip, index, 2, { orbit: [0, 0] }) }
      finally { stage.dispose() }
    }, pose)
    return (await madeIn(Buffer.from(png.split(',')[1], 'base64'), true)).picture
  }
  const tour = tourSteps.get(id)
  if (tour) {
    const [design, step] = tour
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.getByTestId('ribbon-command-wallet-studio').click()
    const studio = page.getByTestId('wallet-studio-window')
    await studio.getByRole('button', { name: new RegExp(design) }).click()
    await studio.getByRole('button', { name: '3D view', exact: true }).click()
    await studio.getByRole('button', { name: 'Tour', exact: true }).click()
    for (let at = 1; at < step; at += 1) await studio.getByRole('button', { name: 'Next feature' }).click()
    await page.waitForTimeout(3000)
    const shot = await studio.locator('.wr-preview-viewport canvas').screenshot()
    await page.keyboard.press('Escape')
    return (await madeIn(shot, true)).picture
  }
  await openPattern(page, id)
  await page.getByTestId('workspace-mode-3d').click()
  const close = page.locator('.workbench-three-seams').getByRole('button', { name: 'Close seams' })
  if (await close.waitFor({ timeout: 6000 }).then(() => true, () => false)) {
    await close.click()
    await close.waitFor({ state: 'detached', timeout: 60_000 }).catch(() => console.warn(`${id}: some seams stay open`))
  }
  const slider = page.locator('.open-close-bar input[type=range]')
  if (await slider.count()) await slider.fill(String(CLOSED * Number(await slider.getAttribute('max'))))
  await page.waitForTimeout(4000)
  const canvas = page.locator('.workbench-three-canvas-wrap canvas').first()
  // Nearer, until what was made fills the view: a small one would come out in blocks.
  await canvas.hover()
  for (let turn = 0; turn < 8 && (await madeIn(await canvas.screenshot())).share < 0.62; turn += 1) {
    await page.mouse.wheel(0, -240)
    await page.waitForTimeout(1200)
  }
  return (await madeIn(await canvas.screenshot(), true)).picture
}

for (const id of ids) {
  const picture = await pictureOf(id)
  fs.writeFileSync(path.join(out, `${id}.webp`), Buffer.from(picture))
  console.log(`${id}: ${(picture.length / 1024).toFixed(0)} KB`)
}
await browser.close()
