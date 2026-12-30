import { describe, expect, it } from 'vitest'
import { DEFAULT_ACTIVE_LINE_TYPE_ID, createDefaultLineTypes } from '../cad/line-types'
import type { LineShape, Shape } from '../cad/cad-types'
import { offsetEdit } from './edit-commands'
import { pointableAreas, smallestAt } from './enclosed-areas'
import { keepLeatherOnShapes, leatherCovers, leatherOnRenamedShapes, toggleLeather, topCoverAt } from './leather-cover'
import { createColorLeather, createLeatherImageFillFromImage } from './leather-image-fill-ops'
import { polygonArea } from './polygon-ops'

const lineTypes = createDefaultLineTypes()
const lineTypesById = Object.fromEntries(lineTypes.map((entry) => [entry.id, entry]))
const line = (id: string, x1: number, y1: number, x2: number, y2: number): LineShape => ({
  id, type: 'line', layerId: 'layer', lineTypeId: DEFAULT_ACTIVE_LINE_TYPE_ID, start: { x: x1, y: y1 }, end: { x: x2, y: y2 },
})
/** Four lines that overrun their corners: 30 × 20 inside. */
const crossing: Shape[] = [line('l', 10, 0, 10, 50), line('r', 40, 0, 40, 50), line('t', 0, 10, 50, 10), line('b', 0, 30, 50, 30)]
/** A joined 100 × 60 panel and a line across it at x = 30. */
const panel: Shape[] = [line('a', 0, 0, 100, 0), line('b2', 100, 0, 100, 60), line('c', 100, 60, 0, 60), line('d', 0, 60, 0, 0)]
const divided: Shape[] = [...panel, line('across', 30, -5, 30, 65)]
const middle = { x: 25, y: 20 }

const at = (shapes: Shape[], mode: 'outline' | 'between', x: number, y: number) => smallestAt(pointableAreas(shapes, lineTypes, mode), { x, y })

describe('pointable areas', () => {
  it('finds the innermost outline around the pointer', () => {
    const inner = [line('i0', 20, 20, 40, 20), line('i1', 40, 20, 40, 40), line('i2', 40, 40, 20, 40), line('i3', 20, 40, 20, 20)]
    expect(at([...panel, ...inner], 'outline', 30, 30)?.shapeIds).toContain('i0')
    expect(at([...panel, ...inner], 'outline', 70, 30)?.shapeIds).toContain('a')
    expect(at([...panel, ...inner], 'outline', 170, 30)).toBeNull()
  })

  it('finds an area between crossing lines in either mode', () => {
    for (const mode of ['outline', 'between'] as const) expect(at(crossing, mode, 25, 20)?.area).toBeCloseTo(600)
    expect(at(crossing, 'outline', 5, 5)).toBeNull()
  })

  it('keeps a joined outline whole until the parts are asked for', () => {
    expect(at(divided, 'outline', 10, 10)?.area).toBeCloseTo(6000)
    expect(at(divided, 'between', 10, 10)?.area).toBeCloseTo(1800)
    expect(at(divided, 'between', 60, 10)?.area).toBeCloseTo(4200)
  })

  it('finds an area made of crossing lines inside a panel', () => {
    const inside = crossing.map((shape) => (shape.type === 'line' ? { ...shape, start: { x: shape.start.x + 20, y: shape.start.y + 5 }, end: { x: shape.end.x + 20, y: shape.end.y + 5 } } : shape))
    expect(at([...panel, ...inside], 'outline', 45, 25)?.area).toBeCloseTo(600)
  })

  it('leaves out fold and stitch lines', () => {
    const fold = lineTypes.find((entry) => entry.role === 'fold')
    expect(fold).toBeDefined()
    const folded = [...panel, { ...line('f', 30, 0, 30, 60), lineTypeId: fold?.id ?? '' }]
    expect(at(folded, 'between', 10, 10)?.area).toBeCloseTo(6000)
  })
})

describe('offsetting an area between lines', () => {
  const offset = (shapes: Shape[], areaMode: 'outline' | 'between', point: { x: number; y: number }, distanceMm = 3) =>
    offsetEdit({ shapes, selectedShapeIds: [], lineTypesById, lineTypeId: '', distanceMm, point, areaMode })
  const sizeOf = (shapes: Shape[]) => {
    const points = shapes.flatMap((shape) => (shape.type === 'line' ? [shape.start, shape.end] : []))
    const xs = points.map((point) => point.x)
    const ys = points.map((point) => point.y)
    return [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)].map((value) => Math.round(value * 1000) / 1000)
  }

  it('adds four joined lines inside it', () => {
    const result = offset(crossing, 'outline', middle)
    expect(result.ok).toBe(true)
    expect(result.created).toHaveLength(4)
    expect(sizeOf(result.created)).toEqual([24, 14])
  })

  it('offsets one side of a divided panel', () => {
    expect(sizeOf(offset(divided, 'between', { x: 10, y: 10 }).created)).toEqual([24, 54])
    expect(sizeOf(offset(divided, 'outline', { x: 10, y: 10 }).created)).toEqual([94, 54])
  })

  it('says when it does not fit', () => {
    expect(offset(crossing, 'outline', middle, 12)).toMatchObject({ ok: false, message: '12 mm does not fit inside this area' })
  })
})

describe('leather between lines', () => {
  const tan = createColorLeather('Tan', '#9c6b3f')
  const black = createColorLeather('Black', '#111111')
  const area = (shapes: Shape[], x: number, y: number, mode: 'outline' | 'between' = 'between') => {
    const found = at(shapes, mode, x, y)
    if (!found) throw new Error('no area')
    return found
  }
  const shown = (fills: Parameters<typeof leatherCovers>[0], shapes: Shape[], x: number, y: number) => topCoverAt(leatherCovers(fills, shapes, lineTypes), { x, y })?.fill.name ?? null

  it('covers and bares an area between crossing lines', () => {
    const on = toggleLeather([tan], tan.id, area(crossing, 25, 20), crossing, lineTypes)
    expect(shown(on, crossing, 25, 20)).toBe('Tan')
    expect(leatherCovers(on, crossing, lineTypes).map((cover) => Math.round(Math.abs(polygonArea(cover.area.polygon))))).toEqual([600])
    expect(toggleLeather(on, tan.id, area(crossing, 25, 20), crossing, lineTypes)).toEqual([tan])
  })

  it('makes a two-tone panel', () => {
    let fills = toggleLeather([tan, black], tan.id, area(divided, 10, 10, 'outline'), divided, lineTypes)
    fills = toggleLeather(fills, black.id, area(divided, 10, 10), divided, lineTypes)
    expect([shown(fills, divided, 10, 10), shown(fills, divided, 60, 10)]).toEqual(['Black', 'Tan'])
    // Putting the first leather back needs no second layer of it.
    fills = toggleLeather(fills, tan.id, area(divided, 10, 10), divided, lineTypes)
    expect(shown(fills, divided, 10, 10)).toBe('Tan')
    expect(fills.every((fill) => !fill.areas)).toBe(true)
  })

  it('bares one part of a covered panel', () => {
    const whole = toggleLeather([tan], tan.id, area(divided, 10, 10, 'outline'), divided, lineTypes)
    const bared = toggleLeather(whole, tan.id, area(divided, 10, 10), divided, lineTypes)
    expect([shown(bared, divided, 10, 10), shown(bared, divided, 60, 10)]).toEqual([null, 'Tan'])
  })

  it('drops the parts when the whole outline is covered', () => {
    const part = toggleLeather([tan, black], black.id, area(divided, 10, 10), divided, lineTypes)
    const whole = toggleLeather(part, tan.id, area(divided, 60, 10, 'outline'), divided, lineTypes)
    expect(shown(whole, divided, 10, 10)).toBe('Tan')
    expect(whole[1].areas).toBeUndefined()
  })

  it('follows the lines when they move, and the spot when one is replaced', () => {
    const on = toggleLeather([tan], tan.id, area(crossing, 25, 20), crossing, lineTypes)
    const moved = crossing.map((shape) => (shape.type === 'line' ? { ...shape, start: { x: shape.start.x + 200, y: shape.start.y }, end: { x: shape.end.x + 200, y: shape.end.y } } : shape))
    expect(shown(on, moved, 225, 20)).toBe('Tan')
    const replaced = [...crossing.slice(1), line('new', 10, 5, 10, 45)]
    const kept = on.map((fill) => keepLeatherOnShapes(fill, (id) => replaced.some((shape) => shape.id === id)))
    expect(shown(kept, replaced, 25, 20)).toBe('Tan')
    expect(keepLeatherOnShapes(on[0], () => false).areas).toBeUndefined()
  })

  it('stays on shapes that get new ids', () => {
    const fill = { ...tan, assignedShapeIds: ['a', 'gone'], areas: [{ shapeIds: ['a', 'b'], at: { x: 1, y: 1 } }, { shapeIds: ['gone'], at: { x: 2, y: 2 } }] }
    const moved = leatherOnRenamedShapes(fill, new Map([['a', 'a2'], ['b', 'b2']]))
    expect(moved.assignedShapeIds).toEqual(['a2'])
    expect(moved.areas).toEqual([{ shapeIds: ['a2', 'b2'], at: { x: 1, y: 1 } }])
  })

  it('places a picture over the first area it covers', () => {
    const picture = createLeatherImageFillFromImage({ name: 'Hide', imageDataUrl: 'data:image/png;base64,', bitmapWidth: 100, bitmapHeight: 100 })
    const [fill] = toggleLeather([picture], picture.id, area(crossing, 25, 20), crossing, lineTypes)
    expect(fill).toMatchObject({ widthMm: 30, heightMm: 30, x: 10, y: 5 })
  })
})
