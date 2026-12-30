/**
 * Where on the two flat pieces a face join holds them, spot by spot.
 *
 * Everything past this works from pairs of flat points, so rivets, a line of
 * stitches and a pocket sewn along three sides are all placed the same way.
 */

import { pointInPolygon } from '@atelier/geometry'
import { sampleShapePoints } from '../cad/cad-geometry'
import type { FaceJoin, FaceLine, HardwareMarker, PatternPiece, PieceFace, Point, Shape, StitchHole } from '../cad/cad-types'

export type FaceSpot = {
  /** On the piece that is laid on. */
  at: Point
  /** On the piece it is laid on. */
  on: Point
}

export type ResolvedFaceJoin = {
  id: string
  name: string
  kind: FaceJoin['kind']
  pieceId: string
  ontoPieceId: string
  side: PieceFace
  faceDown: boolean
  turnDeg?: number
  /** A snap, buckle, clasp or magnet, which can be open: it is closed by what else holds the pieces. */
  opens: boolean
  spots: FaceSpot[]
  /** The two sides as `[piece, onto]`, where they can disagree. */
  lengthsMm?: [number, number]
  holeCounts?: [number, number]
  holeDiametersMm?: [number, number]
  markerIds?: [string, string]
  /** The two halves of a fixing as `[piece, onto]`. */
  markers?: [HardwareMarker, HardwareMarker]
}

export type FaceJoinDocument = {
  patternPieces: readonly Pick<PatternPiece, 'id' | 'name'>[]
  shapes: readonly Shape[]
  hardwareMarkers: readonly HardwareMarker[]
  stitchHoles?: readonly StitchHole[]
  /** Outline of each piece, to tell which side of an edge its leather is on. */
  outlines?: ReadonlyMap<string, Point[]>
  /** For pieces with an edge folded under: where a point drawn on them is once that is done. */
  finished?: ReadonlyMap<string, (point: Point) => Point>
}

const JOIN_MM = 0.5
/** Spots along a sewn line stand about this far apart. */
const SPOT_STEP_MM = 8
const MOST_SPOTS = 24
/**
 * Stitches run inside the edge. So do the spots: an edge often lies right on a
 * crease of the piece it is sewn to, and there the leather faces two ways.
 */
const INSET_MM = 1.5
/** Ways round that fit this nearly alike are chosen between by how far they turn the piece. */
const ALIKE_MM = 0.5
const MOST_RUNS = 4

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const between = (a: Point, b: Point, t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })

export const polylineLengthMm = (points: readonly Point[]) =>
  points.reduce((sum, point, index) => (index === 0 ? 0 : sum + apart(points[index - 1], point)), 0)

/** The point a given length along a polyline. */
export function pointAlong(points: readonly Point[], distance: number): Point {
  let left = distance
  for (let index = 1; index < points.length; index += 1) {
    const length = apart(points[index - 1], points[index])
    if (left <= length || index === points.length - 1) {
      return between(points[index - 1], points[index], length > 0 ? Math.min(1, Math.max(0, left / length)) : 0)
    }
    left -= length
  }
  return points[0]
}

/** How far along a line its nearest place to a point is, 0 to 1. */
export function shareAlong(points: readonly Point[], point: Point) {
  const length = Math.max(polylineLengthMm(points), 1e-9)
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

/** The part of a drawn shape a face line names. */
export function faceLinePoints(line: FaceLine, shapeById: ReadonlyMap<string, Shape>): Point[] {
  const shape = shapeById.get(line.shapeId)
  if (!shape || shape.type === 'text') return []
  const points = sampleShapePoints(shape, 48)
  const { from = 0, to = 1 } = line
  if (from <= 0 && to >= 1) return points
  const length = polylineLengthMm(points)
  const [start, end] = [from * length, to * length]
  let walked = 0
  const inner = points.filter((point, index) => {
    if (index > 0) walked += apart(points[index - 1], point)
    return walked > start + 1e-6 && walked < end - 1e-6
  })
  return [pointAlong(points, start), ...inner, pointAlong(points, end)]
}

/** Lines that touch end to end are one run, whichever way each was drawn. */
export function faceLineRuns(lines: readonly FaceLine[], shapeById: ReadonlyMap<string, Shape>): Point[][] {
  const left = lines.map((line) => faceLinePoints(line, shapeById)).filter((points) => points.length > 1)
  const runs: Point[][] = []
  while (left.length > 0) {
    let run = left.shift()!
    for (let grew = true; grew; ) {
      grew = false
      for (const [index, next] of left.entries()) {
        const [head, tail] = [run[0], run[run.length - 1]]
        const [start, end] = [next[0], next[next.length - 1]]
        if (apart(tail, start) < JOIN_MM) run = [...run, ...next.slice(1)]
        else if (apart(tail, end) < JOIN_MM) run = [...run, ...next.slice(0, -1).reverse()]
        else if (apart(head, end) < JOIN_MM) run = [...next, ...run.slice(1)]
        else if (apart(head, start) < JOIN_MM) run = [...next.slice(1).reverse(), ...run]
        else continue
        left.splice(index, 1)
        grew = true
        break
      }
    }
    runs.push(run)
  }
  return runs
}

const isClosed = (run: Point[]) => run.length > 3 && apart(run[0], run[run.length - 1]) < JOIN_MM

/** The same closed run begun somewhere else along it. */
function begunAt(run: Point[], distance: number): Point[] {
  const start = pointAlong(run, distance)
  let walked = 0
  const [before, after]: Point[][] = [[], []]
  run.forEach((point, index) => {
    if (index > 0) walked += apart(run[index - 1], point)
    if (index === run.length - 1) return
    ;(walked <= distance + 1e-6 ? before : after).push(point)
  })
  return [start, ...after, ...before, start]
}

export type FlatFit = {
  /** Turn from as drawn, in radians. Laid on the other side, from being turned over like a page. */
  angle: number
  /** Mean distance left between the pairs. */
  off: number
  onto: (point: Point) => Point
}

/** Lay flat points on their partners. `mirrored` when the one piece shows its other side there. */
export function fitFlat(pairs: readonly FaceSpot[], mirrored: boolean): FlatFit {
  const flip = mirrored ? -1 : 1
  const count = Math.max(1, pairs.length)
  const [a, b] = (['at', 'on'] as const).map((side) => ({
    x: pairs.reduce((sum, pair) => sum + pair[side].x / count, 0),
    y: pairs.reduce((sum, pair) => sum + pair[side].y / count, 0),
  }))
  let [cos, sin] = [0, 0]
  for (const { at, on } of pairs) {
    const [x, y, u, v] = [(at.x - a.x) * flip, at.y - a.y, on.x - b.x, on.y - b.y]
    cos += x * u + y * v
    sin += x * v - y * u
  }
  const angle = Math.hypot(cos, sin) < 1e-9 ? 0 : Math.atan2(sin, cos)
  const [c, s] = [Math.cos(angle), Math.sin(angle)]
  const onto = (point: Point) => {
    const [x, y] = [(point.x - a.x) * flip, point.y - a.y]
    return { x: b.x + x * c - y * s, y: b.y + x * s + y * c }
  }
  return { angle, onto, off: pairs.reduce((sum, { at, on }) => sum + apart(onto(at), on) / count, 0) }
}

/** Whether the laid piece shows mirrored when both are looked at from the front of the other. */
export const liesMirrored = ({ side, faceDown }: Pick<ResolvedFaceJoin, 'side' | 'faceDown'>) =>
  (side === 'back') !== (faceDown === true)

/** Leather free for less than this does not bend to a snap. */
const SHORTEST_BEND_MM = 12

/** Inside the hull of the points, or hardly outside it. */
export function liesAmong(point: Point, held: readonly Point[]) {
  if (held.length < 3) return false
  for (let step = 0; step < 24; step += 1) {
    const angle = (step * Math.PI) / 12
    const [x, y] = [Math.cos(angle), Math.sin(angle)]
    if (Math.max(...held.map((other) => (other.x - point.x) * x + (other.y - point.y) * y)) < -SHORTEST_BEND_MM) return false
  }
  return true
}

function pairAlong(run: Point[], other: Point[], steps: number): FaceSpot[] {
  const [length, otherLength] = [polylineLengthMm(run), polylineLengthMm(other)]
  return Array.from({ length: steps + 1 }, (_, index) => ({
    at: pointAlong(run, (length * index) / steps),
    on: pointAlong(other, (otherLength * index) / steps),
  }))
}

function permutations(count: number): number[][] {
  if (count === 0) return [[]]
  return permutations(count - 1).flatMap((rest) =>
    Array.from({ length: count }, (_, at) => [...rest.slice(0, at), count - 1, ...rest.slice(at)]))
}

/**
 * Pair two sets of runs so that the piece can be laid down with the least pulling:
 * which line goes on which, from which end, and where a closed one begins.
 */
function pairRuns(runs: Point[][], onto: Point[][], mirrored: boolean, turned: boolean, outline?: Point[]): FaceSpot[] {
  const [left, right] = runs.length === onto.length && runs.length <= MOST_RUNS ? [runs, onto] : [[runs.flat()], [onto.flat()]]
  /** Every way the other side's run can be walked. */
  const walks = right.map((run) => {
    const length = polylineLengthMm(run)
    let walked = 0
    const corners = run.flatMap((point, index) => {
      if (index > 0) walked += apart(run[index - 1], point)
      return index === run.length - 1 ? [] : [walked]
    })
    const starts = isClosed(run) && left.length === 1
      ? [...(corners.length <= 12 ? corners : []), ...Array.from({ length: 24 }, (_, index) => (length * index) / 24)].map((at) => begunAt(run, at))
      : [run]
    return starts.flatMap((start) => [start, [...start].reverse()])
  })
  type Way = { onto: Point[][]; angle: number; off: number }
  const ways: Way[] = []
  for (const order of permutations(left.length)) {
    const choices = order.map((index) => walks[index])
    const total = choices.reduce((product, choice) => product * choice.length, 1)
    for (let pick = 0; pick < total; pick += 1) {
      let rest = pick
      const chosen = choices.map((choice) => {
        const walk = choice[rest % choice.length]
        rest = Math.floor(rest / choice.length)
        return walk
      })
      const { angle, off } = fitFlat(left.flatMap((run, index) => pairAlong(run, chosen[index], 8)), mirrored)
      ways.push({ onto: chosen, angle, off })
    }
  }
  const least = Math.min(...ways.map(({ off }) => off))
  const best = ways
    .filter(({ off }) => off <= least + ALIKE_MM)
    .reduce((a, b) => ((Math.abs(b.angle) < Math.abs(a.angle) - 1e-6) !== turned && Math.abs(Math.abs(b.angle) - Math.abs(a.angle)) > 1e-6 ? b : a))
  if (left.length === 1 && isClosed(left[0]) && isClosed(best.onto[0])) best.onto = [slidRound(left[0], best.onto[0], mirrored)]
  return left.flatMap((run, index) => {
    const steps = Math.min(MOST_SPOTS, Math.max(2, Math.ceil(polylineLengthMm(run) / SPOT_STEP_MM)))
    const spots = pairAlong(run, best.onto[index], steps)
    return outline ? setIn(spots, outline, best.angle, mirrored) : spots
  })
}

/** Where a closed line begins was only tried in steps. Slide it round to where it fits best. */
function slidRound(run: Point[], onto: Point[], mirrored: boolean): Point[] {
  const length = polylineLengthMm(onto)
  const offOf = (walk: Point[]) => fitFlat(pairAlong(run, walk, 32), mirrored).off
  let best = { walk: onto, off: offOf(onto) }
  for (let step = length / 48; step > 0.01; step /= 2) {
    for (const from of [step, length - step]) {
      const walk = begunAt(best.walk, from)
      const off = offOf(walk)
      if (off < best.off) best = { walk, off }
    }
  }
  return best.walk
}

/** Move the spots of one run off its line, into the leather of the laid piece. */
function setIn(spots: FaceSpot[], outline: Point[], angle: number, mirrored: boolean): FaceSpot[] {
  const [c, s] = [Math.cos(angle), Math.sin(angle)]
  const middle = outline.reduce((sum, { x, y }) => ({ x: sum.x + x / outline.length, y: sum.y + y / outline.length }), { x: 0, y: 0 })
  const steps = spots.map(({ at }, index) => {
    const [before, after] = [spots[Math.max(0, index - 1)].at, spots[Math.min(spots.length - 1, index + 1)].at]
    const length = apart(before, after)
    if (length < 1e-6) return null
    const aside = { x: (-(after.y - before.y) / length) * INSET_MM, y: ((after.x - before.x) / length) * INSET_MM }
    const [left, right] = [1, -1].map((side) => pointInPolygon({ x: at.x + aside.x * side, y: at.y + aside.y * side }, outline))
    const side = left !== right ? (left ? 1 : -1) : (middle.x - at.x) * aside.x + (middle.y - at.y) * aside.y >= 0 ? 1 : -1
    return { x: aside.x * side, y: aside.y * side }
  })
  return spots.map(({ at, on }, index) => {
    const step = steps[index]
    if (!step) return { at, on }
    const x = mirrored ? -step.x : step.x
    return { at: { x: at.x + step.x, y: at.y + step.y }, on: { x: on.x + x * c - step.y * s, y: on.y + x * s + step.y * c } }
  })
}

export const faceJoinName = (join: FaceJoin, nameOf: (pieceId: string) => string) =>
  join.name ?? (join.pieceId === join.ontoPieceId ? nameOf(join.pieceId) : `${nameOf(join.pieceId)} on ${nameOf(join.ontoPieceId)}`)

/** What a join is called on the drawing and in every list: A to Z, then AA. */
export function faceJoinLetter(index: number): string {
  return (index >= 26 ? faceJoinLetter(Math.floor(index / 26) - 1) : '') + String.fromCharCode(65 + (index % 26))
}

/** Null when a piece, a marker or a line of it is gone. */
export function resolveFaceJoin(join: FaceJoin, document: FaceJoinDocument): ResolvedFaceJoin | null {
  const nameOf = (id: string) => document.patternPieces.find((piece) => piece.id === id)?.name
  const [name, ontoName] = [nameOf(join.pieceId), nameOf(join.ontoPieceId)]
  if (name === undefined || ontoName === undefined) return null
  const base = {
    id: join.id,
    name: faceJoinName(join, (id) => (id === join.pieceId ? name : ontoName)),
    kind: join.kind,
    pieceId: join.pieceId,
    ontoPieceId: join.ontoPieceId,
    side: join.side,
    faceDown: join.faceDown === true,
  }
  if (join.kind === 'fixing') {
    const [marker, onto] = [join.markerId, join.ontoMarkerId].map((id) => document.hardwareMarkers.find((entry) => entry.id === id))
    if (!marker || !onto) return null
    return {
      ...base,
      ...(join.turnDeg === undefined ? {} : { turnDeg: join.turnDeg }),
      opens: [marker.kind, onto.kind].some((kind) => kind === 'snap' || kind === 'buckle' || kind === 'clasp' || kind === 'magnet'),
      spots: [{ at: marker.point, on: onto.point }],
      holeDiametersMm: [marker.holeDiameterMm, onto.holeDiameterMm],
      markerIds: [marker.id, onto.id],
      markers: [marker, onto],
    }
  }
  const shapeById = new Map(document.shapes.map((shape) => [shape.id, shape]))
  const madeUp = (lines: readonly FaceLine[], pieceId: string) => {
    const [drawn, fold] = [faceLineRuns(lines, shapeById), document.finished?.get(pieceId)]
    return fold ? drawn.map((run) => run.map(fold)) : drawn
  }
  const [runs, onto] = [madeUp(join.lines, join.pieceId), madeUp(join.ontoLines, join.ontoPieceId)]
  if (runs.length === 0 || onto.length === 0) return null
  const total = (side: Point[][]) => side.reduce((sum, run) => sum + polylineLengthMm(run), 0)
  return {
    ...base,
    opens: false,
    spots: pairRuns(runs, onto, liesMirrored(base), join.turned === true, document.outlines?.get(join.pieceId)),
    lengthsMm: [total(runs), total(onto)],
    holeCounts: [holesOn(join.lines, document, shapeById), holesOn(join.ontoLines, document, shapeById)],
  }
}

/** Stitch holes punched along the named lines, leaving out those off the part that is sewn. */
function holesOn(lines: FaceLine[], { stitchHoles = [] }: FaceJoinDocument, shapeById: ReadonlyMap<string, Shape>): number {
  return lines.reduce((sum, line) => {
    const holes = stitchHoles.filter((hole) => hole.shapeId === line.shapeId)
    if (line.from === undefined && line.to === undefined) return sum + holes.length
    const points = faceLinePoints(line, shapeById)
    return sum + holes.filter(({ point }) => points.some((from, index) => {
      const to = points[index + 1]
      if (!to) return false
      const length = apart(from, to)
      const t = length > 0 ? ((point.x - from.x) * (to.x - from.x) + (point.y - from.y) * (to.y - from.y)) / length ** 2 : 0
      return t >= -0.01 && t <= 1.01 && apart(between(from, to, t), point) < 6
    })).length
  }, 0)
}

export function resolveFaceJoins(faceJoins: readonly FaceJoin[], document: FaceJoinDocument): ResolvedFaceJoin[] {
  return faceJoins.flatMap((join, index) => {
    const resolved = resolveFaceJoin(join, document)
    // Eight rivets through two straps would else all read the same.
    return resolved ? [{ ...resolved, name: `${faceJoinLetter(index)} · ${resolved.name}` }] : []
  })
}
