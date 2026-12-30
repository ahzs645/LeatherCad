import { pointInPolygon } from '@atelier/geometry'

import { distance, uid } from '../cad/cad-geometry'
import type { ArcShape, CubicShape, LineShape, Point, Shape } from '../cad/cad-types'
import { isNativeCurve, nativeCurvePointAt, nativeCurveTangentAt } from '../cad/native-curve-ops'
import { offsetPolygon } from './clipper-ops'
import { circleThroughThreePoints } from './geometry/path-core'
import type { OutlineChain } from './outline-detection'
import { polygonArea } from './polygon-ops'

/**
 * Offsets a run of joined shapes as one outline.
 *
 * Lines stay lines and arcs stay concentric arcs, so the result can still be
 * dimensioned, stitched and rounded like anything drawn by hand. Neighbours are
 * trimmed or extended to their crossing; a side or corner arc too small to
 * survive the inset disappears and its neighbours meet instead. A shape that
 * pinches into several pieces falls back to a polygon offset.
 */

const JOIN_TOLERANCE_MM = 1e-3
const CURVE_FIT_TOLERANCE_MM = 0.02
/** A sharp corner may run this many offsets out before it is cut square. */
const MITRE_LIMIT = 4

type LinePrimitive = { kind: 'line'; start: Point; end: Point }
type ArcPrimitive = { kind: 'arc'; start: Point; end: Point; center: Point; radius: number; sweep: number }
type CubicPrimitive = { kind: 'cubic'; start: Point; control1: Point; control2: Point; end: Point }
type Primitive = LinePrimitive | ArcPrimitive | CubicPrimitive
type Side = 1 | -1

const add = (a: Point, b: Point, scale = 1): Point => ({ x: a.x + b.x * scale, y: a.y + b.y * scale })
const sub = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y })
const cross = (a: Point, b: Point) => a.x * b.y - a.y * b.x
const dot = (a: Point, b: Point) => a.x * b.x + a.y * b.y
const unit = (a: Point): Point => {
  const length = Math.hypot(a.x, a.y) || 1
  return { x: a.x / length, y: a.y / length }
}
const normal = (direction: Point): Point => ({ x: -direction.y, y: direction.x })
const angleOf = (center: Point, point: Point) => Math.atan2(point.y - center.y, point.x - center.x)
const TAU = Math.PI * 2
const positive = (angle: number) => ((angle % TAU) + TAU) % TAU

function arcPoint(arc: ArcPrimitive, t: number): Point {
  const angle = angleOf(arc.center, arc.start) + arc.sweep * t
  return { x: arc.center.x + Math.cos(angle) * arc.radius, y: arc.center.y + Math.sin(angle) * arc.radius }
}

function cubicPoint(cubic: CubicPrimitive, t: number): Point {
  return nativeCurvePointAt({ ...cubic, type: 'cubic', id: '', layerId: '', lineTypeId: '' }, t)
}

function pointsOf(primitive: Primitive, count = 32): Point[] {
  if (primitive.kind === 'line') return [primitive.start, primitive.end]
  return Array.from({ length: count + 1 }, (_, index) =>
    primitive.kind === 'arc' ? arcPoint(primitive, index / count) : cubicPoint(primitive, index / count))
}

function directionAt(primitive: Primitive, end: 'start' | 'end'): Point {
  if (primitive.kind === 'line') return unit(sub(primitive.end, primitive.start))
  if (primitive.kind === 'cubic') {
    return end === 'start'
      ? unit(sub(distance(primitive.start, primitive.control1) > 1e-9 ? primitive.control1 : primitive.end, primitive.start))
      : unit(sub(primitive.end, distance(primitive.end, primitive.control2) > 1e-9 ? primitive.control2 : primitive.start))
  }
  const radial = unit(sub(primitive[end], primitive.center))
  return primitive.sweep > 0 ? normal(radial) : normal({ x: -radial.x, y: -radial.y })
}

type CurveSampler = { point: (t: number) => Point; tangent: (t: number) => Point }

function curveSampler(shape: Shape, reversed: boolean): CurveSampler | null {
  let point: (t: number) => Point
  let tangent: (t: number) => Point
  if (isNativeCurve(shape)) {
    point = (t) => nativeCurvePointAt(shape, t)
    tangent = (t) => nativeCurveTangentAt(shape, t)
  } else if (shape.type === 'bezier') {
    const { start, control, end } = shape
    point = (t) => ({
      x: (1 - t) ** 2 * start.x + 2 * (1 - t) * t * control.x + t * t * end.x,
      y: (1 - t) ** 2 * start.y + 2 * (1 - t) * t * control.y + t * t * end.y,
    })
    tangent = (t) => ({
      x: 2 * (1 - t) * (control.x - start.x) + 2 * t * (end.x - control.x),
      y: 2 * (1 - t) * (control.y - start.y) + 2 * t * (end.y - control.y),
    })
  } else {
    return null
  }
  if (!reversed) return { point, tangent }
  return { point: (t) => point(1 - t), tangent: (t) => { const v = tangent(1 - t); return { x: -v.x, y: -v.y } } }
}

/** A curve parallel to `sampler`, as cubics that stay within the fit tolerance. */
function offsetCurve(sampler: CurveSampler, shift: number): CubicPrimitive[] {
  const direction = (t: number) => {
    const raw = sampler.tangent(t)
    // A handle lying on its end point has no tangent there; look just inside.
    return unit(Math.hypot(raw.x, raw.y) > 1e-9 ? raw : sampler.tangent(t < 0.5 ? t + 1e-4 : t - 1e-4))
  }
  const offsetPoint = (t: number) => add(sampler.point(t), normal(direction(t)), shift)
  const fit = (from: number, to: number, depth: number): CubicPrimitive[] => {
    const start = offsetPoint(from)
    const end = offsetPoint(to)
    const outgoing = direction(from)
    const incoming = direction(to)
    const middle = offsetPoint((from + to) / 2)
    // Handles that carry the cubic through the true midpoint: solve
    // mid = (start + end) / 2 + 3/8 (a * outgoing - b * incoming).
    const wanted = add(middle, add(start, end), -0.5)
    const determinant = -cross(outgoing, incoming)
    const chord = distance(start, end) / 3
    let a = chord
    let b = chord
    if (Math.abs(determinant) > 0.02) {
      a = (-cross(wanted, incoming) * (8 / 3)) / determinant
      b = (cross(outgoing, wanted) * (8 / 3)) / determinant
      if (!(a > 0 && b > 0 && a < chord * 6 && b < chord * 6)) { a = chord; b = chord }
    }
    const cubic: CubicPrimitive = { kind: 'cubic', start, control1: add(start, outgoing, a), control2: add(end, incoming, -b), end }
    if (depth < 7) {
      const fitted = pointsOf(cubic, 48)
      const worst = Math.max(...[0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875].map((t) =>
        distanceToPolyline(offsetPoint(from + (to - from) * t), fitted)))
      if (worst > CURVE_FIT_TOLERANCE_MM) {
        const half = (from + to) / 2
        return [...fit(from, half, depth + 1), ...fit(half, to, depth + 1)]
      }
    }
    return [cubic]
  }
  return fit(0, 1, 0)
}

function distanceToPolyline(point: Point, polyline: Point[]): number {
  let best = Number.POSITIVE_INFINITY
  for (let index = 1; index < polyline.length; index += 1) {
    const a = polyline[index - 1]
    const ab = sub(polyline[index], a)
    const t = Math.min(1, Math.max(0, dot(sub(point, a), ab) / (dot(ab, ab) || 1)))
    best = Math.min(best, distance(point, add(a, ab, t)))
  }
  return best
}

/** The shape moved sideways by `shift` along its left-hand normal. Null means it vanished. */
function offsetPrimitives(shape: Shape, reversed: boolean, shift: number): Primitive[] | null {
  if (shape.type === 'text') return null
  const sampler = curveSampler(shape, reversed)
  if (sampler) return offsetCurve(sampler, shift)
  if (shape.type === 'cubic' || shape.type === 'ellipse' || shape.type === 'bezier') return null
  const start = reversed ? shape.end : shape.start
  const end = reversed ? shape.start : shape.end
  const circle = shape.type === 'arc' ? circleThroughThreePoints(shape.start, shape.mid, shape.end) : null
  if (shape.type === 'line' || !circle) {
    if (distance(start, end) < 1e-9) return null
    const move = normal(unit(sub(end, start)))
    return [{ kind: 'line', start: add(start, move, shift), end: add(end, move, shift) }]
  }
  const { center } = circle
  const from = angleOf(center, start)
  const toMid = positive(angleOf(center, (shape).mid) - from)
  const toEnd = positive(angleOf(center, end) - from)
  const sweep = toMid <= toEnd ? toEnd : toEnd - TAU
  // The left-hand normal points at the centre of a counter-clockwise arc.
  const radius = circle.radius - Math.sign(sweep) * shift
  if (radius < 1e-3) return null
  const at = (angle: number) => ({ x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius })
  return [{ kind: 'arc', start: at(from), end: at(from + sweep), center, radius, sweep }]
}

function carrierCrossings(a: LinePrimitive | ArcPrimitive, b: LinePrimitive | ArcPrimitive): Point[] {
  if (a.kind === 'line' && b.kind === 'line') {
    const da = sub(a.end, a.start)
    const db = sub(b.end, b.start)
    const denominator = cross(da, db)
    if (Math.abs(denominator) < 1e-9 * Math.hypot(da.x, da.y) * Math.hypot(db.x, db.y)) return []
    return [add(a.start, da, cross(sub(b.start, a.start), db) / denominator)]
  }
  if (a.kind === 'arc' && b.kind === 'arc') {
    const between = sub(b.center, a.center)
    const d = Math.hypot(between.x, between.y)
    if (d < 1e-9 || d > a.radius + b.radius + 1e-6 || d < Math.abs(a.radius - b.radius) - 1e-6) return []
    const along = (a.radius ** 2 - b.radius ** 2 + d * d) / (2 * d)
    const height = Math.sqrt(Math.max(0, a.radius ** 2 - along ** 2))
    const axis = unit(between)
    const foot = add(a.center, axis, along)
    return [add(foot, normal(axis), height), add(foot, normal(axis), -height)]
  }
  const [line, arc] = a.kind === 'line' ? [a, b as ArcPrimitive] : [b as LinePrimitive, a]
  const direction = unit(sub(line.end, line.start))
  const along = dot(sub(arc.center, line.start), direction)
  const foot = add(line.start, direction, along)
  const gap = distance(foot, arc.center)
  if (gap > arc.radius + 1e-6) return []
  const half = Math.sqrt(Math.max(0, arc.radius ** 2 - gap ** 2))
  return [add(foot, direction, half), add(foot, direction, -half)]
}

function withEnd(primitive: Primitive, end: 'start' | 'end', point: Point): Primitive {
  if (primitive.kind !== 'arc') return { ...primitive, [end]: point }
  const from = angleOf(primitive.center, end === 'start' ? point : primitive.start)
  const to = angleOf(primitive.center, end === 'end' ? point : primitive.end)
  let sweep = primitive.sweep > 0 ? positive(to - from) : -positive(from - to)
  // A trim past the far end wraps almost a full turn: report it as used up.
  if (Math.abs(sweep) > Math.abs(primitive.sweep) + Math.PI) sweep = 0
  return { ...primitive, [end]: point, sweep }
}

function splitCubic(cubic: CubicPrimitive, t: number, keep: 'before' | 'after'): CubicPrimitive {
  const mix = (a: Point, b: Point) => add(a, sub(b, a), t)
  const a = mix(cubic.start, cubic.control1)
  const b = mix(cubic.control1, cubic.control2)
  const c = mix(cubic.control2, cubic.end)
  const d = mix(a, b)
  const e = mix(b, c)
  const f = mix(d, e)
  return keep === 'before'
    ? { kind: 'cubic', start: cubic.start, control1: a, control2: d, end: f }
    : { kind: 'cubic', start: f, control1: e, control2: c, end: cubic.end }
}

/** First crossing of two runs where at least one is a free curve. */
function curveCrossing(a: Primitive, b: Primitive): { point: Point; ta: number; tb: number } | null {
  const pa = pointsOf(a, 96)
  const pb = pointsOf(b, 96)
  for (let i = pa.length - 1; i > 0; i -= 1) {
    for (let j = 1; j < pb.length; j += 1) {
      const da = sub(pa[i], pa[i - 1])
      const db = sub(pb[j], pb[j - 1])
      const denominator = cross(da, db)
      if (Math.abs(denominator) < 1e-12) continue
      const between = sub(pb[j - 1], pa[i - 1])
      const s = cross(between, db) / denominator
      const u = cross(between, da) / denominator
      if (s < 0 || s > 1 || u < 0 || u > 1) continue
      return { point: add(pa[i - 1], da, s), ta: (i - 1 + s) / (pa.length - 1), tb: (j - 1 + u) / (pb.length - 1) }
    }
  }
  return null
}

function trimTo(primitive: Primitive, t: number, point: Point, side: 'before' | 'after'): Primitive {
  if (primitive.kind === 'cubic') {
    const cut = splitCubic(primitive, t, side)
    return side === 'before' ? { ...cut, end: point } : { ...cut, start: point }
  }
  return withEnd(primitive, side === 'before' ? 'end' : 'start', point)
}

/** Join `a`'s end to `b`'s start, returning both plus anything needed between them. */
function join(a: Primitive, b: Primitive, amount: number): { a: Primitive; b: Primitive; between: Primitive[] } | null {
  const gap = distance(a.end, b.start)
  if (gap < JOIN_TOLERANCE_MM) return { a, b: gap === 0 ? b : withEnd(b, 'start', a.end), between: [] }
  if (a.kind !== 'cubic' && b.kind !== 'cubic') {
    const near = add(a.end, sub(b.start, a.end), 0.5)
    const [crossing] = carrierCrossings(a, b).sort((p, q) => distance(p, near) - distance(q, near))
    if (crossing && distance(crossing, near) <= amount * MITRE_LIMIT + gap / 2) {
      return { a: withEnd(a, 'end', crossing), b: withEnd(b, 'start', crossing), between: [] }
    }
    return { a, b, between: [{ kind: 'line', start: a.end, end: b.start }] }
  }
  const crossing = curveCrossing(a, b)
  if (crossing) {
    return { a: trimTo(a, crossing.ta, crossing.point, 'before'), b: trimTo(b, crossing.tb, crossing.point, 'after'), between: [] }
  }
  const tangentA = directionAt(a, 'end')
  const tangentB = directionAt(b, 'start')
  const denominator = cross(tangentA, tangentB)
  if (Math.abs(denominator) > 1e-6) {
    const reach = cross(sub(b.start, a.end), tangentB) / denominator
    const back = cross(sub(b.start, a.end), tangentA) / denominator
    if (reach >= 0 && back <= 0 && reach <= amount * MITRE_LIMIT) {
      const tip = add(a.end, tangentA, reach)
      return { a, b, between: [{ kind: 'line', start: a.end, end: tip }, { kind: 'line', start: tip, end: b.start }] }
    }
  }
  return { a, b, between: [{ kind: 'line', start: a.end, end: b.start }] }
}

/** True when trimming has turned the side inside out, so it no longer exists. */
function isUsedUp(before: Primitive, after: Primitive): boolean {
  if (after.kind === 'arc') return Math.abs(after.sweep) * after.radius < JOIN_TOLERANCE_MM
  if (after.kind === 'line') {
    return dot(sub(after.end, after.start), sub(before.end, before.start)) <= 1e-9
  }
  return false
}

function joinAll(primitives: Primitive[], closed: boolean, amount: number): Primitive[] | null {
  let sides = primitives
  for (let attempt = 0; attempt <= primitives.length; attempt += 1) {
    if (sides.length < (closed ? 2 : 1)) return sides.length === 1 && sides[0].kind !== 'line' ? sides : null
    const trimmed = [...sides]
    const between: Primitive[][] = sides.map(() => [])
    const last = closed ? sides.length : sides.length - 1
    for (let index = 0; index < last; index += 1) {
      const next = (index + 1) % sides.length
      const joined = join(trimmed[index], trimmed[next], amount)
      if (!joined) return null
      trimmed[index] = joined.a
      trimmed[next] = joined.b
      between[index] = joined.between
    }
    const usedUp = trimmed.findIndex((side, index) => isUsedUp(sides[index], side))
    if (usedUp < 0) return trimmed.flatMap((side, index) => [side, ...between[index]])
    // Drop one side at a time: its neighbours then meet, which may rescue them.
    sides = sides.filter((_, index) => index !== usedUp)
  }
  return null
}

type OffsetStyle = { layerId: string; lineTypeId: string; groupId?: string }

const roundPoint = (point: Point): Point => ({ x: Number(point.x.toFixed(6)), y: Number(point.y.toFixed(6)) })

function toShape(primitive: Primitive, style: OffsetStyle): Shape {
  const base = { id: uid(), ...style, start: roundPoint(primitive.start), end: roundPoint(primitive.end) }
  if (primitive.kind === 'line') return { ...base, type: 'line' } satisfies LineShape
  if (primitive.kind === 'arc') return { ...base, type: 'arc', mid: roundPoint(arcPoint(primitive, 0.5)) } satisfies ArcShape
  return { ...base, type: 'cubic', control1: roundPoint(primitive.control1), control2: roundPoint(primitive.control2) } satisfies CubicShape
}

/** Turn a polygon back into lines and true arcs, so a fallback is still editable. */
function polygonToPrimitives(polygon: Point[]): Primitive[] {
  const points = polygon.filter((point, index) => index === 0 || distance(point, polygon[index - 1]) > 1e-6)
  if (points.length > 1 && distance(points[0], points[points.length - 1]) > 1e-6) points.push(points[0])
  const result: Primitive[] = []
  let index = 0
  while (index < points.length - 1) {
    let end = index + 1
    let arc: ArcPrimitive | null = null
    for (let candidate = index + 4; candidate < points.length; candidate += 1) {
      const circle = circleThroughThreePoints(points[index], points[Math.floor((index + candidate) / 2)], points[candidate])
      if (!circle || circle.radius > 1e4) break
      const run = points.slice(index, candidate + 1)
      const longest = Math.max(...run.slice(1).map((point, i) => distance(point, run[i])))
      if (run.some((point) => Math.abs(distance(point, circle.center) - circle.radius) > 0.01) || longest > circle.radius * 0.35) break
      const from = angleOf(circle.center, points[index])
      const toMid = positive(angleOf(circle.center, run[Math.floor(run.length / 2)]) - from)
      const toEnd = positive(angleOf(circle.center, points[candidate]) - from)
      const sweep = toMid <= toEnd ? toEnd : toEnd - TAU
      if (Math.abs(sweep) > Math.PI * 1.5) break
      arc = { kind: 'arc', start: points[index], end: points[candidate], center: circle.center, radius: circle.radius, sweep }
      end = candidate
    }
    if (arc) {
      result.push(arc)
    } else {
      while (end + 1 < points.length && Math.abs(cross(unit(sub(points[end], points[index])), sub(points[end + 1], points[index]))) < 1e-3) end += 1
      result.push({ kind: 'line', start: points[index], end: points[end] })
    }
    index = end
  }
  return result
}

function outlineOf(primitives: Primitive[]): Point[] {
  return primitives.flatMap((primitive) => pointsOf(primitive).slice(0, -1))
}

export type OutlineOffsetResult = {
  created: Shape[]
  /** One polygon per resulting loop or run, for previews. */
  outlines: Point[][]
  closed: boolean
}

/**
 * Offset one detected chain. For a closed chain `side` 1 is outward and -1 is
 * inward; for an open one they are the two sides of the direction it was chained.
 */
export function offsetChain(chain: OutlineChain, shapes: Shape[], distanceMm: number, side: Side, style: OffsetStyle): OutlineOffsetResult | null {
  const amount = Math.abs(distanceMm)
  if (!Number.isFinite(amount) || amount < 1e-3) return null
  const byId = new Map(shapes.map((shape) => [shape.id, shape]))
  // The left-hand normal points into a loop with positive area.
  const shift = chain.isClosed && polygonArea(chain.polygon) > 0 ? -side * amount : side * amount
  const primitives = chain.segments.flatMap((segment) => {
    const shape = byId.get(segment.shapeId)
    return shape ? offsetPrimitives(shape, segment.reversed, shift) ?? [] : []
  })
  const joined = joinAll(primitives, chain.isClosed, amount)
  if (!chain.isClosed) {
    if (!joined) return null
    return { created: joined.map((entry) => toShape(entry, style)), outlines: [[...outlineOf(joined), joined[joined.length - 1].end]], closed: false }
  }

  // The polygon offset is slower to edit but never wrong about topology, so it
  // decides whether the exact answer can be trusted.
  const reference = offsetLoops(chain.polygon, side * amount)
  if (reference.length === 0) return null
  if (joined && reference.length === 1) {
    const outline = outlineOf(joined)
    const expected = Math.abs(polygonArea(reference[0]))
    const slack = 0.01 + 0.03 * chainLength(reference[0])
    if (Math.abs(Math.abs(polygonArea(outline)) - expected) <= slack) {
      return { created: joined.map((entry) => toShape(entry, style)), outlines: [outline], closed: true }
    }
  }
  return fromLoops(reference, style)
}

const offsetLoops = (polygon: Point[], amount: number) =>
  offsetPolygon(polygon, amount, 'miter', MITRE_LIMIT, 0.005).filter((loop) => loop.length > 2)

function fromLoops(loops: Point[][], style: OffsetStyle): OutlineOffsetResult {
  return { created: loops.flatMap(polygonToPrimitives).map((entry) => toShape(entry, style)), outlines: loops, closed: true }
}

/** Offset an area that no joined outline describes, such as one between crossing lines. */
export function offsetAreaPolygon(polygon: Point[], distanceMm: number, side: Side, style: OffsetStyle): OutlineOffsetResult | null {
  const amount = Math.abs(distanceMm)
  if (!Number.isFinite(amount) || amount < 1e-3) return null
  const loops = offsetLoops(polygon, side * amount)
  return loops.length > 0 ? fromLoops(loops, style) : null
}

function chainLength(polygon: Point[]) {
  return polygon.reduce((total, point, index) => total + distance(point, polygon[(index + 1) % polygon.length]), 0)
}

/** Which side of a chain the point is on, in the terms `offsetChain` uses. */
export function sideOfChain(chain: OutlineChain, point: Point): Side {
  if (chain.isClosed) return pointInPolygon(point, chain.polygon) ? -1 : 1
  let best = Number.POSITIVE_INFINITY
  let side: Side = 1
  for (let index = 1; index < chain.polygon.length; index += 1) {
    const a = chain.polygon[index - 1]
    const ab = sub(chain.polygon[index], a)
    const t = Math.min(1, Math.max(0, dot(sub(point, a), ab) / (dot(ab, ab) || 1)))
    const gap = distance(point, add(a, ab, t))
    if (gap < best) {
      best = gap
      side = cross(ab, sub(point, a)) >= 0 ? 1 : -1
    }
  }
  return side
}
