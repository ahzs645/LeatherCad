import { describe, expect, it } from 'vitest'
import type { LineShape, Point, Shape } from '../cad/cad-types'
import { distance } from '../cad/cad-geometry'
import { detectOutlines } from './outline-detection'
import { stitchRun, type StitchRunSettings } from './stitch-run'

const p = (x: number, y: number): Point => ({ x, y })
const line = (id: string, start: Point, end: Point): LineShape => ({ id, type: 'line', layerId: 'l', lineTypeId: 's', start, end })
const loop = (...points: Point[]) => points.map((point, i) => line(`s${i}`, point, points[(i + 1) % points.length]))
const defaults = { holeType: 'round' as const, diameterMm: 1 }
const fit: StitchRunSettings = { pitchMm: 4, spacing: 'fit', count: 20, corners: true }
const run = (shapes: Shape[], settings: Partial<StitchRunSettings> = {}, existing = [] as Parameters<typeof stitchRun>[4]) =>
  stitchRun(detectOutlines(shapes, [])[0], shapes, { ...fit, ...settings }, defaults, existing)!

describe('stitchRun', () => {
  it('fits 27 holes of 3.846 mm into 100 mm at 3.85', () => {
    const result = run([line('a', p(0, 0), p(100, 0))], { pitchMm: 3.85 })
    expect(result.holes).toHaveLength(27)
    expect(result.pitchRangeMm[1]).toBeCloseTo(3.846, 3)
    expect(result.holes[26].point.x).toBeCloseTo(100)
  })

  it('puts one hole on each corner of a rectangle, turned half way', () => {
    const result = run(loop(p(0, 0), p(80, 0), p(80, 40), p(0, 40)))
    expect(result.holes).toHaveLength(60)
    for (const corner of [p(0, 0), p(80, 0), p(80, 40), p(0, 40)]) {
      expect(result.holes.filter((hole) => distance(hole.point, corner) < 1e-6)).toHaveLength(1)
    }
    const topRight = result.holes.find((hole) => distance(hole.point, p(80, 0)) < 1e-6)!
    expect(topRight.angleDeg).toBeCloseTo(45)
    expect(result.pitchRangeMm).toEqual([4, 4])
    expect(new Set(result.holes.map((hole) => hole.chainId)).size).toBe(1)
  })

  it('keeps the pitch exact and leaves the remainder at the far end', () => {
    const result = run([line('a', p(0, 0), p(50, 0))], { spacing: 'exact', pitchMm: 4 })
    expect(result.holes.map((hole) => hole.point.x)).toEqual([0, 4, 8, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48])
  })

  it('spreads a chosen number', () => {
    expect(run([line('a', p(0, 0), p(90, 0))], { spacing: 'count', count: 10 }).holes.map((hole) => Math.round(hole.point.x))).toEqual([0, 10, 20, 30, 40, 50, 60, 70, 80, 90])
    expect(run(loop(p(0, 0), p(80, 0), p(80, 40), p(0, 40)), { spacing: 'count', count: 24 }).holes).toHaveLength(24)
  })

  it('spaces a circle evenly with no doubled hole where it closes', () => {
    const circle: Shape = { id: 'c', type: 'ellipse', layerId: 'l', lineTypeId: 's', center: p(0, 0), radiusX: 20, radiusY: 20, rotationDeg: 0, startAngleDeg: 0, sweepDeg: 360 }
    const { holes } = run([circle])
    expect(holes).toHaveLength(31)
    const gaps = holes.map((hole, index) => distance(hole.point, holes[(index + 1) % holes.length].point))
    expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThan(0.02)
  })

  it('leaves out a hole another line already has', () => {
    const other = { id: 'x', shapeId: 'other', point: p(0.3, 0), angleDeg: 0, holeType: 'round' as const, sequence: 0 }
    const result = run([line('a', p(0, 0), p(40, 0))], {}, [other])
    expect(result.skipped).toBe(1)
    expect(result.holes).toHaveLength(10)
  })
})
