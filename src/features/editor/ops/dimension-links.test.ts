import { describe, expect, it } from 'vitest'
import type { DimensionLine, LineShape, Point, Shape } from '../cad/cad-types'
import { trimEdit } from './trim-edit'
import { anchorsAt, copyDimensions, dimensionTargets, followDimensions, linkEnds } from './dimension-links'
import { copySelectionToClipboard, mapShapePoints, parseClipboardPayload, pasteClipboardPayload, serializeClipboardPayload } from './shape-selection-ops'
import { parseImportedJsonDocument } from '../editor-json-import'
import type { EditorDocumentState } from '../state/editor-domain-types'
import { editorDocumentReducer } from '../state/providers/EditorDocumentStateProvider'

const style = { layerId: 'l', lineTypeId: 'c' }
const line = (id: string, x1: number, y1: number, x2: number, y2: number): LineShape => ({ id, type: 'line', ...style, start: { x: x1, y: y1 }, end: { x: x2, y: y2 } })
const circle = (id: string, x: number, y: number, r: number): Shape => ({ id, type: 'ellipse', ...style, center: { x, y }, radiusX: r, radiusY: r, rotationDeg: 0, startAngleDeg: 0, sweepDeg: 360 })
const between = (start: Point, end: Point, shapes: Shape[], extra: Partial<DimensionLine> = {}): DimensionLine => ({ id: 'd', kind: 'aligned', ...linkEnds(start, end, shapes), start, end, offsetMm: 2, ...style, ...extra })
const follow = (dim: DimensionLine, before: Shape[], after: Shape[]) => followDimensions([dim], before, after)[0]

describe('dimensions that follow the drawing', () => {
  it('follows a moved line and leaves everything alone when nothing moved', () => {
    const a = line('a', 0, 0, 100, 0)
    const dims = [between(a.start, a.end, [a])]
    expect(followDimensions(dims, [a], [{ ...a }])).toBe(dims)
    const next = follow(dims[0], [a], [line('a', 5, 5, 85, 5)])
    expect([next.start, next.end]).toEqual([{ x: 5, y: 5 }, { x: 85, y: 5 }])
  })

  it('knows ends, middles, centres and crossings', () => {
    const shapes = [line('a', 0, 0, 100, 0), line('b', 30, -10, 30, 10), circle('c', 200, 0, 25)]
    expect(anchorsAt({ x: 100, y: 0 }, shapes)[0]).toEqual({ shapeId: 'a', at: 'along', t: 1 })
    expect(anchorsAt({ x: 50, y: 0 }, shapes)[0]).toEqual({ shapeId: 'a', at: 'along', t: 0.5 })
    expect(anchorsAt({ x: 200, y: 0 }, shapes)[0]).toEqual({ shapeId: 'c', at: 'center' })
    const cross = between({ x: 30, y: 0 }, { x: 200, y: 0 }, [shapes[0], line('b', 30, -10, 30, 12), shapes[2]])
    expect(cross.startAnchor).toMatchObject({ at: 'crossing' })
    const moved = follow(cross, [shapes[0], line('b', 30, -10, 30, 12), shapes[2]], [shapes[0], line('b', 40, -10, 40, 12), shapes[2]])
    expect(moved.start.x).toBeCloseTo(40, 6)
  })

  it('takes one line for both ends where lines meet', () => {
    const box = [line('t', 0, 0, 80, 0), line('r', 80, 0, 80, 40), line('b', 80, 40, 0, 40), line('l', 0, 40, 0, 0)]
    const dim = between({ x: 80, y: 0 }, { x: 80, y: 40 }, box)
    expect([dim.startAnchor?.shapeId, dim.endAnchor?.shapeId]).toEqual(['r', 'r'])
  })

  it('keeps the last points when the line is deleted, and links again when it is back', () => {
    const a = line('a', 0, 0, 100, 0)
    const dim = between(a.start, a.end, [a])
    const gone = follow(dim, [a], [])
    expect(gone).toMatchObject({ loose: true, start: a.start, end: a.end })
    expect(follow(gone, [], [line('a', 0, 0, 60, 0)])).toMatchObject({ end: { x: 60, y: 0 }, startAnchor: dim.startAnchor })
    expect(follow(gone, [], [a]).loose).toBeUndefined()
  })

  it('does not jump to a neighbour of a deleted line', () => {
    const a = line('a', 0, 0, 100, 0)
    const b = line('b', 100, 0, 100, 50)
    expect(follow(between(a.start, a.end, [a, b]), [a, b], [b]).loose).toBe(true)
  })

  it('holds the far end when the middle is trimmed out', () => {
    const a = line('a', 0, 0, 100, 0)
    const cutters = [line('p', 40, -5, 40, 5), line('q', 60, -5, 60, 5)]
    const trim = trimEdit([a, ...cutters], [a], { x: 50, y: 0 }, 5)
    const after = [...trim.updated, ...cutters, ...trim.created]
    const dim = follow(between(a.start, a.end, [a]), [a, ...cutters], after)
    expect([dim.start, dim.end, dim.loose]).toEqual([a.start, a.end, undefined])
    expect(dim.endAnchor?.shapeId).not.toBe('a')
    const later = follow(dim, after, after.map((shape) => (shape.id === dim.endAnchor?.shapeId ? { ...(shape as LineShape), end: { x: 120, y: 0 } } : shape)))
    expect(later.end).toEqual({ x: 120, y: 0 })
  })

  it('leaves a point along a line where it is when the end is moved in or out', () => {
    const a = line('a', 0, 0, 100, 0)
    const dim = follow(between({ x: 30, y: 0 }, a.end, [a]), [a], [line('a', 0, 0, 60, 0)])
    expect([dim.start, dim.end]).toEqual([{ x: 30, y: 0 }, { x: 60, y: 0 }])
    expect(follow(dim, [line('a', 0, 0, 60, 0)], [line('a', 0, 9, 60, 9)]).start).toEqual({ x: 30, y: 9 })
  })

  it('stays put when a line is turned round', () => {
    const a = line('a', 0, 0, 100, 0)
    const b = line('b', 0, 20, 0, 50)
    const dim = follow(between(a.end, b.end, [a, b]), [a, b], [line('a', 100, 0, 0, 0), b])
    expect([dim.start, dim.startAnchor]).toEqual([a.end, { shapeId: 'a', at: 'along', t: 0 }])
  })

  it('keeps the number outside when the drawing is mirrored', () => {
    const box = [line('t', 0, 0, 80, 0), line('r', 80, 0, 80, 40)]
    const mirrored = box.map((shape) => mapShapePoints(shape, ({ x, y }) => ({ x: -x, y })))
    const turned = box.map((shape) => mapShapePoints(shape, ({ x, y }) => ({ x: -x, y: -y })))
    const dim = between({ x: 80, y: 0 }, { x: 80, y: 40 }, box, { offsetMm: -5 })
    expect(follow(dim, box, mirrored).offsetMm).toBe(5)
    expect(follow(dim, box, turned).offsetMm).toBe(-5)
    // Dragging one corner over is not a mirror.
    expect(follow(dim, box, [line('t', 0, 0, 80, 60), line('r', 80, 60, 80, 40)]).offsetMm).toBe(-5)
    // Straight down, the gap runs sideways: only a left-right mirror turns it.
    const flat = { ...dim, kind: 'vertical' as const }
    const upsideDown = box.map((shape) => mapShapePoints(shape, ({ x, y }) => ({ x, y: -y })))
    expect(follow(flat, box, mirrored).offsetMm).toBe(5)
    expect(follow(flat, box, upsideDown).offsetMm).toBe(-5)
  })

  it('follows a circle by its centre and size', () => {
    const c = circle('c', 0, 0, 25)
    const dim: DimensionLine = { id: 'd', kind: 'diameter', startAnchor: { shapeId: 'c', at: 'center' }, start: { x: -25, y: 0 }, end: { x: 25, y: 0 }, offsetMm: 0, ...style }
    expect(followDimensions([dim], [c], [{ ...c }])[0]).toBe(dim)
    const next = follow(dim, [c], [circle('c', 10, 10, 30)])
    expect([next.start, next.end]).toEqual([{ x: -20, y: 10 }, { x: 40, y: 10 }])
    const squashed = follow(dim, [c], [{ ...(c as Extract<Shape, { type: 'ellipse' }>), radiusX: 40 }])
    expect(squashed.kind).toBe('aligned')
    expect(Math.hypot(squashed.end.x - squashed.start.x, squashed.end.y - squashed.start.y)).toBeCloseTo(80, 3)
  })

  it('points a radius at the part of the arc that is there', () => {
    const arc = (sign: number): Shape => ({ id: 'c', type: 'arc', ...style, start: { x: -10, y: 0 }, mid: { x: 0, y: 10 * sign }, end: { x: 10, y: 0 } })
    const dim: DimensionLine = { id: 'd', kind: 'radius', startAnchor: { shapeId: 'c', at: 'center' }, start: { x: 0, y: 0 }, end: { x: 6, y: 8 }, offsetMm: 0, ...style }
    expect(follow(dim, [arc(1)], [{ ...arc(1) }])).toBe(dim)
    const next = follow(dim, [arc(1)], [arc(-1)])
    expect(next.end.y).toBeCloseTo(-10, 6)
  })

  it('copies a dimension onto the copied shapes only', () => {
    const a = line('a', 0, 0, 10, 0)
    const b = line('b', 0, 5, 10, 5)
    const own = between(a.start, a.end, [a, b])
    const both = { ...between(a.start, b.start, [a, b]), id: 'both' }
    const copies = copyDimensions([own, both], new Map([['a', 'a2']]), { place: ({ x, y }) => ({ x: -x, y: y + 50 }), layerId: 'other' })
    expect(copies).toHaveLength(1)
    expect(copies[0]).toMatchObject({ layerId: 'other', startAnchor: { shapeId: 'a2' }, endAnchor: { shapeId: 'a2' }, end: { x: -10, y: 50 }, offsetMm: -2 })
    expect(copies[0].id).not.toBe('d')
  })

  it('can hold on to fold lines and hardware', () => {
    const targets = dimensionTargets([], [{ id: 'f', name: '', start: { x: 0, y: 0 }, end: { x: 50, y: 0 }, angleDeg: 0, maxAngleDeg: 180 }], [{ id: 'h', point: { x: 50, y: 30 } } as never])
    expect(linkEnds({ x: 50, y: 0 }, { x: 50, y: 30 }, targets)).toEqual({ startAnchor: { shapeId: 'f', at: 'along', t: 1 }, endAnchor: { shapeId: 'h', at: 'center' } })
  })
})

describe('dimensions in a document', () => {
  const doc = (shapes: Shape[], dims: DimensionLine[]) => JSON.stringify({
    layers: [{ id: 'l', name: 'L', visible: true, locked: false }], activeLayerId: 'l',
    lineTypes: [{ id: 'c', name: 'Cut', role: 'cut', style: 'solid', color: '#000000', visible: true }], activeLineTypeId: 'c',
    objects: shapes, foldLines: [], dimensionLines: dims,
  })

  it('keeps the links when a file gives its shapes new ids', () => {
    const a = line('a', 0, 0, 100, 0)
    const { doc: opened } = parseImportedJsonDocument(doc([a], [between(a.start, a.end, [a])]))
    expect(opened.objects[0].id).not.toBe('a')
    expect(opened.dimensionLines?.[0]).toMatchObject({ kind: 'aligned', startAnchor: { shapeId: opened.objects[0].id, t: 0 }, endAnchor: { shapeId: opened.objects[0].id, t: 1 } })
  })

  it('opens a dimension of an older file as it was', () => {
    const old: DimensionLine = { id: 'o', start: { x: 0, y: 0 }, end: { x: 50, y: 0 }, offsetMm: 6, text: '50.0mm', ...style }
    const [opened] = parseImportedJsonDocument(doc([line('a', 0, 0, 50, 0)], [old])).doc.dimensionLines ?? []
    expect(JSON.parse(JSON.stringify(opened))).toEqual(old)
  })

  it('follows through the document reducer, whatever changes the shapes', () => {
    const a = line('a', 0, 0, 100, 0)
    let state = editorDocumentReducer({ shapes: [], foldLines: [], hardwareMarkers: [], dimensionLines: [], sketchGroups: [], faceJoins: [] } as unknown as EditorDocumentState, { type: 'shapes', value: [a] })
    state = editorDocumentReducer(state, { type: 'dimensionLines', value: [between(a.start, a.end, [a])] })
    state = editorDocumentReducer(state, { type: 'shapes', value: (shapes) => shapes.map((shape) => ({ ...shape, end: { x: 60, y: 0 } }) as Shape) })
    expect(state.dimensionLines[0].end).toEqual({ x: 60, y: 0 })
    const settled = editorDocumentReducer(state, { type: 'shapes', value: [...state.shapes] })
    expect(settled.dimensionLines).toBe(state.dimensionLines)
  })

  it('goes along when its shape is copied and pasted', () => {
    const a = line('a', 0, 0, 100, 0)
    const payload = copySelectionToClipboard([a], [], [], [], [], [], [], [], new Set(['a']), [between(a.start, a.end, [a])])
    const pasted = pasteClipboardPayload(parseClipboardPayload(serializeClipboardPayload(payload))!, { x: 10, y: 10 }, null)
    expect(pasted.dimensionLines).toHaveLength(1)
    expect(pasted.dimensionLines[0]).toMatchObject({ start: { x: 10, y: 10 }, startAnchor: { shapeId: pasted.shapes[0].id } })
  })
})
