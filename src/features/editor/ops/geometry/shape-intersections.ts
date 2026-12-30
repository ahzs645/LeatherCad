import type { Point, Shape } from '../../cad/cad-types'
import { isNativeCurve } from '../../cad/native-curve-ops'
import { nativeCurveSubsegment } from './native-curve-editing'
import { evaluateShapeAt, sampleShapeWithParams } from './path-core'

type Box = { minX: number; minY: number; maxX: number; maxY: number }
type Sampled = { points: Array<{ point: Point; t: number }>; box: Box }

export type ShapeCrossing = { point: Point; ta: number; tb: number }
export type ShapeLocation = { t: number; point: Point; distance: number }

const SAME_POINT_MM = 0.01
/** An end this close to another shape counts as touching it. */
export const TOUCH_MM = 0.05

const cache = new WeakMap<Shape, Sampled>()

function sampled(shape: Shape): Sampled {
  const known = cache.get(shape)
  if (known) return known
  const points = sampleShapeWithParams(shape, shape.type === 'line' ? 1 : 96)
  const box: Box = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity }
  for (const { point } of points) {
    box.minX = Math.min(box.minX, point.x)
    box.minY = Math.min(box.minY, point.y)
    box.maxX = Math.max(box.maxX, point.x)
    box.maxY = Math.max(box.maxY, point.y)
  }
  // The curve can bulge a little past its samples.
  const slack = shape.type === 'line' ? 0 : Math.hypot(box.maxX - box.minX, box.maxY - box.minY) * 0.002
  const value = { points, box: { minX: box.minX - slack, minY: box.minY - slack, maxX: box.maxX + slack, maxY: box.maxY + slack } }
  cache.set(shape, value)
  return value
}

export function shapeBox(shape: Shape): Box {
  return sampled(shape).box
}

export function boxesNear(a: Box, b: Box, gap: number) {
  return a.minX - gap <= b.maxX && b.minX - gap <= a.maxX && a.minY - gap <= b.maxY && b.minY - gap <= a.maxY
}

const gapBetween = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

/** Both ends, or null for a shape that closes on itself or has none. */
export function shapeEnds(shape: Shape): [Point, Point] | null {
  if (shape.type === 'text') return null
  if (shape.type === 'ellipse' && Math.abs(shape.sweepDeg) >= 360 - 1e-6) return null
  return [evaluateShapeAt(shape, 0), evaluateShapeAt(shape, 1)]
}

export function nearestOnShape(shape: Shape, target: Point): ShapeLocation {
  const { points } = sampled(shape)
  let best: ShapeLocation = { t: 0, point: points[0].point, distance: Infinity }
  for (let index = 1; index < points.length; index += 1) {
    const a = points[index - 1]
    const b = points[index]
    const dx = b.point.x - a.point.x
    const dy = b.point.y - a.point.y
    const lengthSq = dx * dx + dy * dy
    const along = lengthSq < 1e-18 ? 0 : Math.max(0, Math.min(1, ((target.x - a.point.x) * dx + (target.y - a.point.y) * dy) / lengthSq))
    const point = { x: a.point.x + dx * along, y: a.point.y + dy * along }
    const distance = gapBetween(target, point)
    if (distance < best.distance) best = { t: a.t + (b.t - a.t) * along, point, distance }
  }
  if (shape.type === 'line') return best
  const step = 1 / (points.length - 1)
  let low = Math.max(0, best.t - step)
  let high = Math.min(1, best.t + step)
  for (let round = 0; round < 40; round += 1) {
    const left = low + (high - low) / 3
    const right = high - (high - low) / 3
    if (gapBetween(evaluateShapeAt(shape, left), target) < gapBetween(evaluateShapeAt(shape, right), target)) high = right
    else low = left
  }
  const t = (low + high) / 2
  const point = evaluateShapeAt(shape, t)
  return { t, point, distance: gapBetween(point, target) }
}

/** Newton steps from a rough crossing of the samples to the true one. */
function refine(a: Shape, b: Shape, startA: number, startB: number): ShapeCrossing | null {
  let ta = startA
  let tb = startB
  const h = 1e-6
  for (let round = 0; round < 12; round += 1) {
    const pa = evaluateShapeAt(a, ta)
    const pb = evaluateShapeAt(b, tb)
    const fx = pa.x - pb.x
    const fy = pa.y - pb.y
    if (Math.hypot(fx, fy) < 1e-9) break
    const a0 = evaluateShapeAt(a, ta - h)
    const a1 = evaluateShapeAt(a, ta + h)
    const b0 = evaluateShapeAt(b, tb - h)
    const b1 = evaluateShapeAt(b, tb + h)
    const ax = (a1.x - a0.x) / (2 * h)
    const ay = (a1.y - a0.y) / (2 * h)
    const bx = (b1.x - b0.x) / (2 * h)
    const by = (b1.y - b0.y) / (2 * h)
    const det = -ax * by + ay * bx
    if (Math.abs(det) < 1e-12) break
    ta += (fx * by - fy * bx) / det
    tb += (fx * ay - fy * ax) / det
  }
  if (!(ta > -1e-6 && ta < 1 + 1e-6 && tb > -1e-6 && tb < 1 + 1e-6)) return null
  ta = Math.max(0, Math.min(1, ta))
  tb = Math.max(0, Math.min(1, tb))
  const point = evaluateShapeAt(a, ta)
  return gapBetween(point, evaluateShapeAt(b, tb)) < 1e-3 ? { point, ta, tb } : null
}

/** Where two shapes truly cross. Ends that only come close are not included. */
export function shapeCrossings(a: Shape, b: Shape): ShapeCrossing[] {
  if (a.type === 'text' || b.type === 'text') return []
  const first = sampled(a)
  const second = sampled(b)
  if (!boxesNear(first.box, second.box, 0)) return []
  const found: ShapeCrossing[] = []
  for (let i = 1; i < first.points.length; i += 1) {
    const a0 = first.points[i - 1]
    const a1 = first.points[i]
    const rx = a1.point.x - a0.point.x
    const ry = a1.point.y - a0.point.y
    if (
      Math.max(a0.point.x, a1.point.x) < second.box.minX || Math.min(a0.point.x, a1.point.x) > second.box.maxX ||
      Math.max(a0.point.y, a1.point.y) < second.box.minY || Math.min(a0.point.y, a1.point.y) > second.box.maxY
    ) continue
    for (let j = 1; j < second.points.length; j += 1) {
      const b0 = second.points[j - 1]
      const b1 = second.points[j]
      const sx = b1.point.x - b0.point.x
      const sy = b1.point.y - b0.point.y
      const denominator = rx * sy - ry * sx
      if (Math.abs(denominator) < 1e-15) continue
      const qx = b0.point.x - a0.point.x
      const qy = b0.point.y - a0.point.y
      const u = (qx * sy - qy * sx) / denominator
      const v = (qx * ry - qy * rx) / denominator
      if (u < -0.02 || u > 1.02 || v < -0.02 || v > 1.02) continue
      const crossing = refine(a, b, a0.t + (a1.t - a0.t) * u, b0.t + (b1.t - b0.t) * v)
      if (crossing && !found.some((other) => gapBetween(other.point, crossing.point) < SAME_POINT_MM)) found.push(crossing)
    }
  }
  return found
}

/** Where other shapes cross or touch this one, as positions along it. */
export function contactsAlong(shape: Shape, others: Shape[]): number[] {
  const box = shapeBox(shape)
  const hits: Array<{ t: number; point: Point }> = []
  const add = (t: number, point: Point) => {
    if (!hits.some((hit) => gapBetween(hit.point, point) < 0.25 && Math.abs(hit.t - t) < 0.5)) hits.push({ t, point })
  }
  for (const other of others) {
    if (other.id === shape.id || other.type === 'text' || !boxesNear(box, shapeBox(other), TOUCH_MM)) continue
    for (const crossing of shapeCrossings(shape, other)) add(crossing.ta, crossing.point)
    for (const end of shapeEnds(other) ?? []) {
      const near = nearestOnShape(shape, end)
      if (near.distance <= TOUCH_MM) add(near.t, near.point)
    }
  }
  return hits.map((hit) => hit.t).sort((a, b) => a - b)
}

/** Crossings within reach of a point, for snapping. */
export function crossingsNear(shapes: Shape[], point: Point, radiusMm: number): Point[] {
  const reach: Box = { minX: point.x, minY: point.y, maxX: point.x, maxY: point.y }
  const near = shapes.filter((shape) => shape.type !== 'text' && boxesNear(shapeBox(shape), reach, radiusMm) && nearestOnShape(shape, point).distance <= radiusMm)
  const points: Point[] = []
  for (let i = 0; i < near.length; i += 1) {
    for (let j = i + 1; j < near.length; j += 1) {
      for (const crossing of shapeCrossings(near[i], near[j])) {
        if (gapBetween(crossing.point, point) <= radiusMm) points.push(crossing.point)
      }
    }
  }
  return points
}

/** The part of a shape between two positions along it. A closed ellipse may run past its seam. */
export function shapeSection(shape: Shape, from: number, to: number): Shape {
  if (shape.type === 'ellipse') {
    return { ...shape, center: { ...shape.center }, startAngleDeg: shape.startAngleDeg + shape.sweepDeg * from, sweepDeg: shape.sweepDeg * (to - from) }
  }
  if (isNativeCurve(shape)) return nativeCurveSubsegment(shape, from, to)
  if (shape.type === 'text') return shape
  const start = evaluateShapeAt(shape, from)
  const end = evaluateShapeAt(shape, to)
  if (shape.type === 'arc') return { ...shape, start, mid: evaluateShapeAt(shape, (from + to) / 2), end }
  if (shape.type === 'bezier') {
    const mix = (a: Point, b: Point, t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
    return { ...shape, start, control: mix(mix(shape.start, shape.control, from), mix(shape.control, shape.end, from), to), end }
  }
  return { ...shape, start, end }
}
