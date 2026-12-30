import { describe, expect, it } from 'vitest'
import { distance } from '../cad/cad-geometry'
import type { LineShape, Point, Shape, StitchHole, TextShape } from '../cad/cad-types'
import { normalizeInterfacePreferences, type InterfacePreferences } from './interface-preferences'
import { nearestOnShape } from './geometry/shape-intersections'
import { mirrorEdit } from './mirror-command'
import { POINTING_COMMANDS, type PointingCommand, type PointingContext, type PointingPick } from './pointing-commands'

const base = { layerId: 'layer', lineTypeId: 'cut' }
const line = (id: string, start: [number, number], end: [number, number]): LineShape => ({ id, type: 'line', ...base, start: { x: start[0], y: start[1] }, end: { x: end[0], y: end[1] } })
const circle = (id: string, x: number, y: number, radius: number): Shape => ({ id, type: 'ellipse', ...base, center: { x, y }, radiusX: radius, radiusY: radius, rotationDeg: 0, startAngleDeg: 0, sweepDeg: 360 })

function aim(command: PointingCommand, shapes: Shape[], point: Point | null, more: Partial<PointingContext> = {}, preferences: Partial<InterfacePreferences> = {}) {
  return POINTING_COMMANDS[command]({
    shapes, editable: shapes, foldLines: [], stitchHoles: [], workspace: null, selectedShapeIds: [], picks: [], point, snapped: point, reachMm: 8, ...base, holeDefaults: { holeType: 'round' },
    preferences: normalizeInterfacePreferences(preferences), ...more,
  })
}

const half: Shape[] = [
  line('top', [20, 0], [50, 0]),
  { id: 'side', type: 'arc', ...base, start: { x: 50, y: 0 }, mid: { x: 58, y: 20 }, end: { x: 50, y: 40 } },
  { id: 'low', type: 'cubic', ...base, start: { x: 50, y: 40 }, control1: { x: 40, y: 44 }, control2: { x: 30, y: 36 }, end: { x: 20, y: 40 } },
]
const axis = line('axis', [20, -10], [20, 60])

describe('mirror by pointing', () => {
  it('takes joined lines first, then makes the other half with ends that meet', () => {
    const shapes = [...half, axis]
    const first = aim('mirror', shapes, { x: 35, y: 1 })
    expect(first.select?.slice().sort()).toEqual(['low', 'side', 'top'])
    const aimed = aim('mirror', shapes, { x: 21, y: 20 }, { selectedShapeIds: ['top', 'side', 'low'] })
    const after = aimed.change!.shapes!(shapes)
    expect(after).toHaveLength(7)
    expect(aimed.preview).toEqual(after.slice(4))
    const whole = after.filter((shape) => shape.id !== 'axis') as LineShape[]
    for (const end of whole.flatMap((shape) => [shape.start, shape.end])) {
      expect(whole.flatMap((shape) => [shape.start, shape.end]).filter((other) => distance(other, end) < 0.001)).toHaveLength(2)
    }
  })

  it('uses a line inside the selection as the axis without copying it', () => {
    const aimed = aim('mirror', [...half, axis], { x: 20, y: 55 }, { selectedShapeIds: ['top', 'axis'] })
    // Resting on the very end would pick the point, so this stays clear of it.
    expect(aimed.preview).toHaveLength(1)
  })

  it('takes two points where there is no line, and a fold line too', () => {
    const start = aim('mirror', half, { x: 21, y: 1 }, { selectedShapeIds: ['top'] })
    expect(start.pick?.point).toEqual({ x: 20, y: 0 })
    const picks: PointingPick[] = [start.pick!]
    const second = aim('mirror', half, { x: 21, y: 41 }, { selectedShapeIds: ['top'], picks })
    expect(second.preview).toMatchObject([{ start: { x: 20, y: 0 }, end: { x: -10, y: 0 } }])
    const fold = aim('mirror', half, { x: -30, y: 20 }, { selectedShapeIds: ['top'], foldLines: [{ id: 'f', name: 'f', start: { x: -30, y: 0 }, end: { x: -30, y: 60 }, angleDeg: 90, maxAngleDeg: 180 }] })
    expect(fold.preview).toMatchObject([{ start: { x: -80, y: 0 }, end: { x: -110, y: 0 } }])
  })

  it('turns the original over in place, with its holes', () => {
    const hole: StitchHole = { id: 'h', shapeId: 'top', point: { x: 30, y: 0 }, angleDeg: 0, tiltDeg: 45, holeType: 'slit', sequence: 0 }
    const aimed = aim('mirror', [...half, axis], { x: 20, y: 30 }, { selectedShapeIds: ['top'], stitchHoles: [hole] }, { mirrorKeep: false })
    const after = aimed.change!.shapes!([...half, axis])
    expect(after).toHaveLength(4)
    expect(after[0]).toMatchObject({ id: 'top', end: { x: -10, y: 0 } })
    expect(aimed.change!.stitchHoles!([hole])).toMatchObject([{ id: 'h', point: { x: 10, y: 0 }, tiltDeg: -45 }])
  })

  it('keeps text readable on either side', () => {
    const text: TextShape = { id: 't', type: 'text', ...base, start: { x: 30, y: 10 }, end: { x: 50, y: 10 }, text: 'Front', fontFamily: 'x', fontSizeMm: 10, transform: 'none', radiusMm: 0, sweepDeg: 0 }
    const upright = mirrorEdit([text], [], axis, true).created[0] as TextShape
    expect([upright.start, upright.end]).toEqual([{ x: -10, y: 10 }, { x: 10, y: 10 }])
    const below = mirrorEdit([text], [], { start: { x: 0, y: 20 }, end: { x: 90, y: 20 } }, true).created[0] as TextShape
    // Capitals stood 3 to 10 above the axis, so they end 3 to 10 below it, still left to right.
    expect(below.start).toEqual({ x: 30, y: 37 })
    expect(below.end.x).toBeGreaterThan(below.start.x)
  })
})

describe('tangents by pointing', () => {
  const two = [circle('a', 0, 0, 10), circle('b', 60, 10, 15)]
  const pick = (shapeId: string): PointingPick => ({ shapeId, point: { x: 0, y: 0 } })

  it('shows four straight lines between two circles and keeps the nearest', () => {
    expect(aim('tangent', two, { x: 0, y: 11 }).pick?.shapeId).toBe('a')
    const aimed = aim('tangent', two, { x: 30, y: -12 }, { picks: [pick('a'), pick('b')] })
    expect(aimed.preview).toHaveLength(4)
    const added = aimed.change!.shapes!(two)[2] as LineShape
    expect(distance(added.start, { x: 0, y: 0 })).toBeCloseTo(10, 2)
    expect(distance(added.end, { x: 60, y: 10 })).toBeCloseTo(15, 2)
    expect(nearestOnShape(added, { x: 30, y: -12 }).distance).toBeLessThan(5)
    expect(aimed.keepPicks).toBe(true)
  })

  it('gives a circle touching three lines, and its arc alone', () => {
    const three = [line('x', [0, 0], [60, 0]), line('y', [0, 0], [0, 80]), line('z', [60, 0], [0, 80])]
    const picks = three.map((shape) => pick(shape.id))
    const aimed = aim('tangent', three, { x: 20, y: 40 }, { picks }, { tangentMode: 'three' })
    expect(aimed.change!.shapes!([])[0]).toMatchObject({ type: 'ellipse', radiusX: 20 })
    const arc = aim('tangent', three, { x: 6, y: 6 }, { picks }, { tangentMode: 'three', tangentArcOnly: true }).change!.shapes!([])[0]
    expect(arc.type).toBe('arc')
    for (const edge of three) expect(nearestOnShape(arc, nearestOnShape(edge, { x: 20, y: 20 }).point).distance).toBeLessThan(0.002)
  })

  it('says why nothing fits', () => {
    expect(aim('tangent', two, { x: 30, y: 0 }, { picks: [pick('a'), pick('b')] }, { tangentMode: 'radius', tangentRadiusMm: 5 }).message).toContain('larger radius')
    expect(aim('tangent', [line('x', [0, 0], [60, 0])], { x: 30, y: 0 }).message).toContain('one end')
  })
})
