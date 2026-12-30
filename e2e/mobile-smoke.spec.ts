import { devices, expect, test } from '@playwright/test'

test.use({ ...devices['iPhone 13'], defaultBrowserType: 'chromium' })

test('mobile shell renders with topbar, canvas, and tool selector', async ({ page }) => {
  await page.goto('/')

  // The mobile topbar contains a Tool: select instead of the desktop icon grid.
  const toolSelect = page.locator('select.tool-select-mobile')
  await expect(toolSelect).toBeVisible()
  await expect(toolSelect).toHaveCount(1)

  // 2D / 3D / Split inline tabs are present.
  await expect(page.getByRole('button', { name: '2D', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: '3D', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Split', exact: true })).toBeVisible()

  // The desktop ribbon should not render on mobile (no Workbench ribbon tablist).
  await expect(page.getByRole('tablist', { name: 'Workbench ribbon tabs' })).toHaveCount(0)

  // The mobile menu button toggles options visibility.
  const optionsButton = page.getByRole('button', { name: /Options|Close/ })
  await expect(optionsButton).toBeVisible()
})

test('mobile Options modal scrolls and closes', async ({ page }) => {
  await page.goto('/')
  // The shell has to be up before the first click. An assertion would retry
  // its way through a half-rendered page; a click waits only for the button to
  // be there and hittable, and a button that is drawn but not yet wired
  // swallows it.
  await page.locator('select.tool-select-mobile').waitFor()

  // Precision lives behind Options so the always-visible bar stays one row tall.
  await page.getByRole('button', { name: 'Options' }).click()
  await page.getByRole('button', { name: 'Precision' }).click()
  const heading = page.getByRole('heading', { name: /Precision/ })
  await expect(heading).toBeVisible()

  // Modal should fit the viewport width.
  const modal = page.locator('.precision-window')
  await expect(modal).toBeVisible()
  const box = await modal.boundingBox()
  expect(box).not.toBeNull()
  if (box) {
    const viewportSize = page.viewportSize()
    expect(viewportSize).not.toBeNull()
    if (viewportSize) {
      expect(box.width).toBeLessThanOrEqual(viewportSize.width)
    }
  }

  // Scope the close to the modal: the Options toggle also reads "Close" while
  // the menu is open, and it sits behind the modal backdrop.
  await modal.getByRole('button', { name: /^Close$/ }).click()
  await expect(heading).toBeHidden()
})

test('mobile 3D tab pushes the workbench route and Back returns to 2D', async ({ page }) => {
  await page.goto('/')

  const twoDTab = page.getByRole('button', { name: '2D', exact: true })
  const threeDTab = page.getByRole('button', { name: '3D', exact: true })
  await expect(twoDTab).toHaveClass(/active/)

  await threeDTab.click()
  await expect.poll(() => new URL(page.url()).pathname).toBe('/workbench/3d')
  await expect(threeDTab).toHaveClass(/active/)

  // Let the 3D workspace finish arriving before leaving it. The route flips as
  // soon as the tab is pressed, but the canvas behind it mounts after — and
  // going back mid-mount is the one racy moment in this flow, with popstate
  // landing while React is still committing the 3D tree. On a machine slow
  // enough to spread those apart (a loaded runner, software rendering) the
  // case had the whole test budget to spend on it and no reason to wait.
  await page.locator('canvas.three-preview-canvas').waitFor()

  await page.goBack()
  await expect.poll(() => new URL(page.url()).pathname).toBe('/')
  await expect(twoDTab).toHaveClass(/active/)
})

test('direct deep link to /workbench/3d opens the mobile 3D tab', async ({ page }) => {
  await page.goto('/workbench/3d')

  await expect(page.locator('select.tool-select-mobile')).toBeVisible()
  await expect(page.getByRole('button', { name: '3D', exact: true })).toHaveClass(/active/)
  await expect(page.getByRole('button', { name: '2D', exact: true })).not.toHaveClass(/active/)
})

test('direct deep link to /workbench/split opens the mobile Split tab', async ({ page }) => {
  await page.goto('/workbench/split')

  await expect(page.locator('select.tool-select-mobile')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Split', exact: true })).toHaveClass(/active/)
})


test('the mobile bar stays one row and the 3D tab keeps most of the screen', async ({ page }) => {
  await page.goto('/workbench/3d')
  await page.locator('canvas.three-preview-canvas').waitFor()
  // The startup sample arrives independently of the 3D renderer. Check after
  // its artwork commits so a late background load cannot silently switch to 2D.
  await expect(page.locator('svg.canvas .shape-line').first()).toBeAttached()

  const viewport = page.viewportSize()
  expect(viewport).not.toBeNull()
  const viewportHeight = viewport?.height ?? 0

  // The bar was five stacked rows — 245px of a 664px phone — before Precision,
  // Project Memo and Catalog moved behind Options.
  const topbar = await page.locator('.topbar').boundingBox()
  expect(topbar?.height ?? 0).toBeLessThan(140)

  // The hidden 2D lane must not hold a grid row open.
  await expect(page.locator('.canvas-stage')).toBeHidden()

  // The 3D canvas used to get 195px of 664 — 29%.
  const canvas3d = await page.locator('.three-preview-canvas-wrap').boundingBox()
  expect((canvas3d?.height ?? 0) / viewportHeight).toBeGreaterThan(0.6)
})

test('every touch target on the mobile shell clears 44px', async ({ page }) => {
  await page.goto('/')
  await page.locator('select.tool-select-mobile').waitFor()

  const controls = page.locator('button:visible, select:visible')
  const undersized: string[] = []
  for (const control of await controls.all()) {
    const box = await control.boundingBox()
    if (!box || box.width === 0 || box.height === 0) continue
    if (box.height < 44 || box.width < 44) {
      const label = (await control.textContent())?.trim().slice(0, 20) ?? ''
      undersized.push(`${label} ${Math.round(box.width)}x${Math.round(box.height)}`)
    }
  }

  expect(undersized).toEqual([])
})


test('the phone can create a pattern piece and read its seams', async ({ page }) => {
  await page.goto('/')
  await page.locator('select.tool-select-mobile').waitFor()

  await page.getByRole('button', { name: 'Options' }).click()
  await page.getByRole('button', { name: 'Pieces + Seams' }).click()

  // Every route to a pattern piece used to run through the workbench document
  // tree, which the compact shell does not render — so the Seam tool was in the
  // tool list with nothing to connect and nothing to show.
  const createPiece = page.getByRole('button', { name: 'Create piece' })
  await expect(createPiece).toBeVisible()
  await expect(createPiece).toBeDisabled()
  await expect(page.getByText('Select a closed outline on the canvas')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Edit piece' })).toBeVisible()
  await expect(page.getByText(/^Seams \(\d+\)$/)).toBeVisible()
})

test('the phone tool list offers both seam tools', async ({ page }) => {
  await page.goto('/')
  // Not decoration: allTextContents() reads whatever matches right now and
  // does not wait, so without this the empty list of a page that has not
  // rendered yet is a perfectly good answer -- and the failure it produces
  // blames the tool list rather than the timing.
  await page.locator('select.tool-select-mobile').waitFor()

  const options = await page.locator('select.tool-select-mobile option').allTextContents()

  expect(options).toContain('Tool: Seam')
  expect(options).toContain('Tool: Seam (Multi-Edge)')
})

test('the phone tool list switches tools and taps draw', async ({ page }) => {
  await page.goto('/')
  const toolSelect = page.locator('select.tool-select-mobile')
  await toolSelect.waitFor()
  // The layout effect used to reset the tool to Move on every render, so a
  // phone user could never keep a drawing tool selected.
  await toolSelect.selectOption('rectangle')
  await expect(toolSelect).toHaveValue('rectangle')
  await expect(page.getByTestId('canvas-tool-hint')).toContainText('Rectangle')

  // The legend starts folded on phones so it does not cover the drawing.
  await expect(page.getByRole('button', { name: 'Legend', exact: true })).toBeVisible()

  const box = await page.locator('svg.canvas').boundingBox()
  if (!box) throw new Error('canvas not laid out')
  await page.touchscreen.tap(box.x + box.width * 0.3, box.y + box.height * 0.3)
  await expect(page.getByTestId('canvas-tool-hint')).toContainText('opposite corner')
  await page.touchscreen.tap(box.x + box.width * 0.6, box.y + box.height * 0.45)
  await expect(page.getByTestId('canvas-tool-hint')).toContainText('first corner')
})

test('two fingers pinch-zoom the 2D canvas', async ({ page, context }) => {
  await page.goto('/')
  await page.locator('select.tool-select-mobile').waitFor()
  const box = await page.locator('svg.canvas').boundingBox()
  if (!box) throw new Error('canvas not laid out')
  const transform = () => page.locator('svg.canvas > g').first().getAttribute('transform')
  const before = await transform()
  const cdp = await context.newCDPSession(page)
  const cx = box.x + box.width / 2
  const cy = box.y + box.height / 2
  const points = (spread: number) => [{ x: cx - spread, y: cy, id: 1 }, { x: cx + spread, y: cy, id: 2 }]
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points(30) })
  for (let spread = 30; spread <= 120; spread += 15) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: points(spread) })
    await page.waitForTimeout(20)
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect.poll(transform).not.toBe(before)
  const scaleOf = (value: string | null) => Number(/scale\(([\d.]+)\)/.exec(value ?? '')?.[1])
  expect(scaleOf(await transform())).toBeGreaterThan(scaleOf(before) * 2)
})

test('the phone lays leather by tapping, and a pinch neither moves it nor takes it off', async ({ page, context }) => {
  await page.goto('/')
  await page.locator('select.tool-select-mobile').waitFor()
  await expect(page.locator('svg.canvas .shape-line').first()).toBeAttached()
  await page.getByRole('button', { name: 'Options', exact: true }).tap()
  await page.getByTestId('command-leather').tap()
  const sheet = page.getByTestId('mobile-leather-sheet')
  await expect(sheet).toBeVisible()
  await sheet.getByTestId('leather-add-color').tap()
  const area = page.getByTestId('leather-area').first()
  await area.tap({ position: { x: 30, y: 6 } })
  const fills = page.getByTestId('leather-fill')
  await expect(fills).toHaveCount(1)

  const box = (await page.locator('svg.canvas').boundingBox())!
  const cdp = await context.newCDPSession(page)
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  const points = (spread: number) => [{ x: x - spread, y, id: 1 }, { x: x + spread, y, id: 2 }]
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points(30).slice(0, 1) })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points(30) })
  for (let spread = 30; spread <= 90; spread += 15) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: points(spread) })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect(fills).toHaveCount(1)

  // Folded, the sheet is a strip and the drawing takes the room.
  const open = (await page.locator('svg.canvas').boundingBox())!.height
  await page.getByTestId('mobile-leather-toggle').tap()
  await expect.poll(async () => (await page.locator('svg.canvas').boundingBox())!.height).toBeGreaterThan(open + 60)
  await page.getByTestId('edit-command-done').tap()
  await expect(sheet).toHaveCount(0)
})

test('a finished wallet opens, closes and is filled on the phone', async ({ page }) => {
  await page.goto('./')
  await page.locator('select.tool-select-mobile').waitFor()
  await page.locator('input[type="file"][accept*="application/json"]').first().setInputFiles('docs/fixtures/trifold-wallet.doc.json')
  await page.getByRole('button', { name: 'Replace current drawing', exact: true }).click()
  await page.getByRole('button', { name: '3D', exact: true }).click()
  const slider = page.getByLabel('How far closed')
  await expect(slider).toBeVisible()
  await slider.fill('0')
  await expect(page.getByRole('group', { name: 'Open and close' }).locator('output')).toHaveText('Open')
  await page.getByRole('button', { name: 'Show Controls', exact: true }).click()
  await page.locator('.what-fits > summary').click()
  await page.getByRole('button', { name: 'Put in one US bill, Divider' }).click()
  await expect(page.locator('.what-fits').getByRole('status')).toContainText('Closes flat')
  // The panel is no wider than the screen.
  const box = (await page.locator('.what-fits').boundingBox())!
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width)
})
