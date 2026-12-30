import type { ArcShape, LineShape, Point, Shape } from '../../cad/cad-types'
import { distance, round, uid } from '../../cad/cad-geometry'
import { cutCurvedCorner, isCorner } from './curved-corner'
import { shapeEnds, shapeSection } from './shape-intersections'

export type CornerStyle = 'round' | 'straight'

/** Ends closer than this belong to the same corner. */
const CORNER_TOLERANCE_MM = 0.15
/** A side trimmed shorter than this no longer exists. */
const USED_UP_MM = 1e-3

function infiniteLineIntersection(a: LineShape, b: LineShape): Point | null {
  const dax = a.end.x - a.start.x
  const day = a.end.y - a.start.y
  const dbx = b.end.x - b.start.x
  const dby = b.end.y - b.start.y
  const cross = dax * dby - day * dbx
  const scale = Math.hypot(dax, day) * Math.hypot(dbx, dby)
  if (scale < 1e-12 || Math.abs(cross) < scale * 1e-6) return null
  const t = ((b.start.x - a.start.x) * dby - (b.start.y - a.start.y) * dbx) / cross
  return { x: a.start.x + dax * t, y: a.start.y + day * t }
}

type LineEnd = 'start' | 'end'
const opposite = (end: LineEnd): LineEnd => (end === 'start' ? 'end' : 'start')

type CornerCut = {
  endA: LineEnd
  endB: LineEnd
  pointA: Point
  pointB: Point
  connector: ArcShape | LineShape
  /** What was actually used: smaller than asked for when the sides are short. */
  amountMm: number
}

/**
 * Work out one corner. Only the ends at the corner move; a stitch run or seam
 * reads a line's own direction, so neither line is ever turned round.
 */
function cutCorner(
  lineA: LineShape,
  lineB: LineShape,
  amountMm: number,
  style: CornerStyle,
  shareOfA: number,
  shareOfB: number,
): CornerCut | null {
  if (!Number.isFinite(amountMm) || amountMm <= 0) return null
  const corner = infiniteLineIntersection(lineA, lineB)
  if (!corner) return null
  const side = (line: LineShape) => {
    const end: LineEnd = distance(line.start, corner) < distance(line.end, corner) ? 'start' : 'end'
    const away = line[opposite(end)]
    const length = distance(away, corner)
    return { end, length, direction: { x: (away.x - corner.x) / length, y: (away.y - corner.y) / length } }
  }
  const a = side(lineA)
  const b = side(lineB)
  const room = Math.min(a.length * shareOfA, b.length * shareOfB)
  if (!(room > USED_UP_MM)) return null

  const half = Math.acos(Math.max(-1, Math.min(1, a.direction.x * b.direction.x + a.direction.y * b.direction.y))) / 2
  const perAmount = style === 'round' ? 1 / Math.tan(half) : 1
  const setback = Math.min(amountMm * perAmount, room)
  const amount = setback / perAmount
  const along = (direction: Point): Point => ({ x: round(corner.x + direction.x * setback), y: round(corner.y + direction.y * setback) })
  const pointA = along(a.direction)
  const pointB = along(b.direction)
  const base = { id: uid(), layerId: lineA.layerId, lineTypeId: lineA.lineTypeId, groupId: lineA.groupId, start: pointA, end: pointB }
  if (style === 'straight') {
    return { endA: a.end, endB: b.end, pointA, pointB, connector: { ...base, type: 'line' }, amountMm: amount }
  }
  // The arc's middle lies on the bisector, between the corner and the centre.
  const bisector = { x: a.direction.x + b.direction.x, y: a.direction.y + b.direction.y }
  const length = Math.hypot(bisector.x, bisector.y)
  const reach = amount / Math.sin(half) - amount
  const mid = { x: round(corner.x + (bisector.x / length) * reach), y: round(corner.y + (bisector.y / length) * reach) }
  return { endA: a.end, endB: b.end, pointA, pointB, connector: { ...base, type: 'arc', mid }, amountMm: amount }
}

/**
 * Round one corner with an exact radius. Null when the lines are parallel or too
 * short for it; `applyCorners` shrinks the radius instead.
 */
export function filletCorner(
  lineA: LineShape,
  lineB: LineShape,
  radiusMm: number,
): { trimmedA: LineShape; trimmedB: LineShape; arc: ArcShape } | null {
  const cut = cutCorner(lineA, lineB, radiusMm, 'round', 1, 1)
  if (!cut || cut.amountMm < radiusMm - 1e-9 || cut.connector.type !== 'arc') return null
  return {
    trimmedA: { ...lineA, [cut.endA]: cut.pointA },
    trimmedB: { ...lineB, [cut.endB]: cut.pointB },
    arc: cut.connector,
  }
}

export type CornerBatchResult = {
  /** Every supplied shape that is left, trimmed where one of its corners was cut. */
  trimmedById: Map<string, Shape>
  /** Sides the corners used up completely. */
  removedIds: Set<string>
  connectors: Array<ArcShape | LineShape>
  appliedCornerCount: number
  /** The smallest amount used, when a side was too short for the one asked for. */
  reducedToMm: number | null
}

type Corner = { a: Shape; endA: LineEnd; b: Shape; endB: LineEnd }

/**
 * Round or cut every corner where two of the supplied shapes meet. Two straight
 * lines that do not touch are first extended to their crossing, so a pair picked by
 * hand works with a gap between them. An amount too large for a side is shrunk to
 * fit; a side with a corner at each end gives half its length to each.
 */
export function applyCorners(shapes: Shape[], amountMm: number, style: CornerStyle): CornerBatchResult {
  const corners: Corner[] = []
  const usedEnds = new Set<string>()
  const cornersOn = new Map<string, number>()
  const add = (corner: Corner) => {
    corners.push(corner)
    for (const { id } of [corner.a, corner.b]) cornersOn.set(id, (cornersOn.get(id) ?? 0) + 1)
  }
  const endsOf = (shape: Shape) => {
    const ends = shapeEnds(shape)
    return ends ? ([['start', ends[0]], ['end', ends[1]]] as Array<[LineEnd, Point]>) : []
  }
  for (let i = 0; i < shapes.length; i += 1) {
    for (let j = i + 1; j < shapes.length; j += 1) {
      const a = shapes[i]
      const b = shapes[j]
      for (const [endA, atA] of endsOf(a)) {
        for (const [endB, atB] of endsOf(b)) {
          const keys = [`${a.id}:${endA}`, `${b.id}:${endB}`]
          if (distance(atA, atB) > CORNER_TOLERANCE_MM || keys.some((key) => usedEnds.has(key))) continue
          if (a.type === 'line' && b.type === 'line' ? !infiniteLineIntersection(a, b) : !isCorner(a, endA, b, endB)) continue
          for (const key of keys) usedEnds.add(key)
          add({ a, endA, b, endB })
        }
      }
    }
  }
  if (corners.length === 0 && shapes.length === 2) {
    const [a, b] = shapes
    if (a.type === 'line' && b.type === 'line' && infiniteLineIntersection(a, b)) add({ a, endA: 'end', b, endB: 'start' })
  }

  const working = new Map(shapes.map((shape) => [shape.id, shape]))
  /** What is left of each curve, as positions along the original. */
  const kept = new Map<string, [number, number]>()
  const trim = (shape: Shape, end: LineEnd, t: number, point: Point) => {
    if (shape.type === 'line') {
      working.set(shape.id, { ...(working.get(shape.id) as LineShape), [end]: point })
      return
    }
    const [from, to] = kept.get(shape.id) ?? [0, 1]
    const range: [number, number] = end === 'start' ? [t, to] : [from, t]
    kept.set(shape.id, range)
    working.set(shape.id, shapeSection(shape, ...range))
  }
  const connectors: Array<ArcShape | LineShape> = []
  let reducedToMm: number | null = null
  for (const { a, endA, b, endB } of corners) {
    const shareA = 1 / cornersOn.get(a.id)!
    const shareB = 1 / cornersOn.get(b.id)!
    let amount: number
    if (a.type === 'line' && b.type === 'line') {
      const cut = cutCorner(a, b, amountMm, style, shareA, shareB)
      if (!cut) continue
      trim(a, cut.endA, 0, cut.pointA)
      trim(b, cut.endB, 0, cut.pointB)
      connectors.push(cut.connector)
      amount = cut.amountMm
    } else {
      const cut = cutCurvedCorner(a, endA, b, endB, amountMm, style, shareA, shareB)
      if (!cut) continue
      trim(a, endA, cut.tA, cut.pointA)
      trim(b, endB, cut.tB, cut.pointB)
      connectors.push(cut.connector)
      amount = cut.amountMm
    }
    if (amount < amountMm - 1e-6) reducedToMm = Math.min(reducedToMm ?? Infinity, amount)
  }
  const removedIds = new Set<string>()
  for (const [id, shape] of working) {
    if (shape.type === 'line' && distance(shape.start, shape.end) <= USED_UP_MM) {
      removedIds.add(id)
      working.delete(id)
    }
  }
  return { trimmedById: working, removedIds, connectors, appliedCornerCount: connectors.length, reducedToMm }
}
