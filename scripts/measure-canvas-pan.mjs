// Run after pnpm build. Only aggregate timings for the bundled examples
// leave the browser. Discard the trace after each recording.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from '@playwright/test'
import { preview } from 'vite'

const flags = process.argv.slice(2)
const headless = !flags.includes('--headed')
const reverse = flags.includes('--reverse')
const patterns = flags.filter(arg => arg !== '--headed' && arg !== '--reverse')
if (!patterns.length) patterns.push('starter', 'trifold-hidden-snap')
const dist = resolve(process.env.LEATHERCAD_PAN_DIST || 'dist')
const build = JSON.parse(await readFile(resolve(dist, 'release-pair.json'), 'utf8'))
const viewport = { width: 2093, height: 1323 }
const round = n => Math.round(n * 1000) / 1000

async function drag(page, canvas, button, dx, tag) {
  const box = await canvas.boundingBox()
  const x = Math.round(box.x + box.width * 0.34)
  const y = Math.round(box.y + box.height * 0.53)
  const camera = () => canvas.locator('#canvas-scene').evaluate(scene => {
    const { a, e, f } = scene.getCTM()
    return [a, e, f]
  })
  await page.mouse.move(x, y)
  await page.waitForTimeout(120)
  const [scale, left, top] = await camera()
  if (tag) await page.evaluate(name => performance.mark(name + '-start'), tag)
  await page.mouse.down({ button })
  await page.mouse.move(x + dx, y + dx / 5, { steps: 50 })
  await page.mouse.up({ button })
  // Include the presentation after release, even on a slow device.
  await page.waitForTimeout(300)
  if (tag) await page.evaluate(name => performance.mark(name + '-end'), tag)
  const [zoom, finalX, finalY] = await camera()
  assert.equal(zoom, scale)
  assert(Math.abs(finalX - left - dx) < 0.001 && Math.abs(finalY - top - dx / 5) < 0.001, 'Incomplete pan')
  assert.equal(await page.locator('.canvas-context-menu').count(), 0, 'Drag opened a menu')
  return { button, dx, scale, tag }
}

function summarize(events, { tag, ...input }) {
  const start = events.find(e => e.name === tag + '-start')?.ts
  const end = events.find(e => e.name === tag + '-end')?.ts
  assert(end > start, 'Missing trace markers')
  const active = events.filter(e => e.ts >= start && e.ts < end)
  const named = name => active.filter(e => e.name === name)
  const work = name => round(named(name).reduce((sum, e) => sum + (e.dur ?? 0), 0) / 1000)
  const releases = named('EventTiming').filter(e => e.ph === 'b' && e.args?.data?.type === 'pointerup')
  const d = releases.length === 1 && releases[0].args.data
  const timing = d && [d.timeStamp, d.processingStart, d.processingEnd, d.duration].every(Number.isFinite)
  // EventTiming uses milliseconds. Chrome trace event timestamps use microseconds.
  const finish = timing && d.timeStamp + d.duration
  return {
    ...input,
    windowMs: round((end - start) / 1000),
    frames: named('DrawFrame').length,
    droppedFrameEvents: named('DroppedFrame').length,
    paintWorkMs: work('Paint'),
    rasterWorkMs: work('RasterTask'),
    functionWorkMs: work('FunctionCall'),
    release: timing ? {
      durationMs: round(d.duration),
      queuedMs: round(d.processingStart - d.timeStamp),
      handlerMs: round(d.processingEnd - d.processingStart),
      afterHandlerMs: round(finish - d.processingEnd),
      afterCommitMs: d.commitFinishTime ? round(finish - d.commitFinishTime) : null,
    } : null,
  }
}

async function profile(browser, url, pattern) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  try {
    await page.goto(url)
    const canvas = page.locator('svg.canvas')
    await canvas.locator('.shape-line').first().waitFor()
    if (pattern !== 'starter') {
      await page.getByTestId('ribbon-command-pattern-library').click()
      await page.getByTestId('pattern-' + pattern).click()
      await page.getByTestId('pattern-open').click()
    }
    if (pattern === 'trifold-hidden-snap') await canvas.locator('.stitch-hole-outline').first().waitFor()
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(1500)
    const marks = await canvas.evaluate(svg => ({
      round: svg.querySelectorAll('.stitch-hole-dot').length,
      slits: svg.querySelectorAll('.stitch-hole-slit').length,
      labels: svg.querySelectorAll('.canvas-label').length,
    }))
    const buttons = reverse ? ['middle', 'right'] : ['right', 'middle']
    await drag(page, canvas, buttons[0], 170)
    await drag(page, canvas, buttons[1], -170)
    const session = await page.context().newCDPSession(page)
    const events = []
    const names = new Set(['EventTiming', 'DrawFrame', 'DroppedFrame', 'Paint', 'RasterTask', 'FunctionCall'])
    session.on('Tracing.dataCollected', ({ value }) => {
      for (const e of value) if (names.has(e.name) || e.name.startsWith('pan-sample-')) events.push(e)
    })
    const samples = []
    const complete = new Promise(done => session.once('Tracing.tracingComplete', done))
    await session.send('Tracing.start', {
      categories: 'devtools.timeline,disabled-by-default-devtools.timeline.frame,disabled-by-default-devtools.timeline,blink.user_timing,latencyInfo,benchmark',
      transferMode: 'ReportEvents',
    })
    try {
      for (let index = 0; index < 6; index++) {
        const button = buttons[(index + Math.floor(index / 2)) % 2]
        samples.push(await drag(page, canvas, button, index % 2 ? -170 : 170, 'pan-sample-' + index))
      }
    } finally {
      await session.send('Tracing.end')
      await complete
      await session.detach()
    }
    assert.deepEqual(errors, [])
    return { pattern, marks, drags: samples.map(sample => summarize(events, sample)) }
  } finally {
    await page.close()
  }
}

const server = await preview({
  configFile: false, logLevel: 'silent', build: { outDir: dist },
  preview: { host: '127.0.0.1', port: 0, open: false },
})
try {
  const browser = await chromium.launch({ headless, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH })
  try {
    const url = 'http://127.0.0.1:' + server.httpServer.address().port + '/'
    const session = await browser.newBrowserCDPSession()
    const { gpu } = await session.send('SystemInfo.getInfo')
    await session.detach()
    const { gpu_compositing, rasterization, webgl } = gpu.featureStatus ?? {}
    const results = []
    for (const pattern of patterns) results.push(await profile(browser, url, pattern))
    console.log(JSON.stringify({
      build, browser: browser.version(), headless, viewport, gpu: { gpu_compositing, rasterization, webgl }, results,
    }, null, 2))
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}
