/**
 * Face joins a drawing already implies: a piece whose every stitch hole has a
 * partner on a larger piece was punched to be sewn onto it.
 */

import { pointInPolygon } from '@atelier/geometry'
import type { FaceJoin, FaceLine, FaceSewing, LineType, PatternPiece, Point, SeamConnection, Shape, StitchHole } from '../cad/cad-types'
import { faceLinePoints, polylineLengthMm } from './face-join-spots'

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
    const holes = stitchHoles.filter(({ point }) => pointInPolygon(point, outline))
    const lines = shapes.filter((shape) => stitched.has(shape.lineTypeId) && holes.some(({ shapeId }) => shapeId === shape.id))
    return [{ id: piece.id, holes: holes.map(({ point }) => point), lines, area: areaOf(outline) }]
  })
  const linked = (a: string, b: string) =>
    faceJoins.some(({ pieceId, ontoPieceId }) => (pieceId === a && ontoPieceId === b) || (pieceId === b && ontoPieceId === a)) ||
    seamConnections.some(({ from, to }) => (from.pieceId === a && to.pieceId === b) || (from.pieceId === b && to.pieceId === a))
  const sewnAlready = new Set(faceJoins.flatMap((join) => (join.kind === 'sewn' ? [join.pieceId] : [])))

  return pieces.flatMap((piece, index) => {
    if (piece.holes.length < FEWEST_HOLES || sewnAlready.has(piece.id)) return []
    const under = pieces
      .filter((other, at) => other !== piece && other.holes.length >= piece.holes.length && !linked(piece.id, other.id) &&
        (other.area > piece.area + 1 || (Math.abs(other.area - piece.area) <= 1 && at < index)))
      .sort((a, b) => b.area - a.area)
    for (const other of under) {
      const laying = layHoles(piece.holes, other.holes)
      if (!laying) continue
      const ontoLines = linesUnder(piece.lines, other.lines, laying)
      if (ontoLines.length === 0) continue
      return [{
        kind: 'sewn' as const,
        pieceId: piece.id,
        ontoPieceId: other.id,
        side: 'front' as const,
        ...(laying.mirrored ? { faceDown: true } : {}),
        ...(Math.abs(laying.angle) > Math.PI * 0.75 ? { turned: true } : {}),
        lines: piece.lines.map(({ id }) => ({ shapeId: id })),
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

/** Lay every hole of one set on a hole of the other: as drawn if it can be, turned and moved out of line as little as it can. */
function layHoles(holes: readonly Point[], others: readonly Point[]): Laying | null {
  const a = holes[0]
  const b = holes.reduce((far, hole) => (apart(hole, a) > apart(far, a) ? hole : far), a)
  const reach = apart(a, b)
  if (reach < 1) return null
  const cells = new Map<string, Point[]>()
  const key = (x: number, y: number) => `${x},${y}`
  for (const hole of others) {
    const at = key(Math.floor(hole.x / CELL_MM), Math.floor(hole.y / CELL_MM))
    cells.set(at, [...(cells.get(at) ?? []), hole])
  }
  const hasPartner = (point: Point) => {
    const [x, y] = [Math.floor(point.x / CELL_MM), Math.floor(point.y / CELL_MM)]
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dy = -1; dy <= 1; dy += 1) {
        if (cells.get(key(x + dx, y + dy))?.some((hole) => apart(hole, point) <= SAME_HOLE_MM)) return true
      }
    }
    return false
  }
  for (const mirrored of [false, true]) {
    const flip = mirrored ? -1 : 1
    let best: Laying | null = null
    for (const to of others) {
      for (const far of others) {
        if (Math.abs(apart(to, far) - reach) > SAME_HOLE_MM) continue
        const turn = Math.atan2(far.y - to.y, far.x - to.x) - Math.atan2(b.y - a.y, (b.x - a.x) * flip)
        const angle = Math.atan2(Math.sin(turn), Math.cos(turn))
        const aside = Math.min(Math.abs(to.x - a.x), Math.abs(to.y - a.y))
        if (best) {
          const more = Math.abs(angle) - Math.abs(best.angle)
          if (more > 1e-3 || (more > -1e-3 && aside >= best.aside - 1e-3)) continue
        }
        const [c, s] = [Math.cos(angle), Math.sin(angle)]
        const onto = (point: Point) => {
          const [x, y] = [(point.x - a.x) * flip, point.y - a.y]
          return { x: to.x + x * c - y * s, y: to.y + x * s + y * c }
        }
        if (holes.every((hole) => hasPartner(onto(hole)))) best = { onto, angle, mirrored, aside }
      }
    }
    if (best) return best
  }
  return null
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
    const ends = [0, 1, ...laid.flatMap((run) => [run[0], run[run.length - 1]].map((end) => shareAlong(points, length, end)))]
    const nearest = (share: number) => ends.reduce((a, b) => (Math.abs(b - share) < Math.abs(a - share) ? b : a))
    return [{ shapeId: shape.id, from: nearest(from), to: nearest(to) }]
  })
}

/** How far along a line its nearest place to a point is, 0 to 1. */
function shareAlong(points: readonly Point[], length: number, point: Point) {
  let [best, least, walked] = [0, Infinity, 0]
  for (let index = 1; index < points.length; index += 1) {
    const [a, b] = [points[index - 1], points[index]]
    const span = apart(a, b)
    const t = span > 0 ? Math.min(1, Math.max(0, ((point.x - a.x) * (b.x - a.x) + (point.y - a.y) * (b.y - a.y)) / span ** 2)) : 0
    const off = Math.hypot(point.x - a.x - (b.x - a.x) * t, point.y - a.y - (b.y - a.y) * t)
    if (off < least) [best, least] = [(walked + span * t) / length, off]
    walked += span
  }
  return best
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
