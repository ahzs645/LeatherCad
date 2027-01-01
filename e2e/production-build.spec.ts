/**
 * The built bundle, loaded.
 *
 * Every other spec runs against the dev server, which serves modules
 * unbundled and so cannot show a chunking fault; the build step that follows
 * compiles the app but never opens it. Two bugs lived in that gap at once — a
 * chunk cycle that threw before the first element rendered, and a pdf.js build
 * whose page reader threw on every current browser — and neither was visible
 * to a green CI run.
 */

import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

/** A one-page PDF around a content stream, byte offsets and xref included. */
function buildPdf(contentStream: string): Buffer {
  const objects = [
    '<</Type/Catalog/Pages 2 0 R>>',
    '<</Type/Pages/Kids[3 0 R]/Count 1>>',
    '<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R>>',
    `<</Length ${contentStream.length}>>\nstream\n${contentStream}\nendstream`,
  ]
  let pdf = '%PDF-1.4\n'
  const offsets: number[] = []
  objects.forEach((body, index) => {
    offsets.push(pdf.length)
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`
  })
  const xrefOffset = pdf.length
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  for (const offset of offsets) {
    pdf += `${offset.toString().padStart(10, '0')} 00000 n \n`
  }
  pdf += `trailer\n<</Size ${objects.length + 1}/Root 1 0 R>>\nstartxref\n${xrefOffset}\n%%EOF\n`
  return Buffer.from(pdf, 'latin1')
}

/** A 100 × 100 mm panel with a row of stitch holes down one side. */
function panelSheet() {
  const disc = (x: number, y: number) =>
    [
      `q 1 0 0 1 ${x} ${y} cm`,
      '0 1.62 m',
      '0.894 1.62 1.62 0.894 1.62 0 c',
      '1.62 -0.894 0.894 -1.62 0 -1.62 c',
      '-0.894 -1.62 -1.62 -0.894 -1.62 0 c',
      '-1.62 0.894 -0.894 1.62 0 1.62 c',
      'f',
      'Q',
    ].join('\n')
  const holes = Array.from({ length: 12 }, (_, index) => disc(110, 110 + index * 14.17))
  return buildPdf(
    ['0 0 0 RG', '100 100 m', '384 100 l', '384 384 l', '100 384 l', 'h', 'S', ...holes].join('\n'),
  )
}

test('the built bundle boots with no runtime error', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(String(error)))

  await page.goto('./')

  await expect(page.getByRole('tablist', { name: 'Workbench ribbon tabs' })).toBeVisible()
  // A chunk boundary drawn through an import cycle builds cleanly and then
  // throws `Cannot access '…' before initialization` here, before React mounts.
  expect(errors).toEqual([])
})

test('a flat drawing fetches the model code only once the 3D view opens', async ({ page }) => {
  const scripts: string[] = []
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname
    if (/\/(?:three-core-vendor|WorkbenchThreeWorkspace|HiddenMetalFields|hidden-metal)-[^/]+\.js$/.test(path)) scripts.push(path)
  })
  await page.goto('./')
  await expect(page.locator('#canvas-scene .shape-line').first()).toBeVisible()
  expect(scripts).toEqual([])
  await page.getByTestId('workspace-mode-both').click()
  await page.locator('canvas.three-preview-canvas').waitFor()
  expect(scripts.filter((path) => path.includes('/three-core-vendor-'))).toHaveLength(1)
})

test('closed dialogs stay out of startup and a reopened dialog keeps its tab', async ({ page }) => {
  const scripts: string[] = []
  page.on('request', request => {
    if (request.resourceType() === 'script') scripts.push(new URL(request.url()).pathname)
  })
  await page.goto('./')
  await expect(page.locator('#canvas-scene .shape-line').first()).toBeVisible()
  expect(scripts.filter(name => /Modal-|sample-doc-|pattern-library-|pdfjs|tracing-pdf-render/.test(name))).toEqual([])
  const open = page.getByRole('button', { name: 'Help', exact: true }).first()
  await open.click()
  const dialog = page.getByRole('dialog', { name: 'Help and about' })
  const shortcuts = dialog.getByRole('tab', { name: 'Shortcuts' })
  await shortcuts.click()
  await dialog.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(dialog).toBeHidden()
  await open.click()
  await expect(shortcuts).toHaveAttribute('aria-selected', 'true')
  expect(scripts.filter(name => name.includes('HelpModal-'))).toHaveLength(1)
})

test('a pattern PDF imports in the built bundle', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(String(error)))

  await page.goto('./')
  await page.getByRole('tab', { name: 'Output' }).click()

  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('button', { name: 'Pattern PDF' }).click(),
  ])
  // Exercises the whole path in the shipped bundle: pdf.js's worker and build,
  // the vector reader, the analysis, and the document swap.
  await chooser.setFiles({ name: 'panel.pdf', mimeType: 'application/pdf', buffer: panelSheet() })

  const review = page.getByRole('dialog', { name: 'Review pattern PDF' })
  await expect(review).toBeVisible({ timeout: 30_000 })
  await expect(review.getByRole('img', { name: 'Detected pattern pieces and stitch marks' })).toBeVisible()
  await review.getByLabel('I reviewed this page and its inferred geometry').check()
  await review.getByRole('button', { name: 'Import reviewed page' }).click()

  // The document swaps to the imported sheet, and the panel comes through as a
  // piece with its stitching read off it.
  await expect(page.getByTestId('browser-node-piece:piece-a')).toBeVisible({ timeout: 30_000 })
  // 284pt square, so the millimetres prove the page box was read, not guessed.
  await expect(page.getByTestId('browser-node-piece:piece-a')).toContainText('100.2 × 100.2 mm')
  expect(errors).toEqual([])
})

test('the built bundle opens lazy file tools and preserves editing when cloud is unavailable', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(String(error)))
  await page.goto('./')
  await page.getByRole('tab', { name: 'Output' }).click()
  await page.getByRole('button', { name: 'File tools', exact: true }).click()
  const files = page.getByRole('dialog', { name: 'File tools', exact: true })
  await expect(files.getByRole('heading', { name: 'Local library backup' })).toBeVisible()
  const download = page.waitForEvent('download')
  await files.getByRole('button', { name: 'Download library backup' }).click()
  expect((await download).suggestedFilename()).toMatch(/^leathercad-library-.*\.json$/)
  await files.getByRole('button', { name: 'Close', exact: true }).click()
  await page.getByRole('button', { name: 'Cloud', exact: true }).click()
  const cloud = page.getByRole('dialog', { name: 'Cloud and community' })
  await expect(cloud).toBeVisible()
  await cloud.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(page.getByRole('tablist', { name: 'Workbench ribbon tabs' })).toBeVisible()
  expect(errors).toEqual([])
})

test('the built bundle contains the validated engine pairing', async ({ request }) => {
  const response = await request.get('release-pair.json')
  expect(response.ok()).toBe(true)
  const pair = await response.json() as { engineRevision: string; appRevision: string }
  const pinned = JSON.parse(readFileSync(new URL('../engine-pair.json', import.meta.url), 'utf8')) as { revision: string }
  expect(pair.engineRevision).toBe(pinned.revision)
  expect(pair.appRevision).toMatch(/^[a-f0-9]{40}$/)
})

test('a failed 3D download leaves the drawing and zoom available', async ({ page }) => {
  let attempts = 0
  await page.route(/\/WorkbenchThreeWorkspace-[^/]+\.js$/, async (route) => {
    attempts++
    await route.abort('failed')
  })
  await page.goto('./')
  const shapes = page.locator('#canvas-scene .shape-line')
  await expect(shapes.first()).toBeVisible()
  const before = await shapes.count()
  await page.getByTestId('workspace-mode-3d').click()
  const fallback = page.getByRole('alert').getByRole('button', { name: '2D draft' }).first()
  await expect(fallback).toBeVisible()
  expect(attempts).toBeGreaterThan(0)
  await fallback.click()
  await expect(page.getByTestId('workspace-mode-2d')).toHaveAttribute('aria-pressed', 'true')
  await expect(shapes).toHaveCount(before)
  await expect(shapes.first()).toBeVisible()
  const scene = page.locator('#canvas-scene')
  const transform = await scene.getAttribute('transform')
  await page.locator('svg.canvas').hover()
  await page.keyboard.down('Control')
  await page.mouse.wheel(0, -120)
  await page.keyboard.up('Control')
  await expect.poll(() => scene.getAttribute('transform')).not.toBe(transform)
})

test('wheel and gesture input follow a replaced canvas when the 3D module resolves', async ({ page }) => {
  const canvas = page.locator('svg.canvas:visible')
  const scene = canvas.locator('#canvas-scene')
  async function zoom() {
    await expect(canvas).toBeVisible()
    const handlesPinch = () => canvas.evaluate(node => {
      const event = new Event('gesturestart', { cancelable: true })
      node.dispatchEvent(event)
      return event.defaultPrevented
    })
    await expect.poll(handlesPinch).toBe(true)
    const readScale = () => scene.evaluate(node => (node as unknown as SVGGElement).getCTM()!.a)
    const scale = await readScale()
    const handled = await canvas.evaluate(node => {
      const rect = node.getBoundingClientRect()
      const event = new WheelEvent('wheel', {
        clientX: rect.x + rect.width / 2, clientY: rect.y + rect.height / 2,
        ctrlKey: true, deltaY: -120, bubbles: true, cancelable: true,
      })
      node.dispatchEvent(event)
      return event.defaultPrevented
    })
    expect(handled).toBe(true)
    await expect.poll(readScale).not.toBe(scale)
  }
  await page.goto('./')
  await zoom()
  await page.getByTestId('workspace-mode-both').click()
  await page.locator('canvas.three-preview-canvas').waitFor()
  await zoom()
  await page.getByTestId('workspace-mode-2d').click()
  await zoom()
})
