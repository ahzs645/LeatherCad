import { afterEach, describe, expect, it, vi } from 'vitest'
import { changeValue, cleanupRender, click, renderForTest } from '../../../test/render'
import { getBounds } from '../cad/cad-geometry'
import { importSvgAsShapes } from '../io/io-svg'
import { draftParts, partBounds } from './draft'
import { draftJoins } from './draft-joins'
import { buildFitSamplesHtml, buildWalletPrintHtml, printPages } from './draft-print'
import { buildWalletSvg } from './draft-svg'
import { buildWalletPattern } from './pattern'
import { walletDefaults, walletRanges, walletDimensions } from './spec'
import { WalletDraft } from './WalletDraft'

const parse = (svg: string) => new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement

describe.each(['trifold', 'book'] as const)('%s wallet flat pattern', design => {
  const spec = walletDefaults(design)
  const doc = buildWalletPattern(spec)
  const parts = draftParts(doc)
  const svg = buildWalletSvg(doc, spec)

  it('uses mm coordinates and the full native closed contours on separate layers', () => {
    const root = parse(svg)
    const [, , width, height] = root.getAttribute('viewBox')!.split(' ').map(Number)
    expect(root.getAttribute('width')).toBe(`${width}mm`)
    expect(root.getAttribute('height')).toBe(`${height}mm`)
    expect(width).toBeGreaterThan(partBounds(parts).width)
    expect(height).toBeGreaterThan(partBounds(parts).height)
    const gauge = root.querySelector('#gauge-50mm')!
    expect(Number(gauge.getAttribute('x2')) - Number(gauge.getAttribute('x1'))).toBe(50)
    expect(root.querySelectorAll('#Holes > g > *')).toHaveLength(doc.stitchHoles!.length)
    expect(root.querySelectorAll('#Folds path')).toHaveLength(doc.foldLines.length)
    expect(root.querySelectorAll('#Posts circle')).toHaveLength(doc.hardwareMarkers!.length)
    expect(root.querySelectorAll('#Caps circle')).toHaveLength(doc.hardwareMarkers!.length)
    expect(root.querySelectorAll('#Cut path')).toHaveLength(parts.length)
    expect(root.textContent).toContain('Socket on')
    expect(root.textContent).toContain('Stud on')
    for (const part of parts) {
      const cut = root.querySelector(`#Cut [data-piece="${part.piece.id}"]`)!
      expect(cut.querySelector('path')!.getAttribute('d')).toMatch(/ Z$/)
      const isolated = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}mm" height="${height}mm" viewBox="0 0 ${width} ${height}">${cut.outerHTML}</svg>`
      const { shapes } = importSvgAsShapes(isolated, { layerId: 'imported', lineTypeId: 'cut' })
      const measured = getBounds(shapes, 0)
      expect(measured.width).toBeCloseTo(part.bounds.width, 2)
      expect(measured.height).toBeCloseTo(part.bounds.height, 2)
    }
  })

  it('reserves clear space for dimension lines, captions and neighbouring cuts', () => {
    for (const [i, { bounds: a }] of parts.entries()) {
      for (const { bounds: b } of parts.slice(i + 1)) {
        expect(a.minX + a.width + 12 <= b.minX || b.minX + b.width + 12 <= a.minX
          || a.minY + a.height + 12 <= b.minY || b.minY + b.height + 12 <= a.minY).toBe(true)
      }
    }
  })

  it('traces all actual seams and snap pairs, including the mirrored draft', () => {
    for (const hand of ['left', 'right'] as const) {
      const variant = buildWalletPattern({ ...spec, hand })
      const joins = draftJoins(variant)
      expect(joins).toHaveLength(variant.faceJoins!.length + (variant.seamConnections?.length ?? 0))
      expect(joins.filter(j => !j.first.paths.length)).toHaveLength(2)
      for (const { first, second } of joins) {
        expect(Number.isFinite(first.focus.x + first.focus.y + second.focus.x + second.focus.y)).toBe(true)
        expect(Math.abs(first.lengthMm - second.lengthMm)).toBeLessThan(0.1)
      }
    }
  })

  it.each(['a4', 'letter'] as const)('packs full-size pieces inside %s pages, splitting only oversized wraps', paper => {
    const [w, h] = paper === 'letter' ? [215.9, 279.4] : [210, 297]
    for (const scale of ['default', 'min', 'max'] as const) {
      const variant = { ...spec }
      if (scale !== 'default') for (const key of walletDimensions) variant[key] = walletRanges[key][scale]
      const drawing = buildWalletPattern(variant)
      const all = draftParts(drawing)
      const pages = printPages(all, paper)
      const html = buildWalletPrintHtml(drawing, variant, paper)
      expect(html).toContain(`size: ${w}mm ${h}mm`)
      expect(html.match(/<section>/g)).toHaveLength(pages.length)
      if (scale === 'default') {
        expect(pages.length).toBeLessThanOrEqual(design === 'trifold' ? 2 : 3)
        expect(pages.flat().every(p => p.slice.count === 1)).toBe(true)
        expect(html.match(/data-join="/g)).toHaveLength(draftJoins(drawing).length)
        expect(html).toContain('Join index')
      }
      for (const page of pages) for (const [i, p] of page.entries()) {
        expect(p.x).toBeGreaterThanOrEqual(8)
        expect(p.y).toBeGreaterThanOrEqual(15)
        expect(p.x + p.w).toBeLessThanOrEqual(w - 8)
        expect(p.y + p.h).toBeLessThanOrEqual(h - 13)
        expect(page.slice(i + 1).every(q => p.x >= q.x + q.w || q.x >= p.x + p.w || p.y >= q.y + q.h || q.y >= p.y + p.h)).toBe(true)
      }
      for (const part of all) {
        const cuts = pages.flat().map(p => p.slice).filter(s => s.part === part).sort((a, b) => a.start - b.start)
        expect(cuts[0].start).toBe(0)
        expect(cuts.at(-1)!.start + cuts.at(-1)!.length).toBeCloseTo(part.bounds.height, 6)
        for (const [i, s] of cuts.entries()) if (i > 0) {
          expect(cuts[i - 1].start + cuts[i - 1].length - s.start).toBeCloseTo(12)
          expect(html).toContain('class="match"')
        }
      }
    }
  })
})

it('escapes piece names before exporting XML and standalone HTML', () => {
  const spec = walletDefaults('book')
  const doc = buildWalletPattern(spec)
  doc.patternPieces![0].name = '</text><script>bad()</script> & "cover"'
  for (const markup of [buildWalletSvg(doc, spec), buildWalletPrintHtml(doc, spec)]) {
    expect(markup).not.toContain('<script>')
    expect(markup).toContain('&lt;script&gt;')
  }
})

let rendered: ReturnType<typeof renderForTest> | null = null
afterEach(() => {
  cleanupRender(rendered)
  rendered = null
  vi.restoreAllMocks()
})

it('selects pieces and traces connected edges, toggles layers, fits and prints the whole pattern', () => {
  const spec = walletDefaults('trifold')
  const doc = buildWalletPattern(spec)
  rendered = renderForTest(<WalletDraft doc={doc} spec={spec} />)
  const root = rendered.container
  const [piece, trace] = root.querySelectorAll('label select')
  const go = root.querySelectorAll('.wr-draft-part')
  click(go[1])
  expect((piece as HTMLSelectElement).value).toBe(doc.patternPieces![1].id)
  changeValue(trace as HTMLSelectElement, (trace as HTMLSelectElement).options[1].value)
  expect(root.querySelectorAll('.wr-draft-part[data-linked="true"]')).toHaveLength(2)
  const folds = root.querySelectorAll('[stroke-dasharray="7 3 1 3"]')
  expect(folds).toHaveLength(doc.foldLines.length)
  click(root.querySelector('[data-type="fold"]')?.parentElement ?? null)
  expect(root.querySelectorAll('[stroke-dasharray="7 3 1 3"]')).toHaveLength(0)
  click(root.querySelector('[aria-label="Zoom in"]'))
  expect(root.querySelector('.wr-draft-zoom span')?.textContent).not.toBe('1×')
  click(root.querySelector('[title="Fit all pieces"]'))
  expect(root.querySelector('.wr-draft-zoom span')?.textContent).toBe('1×')

  const preview = document.implementation.createHTMLDocument('Preview')
  vi.spyOn(window, 'open').mockReturnValue({ document: preview } as Window)
  changeValue(root.querySelector('select[aria-label="Print pattern at actual size"]'), 'a4')
  expect(preview.querySelectorAll('[data-piece]')).toHaveLength(doc.patternPieces!.length)
  expect(preview.querySelectorAll('[stroke-dasharray="4 1.5 .7 1.5"] path')).toHaveLength(doc.foldLines.length)
})

it.each(['a4', 'letter'] as const)('prints the two ruler cards, both note blanks, pouch card and coin at full size on %s', paper => {
  const html = buildFitSamplesHtml(paper)
  const sheet = new DOMParser().parseFromString(html, 'text/html')
  expect(sheet.querySelectorAll('section')).toHaveLength(1)
  expect(sheet.querySelector('svg')?.getAttribute('viewBox')).toBe(paper === 'a4' ? '0 0 210 297' : '0 0 215.9 279.4')
  const read = (id: string, name: string) => Number(sheet.querySelector(`[data-sample="${id}"]`)?.getAttribute(name))
  expect(sheet.querySelectorAll('[data-sample]')).toHaveLength(6)
  for (const id of ['card-top', 'card-side']) {
    expect(read(id, 'width')).toBe(85.6)
    expect(read(id, 'height')).toBe(53.98)
    expect(sheet.querySelector(`[data-sample="${id}"] + g`)?.querySelectorAll('path')).toHaveLength(20)
  }
  expect([read('mini-note', 'width'), read('mini-note', 'height')]).toEqual([154, 68])
  expect([read('book-note', 'width'), read('book-note', 'height')]).toEqual([160, 76])
  expect([read('pouch', 'width'), read('pouch', 'height')]).toEqual([90, 50])
  expect(2 * read('coin', 'r')).toBe(26.5)
  expect(sheet.body.textContent?.match(/Check 50 mm/g)).toHaveLength(2)
  expect(sheet.querySelector('[data-piece]')).toBeNull()
})

it('prints the fit samples from the pattern menu without changing the pattern', () => {
  const spec = walletDefaults('trifold')
  const doc = buildWalletPattern(spec)
  rendered = renderForTest(<WalletDraft doc={doc} spec={spec} />)
  const root = rendered.container
  const preview = document.implementation.createHTMLDocument('Preview')
  vi.spyOn(window, 'open').mockReturnValue({ document: preview } as Window)
  changeValue(root.querySelector('select[aria-label="Print pattern at actual size"]'), 'samples-letter')
  expect(preview.querySelector('svg')?.getAttribute('width')).toBe('215.9mm')
  expect(preview.querySelectorAll('[data-sample]')).toHaveLength(6)
  expect(root.querySelectorAll('.wr-draft-paper [data-sample]')).toHaveLength(0)
})

it('offers a self-contained print file if a new tab is blocked', () => {
  const spec = walletDefaults('book')
  const doc = buildWalletPattern(spec)
  rendered = renderForTest(<WalletDraft doc={doc} spec={spec} />)
  const root = rendered.container
  vi.spyOn(window, 'open').mockReturnValue(null)
  const clickFile = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    expect(this.download).toMatch(/-letter\.html$/)
  })
  changeValue(root.querySelector('select[aria-label="Print pattern at actual size"]'), 'letter')
  expect(clickFile).toHaveBeenCalledOnce()
  expect(root.textContent).toContain('Preview blocked')
})

it('opens the active piece or traced pair in the 3D view using native IDs', () => {
  const spec = walletDefaults('book')
  const doc = buildWalletPattern(spec)
  const inspect = vi.fn()
  rendered = renderForTest(<WalletDraft doc={doc} spec={spec} onInspect3D={inspect} />)
  const root = rendered.container
  changeValue(root.querySelector('label select'), 'page-pocket')
  click(root.querySelector('button[aria-label="Inspect in 3D"]'))
  expect(inspect).toHaveBeenLastCalledWith(['page-pocket'])
  changeValue(root.querySelectorAll<HTMLSelectElement>('label select')[1], 'band-seam')
  click(root.querySelector('button[aria-label="Inspect in 3D"]'))
  expect(inspect).toHaveBeenLastCalledWith(['page-pocket', 'page'])
  changeValue(root.querySelector('label select'), 'page')
  changeValue(root.querySelectorAll<HTMLSelectElement>('label select')[1], 'band-seam')
  click(root.querySelector('button[aria-label="Inspect in 3D"]'))
  expect(inspect).toHaveBeenLastCalledWith(['page', 'page-pocket'])
})

it('keeps the focused part in view when new dimensions change how the sheet is packed', () => {
  const spec = walletDefaults('trifold')
  rendered = renderForTest(<WalletDraft doc={buildWalletPattern(spec)} spec={spec} />)
  const root = rendered.container
  changeValue(root.querySelector('label select'), 'card-slip')
  click(root.querySelector('[title="Fit selected piece"]'))
  const transform = () => root.querySelector('.wr-draft-sheet > g')?.getAttribute('transform')
  const original = transform()
  const larger = { ...spec, widthMm: 143, heightMm: 104 }
  rendered.rerender(<WalletDraft doc={buildWalletPattern(larger)} spec={larger} />)
  const updated = transform()
  expect(updated).not.toEqual(original)
  click(root.querySelector('[title="Fit selected piece"]'))
  expect(transform()).toEqual(updated)
})
