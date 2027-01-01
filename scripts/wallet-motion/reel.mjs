// Compose the film directly from the offline player's three canvases. ffmpeg
// receives ordered stills, so a slow graphics device cannot drop source frames.
import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { join, resolve } from 'node:path'
import { shots, at } from './tracks.js'

const [input, folder] = process.argv.slice(2)
if (!input || !folder) throw Error('Usage: node scripts/wallet-motion/reel.mjs <viewer.html> <output directory>')
mkdirSync(folder, { recursive: true })
const highlights = {
  t: { 4: 10, 30: 10, 38: 23, 45: 12, 55: 8, 60: 12, 66: 10, 80: 17, 82: 12, 89: 18 },
  b: { 1: 7, 16: 13, 62: 19, 125: 9, 137: 13, 163: 24, 190: 18, 203: 14, 235: 12, 253: 7, 273: 22 },
}
const choices = process.env.STILLS?.split(' ')
const timeline = []
for (const id of ['t', 'b']) {
  for (let n = 0; n <= shots[id].at(-1)[1]; n++) {
    if (!at(id, n)) continue
    if (choices && !choices.includes(id + n)) continue
    const hold = highlights[id][n] || 0
    timeline.push({ id, n, hold, ticks: (id === 't' ? 2 : 1) + hold })
  }
}
const total = timeline.reduce((acc, item) => acc + item.ticks, 0)
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
try {
  const tab = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  // Playwright fulfils this synthetic origin entirely in process.
  await tab.route('https://wallet.local/**', (r) =>
    r.fulfill({ body: readFileSync(resolve(input)), contentType: 'text/html;charset=utf-8' }),
  )
  await tab.goto('https://wallet.local/')
  await tab.evaluate(() => window.first)
  await tab.evaluate(() => {
    document.querySelector('#alpha').value = 12
    const output = document.createElement('canvas')
    output.width = 1440
    output.height = 900
    const g = output.getContext('2d')
    const text = (s, x, y, font, fill = '#19332f', align = 'left') => {
      g.fillStyle = fill
      g.textAlign = align
      g.font = font
      g.fillText(s, x, y)
    }
    const rect = (x, y, w, h, fill) => {
      g.fillStyle = fill
      g.fillRect(x, y, w, h)
    }
    const W = 396,
      H = 704,
      Y = 122
    const starts = [84, 522, 960]
    window.compose = async ({ id, n, hold }) => {
      const { select, stages, data, names } = window.review
      await select(id, n)
      if (!data[id][n][2]) throw Error('Missing model ' + id + n)
      rect(0, 0, 1440, 900, '#f5f4ef')
      text(names[id], 84, 53, '36px Georgia')
      text(data[id][n][0], id === 't' ? 321 : 284, 52, '500 26px Arial', '#455a55')
      const x = id === 't' ? 298 : 260
      rect(x, 26, 1, 30, '#abbab5')
      text('SOURCE   ' + (n / 15).toFixed(2) + ' s', 1356, 49, '20px monospace', '#344c47', 'right')
      rect(84, 74, 1272, 1, '#ced4ca')
      for (const [i, label] of ['Source video', 'Model overlay', '3D reconstruction'].entries()) {
        const x = starts[i]
        text(label, x, 105, 'bold 20px Arial')
        g.save()
        g.beginPath()
        g.roundRect(x, Y, W, H, 13)
        g.clip()
        if (i === 2) {
          const grad = g.createRadialGradient(x + W / 2, Y + H * 0.42, 40, x + W / 2, Y + H * 0.42, 435)
          grad.addColorStop(0, '#f3f2eb')
          grad.addColorStop(1, '#dedbd1')
          rect(x, Y, W, H, grad)
          g.shadowColor = 'rgba(30,24,17,.18)'
          g.shadowBlur = 19
          g.shadowOffsetY = 12
        }
        g.drawImage(stages[i].canvas, x, Y, W, H)
        g.restore()
      }
      rect(84, 858, 28, 5, '#10956a')
      text('3D outline', 124, 868, '19px Arial')
      rect(264, 858, 28, 5, '#c38828')
      text('Panel edges', 304, 868, '19px Arial')
      text('Estimated pose', 1356, 868, '19px Arial', '#57685e', 'right')
      const p = n / (data[id].length - 1)
      rect(522, 858, 396, 4, '#cbd5cc')
      rect(522, 858, 396 * p, 4, '#186b59')
      g.fillStyle = '#186b59'
      g.beginPath()
      g.arc(522 + 396 * p, 860, 6, 0, 2 * Math.PI)
      g.fill()
      return {
        jpeg: output.toDataURL('image/jpeg', 0.96),
        still: hold || window.justStills ? output.toDataURL('image/png') : null,
      }
    }
  })
  if (choices) await tab.evaluate(() => (window.justStills = true))
  const encoder = choices
    ? null
    : spawn(
        'ffmpeg',
        [
          '-y',
          '-v',
          'error',
          '-threads',
          '2',
          '-f',
          'image2pipe',
          '-framerate',
          '15',
          '-vcodec',
          'mjpeg',
          '-i',
          'pipe:0',
          '-an',
          '-vf',
          'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
          '-c:v',
          'libx264',
          '-crf',
          '17',
          '-preset',
          'fast',
          '-threads',
          '4',
          '-colorspace',
          'bt709',
          '-color_primaries',
          'bt709',
          '-color_trc',
          'bt709',
          '-movflags',
          '+faststart',
          join(folder, 'Wallet-motion.mp4'),
        ],
        { stdio: ['pipe', 'ignore', 'inherit'] },
      )
  let count = 0
  const done = encoder && once(encoder, 'close')
  for (const step of timeline) {
    const { jpeg, still } = await tab.evaluate((step) => window.compose(step), step)
    const bytes = Buffer.from(jpeg.split(',')[1], 'base64')
    if (still) writeFileSync(join(folder, step.id + step.n + '.png'), Buffer.from(still.split(',')[1], 'base64'))
    for (let i = 0; i < step.ticks; i++) {
      if (encoder && !encoder.stdin.write(bytes)) await once(encoder.stdin, 'drain')
      count++
    }
    if (step.n % 50 === 0) console.log(step.id + step.n, count, total)
  }
  if (encoder) {
    encoder.stdin.end()
    if ((await done)[0] !== 0) throw Error('ffmpeg encoding failed')
    console.log(count, 'frames,', count / 15, 'seconds')
  }
} finally {
  await browser.close()
}
