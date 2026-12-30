import { circlesTouchingThree, circlesTouchingTwo, commonTangents, isTangentCircle, type TangentTarget, type TouchingCircle } from '@atelier/geometry'

import { distance, round, uid } from '../cad/cad-geometry'
import type { FoldLine, LineShape, Point, Shape } from '../cad/cad-types'
import { circleThroughThreePoints } from './geometry/path-core'
import { nearestOnShape, shapeEnds } from './geometry/shape-intersections'
import type { PointingAim, PointingContext, PointingPick } from './pointing-commands'
import { pickNearestShape } from './shape-picking'

const at = (point: Point): Point => ({ x: round(point.x), y: round(point.y) })

/** The circle or endless line a shape lies on, or null for a free curve or an oval. */
export function tangentTarget(shape: Shape | FoldLine): TangentTarget | null {
  if (!('type' in shape) || shape.type === 'line') return { a: shape.start, b: shape.end }
  if (shape.type === 'arc') {
    const circle = circleThroughThreePoints(shape.start, shape.mid, shape.end)
    return circle ?? { a: shape.start, b: shape.end }
  }
  if (shape.type === 'ellipse' && Math.abs(shape.radiusX - shape.radiusY) < 1e-6) {
    return { center: shape.center, radius: Math.abs(shape.radiusX) }
  }
  return null
}

const WANTED = {
  line: { picks: 2, first: 'Click a circle, arc or line end', next: 'Click the second circle, arc or line end' },
  radius: { picks: 2, first: 'Click a line, arc or circle', next: 'Click the second one' },
  three: { picks: 3, first: 'Click a line, arc or circle', next: 'Click the next one' },
} as const

/** The part of a touching circle between its touch points, going the short way round. */
function touchingArc(circle: TouchingCircle): { start: Point; mid: Point; end: Point } | null {
  const angles = circle.touches.map((touch) => Math.atan2(touch.y - circle.center.y, touch.x - circle.center.x)).sort((a, b) => a - b)
  // Leave out the widest gap; what is left holds every touch point.
  let widest = 0
  for (let index = 1; index < angles.length; index += 1) {
    const gap = (i: number) => (i === 0 ? angles[0] + Math.PI * 2 - angles[angles.length - 1] : angles[i] - angles[i - 1])
    if (gap(index) > gap(widest)) widest = index
  }
  const from = angles[widest]
  const until = angles[(widest + angles.length - 1) % angles.length]
  const sweep = ((until - from) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2)
  if (sweep < 1e-6) return null
  const on = (angle: number) => at({ x: circle.center.x + Math.cos(angle) * circle.radius, y: circle.center.y + Math.sin(angle) * circle.radius })
  return { start: on(from), mid: on(from + sweep / 2), end: on(from + sweep) }
}

/** Tangents: pick two or three things, then click the solution wanted. More can be clicked after it. */
export function aimTangent(context: PointingContext): PointingAim {
  const { point, preferences } = context
  const mode = preferences.tangentMode
  const wanted = WANTED[mode]
  const byId = new Map<string, Shape | FoldLine>([...context.foldLines, ...context.shapes].map((shape) => [shape.id, shape]))

  const resolve = (pick: PointingPick): { target: TangentTarget; shape: Shape | null } | null => {
    if (!pick.shapeId) return { target: { center: pick.point, radius: 0 }, shape: null }
    const shape = byId.get(pick.shapeId)
    const target = shape && tangentTarget(shape)
    return target ? { target, shape: 'type' in shape ? shape : null } : null
  }
  const resolved = context.picks.slice(0, wanted.picks).map(resolve)
  // A picked line may have been deleted since.
  const picked = resolved.filter((entry) => entry !== null)
  const marked = picked.flatMap((entry) => entry.shape ?? [])

  if (picked.length < wanted.picks) {
    const message = picked.length === 0 ? wanted.first : wanted.next
    if (!point) return { message, marked }
    const end = context.shapes.flatMap((shape) => shapeEnds(shape) ?? [])
      .filter((candidate) => distance(candidate, point) <= context.reachMm * 0.6)
      .sort((a, b) => distance(a, point) - distance(b, point))[0]
    // A straight line has a tangent only from its end; for a touching circle the line itself is meant.
    if (end && mode === 'line') return { message: 'From this point', marked, pick: { point: end, shapeId: null } }
    const folds = context.foldLines.map((fold): LineShape => ({ id: fold.id, type: 'line', layerId: '', lineTypeId: '', start: fold.start, end: fold.end }))
    const near = pickNearestShape([...context.shapes.filter((shape) => shape.type !== 'text'), ...folds], point, context.reachMm)?.shape
    if (!near || context.picks.some((pick) => pick.shapeId === near.id)) return { message, marked }
    const target = tangentTarget(near)
    if (!target) return { message: 'Only straight lines, circles and arcs can be used here', marked }
    if (mode === 'line' && !isTangentCircle(target)) return { message: 'Click one end of this line instead', marked }
    return { message: 'Use this', marked: [...marked, near], pick: { point: nearestOnShape(near, point).point, shapeId: near.id } }
  }

  const style = { layerId: context.layerId, lineTypeId: context.lineTypeId }
  const targets = picked.map((entry) => entry.target)
  const circles = (found: TouchingCircle[]): Shape[] => found.map((circle, index) => {
    const arc = preferences.tangentArcOnly ? touchingArc(circle) : null
    return arc
      ? { id: `tangent-${index}`, type: 'arc', ...style, ...arc }
      : { id: `tangent-${index}`, type: 'ellipse', ...style, center: circle.center, radiusX: circle.radius, radiusY: circle.radius, rotationDeg: 0, startAngleDeg: 0, sweepDeg: 360 }
  })
  let solutions: Shape[]
  let none: string
  if (mode === 'line') {
    const [first, second] = targets
    solutions = isTangentCircle(first) && isTangentCircle(second)
      ? commonTangents(first, second).map((line, index) => ({ id: `tangent-${index}`, type: 'line', ...style, start: at(line.start), end: at(line.end) }))
      : []
    none = 'No straight line touches both: one lies inside the other'
  } else if (mode === 'radius') {
    solutions = circles(circlesTouchingTwo(targets[0], targets[1], preferences.tangentRadiusMm))
    none = `No circle of ${Number(preferences.tangentRadiusMm.toFixed(2))} mm reaches both. Try a larger radius`
  } else {
    solutions = circles(circlesTouchingThree([targets[0], targets[1], targets[2]]))
    none = 'No circle touches all three'
  }
  if (solutions.length === 0) return { message: none, marked }
  const best = point && solutions
    .map((shape) => ({ shape, gap: nearestOnShape(shape, point).distance }))
    .sort((a, b) => a.gap - b.gap)[0].shape
  const size = !best ? '' : best.type === 'line'
    ? `, ${Number(distance(best.start, best.end).toFixed(2))} mm long`
    : best.type === 'ellipse' ? `, radius ${Number(best.radiusX.toFixed(2))} mm` : ''
  const count = `${solutions.length} ${solutions.length === 1 ? 'answer' : 'answers'}`
  return {
    message: `${count}${size}: click the one to keep`,
    preview: solutions,
    marked: best ? [...marked, best] : marked,
    ...(best ? {
      done: 'Tangent added. Click another, or press Escape to pick again',
      keepPicks: true,
      change: { shapes: (previous) => [...previous, { ...best, id: uid() }] },
    } : {}),
  }
}
