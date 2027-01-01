import { test, expect } from '@playwright/test'

test('a right click opens the menu but a pan moves the scene without remounting the rulers', async ({ page }) => {
  await page.addInitScript(() => {
    const Native = window.ResizeObserver
    window.ResizeObserver = class extends Native {
      override observe(element: Element, options?: ResizeObserverOptions) {
        if (element.closest('.canvas-pane')) performance.mark('canvas-observed')
        super.observe(element, options)
      }
    }
  })
  await page.goto('/')
  await page.getByTestId('ribbon-command-pattern-library').click()
  await page.getByTestId('pattern-trifold-hidden-snap').click()
  await page.getByTestId('pattern-open').click()
  await expect(page.locator('svg.canvas .canvas-label').first()).toBeVisible()
  const canvas = page.locator('svg.canvas')
  const box = (await canvas.boundingBox())!
  const x = Math.round(box.x + 110), y = Math.round(box.y + 120)
  const scene = () => page.locator('#canvas-scene').evaluate(el => {
    const { a, e, f } = (el as unknown as SVGGElement).getCTM()!
    return { scale: a, x: e, y: f }
  })
  const menu = page.locator('.canvas-context-menu')
  const before = await scene()
  await page.mouse.move(x, y)
  await page.mouse.down({ button: 'right' })
  await page.mouse.move(x + 1, y)
  await page.mouse.up({ button: 'right' })
  await expect(menu).toBeVisible()
  expect(await scene()).toEqual(before)
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()

  const observations = () => page.evaluate(() => performance.getEntriesByName('canvas-observed').length)
  await canvas.evaluate(async svg => {
    // Allow the first measurement (or one after opening the document) to finish.
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
    const scene = svg.querySelector('#canvas-scene')!
    const transform = () => scene.getAttribute('transform')
    let gridTransform = transform()
    const fill = CanvasRenderingContext2D.prototype.fillRect
    CanvasRenderingContext2D.prototype.fillRect = function (...args) {
      if (this.canvas.classList.contains('canvas-grid-layer')) gridTransform = transform()
      fill.apply(this, args)
    }
    new MutationObserver(() => {
      if (transform() !== gridTransform) performance.mark('pan-grid-lag')
    }).observe(scene, { attributes: true, attributeFilter: ['transform'] })
  })
  const observed = await observations()
  expect(observed).toBeGreaterThan(0)
  await page.mouse.move(x, y)
  await page.mouse.down({ button: 'right' })
  await page.mouse.move(x + 97, y + 23, { steps: 20 })
  await page.mouse.up({ button: 'right' })
  await expect(menu).toBeHidden()
  const after = await scene()
  expect(after.x - before.x).toBeCloseTo(97, 2)
  expect(after.y - before.y).toBeCloseTo(23, 2)
  expect(after.scale).toBe(before.scale)
  expect(await observations()).toBe(observed)
  expect(await page.evaluate(() => performance.getEntriesByName('pan-grid-lag').length)).toBe(0)

  // Many pointer samples and a release at a different coordinate in one frame.
  const measurements = await canvas.evaluate(async (svg, { x, y }) => {
    const send = (type: string, dx: number) => svg.dispatchEvent(new PointerEvent(type, {
      pointerType: 'mouse', pointerId: 47, button: 1, buttons: type === 'pointerup' ? 0 : 4,
      clientX: x + dx, clientY: y, bubbles: true, cancelable: true,
    }))
    // A trace also measures canvases between actions. Count only the
    // application's reads during this burst and its scheduled paints.
    const measure = HTMLCanvasElement.prototype.getBoundingClientRect
    let reads = 0
    HTMLCanvasElement.prototype.getBoundingClientRect = function () {
      if (this.closest('.canvas-pane')) reads++
      return measure.call(this)
    }
    try {
      send('pointerdown', 0)
      for (let move = 1; move < 50; move++) send('pointermove', move)
      send('pointerup', 55)
      await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
      return reads
    } finally {
      HTMLCanvasElement.prototype.getBoundingClientRect = measure
    }
  }, { x, y })
  expect(measurements).toBe(0)
  await expect.poll(async () => (await scene()).x - after.x).toBeCloseTo(55, 2)
  expect(await observations()).toBe(observed)
  await page.keyboard.down('Control')
  await page.mouse.wheel(0, -120)
  await page.keyboard.up('Control')
  await expect.poll(async () => (await scene()).scale).not.toBe(before.scale)
  expect(await page.evaluate(() => performance.getEntriesByName('pan-grid-lag').length)).toBe(0)

  const size = page.viewportSize()!
  const backingWidth = () => page.locator('canvas.canvas-grid-layer').evaluate(el => (el as HTMLCanvasElement).width)
  const previousWidth = await backingWidth()
  await page.setViewportSize({ ...size, width: size.width + 130 })
  await expect.poll(backingWidth).not.toBe(previousWidth)
  const expectedWidth = await page.locator('canvas.canvas-grid-layer').evaluate(el =>
    Math.round(el.getBoundingClientRect().width * devicePixelRatio))
  await expect.poll(backingWidth).toBe(expectedWidth)
})

test('a dense pan keeps the stitch targets and releases the temporary layers', async ({ page }) => {
  await page.goto('/')
  await page.getByTestId('ribbon-command-pattern-library').click()
  await page.getByTestId('pattern-trifold-hidden-snap').click()
  await page.getByTestId('pattern-open').click()
  const canvas = page.locator('svg.canvas')
  const scene = canvas.locator('#canvas-scene')
  const layer = scene.locator('.canvas-stitch-holes')
  const dots = layer.locator('.stitch-hole-dot')
  await expect(dots.first()).toBeVisible()
  const count = await dots.count()
  expect(count).toBeGreaterThan(256)

  const { x, y } = (await canvas.boundingBox())!
  const start = async () => {
    await page.mouse.move(x + 100, y + 120)
    await page.mouse.down({ button: 'middle' })
    await page.mouse.move(x + 145, y + 133, { steps: 5 })
    await expect(scene).toHaveCSS('will-change', 'transform')
    await expect(layer).toHaveCSS('will-change', 'transform')
  }
  const settled = async () => {
    await expect(scene).toHaveCSS('will-change', 'auto')
    await expect(layer).toHaveCSS('will-change', 'auto')
  }
  await settled()
  await start()
  await page.mouse.up({ button: 'middle' })
  await settled()
  await expect(dots).toHaveCount(count)
  await expect(layer.locator('.stitch-hole-outline')).toHaveCount(count)
  await expect(layer.locator('.stitch-hole-crosshair')).toHaveCount(count * 2)

  // Use real hit testing. A label can overlap a hole at the fitted scale.
  const point = await dots.evaluateAll(holes => {
    for (const hole of holes) {
      const rect = hole.getBoundingClientRect()
      const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2
      if (document.elementFromPoint(x, y) === hole) return { x, y }
    }
    throw new Error('No selectable stitch hole')
  })
  await page.mouse.click(point.x, point.y)
  await expect(layer.locator('.stitch-hole-dot-selected')).toHaveCount(1)
  await page.mouse.click(point.x, point.y)
  await expect(layer.locator('.stitch-hole-dot-selected')).toHaveCount(0)

  await start()
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await settled()
  await page.mouse.up({ button: 'middle' })

  const release = await canvas.evaluate(async svg => {
    const send = (type: string, pointerId: number, x: number) => svg.dispatchEvent(new PointerEvent(type, {
      pointerType: 'mouse', button: 1, buttons: type === 'pointerup' || type === 'pointercancel' ? 0 : 4,
      pointerId, clientX: x, clientY: 250, bubbles: true, cancelable: true,
    }))
    // Control the frame delays without sleeping or depending on the
    // browser's current load. Keep the real scheduler for the next drag.
    const releaseAfter = (delay: number) => {
      send('pointerdown', 70, 710)
      send('pointermove', 70, 720)
      const request = window.requestAnimationFrame
      const now = Performance.prototype.now
      const pending: FrameRequestCallback[] = []
      let time = performance.now()
      const tick = (ms: number) => {
        time += ms
        for (const callback of pending.splice(0)) callback(time)
      }
      try {
        window.requestAnimationFrame = callback => -pending.push(callback)
        Performance.prototype.now = () => time
        send('pointerup', 70, 720)
        const active = svg.hasAttribute('data-panning')
        tick(delay)
        const released = !svg.hasAttribute('data-panning')
        tick(16)
        return { active, released, settled: !svg.hasAttribute('data-panning') }
      } finally {
        Performance.prototype.now = now
        window.requestAnimationFrame = request
      }
    }
    const fast = releaseAfter(16)
    const busy = releaseAfter(40)
    const slow = releaseAfter(50)

    // Release and press again before the old frame callback could run.
    send('pointerdown', 71, 720)
    send('pointermove', 71, 730)
    send('pointerup', 71, 730)
    send('pointerdown', 72, 740)
    send('pointermove', 72, 750)
    for (let i = 0; i < 3; i++) await new Promise<void>(done => requestAnimationFrame(() => done()))
    const state = getComputedStyle(svg.querySelector('#canvas-scene')!).willChange
    send('pointercancel', 72, 750)
    return { fast, busy, slow, state }
  })
  expect(release).toEqual({
    fast: { active: true, released: false, settled: true },
    busy: { active: true, released: false, settled: true },
    slow: { active: true, released: true, settled: true },
    state: 'transform',
  })
  await settled()
})
