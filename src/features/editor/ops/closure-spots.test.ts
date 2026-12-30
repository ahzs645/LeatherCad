import { describe, expect, it } from 'vitest'
import { createDefaultLineTypes } from '../cad/line-types'
import type { HardwareMarker, PatternPiece, Point, Shape } from '../cad/cad-types'
import { editorDocumentReducer } from '../state/providers/EditorDocumentStateProvider'
import type { EditorDocumentState } from '../state/editor-domain-types'
import { layerOver, spotsOf } from './closure-spots'
import { createDefaultPatternPiece } from './pattern-piece-ops'

const lineTypes = createDefaultLineTypes()
const cut = lineTypes.find(({ role }) => role === 'cut')!.id
const box = (id: string, x: number, y: number, w: number, h: number): Shape[] => {
  const corners: Point[] = [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }]
  return corners.map((start, index) => ({ id: `${id}${index}`, type: 'line', layerId: 'l', lineTypeId: cut, start, end: corners[(index + 1) % 4] }))
}
const flap = box('flap', 0, 0, 120, 60)
const pocket = box('in', 40, 20, 30, 12)
const drawing = { shapes: [...flap, ...pocket], lineTypes, patternPieces: [createDefaultPatternPiece('flap0', 'l', 'Flap')] }
const disc = (mm: number) => ({ lengthMm: mm, widthMm: mm, thicknessMm: 2 })
const bar = (long: number, wide: number) => ({ lengthMm: long, widthMm: wide, thicknessMm: 2, outline: 'bar' as const })

describe('where a magnet can go', () => {
  it('is the area a selection closes, or beside the one edge that is selected', () => {
    expect(spotsOf(drawing, pocket.map(({ id }) => id))).toMatchObject([{ kind: 'area', piece: null }])
    expect(spotsOf(drawing, flap.map(({ id }) => id))).toMatchObject([{ kind: 'area', piece: { name: 'Flap' }, holes: [{}] }])
    expect(spotsOf(drawing, ['flap0'])).toMatchObject([{ kind: 'line' }, { kind: 'area' }])
    expect(spotsOf(drawing, [])).toEqual([])
  })

  it('takes what fits in the middle of the area, turned the way the area runs', () => {
    const [spot] = spotsOf(drawing, pocket.map(({ id }) => id))
    const lay = layerOver(spot, 0.5)
    expect(lay(disc(10), 1)).toEqual([{ point: { x: 55, y: 26 }, rotationDeg: 0 }])
    expect(lay(disc(12), 1)).toBeNull()
    expect(lay(bar(25, 8), 1)).toHaveLength(1)
    expect(lay(bar(30, 8), 1)).toBeNull()
    expect(lay(disc(10), 2)!.map(({ point }) => point.x)).toEqual([47.5, 62.5])
    expect(lay(disc(10), 4)).toBeNull()
    const upright = layerOver(spotsOf({ ...drawing, shapes: box('up', 0, 0, 10, 40) }, ['up0', 'up1', 'up2', 'up3'])[0], 0.5)
    expect(Math.abs(upright(bar(25, 8), 1)![0].rotationDeg!)).toBe(90)
  })

  it('goes aside for an opening, a slanted shape and stitches', () => {
    // The opening lies in the middle of the flap.
    const lay = layerOver(spotsOf(drawing, flap.map(({ id }) => id))[0], 5)
    const [{ point }] = lay(disc(12), 1)!
    expect(point.x > 70 + 5 || point.x < 40 - 5 || point.y > 32 + 5 || point.y < 20 - 5).toBe(true)
  })

  it('goes in a round window picked by one of its arcs', () => {
    const round = [0, 90, 180, 270].map((from, index): Shape => {
      const at = (deg: number) => ({ x: 55 + 8 * Math.cos((deg * Math.PI) / 180), y: 26 + 8 * Math.sin((deg * Math.PI) / 180) })
      return { id: `window${index}`, type: 'arc', layerId: 'l', lineTypeId: drawing.lineTypes[0].id, start: at(from), mid: at(from + 45), end: at(from + 90) }
    })
    const piece = { id: 'p', boundaryShapeId: 'flap0', internalShapeIds: round.map(({ id }) => id) } as PatternPiece
    const [spot, ...rest] = spotsOf({ ...drawing, shapes: [...flap, ...round], patternPieces: [piece] }, ['window1'])
    expect(rest).toEqual([])
    expect(layerOver(spot, 0.5)(disc(12), 1)).toMatchObject([{ point: { x: 55, y: 26 } }])
    expect(layerOver(spot, 0.5)(disc(16), 1)).toBeNull()
  })

  it('stands in from an edge at even distances, on the leather', () => {
    const lay = layerOver(spotsOf(drawing, ['flap0'])[0], 5)
    expect(lay(disc(10), 3)!.map(({ point }) => [point.x, point.y])).toEqual([[20, 10], [60, 10], [100, 10]])
    expect(lay(disc(50), 3)).toBeNull()
  })

  it('stays in its area when that is moved, turned or made larger, and is let go when a line is gone', () => {
    const marker = { id: 'm', layerId: 'l', kind: 'magnet', label: 'M', point: { x: 55, y: 26 }, rotationDeg: 0, holeDiameterMm: 0, spacingMm: 0, visible: true, inArea: pocket.map(({ id }) => id) } as HardwareMarker
    const state = { ...drawing, patternPieces: [], hardwareMarkers: [marker], faceJoins: [], foldLines: [], dimensionLines: [], sketchGroups: [], stitchHoles: [], seamConnections: [], sketchGroupId: null } as unknown as EditorDocumentState
    const after = (change: (shape: Shape) => Shape | null) => editorDocumentReducer(state, { type: 'shapes', value: (previous) => previous.flatMap((shape) => change(shape) ?? []) }).hardwareMarkers[0]
    const each = (move: (point: Point) => Point) => (shape: Shape) => (shape.type === 'line' && shape.id.startsWith('in') ? { ...shape, start: move(shape.start), end: move(shape.end) } : shape)
    expect(after(each(({ x, y }) => ({ x: x + 7, y: y - 3 }))).point).toEqual({ x: 62, y: 23 })
    expect(after(each(({ x, y }) => ({ x: -y, y: x })))).toMatchObject({ rotationDeg: 90 })
    expect(after(each(({ x, y }) => ({ x: x > 50 ? x + 10 : x, y })))).toMatchObject({ point: { x: 60, y: 26 }, inArea: { length: 4 } })
    expect(after((shape) => (shape.id === 'flap0' && shape.type === 'line' ? { ...shape, end: { x: 90, y: 0 } } : shape))).toBe(marker)
    const freed = after((shape) => (shape.id === 'in2' ? null : shape))
    expect(freed.inArea).toBeUndefined()
    expect(freed.point).toEqual(marker.point)
  })
})
