import type { ArcShape, LineShape, Point, Shape } from '../../cad/cad-types'
import { uid } from '../../cad/cad-geometry'
import type { CornerStyle } from './corner-ops'
import { evaluateShapeAt } from './path-core'
import { nearestOnShape } from './shape-intersections'

export type ShapeEnd = 'start' | 'end'

export type CurvedCorner = {
  /** Where each side now stops, as a position along it and as a point. */
  tA: number
  tB: number
  pointA: Point
  pointB: Point
  connector: ArcShape | LineShape
  amountMm: number
}

const STEPS = 48
const HALVINGS = 44
/** Sides this close to one straight run or lying on each other have no corner to cut. */
const FLAT_SINE = 0.02

type Side = {
  /** Positions measured from the corner: 0 there, 1 at the far end. */
  at: (distance: number) => Point
  /** Unit direction away from the corner. */
  away: (distance: number) => Point
  toT: (distance: number) => number
}

function side(shape: Shape, end: ShapeEnd): Side {
  const toT = (distance: number) => (end === 'start' ? distance : 1 - distance)
  const at = (distance: number) => evaluateShapeAt(shape, toT(distance))
  return {
    at,
    toT,
    away: (distance) => {
      const from = at(Math.max(0, distance - 1e-5))
      const to = at(Math.min(1, distance + 1e-5))
      const length = Math.hypot(to.x - from.x, to.y - from.y) || 1
      return { x: (to.x - from.x) / length, y: (to.y - from.y) / length }
    },
  }
}

export function isCorner(a: Shape, endA: ShapeEnd, b: Shape, endB: ShapeEnd): boolean {
  const from = side(a, endA).away(0)
  const to = side(b, endB).away(0)
  return Math.abs(from.x * to.y - from.y * to.x) > FLAT_SINE
}

/** The first position where `reached` turns true, or null when it never does. */
function firstWhere(limit: number, reached: (distance: number) => boolean): number | null {
  let low = 0
  for (let step = 1; step <= STEPS; step += 1) {
    const high = (limit * step) / STEPS
    if (!reached(high)) {
      low = high
      continue
    }
    let near = low
    let far = high
    for (let round = 0; round < HALVINGS; round += 1) {
      const middle = (near + far) / 2
      if (reached(middle)) far = middle
      else near = middle
    }
    return (near + far) / 2
  }
  return null
}

/**
 * One corner where at least one side is curved. The rounding circle rolls away from
 * the corner along the first side until it clears the second, which works for any
 * curve. An amount too large for a side is shrunk until it fits.
 */
export function cutCurvedCorner(
  a: Shape, endA: ShapeEnd, b: Shape, endB: ShapeEnd,
  amountMm: number, style: CornerStyle, shareOfA: number, shareOfB: number,
): CurvedCorner | null {
  if (!(amountMm > 0) || !isCorner(a, endA, b, endB)) return null
  const sideA = side(a, endA)
  const sideB = side(b, endB)
  const corner = sideA.at(0)
  const gap = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.y - q.y)
  const base = { id: uid(), layerId: a.layerId, lineTypeId: a.lineTypeId, groupId: a.groupId }

  if (style === 'straight') {
    const reach = (one: Side, share: number, amount: number) => firstWhere(share, (distance) => gap(one.at(distance), corner) >= amount)
    const attempt = (amount: number): CurvedCorner | null => {
      const onA = reach(sideA, shareOfA, amount)
      const onB = reach(sideB, shareOfB, amount)
      if (onA === null || onB === null) return null
      const pointA = sideA.at(onA)
      const pointB = sideB.at(onB)
      return { tA: sideA.toT(onA), tB: sideB.toT(onB), pointA, pointB, connector: { ...base, type: 'line', start: pointA, end: pointB }, amountMm: amount }
    }
    return largest(amountMm, attempt)
  }

  const directionA = sideA.away(0)
  const directionB = sideB.away(0)
  const turn = Math.sign(directionA.x * directionB.y - directionA.y * directionB.x)
  const attempt = (radius: number): CurvedCorner | null => {
    const centreAt = (distance: number) => {
      const on = sideA.at(distance)
      const away = sideA.away(distance)
      return { x: on.x - turn * away.y * radius, y: on.y + turn * away.x * radius }
    }
    const onA = firstWhere(shareOfA, (distance) => nearestOnShape(b, centreAt(distance)).distance >= radius)
    if (onA === null) return null
    const centre = centreAt(onA)
    const touch = nearestOnShape(b, centre)
    const onB = endB === 'start' ? touch.t : 1 - touch.t
    // At the very end of the side the circle only passes its tip, without touching along it.
    if (onB > shareOfB || onB <= 0 || onB >= 1 - 1e-9) return null
    const pointA = sideA.at(onA)
    const bisector = { x: (pointA.x + touch.point.x) / 2 - centre.x, y: (pointA.y + touch.point.y) / 2 - centre.y }
    const length = Math.hypot(bisector.x, bisector.y)
    if (length < 1e-9) return null
    const mid = { x: centre.x + (bisector.x / length) * radius, y: centre.y + (bisector.y / length) * radius }
    return { tA: sideA.toT(onA), tB: touch.t, pointA, pointB: touch.point, connector: { ...base, type: 'arc', start: pointA, mid, end: touch.point }, amountMm: radius }
  }
  return largest(amountMm, attempt)
}

function largest(wanted: number, attempt: (amount: number) => CurvedCorner | null): CurvedCorner | null {
  const whole = attempt(wanted)
  if (whole) return whole
  let best: CurvedCorner | null = null
  let low = 0
  let high = wanted
  for (let round = 0; round < 14; round += 1) {
    const middle = (low + high) / 2
    const found = attempt(middle)
    if (found) {
      best = found
      low = middle
    } else high = middle
  }
  return best
}
