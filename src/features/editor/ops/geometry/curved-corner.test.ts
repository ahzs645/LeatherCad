import { describe, expect, it } from 'vitest'
import { distance } from '../../cad/cad-geometry'
import type { ArcShape, Point, Shape } from '../../cad/cad-types'
import { cornerEdit } from '../edit-commands'
import { applyCorners } from './corner-ops'
import { circleThroughThreePoints } from './path-core'
import { nearestOnShape, shapeEnds } from './shape-intersections'

const base = { layerId: 'l', lineTypeId: 'cut' }
const p = (x: number, y: number): Point => ({ x, y })
const flap: Shape[] = [
  { id: 'edge', type: 'arc', ...base, start: p(0, 8), mid: p(51, 0), end: p(102, 8) },
  { id: 'right', type: 'line', ...base, start: p(102, 8), end: p(102, 60) },
  { id: 'left', type: 'line', ...base, start: p(0, 60), end: p(0, 8) },
]

const ends = (shapes: Iterable<Shape>) => [...shapes].flatMap((shape) => shapeEnds(shape) ?? [])

describe('corners between curves', () => {
  it('rounds both ends of a curved flap at the exact radius, smoothly', () => {
    const result = applyCorners(flap, 7, 'round')
    expect(result.appliedCornerCount).toBe(2)
    expect(result.reducedToMm).toBeNull()
    for (const connector of result.connectors as ArcShape[]) {
      const circle = circleThroughThreePoints(connector.start, connector.mid, connector.end)!
      expect(circle.radius).toBeCloseTo(7, 5)
      // Touching, not crossing: the circle's centre is exactly one radius from both sides.
      const sides = flap.filter((shape) => [connector.start, connector.end].some((end) => nearestOnShape(shape, end).distance < 1e-6))
      expect(sides).toHaveLength(2)
      for (const side of sides) expect(nearestOnShape(side, circle.center).distance).toBeCloseTo(7, 5)
    }
    // Every loose end but the two at the bottom has a partner.
    const all = ends([...result.trimmedById.values(), ...result.connectors])
    expect(all.filter((end) => all.filter((other) => distance(other, end) < 1e-6).length === 1)).toHaveLength(2)
    expect([...result.trimmedById.keys()]).toEqual(['edge', 'right', 'left'])
  })

  it('works on free curves and cuts straight as well', () => {
    const wave: Shape[] = [
      { id: 'wave', type: 'cubic', ...base, start: p(0, 0), control1: p(20, -10), control2: p(40, 15), end: p(60, 0) },
      { id: 'side', type: 'line', ...base, start: p(60, 0), end: p(60, 50) },
    ]
    const round = applyCorners(wave, 6, 'round').connectors[0] as ArcShape
    expect(circleThroughThreePoints(round.start, round.mid, round.end)!.radius).toBeCloseTo(6, 4)
    const cut = applyCorners(wave, 6, 'straight').connectors[0] as ArcShape
    expect([cut.start, cut.end].map((end) => Number(distance(end, p(60, 0)).toFixed(4)))).toEqual([6, 6])
  })

  it('shrinks what does not fit and leaves smooth joints alone', () => {
    // The side is 4 mm long and meets the edge at 107.8 degrees: 4 x tan(53.9) = 5.5 at most.
    const short = applyCorners([flap[0], { ...flap[1], end: p(102, 12) } as Shape], 30, 'round')
    expect(short.reducedToMm).toBeGreaterThan(5.3)
    expect(short.reducedToMm).toBeLessThan(5.5)
    const once = applyCorners(flap, 7, 'round')
    const joined = [...once.trimmedById.values(), ...once.connectors]
    expect(applyCorners(joined, 2, 'round').appliedCornerCount).toBe(0)
    expect(cornerEdit({ shapes: flap, selectedShapeIds: [], amountMm: 7, style: 'round', point: p(101, 9), pickRadiusMm: 4 }).ok).toBe(true)
  })
})
