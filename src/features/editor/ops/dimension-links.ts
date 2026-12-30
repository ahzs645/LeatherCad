import type { DimensionAnchor, DimensionLine, FoldLine, HardwareMarker, Point, Shape } from '../cad/cad-types'
import { uid } from '../cad/cad-geometry'
import { circleThroughThreePoints, evaluateShapeAt } from './geometry/path-core'
import { nearestOnShape, shapeCrossings, shapeEnds } from './geometry/shape-intersections'

/**
 * Keeps dimensions on what they measure. The document reducer runs
 * `followDimensions` after every change of the drawing, so the stored points are
 * always current and no edit has to know that dimensions exist.
 */

const SAME_POINT_MM = 1e-6
const ON_SHAPE_MM = 1e-4

type Marker = { id: string; type: 'marker'; point: Point }
/** Anything a dimension can hold on to. */
export type DimensionTarget = Shape | Marker

export function dimensionTargets(shapes: Shape[], foldLines: FoldLine[] = [], markers: HardwareMarker[] = []): DimensionTarget[] {
  return [
    ...shapes,
    ...foldLines.map((fold): Shape => ({ id: fold.id, type: 'line', layerId: '', lineTypeId: '', start: fold.start, end: fold.end })),
    ...markers.map((marker): Marker => ({ id: marker.id, type: 'marker', point: marker.point })),
  ]
}

const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const samePoint = (a: Point, b: Point) => gap(a, b) <= SAME_POINT_MM

/** Centre and radius of a circle or arc, or null when the shape is not round. */
export function roundOf(target: DimensionTarget | undefined): { center: Point; radius: number } | null {
  if (target?.type === 'arc') return circleThroughThreePoints(target.start, target.mid, target.end)
  if (target?.type === 'ellipse' && Math.abs(target.radiusX - target.radiusY) <= 1e-6 * target.radiusX) return { center: target.center, radius: target.radiusX }
  return null
}

export const isFullCircle = (target: DimensionTarget | undefined) => target?.type === 'ellipse' && shapeEnds(target) === null

function centerOf(target: DimensionTarget): Point | null {
  if (target.type === 'marker') return target.point
  return target.type === 'ellipse' ? target.center : roundOf(target)?.center ?? null
}

function anchorPoint(anchor: DimensionAnchor, targets: ReadonlyMap<string, DimensionTarget>): { point: Point; anchor: DimensionAnchor } | null {
  const target = targets.get(anchor.shapeId)
  if (!target) return null
  if (anchor.at === 'center') {
    const point = centerOf(target)
    return point && { point, anchor }
  }
  if (target.type === 'marker') return null
  if (anchor.at === 'along') return { point: evaluateShapeAt(target, anchor.t), anchor }
  const other = targets.get(anchor.otherShapeId)
  if (!other || other.type === 'marker') return null
  const crossing = shapeCrossings(target, other).sort((a, b) => Math.abs(a.ta - anchor.t) - Math.abs(b.ta - anchor.t))[0]
  if (!crossing) return null
  return { point: crossing.point, anchor: Math.abs(crossing.ta - anchor.t) < 1e-9 ? anchor : { ...anchor, t: crossing.ta } }
}

/** Places worth holding on to at `point`, best first: ends, then middles and centres, crossings, then anywhere along a line. */
export function anchorsAt(point: Point, targets: DimensionTarget[]): DimensionAnchor[] {
  const found: Array<{ rank: number; anchor: DimensionAnchor }> = []
  const near: Shape[] = []
  for (const target of targets) {
    if (target.type === 'text') continue
    const center = centerOf(target)
    if (center && gap(center, point) <= ON_SHAPE_MM) found.push({ rank: 1, anchor: { shapeId: target.id, at: 'center' } })
    if (target.type === 'marker') continue
    const at = nearestOnShape(target, point)
    if (at.distance > ON_SHAPE_MM) continue
    near.push(target)
    const whole = [0, 0.5, 1].find((t) => gap(evaluateShapeAt(target, t), point) <= ON_SHAPE_MM)
    const isEnd = whole !== undefined && whole !== 0.5 && shapeEnds(target) !== null
    found.push({ rank: isEnd ? 0 : whole === undefined ? 3 : 1, anchor: { shapeId: target.id, at: 'along', t: whole ?? at.t } })
  }
  for (let i = 0; i < near.length; i += 1) {
    for (let j = i + 1; j < near.length; j += 1) {
      const crossing = shapeCrossings(near[i], near[j]).find((entry) => gap(entry.point, point) <= ON_SHAPE_MM)
      if (crossing) found.push({ rank: 2, anchor: { shapeId: near[i].id, at: 'crossing', otherShapeId: near[j].id, t: crossing.ta } })
    }
  }
  return found.sort((a, b) => a.rank - b.rank).map((entry) => entry.anchor)
}

/** What the two ends are on. Where shapes meet, both ends go to the same shape if they can. */
export function linkEnds(start: Point, end: Point, targets: DimensionTarget[]): Pick<DimensionLine, 'startAnchor' | 'endAnchor'> {
  const starts = anchorsAt(start, targets)
  const ends = anchorsAt(end, targets)
  const isLoosePlace = (anchor: DimensionAnchor) => anchor.at === 'along' && ![0, 0.5, 1].includes(anchor.t)
  const shared = starts.find((anchor) => !isLoosePlace(anchor) && ends.some((other) => other.shapeId === anchor.shapeId && !isLoosePlace(other)))
  const pick = (anchors: DimensionAnchor[]) => (shared && anchors.find((anchor) => anchor.shapeId === shared.shapeId)) ?? anchors[0]
  return { startAnchor: pick(starts), endAnchor: pick(ends) }
}

const linkedIds = (dim: DimensionLine) =>
  [dim.startAnchor, dim.endAnchor].flatMap((anchor) => (anchor ? [anchor.shapeId, ...(anchor.at === 'crossing' ? [anchor.otherShapeId] : [])] : []))

/** Is the dimension only about these shapes? */
export function measuresOnly(dim: DimensionLine, shapeIds: ReadonlySet<string>): boolean {
  const ids = linkedIds(dim)
  return ids.length > 0 && ids.every((id) => shapeIds.has(id))
}

/** The dimension with its ends on renamed shapes. An end whose shape is not in the list becomes a fixed point. */
export function relinkDimension(dim: DimensionLine, newIds: ReadonlyMap<string, string>): DimensionLine {
  if (!dim.startAnchor && !dim.endAnchor) return dim
  const relink = (anchor: DimensionAnchor | undefined): DimensionAnchor | undefined => {
    const shapeId = anchor && newIds.get(anchor.shapeId)
    if (!shapeId) return undefined
    if (anchor.at !== 'crossing') return { ...anchor, shapeId }
    const otherShapeId = newIds.get(anchor.otherShapeId)
    return otherShapeId ? { ...anchor, shapeId, otherShapeId } : undefined
  }
  const { startAnchor: oldStart, endAnchor: oldEnd, ...rest } = dim
  const startAnchor = relink(oldStart)
  const endAnchor = relink(oldEnd)
  const lost = (oldStart && !startAnchor) || (oldEnd && !endAnchor)
  return { ...rest, ...(startAnchor ? { startAnchor } : {}), ...(endAnchor ? { endAnchor } : {}), ...(lost ? { loose: true } : {}) }
}

const acrossLine = (dim: Pick<DimensionLine, 'kind' | 'start' | 'end'>): Point => {
  if (dim.kind === 'horizontal') return { x: 0, y: 1 }
  if (dim.kind === 'vertical') return { x: 1, y: 0 }
  const length = gap(dim.start, dim.end) || 1
  return { x: -(dim.end.y - dim.start.y) / length, y: (dim.end.x - dim.start.x) / length }
}

type CopyOptions = {
  /** Where a point of the original is in the copy. */
  place?: (point: Point) => Point
  layerId?: string | null
}

/** Copies of the dimensions on copied shapes, holding on to the copies. Dimensions that also measure something else stay behind. */
export function copyDimensions(dims: DimensionLine[], copyOf: ReadonlyMap<string, string>, { place = (point) => ({ ...point }), layerId }: CopyOptions = {}): DimensionLine[] {
  const ids = new Set(copyOf.keys())
  return dims.filter((dim) => measuresOnly(dim, ids)).map((dim) => {
    const start = place(dim.start)
    const copy = { ...relinkDimension(dim, copyOf), id: uid(), start, end: place(dim.end), ...(dim.labelPoint ? { labelPoint: place(dim.labelPoint) } : {}), ...(layerId ? { layerId } : {}) }
    if (dim.kind === 'diameter' || dim.kind === 'radius') return copy
    // Measured afresh, so that a mirrored copy keeps its number on the matching side.
    const across = acrossLine(dim)
    const onLine = place({ x: dim.start.x + across.x * dim.offsetMm, y: dim.start.y + across.y * dim.offsetMm })
    const side = acrossLine(copy)
    const offsetMm = (onLine.x - start.x) * side.x + (onLine.y - start.y) * side.y
    return { ...copy, offsetMm: Math.abs(offsetMm - dim.offsetMm) < 1e-9 ? dim.offsetMm : offsetMm }
  })
}

/** Ends and centres that a dimension could move over to. */
const holds = (target: DimensionTarget): Array<{ point: Point; anchor: DimensionAnchor }> => {
  if (target.type === 'text') return []
  const center = centerOf(target)
  const ends = target.type === 'marker' ? null : shapeEnds(target)
  return [
    ...(ends ?? []).map((point, index) => ({ point, anchor: { shapeId: target.id, at: 'along' as const, t: index } })),
    ...(center ? [{ point: center, anchor: { shapeId: target.id, at: 'center' as const } }] : []),
  ]
}

type Change = {
  before: ReadonlyMap<string, DimensionTarget>
  after: ReadonlyMap<string, DimensionTarget>
  /** Shapes that appeared in this change, and those that were altered. */
  added: DimensionTarget[]
  altered: DimensionTarget[]
}

/** The end after a change: where its anchor went, or what took its place. */
function followEnd(anchor: DimensionAnchor, was: Point, change: Change): { point: Point; anchor: DimensionAnchor; loose: boolean } {
  const now = anchorPoint(anchor, change.after)
  if (now && samePoint(now.point, was)) return { ...now, point: was, loose: false }
  const old = change.before.get(anchor.shapeId)
  const next = change.after.get(anchor.shapeId)
  // Trimming or lengthening one end leaves the rest of the line where it was, and a point on it too.
  if (anchor.at === 'along' && ![0, 0.5, 1].includes(anchor.t) && old && old.type !== 'marker') {
    const sameEnd = next && next.type !== 'marker' && [0, 1].some((t) => samePoint(evaluateShapeAt(next, t), evaluateShapeAt(old, t)))
    for (const target of sameEnd || !next ? [...(next ? [next] : []), ...change.added] : []) {
      if (target.type === 'marker' || target.type === 'text') continue
      const on = nearestOnShape(target, was)
      if (on.distance <= ON_SHAPE_MM) return { point: was, anchor: { shapeId: target.id, at: 'along', t: on.t }, loose: false }
    }
  }
  // Cutting a line keeps its id on one part only: the other end is on the new part.
  if (old) {
    const takers = next ? change.added : [...change.added, ...change.altered]
    for (const target of takers) {
      const place = holds(target).find((entry) => samePoint(entry.point, was) && (anchor.at === 'center') === (entry.anchor.at === 'center'))
      if (place) return { ...place, loose: false }
    }
  }
  if (!now) return { point: was, anchor, loose: true }
  // A path turned round runs the other way over the same ground.
  if (anchor.at === 'along' && anchor.t !== 0.5 && old && next && old.type !== 'marker' && next.type !== 'marker') {
    const turned = evaluateShapeAt(next, 1 - anchor.t)
    if (samePoint(turned, was) && samePoint(now.point, evaluateShapeAt(old, 1 - anchor.t))) return { point: was, anchor: { ...anchor, t: 1 - anchor.t }, loose: false }
  }
  return { ...now, loose: false }
}

/** Diameters and radii: the angle stays, the rest comes from the circle. */
function followRound(dim: DimensionLine, change: Change): DimensionLine {
  const anchor = dim.startAnchor
  if (!anchor) return dim
  const target = change.after.get(anchor.shapeId)
  const circle = roundOf(target)
  if (!target || target.type === 'marker' || !circle) {
    const old = change.before.get(anchor.shapeId)
    if (target?.type !== 'ellipse' || old?.type !== 'ellipse') return dim.loose ? dim : { ...dim, loose: true }
    // Stretched out of round: it has no one diameter, so measure across the same two places.
    const places = [dim.kind === 'radius' ? null : nearestOnShape(old, dim.start).t, nearestOnShape(old, dim.end).t] as const
    return {
      ...dim, kind: 'aligned', offsetMm: 0, loose: undefined,
      startAnchor: places[0] === null ? anchor : { shapeId: anchor.shapeId, at: 'along', t: places[0] },
      endAnchor: { shapeId: anchor.shapeId, at: 'along', t: places[1] },
      start: places[0] === null ? target.center : evaluateShapeAt(target, places[0]),
      end: evaluateShapeAt(target, places[1]),
    }
  }
  const length = gap(dim.start, dim.end) || 1
  let direction = { x: (dim.end.x - dim.start.x) / length, y: (dim.end.y - dim.start.y) / length }
  if (dim.kind === 'radius' && shapeEnds(target)) {
    // An arc is only part of its circle: point at the part that is there.
    const aim = { x: circle.center.x + direction.x * circle.radius, y: circle.center.y + direction.y * circle.radius }
    const on = nearestOnShape(target, aim)
    if (on.distance > ON_SHAPE_MM) {
      const mid = evaluateShapeAt(target, 0.5)
      direction = { x: (mid.x - circle.center.x) / circle.radius, y: (mid.y - circle.center.y) / circle.radius }
    }
  }
  const end = { x: circle.center.x + direction.x * circle.radius, y: circle.center.y + direction.y * circle.radius }
  const start = dim.kind === 'radius' ? circle.center : { x: circle.center.x - direction.x * circle.radius, y: circle.center.y - direction.y * circle.radius }
  if (samePoint(start, dim.start) && samePoint(end, dim.end)) return dim.loose ? { ...dim, loose: undefined } : dim
  return { ...dim, start, end, loose: undefined }
}

/** Did the change mirror the drawing? Then what stood outside a line must still stand outside. */
function wasMirrored(change: Change, ids: string[]): boolean {
  const pairs: Array<[Point, Point]> = []
  const collect = (target: DimensionTarget) => {
    const old = change.before.get(target.id)
    if (!old || old.type === 'marker' || target.type === 'marker' || old.type !== target.type || target.type === 'text' || old.type === 'text') return
    for (const t of [0, 0.3, 0.5, 1]) pairs.push([evaluateShapeAt(old, t), evaluateShapeAt(target, t)])
  }
  if (!ids.every((id) => change.altered.some((target) => target.id === id))) return false
  for (const target of change.altered) {
    if (pairs.length > 400) break
    collect(target)
  }
  const [first] = pairs
  if (!first) return false
  const far = pairs.reduce((best, pair) => (gap(pair[0], first[0]) > gap(best[0], first[0]) ? pair : best), first)
  const cross = (side: 0 | 1, pair: [Point, Point]) => (far[side].x - first[side].x) * (pair[side].y - first[side].y) - (far[side].y - first[side].y) * (pair[side].x - first[side].x)
  const third = pairs.reduce((best, pair) => (Math.abs(cross(0, pair)) > Math.abs(cross(0, best)) ? pair : best), first)
  const reach = gap(far[0], first[0])
  if (reach < 1e-6 || Math.abs(cross(0, third)) < 1e-6 * reach * reach) return false
  // Only a mirror image counts, not a corner dragged across to the other side.
  const scale = gap(far[1], first[1]) / reach
  const kept = [[first, third], [far, third]].every(([a, b]) => Math.abs(gap(a[1], b[1]) - scale * gap(a[0], b[0])) <= 1e-6 * (1 + reach))
  return kept && scale > 1e-6 && cross(0, third) * cross(1, third) < 0
}

/**
 * Dimensions after the drawing changed from `before` to `after`. Returns the same
 * array when nothing moved. A dimension whose shape is gone keeps its last points
 * and becomes loose; undo brings the shape back and the link with it.
 */
export function followDimensions(dims: DimensionLine[], before: DimensionTarget[], after: DimensionTarget[]): DimensionLine[] {
  if (!dims.some((dim) => dim.startAnchor || dim.endAnchor)) return dims
  const beforeById = new Map(before.map((target) => [target.id, target]))
  const afterById = new Map(after.map((target) => [target.id, target]))
  const change: Change = {
    before: beforeById,
    after: afterById,
    added: after.filter((target) => !beforeById.has(target.id)),
    altered: after.filter((target) => {
      const old = beforeById.get(target.id)
      return old !== undefined && old !== target
    }),
  }
  let changed = false
  const next = dims.map((dim) => {
    if (!dim.startAnchor && !dim.endAnchor) return dim
    const followed = dim.kind === 'diameter' || dim.kind === 'radius' ? followRound(dim, change) : followLine(dim, change)
    if (followed !== dim) changed = true
    return followed
  })
  return changed ? next : dims
}

function followLine(dim: DimensionLine, change: Change): DimensionLine {
  const start = dim.startAnchor && followEnd(dim.startAnchor, dim.start, change)
  const end = dim.endAnchor && followEnd(dim.endAnchor, dim.end, change)
  const loose = Boolean(start?.loose || end?.loose)
  const same = (!start || (start.anchor === dim.startAnchor && start.point === dim.start)) && (!end || (end.anchor === dim.endAnchor && end.point === dim.end))
  if (same && loose === Boolean(dim.loose)) return dim
  const next: DimensionLine = {
    ...dim,
    ...(start ? { start: start.point, startAnchor: start.anchor } : {}),
    ...(end ? { end: end.point, endAnchor: end.anchor } : {}),
    loose: loose || undefined,
  }
  const moved = !samePoint(next.start, dim.start) || !samePoint(next.end, dim.end)
  if (moved && dim.offsetMm !== 0 && start && end && !loose && wasMirrored(change, linkedIds(dim))) {
    // Straight across or up, the gap is measured in page directions, so only one mirror turns it.
    const flips = dim.kind === 'horizontal' || dim.kind === 'vertical' ? mirroredAcross(dim, next) : true
    if (flips) next.offsetMm = -dim.offsetMm
  }
  return next
}

/** A flat dimension's gap turns only when the mirror swapped the side it stands on. */
function mirroredAcross(dim: DimensionLine, next: DimensionLine): boolean {
  const axis = dim.kind === 'horizontal' ? 'x' : 'y'
  // Left and right swapped and the gap above stays above; otherwise the mirror turned it over.
  return Math.sign(dim.end[axis] - dim.start[axis]) === Math.sign(next.end[axis] - next.start[axis])
}
