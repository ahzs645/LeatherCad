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
