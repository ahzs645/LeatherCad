import { describe, expect, it } from 'vitest'
import { parseLeatherImageFill } from '../editor-leather-image-parsers'
import type { LineType, Shape } from '../cad/cad-types'
import {
  coverBox,
  createColorLeather,
  reorderLeather,
  scaleLeather,
  toggleLeatherArea,
  computeLeatherImageMmSize,
  createLeatherImageFillFromImage,
  resolveSelectedClosedOutlineShapeIds,
} from './leather-image-fill-ops'

const cutLineType: LineType = {
  id: 'cut',
  name: 'Cut',
  role: 'cut',
  style: 'solid',
  color: '#000000',
  visible: true,
}

describe('leather image fill ops', () => {
  it('sizes imported images from DPI', () => {
    expect(computeLeatherImageMmSize(300, 150, 300)).toEqual({ widthMm: 25.4, heightMm: 12.7 })
  })

  it('creates a fill with a full-image crop', () => {
    const fill = createLeatherImageFillFromImage({
      name: 'grain.png',
      imageDataUrl: 'data:image/png;base64,AA==',
      bitmapWidth: 320,
      bitmapHeight: 200,
    })

    expect(fill.crop).toEqual({ x: 0, y: 0, width: 320, height: 200 })
    expect(fill.assignedShapeIds).toEqual([])
  })

  it('expands a selected edge to its whole closed outline', () => {
    const shapes: Shape[] = [
      { id: 'a', type: 'line', layerId: 'layer', lineTypeId: 'cut', start: { x: 0, y: 0 }, end: { x: 10, y: 0 } },
      { id: 'b', type: 'line', layerId: 'layer', lineTypeId: 'cut', start: { x: 10, y: 0 }, end: { x: 10, y: 10 } },
      { id: 'c', type: 'line', layerId: 'layer', lineTypeId: 'cut', start: { x: 10, y: 10 }, end: { x: 0, y: 10 } },
      { id: 'd', type: 'line', layerId: 'layer', lineTypeId: 'cut', start: { x: 0, y: 10 }, end: { x: 0, y: 0 } },
    ]

    const selectedIds = resolveSelectedClosedOutlineShapeIds(shapes, [cutLineType], new Set(['a']))

    expect(Array.from(selectedIds).sort()).toEqual(['a', 'b', 'c', 'd'])
  })

  const picture = (id: string) => ({ ...createLeatherImageFillFromImage({ name: id, imageDataUrl: 'data:image/png;base64,AA==', bitmapWidth: 200, bitmapHeight: 100 }), id })
  const box = { minX: 10, minY: 20, width: 100, height: 100 }

  it('covers a piece without stretching the picture, whichever way it is turned', () => {
    expect(coverBox({ crop: { x: 0, y: 0, width: 200, height: 100 }, rotationDeg: 0 }, box)).toEqual({ x: -40, y: 20, widthMm: 200, heightMm: 100 })
    const wide = { ...box, width: 200, height: 100 }
    const turned = coverBox({ crop: { x: 0, y: 0, width: 200, height: 100 }, rotationDeg: 90 }, wide)
    expect(turned.widthMm).toBeCloseTo(400)
    expect(turned.heightMm).toBeCloseTo(200)
  })

  it('covers an area on the first click and bares it on the second', () => {
    const once = toggleLeatherArea([picture('p')], 'p', ['a', 'b'], box)
    expect(once[0]).toMatchObject({ assignedShapeIds: ['a', 'b'], widthMm: 200, x: -40 })
    const further = toggleLeatherArea(once, 'p', ['c'], { ...box, minX: 500 })
    expect(further[0]).toMatchObject({ assignedShapeIds: ['a', 'b', 'c'], x: -40 })
    expect(toggleLeatherArea(further, 'p', ['a', 'b'], box)[0].assignedShapeIds).toEqual(['c'])
  })

  it('leaves one leather on an area', () => {
    const covered = toggleLeatherArea([picture('p'), picture('q')], 'p', ['a'], box)
    const swapped = toggleLeatherArea(covered, 'q', ['a'], box)
    expect(swapped.map((fill) => fill.assignedShapeIds)).toEqual([[], ['a']])
  })

  it('scales about the middle and changes what lies on top', () => {
    expect(scaleLeather({ ...picture('p'), x: 0, y: 0, widthMm: 100, heightMm: 50 }, 2)).toEqual({ widthMm: 200, heightMm: 100, x: -50, y: -25 })
    const fills = [picture('p'), picture('q')]
    expect(reorderLeather(fills, 'p', 'front').map((fill) => fill.id)).toEqual(['q', 'p'])
    expect(reorderLeather(fills, 'q', 'back').map((fill) => fill.id)).toEqual(['q', 'p'])
  })

  it('makes a plain colour that survives saving', () => {
    const fill = createColorLeather('Tan', '#9c6b3f')
    expect(parseLeatherImageFill(JSON.parse(JSON.stringify({ ...fill, flipX: true })))).toMatchObject({ color: '#9c6b3f', flipX: true })
  })
})
