import type { ArcShape, LineShape, Point } from '../../cad/cad-types'
import { distance, round, uid } from '../../cad/cad-geometry'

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
  /** Every supplied line that is left, trimmed where one of its corners was cut. */
  trimmedLinesById: Map<string, LineShape>
  /** Sides the corners used up completely. */
  removedLineIds: Set<string>
  connectors: Array<ArcShape | LineShape>
  appliedCornerCount: number
  /** The smallest amount used, when a side was too short for the one asked for. */
  reducedToMm: number | null
}

/**
 * Round or cut every corner where two of the supplied lines meet. A pair that
 * does not touch is first extended to its crossing, so two lines picked by hand
 * work with a gap between them. An amount too large for a side is shrunk to fit;
 * a side with a corner at each end gives half its length to each.
 */
export function applyCorners(lines: LineShape[], amountMm: number, style: CornerStyle): CornerBatchResult {
  const pairs: Array<{ a: LineShape; b: LineShape }> = []
  const usedEnds = new Set<string>()
  const cornersOnLine = new Map<string, number>()
  const ends: LineEnd[] = ['start', 'end']
  const pair = (a: LineShape, b: LineShape) => {
    pairs.push({ a, b })
    for (const line of [a, b]) cornersOnLine.set(line.id, (cornersOnLine.get(line.id) ?? 0) + 1)
  }
  for (let i = 0; i < lines.length; i += 1) {
    for (let j = i + 1; j < lines.length; j += 1) {
      const a = lines[i]
      const b = lines[j]
      for (const endA of ends) {
        for (const endB of ends) {
          const keys = [`${a.id}:${endA}`, `${b.id}:${endB}`]
          if (distance(a[endA], b[endB]) > CORNER_TOLERANCE_MM || keys.some((key) => usedEnds.has(key))) continue
          if (!infiniteLineIntersection(a, b)) continue
          for (const key of keys) usedEnds.add(key)
          pair(a, b)
        }
      }
    }
  }
  if (pairs.length === 0 && lines.length === 2 && infiniteLineIntersection(lines[0], lines[1])) pair(lines[0], lines[1])

  const working = new Map(lines.map((line) => [line.id, line]))
  const connectors: Array<ArcShape | LineShape> = []
  let reducedToMm: number | null = null
  for (const { a, b } of pairs) {
    const cut = cutCorner(a, b, amountMm, style, 1 / cornersOnLine.get(a.id)!, 1 / cornersOnLine.get(b.id)!)
    if (!cut) continue
    working.set(a.id, { ...working.get(a.id)!, [cut.endA]: cut.pointA })
    working.set(b.id, { ...working.get(b.id)!, [cut.endB]: cut.pointB })
    connectors.push(cut.connector)
    if (cut.amountMm < amountMm - 1e-6) reducedToMm = Math.min(reducedToMm ?? Infinity, cut.amountMm)
  }
  const removedLineIds = new Set<string>()
  for (const [id, line] of working) {
    if (distance(line.start, line.end) <= USED_UP_MM) {
      removedLineIds.add(id)
      working.delete(id)
    }
  }
  return { trimmedLinesById: working, removedLineIds, connectors, appliedCornerCount: connectors.length, reducedToMm }
}
