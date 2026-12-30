import { describe, expect, it } from 'vitest'
import type { ArcShape, EllipseShape, LineShape, Point, Shape } from '../../cad/cad-types'
import { crossingsNear, nearestOnShape, shapeCrossings } from './shape-intersections'
import { trimEdit, trimStitchHoles } from '../trim-edit'

const p = (x: number, y: number): Point => ({ x, y })
const base = { layerId: 'l', lineTypeId: 'c' }
const line = (id: string, start: Point, end: Point): LineShape => ({ ...base, id, type: 'line', start, end })
const circle = (id: string, center: Point, radius: number): EllipseShape => ({ ...base, id, type: 'ellipse', center, radiusX: radius, radiusY: radius, rotationDeg: 0, startAngleDeg: 0, sweepDeg: 360 })
const arc: ArcShape = { ...base, id: 'arc', type: 'arc', start: p(-10, 0), mid: p(0, 10), end: p(10, 0) }

describe('shapeCrossings', () => {
  it('finds line, arc and circle crossings exactly', () => {
    expect(shapeCrossings(line('a', p(-5, 0), p(5, 0)), line('b', p(0, -5), p(0, 5)))[0].point).toEqual(p(0, 0))
    const [hit] = shapeCrossings(line('a', p(0, 0), p(20, 20)), arc)
    expect(Math.hypot(hit.point.x, hit.point.y)).toBeCloseTo(10, 6)
    expect(shapeCrossings(circle('a', p(0, 0), 10), circle('b', p(12, 0), 10))).toHaveLength(2)
    expect(shapeCrossings(circle('a', p(0, 0), 10), circle('b', p(30, 0), 10))).toHaveLength(0)
  })

  it('measures the distance to a curve, not to its samples', () => {
    expect(nearestOnShape(circle('c', p(0, 0), 300), p(300.1 * Math.cos(0.31), 300.1 * Math.sin(0.31))).distance).toBeCloseTo(0.1, 5)
  })

  it('stays quick on a large drawing', () => {
    const many = Array.from({ length: 2000 }, (_, i) => line(`l${i}`, p((i % 50) * 10, Math.floor(i / 50) * 10), p((i % 50) * 10 + 12, Math.floor(i / 50) * 10 + 7)))
    crossingsNear(many, p(100, 100), 5)
    const start = performance.now()
    for (let i = 0; i < 20; i += 1) crossingsNear(many, p(100 + i, 100), 5)
    expect((performance.now() - start) / 20).toBeLessThan(8)
  })
})

describe('trimEdit', () => {
  const trim = (shapes: Shape[], point: Point) => trimEdit(shapes, shapes, point, 5)

  it('cuts back to the crossing, not to the pointer', () => {
    const result = trim([line('a', p(-50, 0), p(50, 0)), line('b', p(0, -50), p(0, 50))], p(38, 1))
    expect(result.updated).toMatchObject([{ id: 'a', start: p(-50, 0), end: p(0, 0) }])
    expect(result.created).toHaveLength(0)
  })

  it('takes out the middle and leaves two lines', () => {
    const shapes = [line('a', p(0, 0), p(90, 0)), line('b', p(30, -5), p(30, 5)), line('c', p(60, -5), p(60, 5))]
    const result = trim(shapes, p(45, 0))
    expect(result.updated).toMatchObject([{ id: 'a', end: p(30, 0) }])
    expect(result.created).toMatchObject([{ start: p(60, 0), end: p(90, 0) }])
    const hole = (id: string, x: number) => ({ id, shapeId: 'a', point: p(x, 0), angleDeg: 0, holeType: 'round' as const, sequence: 0 })
    const holes = trimStitchHoles([hole('left', 10), hole('gone', 45), hole('right', 80)], result)
    expect(holes.map((entry) => [entry.id, entry.shapeId])).toEqual([['left', 'a'], ['right', result.created[0].id]])
  })

  it('opens a circle at the part pointed at', () => {
    const result = trim([circle('c', p(0, 0), 10), line('a', p(-20, 0), p(20, 0))], p(0, 10))
    const kept = result.updated[0] as EllipseShape
    expect(Math.abs(kept.sweepDeg)).toBeCloseTo(180)
    expect(nearestOnShape(kept, p(0, 10)).distance).toBeGreaterThan(9)
  })

  it('takes the nearest shape and ignores text', () => {
    const text: Shape = { ...base, id: 'text', type: 'text', start: p(0, 1), end: p(10, 1), text: 'Label', fontFamily: 'Arial', fontSizeMm: 3, transform: 'none', radiusMm: 0, sweepDeg: 0 }
    expect(trim([text, line('far', p(0, 4), p(20, 4)), line('near', p(0, 0), p(20, 0))], p(7, 1)).cut?.id).toBe('near')
    expect(trim([text], p(4, 1)).ok).toBe(false)
  })

  it('removes a line nothing crosses', () => {
    expect([...trim([line('a', p(0, 0), p(9, 0))], p(4, 0)).removedIds]).toEqual(['a'])
  })
})
