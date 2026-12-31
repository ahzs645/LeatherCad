import { fitFlat, liesMirrored, type ResolvedFaceJoin } from '../assembly/face-join-spots'
import type { PatternPiece, Point } from '../cad/cad-types'
import { touching } from './face-join-placement'

/** Holes further in than this are not a row along the edge. */
const FURTHEST_ROW_MM = 8
/** The edge between two holes no further apart is sewn too, and so is as much of it past the last one. */
const LONGEST_GAP_MM = 12
const FURTHEST_SPOTS_MM = 30
const STEP_MM = 1
/** A piece that fits no better than this does not lie flat on the other. */
const FLAT_MM = 1.5

/** How much of the leather is gone, on one side of a piece. */
export type SkivedEdge = {
  widthMm: number
  /** Millimetres pared off at a point of the pattern. */
  takenAt: (point: Point) => number
  distance: (point: Point) => number
}

/** How the edges of a piece lie once they are sewn. The sides are 1 for its front and -1 for its back. */
export type PressedEdges = {
  /** What is gone from it, and the face that comes down for that. */
  pared: (SkivedEdge & { side: 1 | -1 }) | null
  /** How far it sinks, towards one side, onto leather that was pared under it. */
  sink: (SkivedEdge & { side: 1 | -1 }) | null
}

/** Where a face is, in millimetres off its place in full leather, away from the middle of the piece. */
export const faceMoved = ({ pared, sink }: PressedEdges, side: 1 | -1, point: Point) =>
  (sink ? side * sink.side * sink.takenAt(point) : 0) - (pared?.side === side ? pared.takenAt(point) : 0)

type OnOther = Pick<ResolvedFaceJoin, 'pieceId' | 'ontoPieceId' | 'side' | 'faceDown' | 'kind' | 'spots'>

/** How each piece sinks onto what it is sewn to, all the way down the stack. */
export function sinking(joins: readonly OnOther[], paredOf: (pieceId: string) => PressedEdges['pared']) {
  const known = new Map<string, PressedEdges['sink']>()
  const sinkOf = (pieceId: string): PressedEdges['sink'] => {
    if (known.has(pieceId)) return known.get(pieceId)!
    // In a ring of pieces none is the lowest.
    known.set(pieceId, null)
    for (const join of joins) {
      if (join.kind !== 'sewn' || join.pieceId !== pieceId || join.ontoPieceId === pieceId || join.spots.length < 2) continue
      const { onto, off } = fitFlat(join.spots, liesMirrored(join))
      if (off > FLAT_MM) continue
      const face = join.side === 'front' ? 1 : -1
      const [pared, below] = [paredOf(join.ontoPieceId), sinkOf(join.ontoPieceId)]
      const parts = [...(pared?.side === face ? [pared] : []), ...(below?.side === -face ? [below] : [])]
      if (parts.length === 0) continue
      const sink = {
        side: touching(join) === 'front' ? 1 as const : -1 as const,
        widthMm: Math.max(...parts.map(({ widthMm }) => widthMm)),
        distance: (point: Point) => Math.min(...parts.map(({ distance }) => distance(onto(point)))),
        takenAt: (point: Point) => parts.reduce((sum, { takenAt }) => sum + takenAt(onto(point)), 0),
      }
      known.set(pieceId, sink)
      return sink
    }
    return null
  }
  return sinkOf
}

export type FlatMesh = {
  /** Points on the pattern, x and y in turn. */
  rest: ArrayLike<number>
  triangles: readonly number[]
  loops: readonly (readonly number[])[]
}
/** A finer mesh. Each new corner lies on the line between two that were there before it. */
export type FinerMesh = { triangles: number[]; loops: number[][]; made: { a: number; b: number; share: number }[] }

function awayFrom(point: Point, a: Point, b: Point) {
  const [dx, dy] = [b.x - a.x, b.y - a.y]
  const square = dx * dx + dy * dy
  const t = square > 0 ? Math.min(1, Math.max(0, ((point.x - a.x) * dx + (point.y - a.y) * dy) / square)) : 0
  return Math.hypot(point.x - a.x - dx * t, point.y - a.y - dy * t)
}

const distanceTo = (lines: readonly (readonly Point[])[]) => (point: Point) => {
  let least = Infinity
  for (const line of lines) for (let index = 1; index < line.length; index += 1) least = Math.min(least, awayFrom(point, line[index - 1], line[index]))
  return least
}

/** The spots a join is held at, with as many between them as a row of holes would have. */
export const inRow = (spots: readonly Point[]): Point[] => spots.flatMap((spot, index) => {
  const next = spots[index + 1]
  const count = next ? Math.ceil(Math.hypot(next.x - spot.x, next.y - spot.y) / (LONGEST_GAP_MM / 2)) : 1
  // Further apart, they are the ends of two lines.
  return count > FURTHEST_SPOTS_MM / (LONGEST_GAP_MM / 2) ? [spot]
    : Array.from({ length: Math.max(1, count) }, (_, step) => (step === 0 ? spot : { x: spot.x + ((next.x - spot.x) * step) / count, y: spot.y + ((next.y - spot.y) * step) / count }))
})

/** The parts of an outline that have a row of stitch holes beside them. */
export function sewnEdges(outer: readonly Point[], holes: readonly Point[]): Point[][] {
  if (outer.length < 3 || holes.length === 0) return []
  const ring: { at: Point; along: number }[] = []
  let around = 0
  outer.forEach((from, index) => {
    const to = outer[(index + 1) % outer.length]
    const length = Math.hypot(to.x - from.x, to.y - from.y)
    const count = Math.max(1, Math.round(length / STEP_MM))
    for (let step = 0; step < count && length > 0; step += 1) ring.push({ at: { x: from.x + ((to.x - from.x) * step) / count, y: from.y + ((to.y - from.y) * step) / count }, along: around + (length * step) / count })
    around += length
  })
  const beside = holes.flatMap((point) => {
    let best = { away: FURTHEST_ROW_MM, along: -1 }
    for (const { at, along } of ring) {
      const away = Math.hypot(at.x - point.x, at.y - point.y)
      if (away < best.away) best = { away, along }
    }
    return best.along < 0 ? [] : [best.along]
  }).sort((a, b) => a - b)
  if (beside.length === 0) return []
  const isSewn = (along: number) => {
    const after = beside.findIndex((spot) => spot >= along)
    const next = after < 0 ? beside[0] + around : beside[after]
    const last = after === 0 ? beside[beside.length - 1] - around : beside[(after < 0 ? beside.length : after) - 1]
    return next - last <= LONGEST_GAP_MM || Math.min(next - along, along - last) <= LONGEST_GAP_MM / 2
  }
  const marks = ring.map(({ along }) => isSewn(along))
  if (marks.every(Boolean)) return [[...outer, outer[0]]]
  const start = marks.findIndex((mark, index) => mark && !marks[(index + marks.length - 1) % marks.length])
  const lines: Point[][] = []
  for (let step = 0; step < ring.length && start >= 0; step += 1) {
    const index = (start + step) % ring.length
    if (!marks[index]) continue
    if (step === 0 || !marks[(index + marks.length - 1) % marks.length]) lines.push([])
    lines[lines.length - 1].push(ring[index].at)
  }
  return lines.filter((line) => line.length > 1)
}

/** What skiving takes off a piece, or null when nothing is. */
export function skivedEdge({ skive }: Pick<PatternPiece, 'skive'>, thicknessMm: number, lines: readonly (readonly Point[])[]): SkivedEdge | null {
  if (!skive || skive.toMm >= thicknessMm || skive.widthMm <= 0 || lines.length === 0) return null
  const distance = distanceTo(lines)
  const most = thicknessMm - skive.toMm
  return { widthMm: skive.widthMm, distance, takenAt: (point) => most * Math.max(0, 1 - distance(point) / skive.widthMm) }
}

/**
 * The same mesh with corners enough for the slope of a skived edge: small triangles
 * across it, and a clean line where it begins. What lies further in stays as it was.
 */
export function finerAlong({ rest, triangles, loops }: FlatMesh, { widthMm, distance }: Pick<SkivedEdge, 'widthMm' | 'distance'>): FinerMesh {
  const points: Point[] = Array.from({ length: rest.length / 2 }, (_, index) => ({ x: rest[index * 2], y: rest[index * 2 + 1] }))
  const away = points.map(distance)
  const made: FinerMesh['made'] = []
  const longest = widthMm / 2
  const add = (a: number, b: number, share: number) => {
    const at = { x: points[a].x + (points[b].x - points[a].x) * share, y: points[a].y + (points[b].y - points[a].y) * share }
    points.push(at)
    away.push(distance(at))
    made.push({ a, b, share })
    return points.length - 1
  }
  const longSplit = (a: number, b: number) => {
    const length = Math.hypot(points[a].x - points[b].x, points[a].y - points[b].y)
    // Nothing on it is nearer than this.
    return length > longest && (away[a] + away[b] - length) / 2 < widthMm ? 0.5 : null
  }
  const rimSplit = (a: number, b: number) => {
    const [from, to] = [away[a] - widthMm, away[b] - widthMm]
    if (from * to >= 0 || Math.min(Math.abs(from), Math.abs(to)) < widthMm * 0.02) return null
    return from / (from - to)
  }
  let faces = [...triangles]
  let rims = loops.map((loop) => [...loop])
  const cut = (shareOf: (a: number, b: number) => number | null) => {
    const seen = new Map<string, number | null>()
    const between = (from: number, to: number) => {
      const [a, b] = from < to ? [from, to] : [to, from]
      const key = `${a}|${b}`
      let found = seen.get(key)
      if (found === undefined) {
        const share = shareOf(a, b)
        found = share === null ? null : add(a, b, share)
        seen.set(key, found)
      }
      return found
    }
    const next: number[] = []
    for (let at = 0; at < faces.length; at += 3) {
      const corners = [faces[at], faces[at + 1], faces[at + 2]]
      const middles = corners.map((corner, index) => between(corner, corners[(index + 1) % 3]))
      const count = middles.filter((middle) => middle !== null).length
      if (count === 0) next.push(...corners)
      else if (count === 3) {
        const [m, n, o] = middles as number[]
        next.push(corners[0], m, o, m, corners[1], n, o, n, corners[2], m, n, o)
      } else {
        // Turned so that the first side is cut, and the last one is not.
        const first = [0, 1, 2].find((index) => middles[index] !== null && middles[(index + 2) % 3] === null)!
        const [a, b, c] = [0, 1, 2].map((step) => corners[(first + step) % 3])
        const [m, n] = [middles[first]!, middles[(first + 1) % 3]]
        if (n === null) next.push(a, m, c, m, b, c)
        else next.push(m, b, n, a, m, n, a, n, c)
      }
    }
    rims = rims.map((loop) => loop.flatMap((corner, index) => {
      const middle = between(corner, loop[(index + 1) % loop.length])
      return middle === null ? [corner] : [corner, middle]
    }))
    faces = next
    return [...seen.values()].some((middle) => middle !== null)
  }
  for (let round = 0; round < 12 && cut(longSplit); round += 1);
  cut(rimSplit)
  return { triangles: faces, loops: rims, made }
}

/** Values of the corners of a mesh, `size` to a corner, with those of the new corners after them. */
export function withMade(values: ArrayLike<number>, size: number, made: FinerMesh['made']): Float32Array {
  const out = new Float32Array(values.length + made.length * size)
  out.set(values)
  made.forEach(({ a, b, share }, index) => {
    for (let part = 0; part < size; part += 1) out[values.length + index * size + part] = out[a * size + part] + (out[b * size + part] - out[a * size + part]) * share
  })
  return out
}
