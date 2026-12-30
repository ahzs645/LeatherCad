/**
 * Makes a piece longer or shorter across a band of it, and every piece that lies
 * sewn on it in the same place by the same amount.
 *
 * What lies beyond the band moves over as it is, so corners, notches, hardware and
 * the way from an edge to its stitches stay as drawn. Lines that cross the band get
 * longer, and stitches along them are spaced out again at about the pitch they had.
 */

import { selfCrossing } from '@atelier/geometry'
import { distance, uid } from '../cad/cad-geometry'
import type { FaceJoin, FaceLine, HardwareMarker, Point, Shape, StitchHole } from '../cad/cad-types'
import { resolveSeamSpans } from '../assembly/seam-spans'
import { evaluateShapeAt } from './geometry/path-core'
import { nearestOnShape } from './geometry/shape-intersections'
import { movedMarker, partOf } from './hardware-parts'
import { documentOutlines, outlineWith, pathOfChain, remapPieceEdges, spanRange, type PieceDocument, type PieceOutline } from './piece-outline'
import { pieceContents } from './piece-swing'
import { mapShapePoints } from './shape-selection-ops'
import { normalizeStitchHoleSequences } from './stitch-hole-ops'

export type StretchDocument = PieceDocument & { faceJoins: FaceJoin[] }
/** From one place to another along the way it stretches, and what it gains there. Below 0 it loses. */
export type StretchBand = { from: number; to: number; byMm: number }
/** A piece lying flat on another. `finished` is its outline once its edges are folded under, where any are. */
export type LiesOn = { pieceId: string; ontoPieceId: string; onto: (point: Point) => Point; finished?: readonly Point[] }
export type Stretch = { pieceId: string; along: Point; bands: StretchBand[] }

export type Stretched = {
  ok: true
  document: StretchDocument
  /** Pieces that changed, the one asked for first. */
  pieces: string[]
  /** Sewn to one of those along the band and not lying on it, so they still have their old length. */
  unmatched: string[]
}
export type StretchFailure = { ok: false; reason: string }

/** What happened to a piece: which way it got longer on the sheet, by how much, and the gain that stays put. */
type Changed = { outline: PieceOutline; grows: Point; gained: number; still: number }

const TINY = 1e-6
const ON_LINE_MM = 0.05
/** A band may lose this share of itself at most, or things in it would run together. */
const MOST_LOST = 0.9

const dot = (a: Point, b: Point) => a.x * b.x + a.y * b.y
const plus = (point: Point, way: Point, by: number): Point => ({ x: point.x + way.x * by, y: point.y + way.y * by })

/** A flat placing of one piece on another: a turn or a flip, and a move. */
export type Placing = (point: Point) => Point
/** A direction on the piece below, as it runs on the piece placed there. */
function turnedBack(placing: Placing, way: Point): Point {
  const origin = placing({ x: 0, y: 0 })
  const [x, y] = [placing({ x: 1, y: 0 }), placing({ x: 0, y: 1 })]
  return { x: (x.x - origin.x) * way.x + (x.y - origin.y) * way.y, y: (y.x - origin.x) * way.x + (y.y - origin.y) * way.y }
}
function backwards(placing: Placing): Placing {
  const origin = placing({ x: 0, y: 0 })
  return (point) => turnedBack(placing, { x: point.x - origin.x, y: point.y - origin.y })
}

/** Every piece lying on the first one, on what lies on it, or below it, with its place on the first. */
export function placedOn(pieceId: string, lying: readonly LiesOn[]): Map<string, Placing> {
  const placed = new Map<string, Placing>([[pieceId, (point) => point]])
  for (let grew = true; grew;) {
    grew = false
    for (const { pieceId: own, ontoPieceId, onto } of lying) {
      const [below, above] = [placed.get(ontoPieceId), placed.get(own)]
      if (below && !above) placed.set(own, (point) => below(onto(point)))
      else if (above && !below) {
        const back = backwards(onto)
        placed.set(ontoPieceId, (point) => above(back(point)))
      } else continue
      grew = true
    }
  }
  return placed
}

function gainAt(bands: readonly StretchBand[], at: number): number {
  return bands.reduce((sum, { from, to, byMm }) => sum + byMm * Math.max(0, Math.min(1, (at - from) / Math.max(TINY, to - from))), 0)
}

/** Stretches one piece and all that lies on it. Lines keep their ids, so everything that names them still does. */
export function stretchPiece(document: StretchDocument, { pieceId, along, bands }: Stretch, lying: readonly LiesOn[]): Stretched | StretchFailure {
  if (bands.some(({ from, to, byMm }) => byMm < 0 && -byMm > (to - from) * MOST_LOST)) return { ok: false, reason: 'There is not that much leather to take out there' }
  const before = documentOutlines(document)
  const outlineOf = (id: string) => before.closed.find((entry) => entry.piece?.id === id)
  const root = outlineOf(pieceId)
  if (!root) return { ok: false, reason: 'The outline of this piece is open. Close it first' }
  let next = document
  const pieces: string[] = []
  const changed = new Map<string, Changed>()
  const moves = new Map<string, (point: Point) => Point>()

  for (const [id, placing] of placedOn(pieceId, lying)) {
    const outline = outlineOf(id)
    if (!outline) continue
    const way = turnedBack(placing, along)
    // What is folded under lies back over the piece, so it goes where the fold goes and is not out over the band.
    const reach = (lying.find((entry) => entry.pieceId === id)?.finished ?? outline.chain.polygon).map((point) => dot(placing(point), along))
    const [first, last] = [Math.min(...reach), Math.max(...reach)]
    const [low, high] = [gainAt(bands, first), gainAt(bands, last)]
    if (Math.abs(high - low) < TINY) continue
    // Its left or upper end stays where it is on the sheet. A piece drawn on the first one goes along with it.
    const forward = way.x + way.y > -TINY
    const still = id !== pieceId && reachesSamePlace(placing, outline) ? changed.get(pieceId)?.still : undefined
    const from = still ?? (forward ? low : high)
    const move = (point: Point) => plus(point, way, gainAt(bands, Math.min(last, Math.max(first, dot(placing(point), along)))) - from)
    const after = stretchOne(next, outline, move, way)
    if ('reason' in after) return { ok: false, reason: after.reason }
    const kept = new Map(next.shapes.map((shape) => [shape.id, shape]))
    after.shapes.forEach((shape) => { if (kept.get(shape.id) !== shape) moves.set(shape.id, move) })
    next = after
    pieces.push(id)
    changed.set(id, { outline, grows: forward ? way : { x: -way.x, y: -way.y }, gained: high - low, still: from })
  }
  if (pieces.length === 0) return { ok: false, reason: 'Nothing lies across that strip' }

  next = { ...next, faceJoins: followLines(document, next, moves) }
  next = makeRoom(document, next, changed)
  return { ok: true, document: next, pieces, unmatched: leftBehind(document, next, new Set(pieces)) }
}

/** Whether a piece is drawn on the other one in the very place it is sewn. */
const reachesSamePlace = (placing: Placing, outline: PieceOutline) =>
  outline.chain.polygon.every((point) => distance(placing(point), point) < 0.5)

function stretchOne(document: StretchDocument, outline: PieceOutline, move: (point: Point) => Point, way: Point): StretchDocument | { reason: string } {
  const { byId } = documentOutlines(document)
  const { chain, path, piece } = outline
  const contents = pieceContents(document, outline)
  const by = (point: Point) => { const to = move(point); return { x: to.x - point.x, y: to.y - point.y } }
  const shifted = (shape: Shape, off: Point) => mapShapePoints(shape, (point) => ({ x: point.x + off.x, y: point.y + off.y }))
  const whole = new Map<string, Point>()
  // A hole cut in the leather keeps its size.
  for (const { chain: hole } of contents.cutOuts) {
    const points = hole.polygon
    const middle = { x: (Math.min(...points.map(({ x }) => x)) + Math.max(...points.map(({ x }) => x))) / 2, y: (Math.min(...points.map(({ y }) => y)) + Math.max(...points.map(({ y }) => y))) / 2 }
    hole.shapeIds.forEach((id) => whole.set(id, by(middle)))
  }
  const now = new Map<string, Shape>()
  for (const shape of [...chain.shapeIds.map((id) => byId.get(id)!), ...contents.shapes]) {
    const off = whole.get(shape.id)
    if (off) now.set(shape.id, shifted(shape, off))
    else if (shape.type === 'text') now.set(shape.id, shifted(shape, by({ x: (shape.start.x + shape.end.x) / 2, y: (shape.start.y + shape.end.y) / 2 })))
    else if (shape.type === 'cubic') now.set(shape.id, { ...shape, start: move(shape.start), control1: move(shape.control1), control2: move(shape.control2), end: move(shape.end) })
    else if (shape.type === 'ellipse') {
      const moves = Array.from({ length: 9 }, (_, index) => by(evaluateShapeAt(shape, index / 8)))
      if (moves.some((entry) => distance(entry, moves[0]) > ON_LINE_MM)) {
        return { reason: `A curve on ${piece?.name ?? 'the piece'} runs through that strip and cannot be made longer. Draw it as lines and arcs` }
      }
      now.set(shape.id, shifted(shape, moves[0]))
    } else now.set(shape.id, mapShapePoints(shape, move))
  }
  const shapes = document.shapes.map((shape) => now.get(shape.id) ?? shape)
  const nowById = new Map(shapes.map((shape) => [shape.id, shape]))
  const edge = pathOfChain(chain, nowById)
  if (selfCrossing(edge.polyline(0, edge.length).slice(0, -1), true)) return { reason: 'The piece would fold over itself' }

  const moved: StretchDocument = {
    ...document,
    shapes,
    stitchHoles: spacedOut(document.stitchHoles, byId, now, move),
    foldLines: document.foldLines.map((fold) => {
      const middle = { x: (fold.start.x + fold.end.x) / 2, y: (fold.start.y + fold.end.y) / 2 }
      if (fold.pieceId && piece ? fold.pieceId !== piece.id : !contents.holds(middle)) return fold
      return { ...fold, start: move(fold.start), end: move(fold.end) }
    }),
    hardwareMarkers: document.hardwareMarkers.map((marker) => (contents.holds(marker.point) ? stretchedMarker(marker, move, way) : marker)),
    dimensionLines: document.dimensionLines.map((line) => (contents.holds(line.start) && contents.holds(line.end)
      ? { ...line, start: move(line.start), end: move(line.end), ...(line.labelPoint ? { labelPoint: move(line.labelPoint) } : {}) }
      : line)),
  }
  const parts = chain.segments.map(({ shapeId, reversed }, index) => ({
    shapeId, from: path.starts[index], to: path.starts[index + 1],
    shareOf: (s: number) => {
      const t = nearestOnShape(nowById.get(shapeId)!, move(path.at(s))).t
      return reversed ? 1 - t : t
    },
  }))
  return { ...moved, ...remapPieceEdges(moved, outline, parts) }
}

/** Fittings keep their size. Only a metal strip that runs along gets longer with the leather. */
function stretchedMarker(marker: HardwareMarker, move: (point: Point) => Point, way: Point): HardwareMarker {
  const at = move(marker.point)
  const off = { x: at.x - marker.point.x, y: at.y - marker.point.y }
  const placed = movedMarker(marker, (point) => ({ x: point.x + off.x, y: point.y + off.y }))
  if (marker.kind !== 'trim') return placed
  const { lengthMm, rotationDeg } = partOf(marker)
  const run = { x: Math.cos((rotationDeg * Math.PI) / 180), y: Math.sin((rotationDeg * Math.PI) / 180) }
  if (Math.abs(dot(run, way)) < 0.99) return placed
  const [a, b] = [move(plus(marker.point, run, -lengthMm / 2)), move(plus(marker.point, run, lengthMm / 2))]
  return { ...placed, point: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, lengthMm: distance(a, b) }
}

const directionDeg = (shape: Shape, t: number) => {
  const [a, b] = [evaluateShapeAt(shape, Math.max(0, t - 1e-3)), evaluateShapeAt(shape, Math.min(1, t + 1e-3))]
  return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
}

/** The holes along lines that moved. A row on a line that changed length has them spread evenly again. */
function spacedOut(holes: StitchHole[], before: ReadonlyMap<string, Shape>, now: ReadonlyMap<string, Shape>, move: (point: Point) => Point): StitchHole[] {
  const rows = new Map<string, StitchHole[]>()
  for (const hole of holes) if (now.has(hole.shapeId)) rows.set(hole.shapeId, [...(rows.get(hole.shapeId) ?? []), hole])
  const result = new Map<string, StitchHole[]>()
  for (const [shapeId, row] of rows) {
    const [was, is] = [before.get(shapeId)!, now.get(shapeId)!]
    const at = (hole: StitchHole) => {
      const near = nearestOnShape(was, hole.point)
      const to = near.distance <= ON_LINE_MM ? nearestOnShape(is, move(near.point)) : { t: near.t, point: move(hole.point) }
      return { hole, t0: near.t, t: to.t, on: near.distance <= ON_LINE_MM, point: to.point }
    }
    const placed = row.map(at).sort((a, b) => a.t0 - b.t0)
    const turned = (hole: StitchHole, t0: number, t: number) => hole.angleDeg + directionDeg(is, t) - directionDeg(was, t0)
    const steps = placed.slice(1).map((entry, index) => distance(entry.hole.point, placed[index].hole.point))
    const pitch = [...steps].sort((a, b) => a - b)[Math.floor(steps.length / 2)] ?? 0
    const span = lengthBetween(is, placed[0].t, placed[placed.length - 1].t)
    const spanWas = lengthBetween(was, placed[0].t0, placed[placed.length - 1].t0)
    // A few holes, a pair or a box stitch are no row to space out.
    const isRow = placed.length >= 3 && placed.every(({ on }) => on) && steps.every((step) => Math.abs(step - pitch) < 0.4 * pitch)
    if (!isRow || Math.abs(span.total - spanWas.total) < ON_LINE_MM) {
      result.set(row[0].id, placed.map(({ hole, t0, t, point }) => ({ ...hole, point, angleDeg: turned(hole, t0, t) })))
      continue
    }
    const count = Math.max(2, Math.round(span.total / (spanWas.total / (placed.length - 1))) + 1)
    result.set(row[0].id, Array.from({ length: count }, (_, index): StitchHole => {
      const share = index / (count - 1)
      const t = span.at(share)
      const old = share * (placed.length - 1)
      const near = placed[Math.round(old)]
      const [low, high] = [placed[Math.floor(old)], placed[Math.ceil(old)]]
      const keeps = index < Math.min(count, placed.length) - 1 ? placed[index] : index === count - 1 ? placed[placed.length - 1] : null
      return {
        ...near.hole,
        ...(keeps ? { id: keeps.hole.id } : { id: uid(), endHole: false, pairedHoleId: undefined, sourceStitchIn: undefined, sourceStitchOut: undefined }),
        endHole: (keeps?.hole.endHole ?? false) && (index === 0 || index === count - 1),
        point: evaluateShapeAt(is, t),
        angleDeg: turned(near.hole, near.t0, t),
        sequence: low.hole.sequence + (high.hole.sequence - low.hole.sequence) * (old - Math.floor(old)),
      }
    }))
  }
  return normalizeStitchHoleSequences(holes.flatMap((hole) => (now.has(hole.shapeId) ? result.get(hole.id) ?? [] : [hole])))
}

/** Length along a shape between two places on it, and the place some share of that way on. */
function lengthBetween(shape: Shape, from: number, to: number) {
  const count = shape.type === 'line' ? 1 : 96
  const ts = Array.from({ length: count + 1 }, (_, index) => from + ((to - from) * index) / count)
  const points = ts.map((t) => evaluateShapeAt(shape, t))
  const run = [0]
  for (let index = 1; index <= count; index += 1) run.push(run[index - 1] + distance(points[index], points[index - 1]))
  const total = run[count]
  return {
    total,
    at: (share: number) => {
      const wanted = total * share
      const index = Math.max(1, run.findIndex((length) => length >= wanted - TINY))
      const step = run[index] - run[index - 1]
      return ts[index - 1] + (ts[index] - ts[index - 1]) * (step > 0 ? Math.min(1, (wanted - run[index - 1]) / step) : 0)
    },
  }
}

/** Joins sewn along a part of a line still take the leather they took. */
function followLines(before: StretchDocument, after: StretchDocument, moves: ReadonlyMap<string, (point: Point) => Point>): FaceJoin[] {
  const [was, is] = [before, after].map(({ shapes }) => new Map(shapes.map((shape) => [shape.id, shape])))
  const follow = (line: FaceLine): FaceLine => {
    const [old, now, move] = [was.get(line.shapeId), is.get(line.shapeId), moves.get(line.shapeId)]
    if (!old || !now || !move || (line.from === undefined && line.to === undefined)) return line
    const share = (t: number) => nearestOnShape(now, move(evaluateShapeAt(old, t))).t
    return { ...line, ...(line.from === undefined ? {} : { from: share(line.from) }), ...(line.to === undefined ? {} : { to: share(line.to) }) }
  }
  return before.faceJoins.map((join) => (join.kind === 'sewn' ? { ...join, lines: join.lines.map(follow), ontoLines: join.ontoLines.map(follow) } : join))
}

/** Moves over whatever is drawn beyond a piece that grew, so the sheet keeps its gaps. */
function makeRoom(before: StretchDocument, document: StretchDocument, changed: ReadonlyMap<string, Changed>): StretchDocument {
  let next = document
  const old = documentOutlines(before)
  const range = (points: readonly Point[], axis: Point) => [Math.min(...points.map((point) => dot(point, axis))), Math.max(...points.map((point) => dot(point, axis)))]
  for (const { outline, grows, gained } of changed.values()) {
    if (gained < TINY) continue
    const aside = { x: -grows.y, y: grows.x }
    const [, end] = range(outline.chain.polygon, grows)
    const [left, right] = range(outline.chain.polygon, aside)
    const beyond = old.chains.filter((chain) => chain !== outline.chain && range(chain.polygon, grows)[0] >= end - 0.5)
    if (!beyond.some((chain) => { const [low, high] = range(chain.polygon, aside); return high > left && low < right })) continue
    const ids = new Set(beyond.flatMap((chain) => chain.shapeIds))
    const pieces = old.closed.filter((entry) => ids.has(entry.chain.shapeIds[0])).map((entry) => pieceContents(before, entry))
    pieces.forEach(({ shapes }) => shapes.forEach(({ id }) => ids.add(id)))
    const goes = (point: Point) => pieces.some(({ holds }) => holds(point))
    const over = (point: Point) => plus(point, grows, gained)
    const [markers, folds, dimensions] = [before.hardwareMarkers, before.foldLines, before.dimensionLines].map((list) => new Map(list.map((entry) => [entry.id, entry]))) as
      [Map<string, HardwareMarker>, Map<string, StretchDocument['foldLines'][number]>, Map<string, StretchDocument['dimensionLines'][number]>]
    const both = ({ start, end: last }: { start: Point; end: Point }) => goes({ x: (start.x + last.x) / 2, y: (start.y + last.y) / 2 })
    next = {
      ...next,
      shapes: next.shapes.map((shape) => (ids.has(shape.id) ? mapShapePoints(shape, over) : shape)),
      stitchHoles: next.stitchHoles.map((hole) => (ids.has(hole.shapeId) ? { ...hole, point: over(hole.point) } : hole)),
      foldLines: next.foldLines.map((fold) => (both(folds.get(fold.id)!) ? { ...fold, start: over(fold.start), end: over(fold.end) } : fold)),
      hardwareMarkers: next.hardwareMarkers.map((marker) => (goes(markers.get(marker.id)!.point) ? movedMarker(marker, over) : marker)),
      dimensionLines: next.dimensionLines.map((line) => (both(dimensions.get(line.id)!)
        ? { ...line, start: over(line.start), end: over(line.end), ...(line.labelPoint ? { labelPoint: over(line.labelPoint) } : {}) } : line)),
    }
  }
  return next
}

/** Pieces whose sewn edge had the length of one that changed, and no longer has. */
function leftBehind(before: StretchDocument, after: StretchDocument, changed: ReadonlySet<string>): string[] {
  const lengthOf = (document: StretchDocument, seam: StretchDocument['seamConnections'][number], side: 'from' | 'to') =>
    resolveSeamSpans(seam, side).reduce((sum, span) => {
      const piece = document.patternPieces.find(({ id }) => id === span.pieceId)
      const outline = piece && outlineWith(document, piece.boundaryShapeId)
      const range = outline && spanRange(outline, span)
      return sum + (range ? range[1] - range[0] : 0)
    }, 0)
  const names = after.seamConnections.flatMap((seam) => {
    const was = before.seamConnections.find(({ id }) => id === seam.id)
    if (!was || seam.kind === 'aligned' || changed.has(seam.from.pieceId) === changed.has(seam.to.pieceId)) return []
    const [mine, other] = changed.has(seam.from.pieceId) ? ['from', 'to'] as const : ['to', 'from'] as const
    if (Math.abs(lengthOf(after, seam, mine) - lengthOf(before, was, mine)) < 0.2) return []
    const id = seam[other].pieceId
    return [after.patternPieces.find((piece) => piece.id === id)?.name ?? '']
  })
  return [...new Set(names)]
}
