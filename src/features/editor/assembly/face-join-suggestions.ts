/**
 * Face joins a drawing already implies: a piece with stitch lines whose every
 * hole has a partner on a larger piece was punched to be sewn onto it.
 */

import { pointInPolygon } from '@atelier/geometry'
import type { FaceJoin, FaceLine, FaceSewing, LineType, PatternPiece, Point, SeamConnection, Shape, StitchHole } from '../cad/cad-types'
import { faceLinePoints, polylineLengthMm, shareAlong } from './face-join-spots'

/** Two holes this near each other take one stitch. */
const SAME_HOLE_MM = 0.3
/** Fewer than this can fall together by chance. */
const FEWEST_HOLES = 4
/** Part of a line shorter than this is left over from where the pieces were laid, not sewn. */
const SHORTEST_LINE_MM = 0.5
const CELL_MM = 1

type Laying = {
  onto: (point: Point) => Point
  angle: number
  mirrored: boolean
  /** How far out of line with its place the piece was drawn: people draw parts beside where they go. */
  aside: number
  /** Holes left without a partner in the rows it lies on: none when a row was punched for it. */
  spare: number
  /** The laid lines whose every hole has a partner. */
  lineIds: ReadonlySet<string>
}

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

export function suggestFaceJoins(document: {
  patternPieces: readonly PatternPiece[]
  shapes: readonly Shape[]
  lineTypes: readonly LineType[]
  stitchHoles: readonly StitchHole[]
  seamConnections: readonly SeamConnection[]
  faceJoins: readonly FaceJoin[]
  outlines: ReadonlyMap<string, Point[]>
}): Array<Omit<FaceSewing, 'id'>> {
  const { patternPieces, shapes, lineTypes, stitchHoles, seamConnections, faceJoins, outlines } = document
  const stitched = new Set(lineTypes.filter(({ role }) => role === 'stitch').map(({ id }) => id))
  const pieces = patternPieces.flatMap((piece) => {
    const outline = outlines.get(piece.id)
    if (!outline) return []
    const lines = shapes.flatMap((shape) => {
      const holes = stitched.has(shape.lineTypeId)
        ? stitchHoles.filter(({ shapeId, point }) => shapeId === shape.id && pointInPolygon(point, outline)).map(({ point }) => point)
        : []
      return holes.length > 0 ? [{ id: shape.id, shape, holes }] : []
    })
    const rows = new Map(stitchHoles.map((hole) => [hole.point, hole.chainId ?? hole.shapeId]))
    return [{ id: piece.id, holes: lines.flatMap(({ holes }) => holes), rowOf: rows, lines, area: areaOf(outline) }]
  })
  const linked = (a: string, b: string) =>
    faceJoins.some(({ pieceId, ontoPieceId }) => (pieceId === a && ontoPieceId === b) || (pieceId === b && ontoPieceId === a)) ||
    seamConnections.some(({ from, to }) => (from.pieceId === a && to.pieceId === b) || (from.pieceId === b && to.pieceId === a))
  const sewnAlready = new Set(faceJoins.flatMap((join) => (join.kind === 'sewn' ? [join.pieceId] : [])))

  return pieces.flatMap((piece, index) => {
    if (piece.holes.length < FEWEST_HOLES || sewnAlready.has(piece.id)) return []
    const under = pieces
      .filter((other, at) => other !== piece && other.holes.length >= FEWEST_HOLES && !linked(piece.id, other.id) &&
        (other.area > piece.area + 1 || (Math.abs(other.area - piece.area) <= 1 && at < index)))
      .sort((a, b) => b.area - a.area)
    for (const other of under) {
      const laying = layHoles(piece.lines, other.holes, other.rowOf)
      if (!laying) continue
      const lines = piece.lines.filter(({ id }) => laying.lineIds.has(id))
      const ontoLines = linesUnder(lines.map(({ shape }) => shape), other.lines.map(({ shape }) => shape), laying)
      if (ontoLines.length === 0) continue
      return [{
        kind: 'sewn' as const,
        pieceId: piece.id,
        ontoPieceId: other.id,
        side: 'front' as const,
        ...(laying.mirrored ? { faceDown: true } : {}),
        ...(Math.abs(laying.angle) > Math.PI * 0.75 ? { turned: true } : {}),
        lines: lines.map(({ id }) => ({ shapeId: id })),
        ontoLines,
      }]
    }
    return []
  })
}

const areaOf = (loop: readonly Point[]) => Math.abs(loop.reduce((sum, a, index) => {
  const b = loop[(index + 1) % loop.length]
  return sum + a.x * b.y - b.x * a.y
}, 0)) / 2

/**
 * Lay as many stitch lines as will go on the holes of the other piece: as drawn if
 * that does as well, turned and moved out of line as little as it can.
 *
 * A line with no partner is left alone. It may be there for its looks, or to hold
 * something else.
 */
function layHoles(lines: ReadonlyArray<{ id: string; holes: Point[] }>, others: readonly Point[], rowOf: ReadonlyMap<Point, string>): Laying | null {
  const cells = new Map<string, Point[]>()
  const key = (x: number, y: number) => `${x},${y}`
  for (const hole of others) {
    const at = key(Math.floor(hole.x / CELL_MM), Math.floor(hole.y / CELL_MM))
    cells.set(at, [...(cells.get(at) ?? []), hole])
  }
  const inRow = new Map<string | undefined, number>()
  for (const hole of others) inRow.set(rowOf.get(hole), (inRow.get(rowOf.get(hole)) ?? 0) + 1)
  const partnerOf = (point: Point) => {
    const [x, y] = [Math.floor(point.x / CELL_MM), Math.floor(point.y / CELL_MM)]
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dy = -1; dy <= 1; dy += 1) {
        const partner = cells.get(key(x + dx, y + dy))?.find((hole) => apart(hole, point) <= SAME_HOLE_MM)
        if (partner) return partner
      }
    }
    return null
  }
  const total = lines.reduce((sum, { holes }) => sum + holes.length, 0)
  let best: (Laying & { count: number }) | null = null
  for (const mirrored of [false, true]) {
    const flip = mirrored ? -1 : 1
    for (const { holes } of lines) {
      if (holes.length < 2) continue
      const a = holes[0]
      const b = holes.reduce((far, hole) => (apart(hole, a) > apart(far, a) ? hole : far), a)
      const reach = apart(a, b)
      if (reach < 1) continue
      for (const to of others) {
        for (const far of others) {
          if (Math.abs(apart(to, far) - reach) > SAME_HOLE_MM) continue
          const turn = Math.atan2(far.y - to.y, far.x - to.x) - Math.atan2(b.y - a.y, (b.x - a.x) * flip)
          const angle = Math.atan2(Math.sin(turn), Math.cos(turn))
          const [c, s] = [Math.cos(angle), Math.sin(angle)]
          const onto = (point: Point) => {
            const [x, y] = [(point.x - a.x) * flip, point.y - a.y]
            return { x: to.x + x * c - y * s, y: to.y + x * s + y * c }
          }
          const met = lines.filter((line) => line.holes.every((hole) => partnerOf(onto(hole))))
          const count = met.reduce((sum, line) => sum + line.holes.length, 0)
          if (count < FEWEST_HOLES || (count < total && !speaksForItself(met.flatMap((line) => line.holes), total))) continue
          const aside = Math.min(Math.abs(to.x - a.x), Math.abs(to.y - a.y))
          if (best && count < best.count) continue
          const taken = new Set(met.flatMap((line) => line.holes.map((hole) => rowOf.get(partnerOf(onto(hole))!))))
          const spare = [...taken].reduce((sum, row) => sum + (inRow.get(row) ?? 0), 0) - count
          if (best && (count > best.count || spare < best.spare)) best = null
          if (best) {
            if (spare > best.spare || (mirrored && !best.mirrored)) continue
            const more = Math.abs(angle) - Math.abs(best.angle)
            if (more > 1e-3 || (more > -1e-3 && aside >= best.aside - 1e-3)) continue
          }
          best = { onto, angle, mirrored, aside, spare, count, lineIds: new Set(met.map(({ id }) => id)) }
        }
      }
    }
  }
  return best
}

/** Part of the holes meeting is no accident when it is a good part, and not all in one straight row. */
function speaksForItself(holes: readonly Point[], total: number) {
  if (holes.length < 8 || holes.length < total * 0.4) return false
  const [a] = holes
  const b = holes.reduce((far, hole) => (apart(hole, a) > apart(far, a) ? hole : far), a)
  return holes.some((hole) => Math.abs((b.x - a.x) * (hole.y - a.y) - (b.y - a.y) * (hole.x - a.x)) > apart(a, b))
}

/** The part of each line on the larger piece that the laid lines run along. */
function linesUnder(lines: readonly Shape[], others: readonly Shape[], { onto }: Laying): FaceLine[] {
  const laid = lines.map((shape) => faceLinePoints({ shapeId: shape.id }, new Map([[shape.id, shape]])).map(onto))
  return others.flatMap((shape): FaceLine[] => {
    const points = faceLinePoints({ shapeId: shape.id }, new Map([[shape.id, shape]]))
    const length = polylineLengthMm(points)
    if (length < SHORTEST_LINE_MM) return []
    const steps = 200
    let walked = 0
    const covered: number[] = []
    for (let index = 1; index < points.length; index += 1) {
      const [from, to] = [points[index - 1], points[index]]
      const span = apart(from, to)
      const count = Math.max(1, Math.ceil((span / length) * steps))
      for (let step = 0; step <= count; step += 1) {
        const point = { x: from.x + ((to.x - from.x) * step) / count, y: from.y + ((to.y - from.y) * step) / count }
        if (laid.some((run) => distanceToRun(run, point) <= SAME_HOLE_MM)) covered.push((walked + (span * step) / count) / length)
      }
      walked += span
    }
    const [from, to] = [Math.min(...covered), Math.max(...covered)]
    if (covered.length < 2 || (to - from) * length < SHORTEST_LINE_MM) return []
    // A line crossed near its end counts for the crossing only.
    if (covered.length < (to - from) * steps * 0.8) return []
    if (from <= 0.01 && to >= 0.99) return [{ shapeId: shape.id }]
    // Sampled so far. The ends are where the laid lines end.
    const ends = [0, 1, ...laid.flatMap((run) => [run[0], run[run.length - 1]].map((end) => shareAlong(points, end)))]
    const nearest = (share: number) => ends.reduce((a, b) => (Math.abs(b - share) < Math.abs(a - share) ? b : a))
    return [{ shapeId: shape.id, from: nearest(from), to: nearest(to) }]
  })
}

function distanceToRun(run: readonly Point[], point: Point) {
  let least = Infinity
  for (let index = 1; index < run.length; index += 1) {
    const [a, b] = [run[index - 1], run[index]]
    const [dx, dy] = [b.x - a.x, b.y - a.y]
    const length = dx * dx + dy * dy
    const t = length > 0 ? Math.min(1, Math.max(0, ((point.x - a.x) * dx + (point.y - a.y) * dy) / length)) : 0
    least = Math.min(least, Math.hypot(point.x - a.x - dx * t, point.y - a.y - dy * t))
  }
  return least
}
