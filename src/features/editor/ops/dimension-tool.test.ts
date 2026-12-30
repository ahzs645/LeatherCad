import { beforeEach, describe, expect, it } from 'vitest'
import type { Point, Shape } from '../cad/cad-types'
import { aimDimension, getDimensionTool, pendingDimension, setDimensionTool } from './dimension-tool'

const style = { layerId: 'l', lineTypeId: 'c' }
const circle: Shape = { id: 'c', type: 'ellipse', ...style, center: { x: 0, y: 0 }, radiusX: 25, radiusY: 25, rotationDeg: 0, startAngleDeg: 0, sweepDeg: 360 }
const arc: Shape = { id: 'a', type: 'arc', ...style, start: { x: 90, y: 0 }, mid: { x: 100, y: 10 }, end: { x: 110, y: 0 } }
const line: Shape = { id: 't', type: 'line', ...style, start: { x: 0, y: 100 }, end: { x: 80, y: 100 } }
const defaults = { fontSizeMm: 3, precision: 2, arrowOnly: false, singleLine: false, textInside: true, textReverse: false }
const aim = (pointer: Point, snap = { point: pointer, reason: null as string | null }, draftPoints: Point[] = []) =>
  aimDimension({ pointer, snap, draftPoints, shapes: [circle, arc, line], scale: 2, square: false, free: false })
const place = (draftPoints: Point[], pointer: Point) => {
  const pending = pendingDimension({ draftPoints, pointer, tool: getDimensionTool(), targets: [circle, arc, line], defaults, layerId: 'l', lineTypeId: 'm' })
  if (!pending.ok) throw new Error(pending.message)
  return pending
}

describe('dimension tool', () => {
  beforeEach(() => setDimensionTool({ direction: 'points', gapMm: null, square: false, hover: null, round: null }))

  it('takes a circle within 12 px for its diameter and an arc for its radius', () => {
    aim({ x: 30.5, y: 0 })
    expect(getDimensionTool().hover).toMatchObject({ shapeId: 'c', kind: 'diameter' })
    aim({ x: 31.5, y: 0 })
    expect(getDimensionTool().hover).toBeNull()
    // The quarter point or middle it snaps to does not turn it into a plain point.
    aim({ x: 100, y: 11 }, { point: { x: 100, y: 10 }, reason: 'midpoint' })
    expect(getDimensionTool().hover).toMatchObject({ shapeId: 'a', kind: 'radius' })
    aim({ x: 90, y: 1 }, { point: { x: 90, y: 0 }, reason: 'endpoint' })
    expect(getDimensionTool().hover).toBeNull()
  })

  it('measures from the rim when a direction is chosen', () => {
    setDimensionTool({ direction: 'horizontal' })
    expect(aim({ x: 25, y: 0 }).point.x).toBeCloseTo(25)
    expect(getDimensionTool().hover).toBeNull()
  })

  it('lands on a line and on the centre of an arc', () => {
    expect(aim({ x: 33, y: 103 }).point).toEqual({ x: 33, y: 100 })
    const center = aim({ x: 101, y: 1 })
    expect(center.reason).toBe('center')
    expect(center.point.x).toBeCloseTo(100)
  })

  it('places the line on the side pointed at, 2 mm away at least', () => {
    const ends = [{ x: 0, y: 100 }, { x: 80, y: 100 }]
    expect(place(ends, { x: 40, y: 100.4 }).dimension).toMatchObject({ kind: 'aligned', offsetMm: 2, startAnchor: { shapeId: 't', t: 0 }, endAnchor: { shapeId: 't', t: 1 } })
    expect(place(ends, { x: 40, y: 92.8 }).dimension.offsetMm).toBe(-7)
    setDimensionTool({ gapMm: 0.5 })
    expect(place(ends, { x: 40, y: 92.8 }).dimension.offsetMm).toBe(-0.5)
  })

  it('goes level or upright with Shift, whichever way it is pulled', () => {
    setDimensionTool({ square: true })
    const slope = [{ x: 0, y: 0 }, { x: 40, y: 30 }]
    expect(place(slope, { x: 20, y: 40 }).dimension).toMatchObject({ kind: 'horizontal', offsetMm: 40 })
    expect(place(slope, { x: 55, y: 10 }).dimension).toMatchObject({ kind: 'vertical', offsetMm: 55 })
  })

  it('says so when the chosen direction measures nothing', () => {
    setDimensionTool({ direction: 'vertical' })
    const pending = place([{ x: 0, y: 100 }, { x: 80, y: 100 }], { x: 40, y: 110 })
    expect(pending.dimension.kind).toBe('horizontal')
    expect(pending.note).toContain('level')
  })

  it('puts the number of a circle inside, or out where the pointer is', () => {
    aim({ x: 25, y: 0 })
    setDimensionTool({ round: getDimensionTool().hover })
    const draft = [{ x: 0, y: 0 }, { x: 25, y: 0 }]
    expect(place(draft, { x: 5, y: 0 }).dimension).toMatchObject({ kind: 'diameter', offsetMm: 0, end: { x: 25, y: 0 }, start: { x: -25, y: 0 } })
    expect(place(draft, { x: 35, y: 0 }).dimension.offsetMm).toBe(10)
  })
})
