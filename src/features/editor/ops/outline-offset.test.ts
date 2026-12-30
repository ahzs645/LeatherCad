import { describe, expect, it } from 'vitest'
import type { ArcShape, LineShape, Point, Shape } from '../cad/cad-types'
import { distance, sampleShapePoints } from '../cad/cad-geometry'
import { applyCorners } from './geometry/corner-ops'
import { detectOutlines } from './outline-detection'
import { closedChainAt, offsetChain, sideOfChain } from './outline-offset'
import { polygonArea } from './polygon-ops'

const style = { layerId: 'l', lineTypeId: 'cut' }
const line = (id: string, a: Point, b: Point): LineShape => ({ id, type: 'line', ...style, start: a, end: b })
const loop = (...points: Point[]) => points.map((point, i) => line(`s${i}`, point, points[(i + 1) % points.length]))
const p = (x: number, y: number) => ({ x, y })
const rectangle = () => loop(p(0, 0), p(100, 0), p(100, 60), p(0, 60))

function rounded(radius: number): Shape[] {
  const lines = rectangle()
  const result = applyCorners(lines, radius, 'round')
  return [...lines.map((entry) => result.trimmedLinesById.get(entry.id)!), ...result.connectors]
}

function offset(shapes: Shape[], mm: number, side: 1 | -1) {
  const [chain] = detectOutlines(shapes, [])
  return offsetChain(chain, shapes, mm, side, style)
}

/** Every new end touches exactly one other, and the area is what it should be. */
function expectClosedLoop(created: Shape[], area: number, tolerance = 0.05) {
  const ends = created.flatMap((shape) => { const points = sampleShapePoints(shape, 8); return [points[0], points[points.length - 1]] })
  for (const [index, end] of ends.entries()) {
    expect(ends.filter((other, i) => i !== index && distance(end, other) < 2e-3)).toHaveLength(1)
  }
  const [chain] = detectOutlines(created, [])
  expect(chain.isClosed).toBe(true)
  expect(chain.shapeIds).toHaveLength(created.length)
  expect(Math.abs(Math.abs(polygonArea(chain.polygon)) - area)).toBeLessThan(tolerance)
}

describe('offsetChain', () => {
  it('insets a rectangle to four joined lines', () => {
    const result = offset(rectangle(), 4, -1)!
    expect(result.created.map((shape) => shape.type)).toEqual(['line', 'line', 'line', 'line'])
    expectClosedLoop(result.created, 92 * 52)
  })

  it('gives the same inset whichever way the outline was drawn', () => {
    const backwards = rectangle().map((entry, index) => (index % 2 ? { ...entry, start: entry.end, end: entry.start } : entry)).reverse()
    expectClosedLoop(offset(backwards, 4, -1)!.created, 92 * 52)
    expectClosedLoop(offset(backwards, 4, 1)!.created, 108 * 68)
  })

  it('keeps rounded corners as concentric arcs', () => {
    const inset = offset(rounded(8), 3, -1)!
    expect(inset.created).toHaveLength(8)
    expect(inset.created.filter((shape) => shape.type === 'arc')).toHaveLength(4)
    expectClosedLoop(inset.created, 94 * 54 - (4 - Math.PI) * 25, 0.6)
  })

  it('drops corner arcs smaller than the inset, leaving sharp corners', () => {
    const inset = offset(rounded(3), 5, -1)!
    expect(inset.created.map((shape) => shape.type)).toEqual(['line', 'line', 'line', 'line'])
    expectClosedLoop(inset.created, 90 * 50)
  })

  it('drops a side the inset swallows', () => {
    const notched = loop(p(0, 0), p(100, 0), p(100, 60), p(2, 60), p(0, 58))
    const inset = offset(notched, 10, -1)!
    expect(inset.created).toHaveLength(4)
    expectClosedLoop(inset.created, 80 * 40)
  })

  it('splits a waisted outline into the loops that survive', () => {
    const dumbbell = loop(p(0, 0), p(40, 0), p(40, 17), p(60, 17), p(60, 0), p(100, 0), p(100, 40), p(60, 40), p(60, 23), p(40, 23), p(40, 40), p(0, 40))
    const inset = offset(dumbbell, 5, -1)!
    expect(inset.outlines).toHaveLength(2)
    expect(inset.created).toHaveLength(8)
  })

  it('returns nothing when the inset leaves nothing', () => {
    expect(offset(rectangle(), 31, -1)).toBeNull()
  })

  it('follows a curved side within a few hundredths of a millimetre', () => {
    const shapes: Shape[] = [
      line('a', p(0, 0), p(80, 0)),
      { id: 'b', type: 'bezier', ...style, start: p(80, 0), control: p(110, 40), end: p(80, 80) },
      line('c', p(80, 80), p(0, 80)),
      line('d', p(0, 80), p(0, 0)),
    ]
    const inset = offset(shapes, 4, -1)!
    const source = sampleShapePoints(shapes[1], 4000)
    const curves = inset.created.filter((shape) => shape.type === 'cubic')
    expect(curves.length).toBeGreaterThan(0)
    for (const curve of curves) {
      for (const point of sampleShapePoints(curve, 24)) {
        const gap = Math.min(...source.map((entry) => distance(entry, point)))
        expect(Math.abs(gap - 4)).toBeLessThan(0.05)
      }
    }
    const [chain] = detectOutlines(inset.created, [])
    expect(chain.isClosed).toBe(true)
  })

  it('offsets an open run on the side pointed at', () => {
    const shapes = [line('a', p(0, 0), p(50, 0)), line('b', p(50, 0), p(50, 50))]
    const [chain] = detectOutlines(shapes, [])
    const result = offsetChain(chain, shapes, 5, sideOfChain(chain, p(25, 10)), style)!
    expect(result.created).toHaveLength(2)
    expect((result.created[0] as LineShape).end).toEqual(p(45, 5))
    const other = offsetChain(chain, shapes, 5, sideOfChain(chain, p(60, -10)), style)!
    expect((other.created[0] as LineShape).end).toEqual(p(55, -5))
  })
})

describe('closedChainAt', () => {
  it('finds the innermost outline around the pointer', () => {
    const outer = rectangle()
    const inner = loop(p(20, 20), p(40, 20), p(40, 40), p(20, 40)).map((entry) => ({ ...entry, id: `i${entry.id}` }))
    expect(closedChainAt([...outer, ...inner], p(30, 30))?.shapeIds).toContain('is0')
    expect(closedChainAt([...outer, ...inner], p(70, 30))?.shapeIds).toContain('s0')
    expect(closedChainAt([...outer, ...inner], p(170, 30))).toBeNull()
  })
})

describe('applyCorners', () => {
  it('rounds all four corners inside the panel without turning any side round', () => {
    const lines = rectangle()
    const result = applyCorners(lines, 5, 'round')
    expect(result.appliedCornerCount).toBe(4)
    for (const entry of lines) {
      const trimmed = result.trimmedLinesById.get(entry.id)!
      expect(Math.sign(trimmed.end.x - trimmed.start.x)).toBe(Math.sign(entry.end.x - entry.start.x))
      expect(Math.sign(trimmed.end.y - trimmed.start.y)).toBe(Math.sign(entry.end.y - entry.start.y))
      expect(distance(trimmed.start, trimmed.end)).toBeCloseTo(distance(entry.start, entry.end) - 10)
    }
    for (const arc of result.connectors as ArcShape[]) {
      for (const point of sampleShapePoints(arc, 16)) {
        expect(point.x).toBeGreaterThanOrEqual(-1e-6); expect(point.x).toBeLessThanOrEqual(100 + 1e-6)
        expect(point.y).toBeGreaterThanOrEqual(-1e-6); expect(point.y).toBeLessThanOrEqual(60 + 1e-6)
      }
    }
  })

  it('cuts corners straight', () => {
    expect(applyCorners(rectangle(), 5, 'straight').connectors.map((shape) => shape.type)).toEqual(Array(4).fill('line'))
  })

  it('shrinks a radius that does not fit, and drops the sides it uses up', () => {
    const result = applyCorners(rectangle(), 40, 'round')
    expect(result.appliedCornerCount).toBe(4)
    expect(result.reducedToMm).toBeCloseTo(30)
    expect([...result.removedLineIds].sort()).toEqual(['s1', 's3'])
    const [chain] = detectOutlines([...result.trimmedLinesById.values(), ...result.connectors], [])
    expect(chain.isClosed).toBe(true)
  })

  it('joins two lines that do not meet', () => {
    const result = applyCorners([line('a', p(0, 0), p(47, 0)), line('b', p(50, 3), p(50, 40))], 5, 'round')
    expect(result.trimmedLinesById.get('a')).toMatchObject({ start: p(0, 0), end: p(45, 0) })
    expect(result.trimmedLinesById.get('b')).toMatchObject({ start: p(50, 5), end: p(50, 40) })
  })

  it('leaves parallel lines alone', () => {
    expect(applyCorners([line('a', p(0, 0), p(50, 0)), line('b', p(50, 0), p(90, 0))], 5, 'round').appliedCornerCount).toBe(0)
  })
})
