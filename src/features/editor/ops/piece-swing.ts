import {
  joinCurveAt, MeasuredPath, outlinesCross, pointInPolygon, polygonArea, selfCrossing, swingForGain, swingPath, swingPoint,
  type JoinCurve, type PathCurve, type Swing, type SwungPathPart,
} from '@atelier/geometry'

import { distance, sampleShapePoints, uid } from '../cad/cad-geometry'
import type { Point, Shape, StitchHole } from '../cad/cad-types'
import { copyShapeProps, evaluateShapeAt } from './geometry/path-core'
import { nearestOnShape, shapeSection } from './geometry/shape-intersections'
import { detectOutlines, type OutlineChain } from './outline-detection'
import { documentOutlines, pathOfChain, remapPieceEdges, type OutlinePart, type PieceDocument, type PieceOutline } from './piece-outline'
import { mapShapePoints } from './shape-selection-ops'
import { normalizeStitchHoleSequences } from './stitch-hole-ops'
import { movedMarker } from './hardware-parts'

/** A cut across a piece, as places on its outline, and the point one side of it turns about. */
export type PieceCut = {
  /** Where it leaves the outline: the edge that opens. */
  exit: number
  /** Where it reaches the outline behind the pivot. The pivot itself when that lies on the outline. */
  back: number
  pivot: Point
}

export type SwingAmount = { gainMm: number } | { angleDeg: number }

export type SwungPiece = {
  document: PieceDocument
  /** Where a point of the piece went. */
  move: (point: Point) => Point
  angleRad: number
  /** What the edge gained in length. */
  gainMm: number
  /** The same for the edge behind a pivot that lies inside. */
  backGainMm: number
  removedHoles: number
  addedHoles: number
}

export type SwingFailure = { reason: string }

const ON_LINE_MM = 0.05
const TINY = 1e-6

export function rotateShape(shape: Shape, swing: Swing): Shape {
  if (shape.type === 'ellipse') {
    return { ...shape, center: swingPoint(shape.center, swing), rotationDeg: shape.rotationDeg + (swing.angle * 180) / Math.PI }
  }
  return mapShapePoints(shape, (point) => swingPoint(point, swing))
}

/** A new shape along a join, drawn like the line it belongs to. */
export function shapeAlong(curve: JoinCurve, like: Shape): Shape {
  const base = { ...copyShapeProps(like), id: uid() }
  if (curve.kind === 'line') return { ...base, type: 'line', start: curve.start, end: curve.end }
  if (curve.kind === 'arc') return { ...base, type: 'arc', start: curve.start, mid: curve.mid, end: curve.end }
  const { p0, c0, c1, p1 } = curve.segment
  return { ...base, type: 'cubic', start: p0, control1: c0, control2: c1, end: p1 }
}

/** What lies on a piece and goes with it. A piece laid on top of another keeps its own. */
export function pieceContents(document: PieceDocument, outline: PieceOutline) {
  const { closed, chains } = documentOutlines(document)
  const { chain, piece } = outline
  const named = new Set(chains.filter((entry) => entry !== chain && entry.shapeIds.some((id) => piece?.internalShapeIds.includes(id))))
  const others = closed.filter((entry) => entry.piece && entry.chain !== chain && !named.has(entry.chain))
  const smaller = others.filter((entry) => entry.chain.area < chain.area)
  const edges = new Set([...chain.shapeIds, ...others.flatMap((entry) => entry.chain.shapeIds)])
  const holds = (point: Point) =>
    (pointInPolygon(point, chain.polygon) || outline.path.nearest(point).distance <= ON_LINE_MM) &&
    !smaller.some((entry) => pointInPolygon(point, entry.chain.polygon))
  const namedIds = new Set([...(piece?.internalShapeIds ?? []), ...[...named].flatMap((entry) => entry.shapeIds)])
  const shapes = document.shapes.filter((shape) => {
    if (edges.has(shape.id)) return false
    if (namedIds.has(shape.id)) return true
    const points = sampleShapePoints(shape, 8)
    return points.filter(holds).length * 2 > points.length
  })
  const inside = new Set(shapes.map((shape) => shape.id))
  return {
    shapes,
    holds,
    cutOuts: closed.filter((entry) => entry.chain !== chain && entry.chain.shapeIds.every((id) => inside.has(id))),
  }
}

type Replaced = Map<string, Shape[]>
type Rejoined = { shapes: Replaced; parts: OutlinePart[]; ordered: Array<{ shape: Shape; reversed: boolean }>; joins: SwungPathPart[] }

/** The shapes of a chain after a swing. One part of each keeps the id: the longest that stood still. */
function rejoinedShapes(chain: OutlineChain, path: MeasuredPath, byId: ReadonlyMap<string, Shape>, parts: SwungPathPart[], swing: Swing): Rejoined {
  const shapes: Replaced = new Map(chain.shapeIds.map((id) => [id, []]))
  const outlineParts: OutlinePart[] = []
  const ordered: Rejoined['ordered'] = []
  const heir = new Map<string, { index: number; worth: number }>()
  parts.forEach((part, index) => {
    if (part.kind !== 'kept') return
    const id = chain.segments[part.curve].shapeId
    const worth = part.to - part.from + (part.swung ? 0 : 1)
    if (worth > (heir.get(id)?.worth ?? 0)) heir.set(id, { index, worth })
  })
  parts.forEach((part, index) => {
    if (part.kind === 'join') {
      const { curve } = path.locate(part.at, true)
      const id = chain.segments[curve].shapeId
      const shape = shapeAlong(part.join.curve, byId.get(id)!)
      shapes.get(id)!.push(shape)
      ordered.push({ shape, reversed: false })
      outlineParts.push({
        shapeId: shape.id, from: part.at - part.join.trimBefore, to: part.at + part.join.trimAfter, cut: { at: part.at, lengthMm: part.join.length },
      })
      return
    }
    const { shapeId, reversed } = chain.segments[part.curve]
    const source = byId.get(shapeId)!
    const whole = part.from <= 0 && part.to >= 1
    const section = whole ? source : reversed ? shapeSection(source, 1 - part.to, 1 - part.from) : shapeSection(source, part.from, part.to)
    const turned = part.swung ? rotateShape(section, swing) : section
    const shape = heir.get(shapeId)!.index === index ? turned : { ...turned, id: uid() }
    shapes.get(shapeId)!.push(shape)
    ordered.push({ shape, reversed })
    outlineParts.push({ shapeId: shape.id, from: path.distanceAt(part.curve, part.from), to: path.distanceAt(part.curve, part.to) })
  })
  return { shapes, parts: outlineParts, ordered, joins: parts }
}

/** Moves the holes along one rejoined run, takes out those in leather that is gone and fills a gap that opened. */
function rejoinedHoles(holes: StitchHole[], path: MeasuredPath, run: Rejoined, move: (point: Point, s: number) => { point: Point; turnDeg: number }) {
  if (holes.length === 0) return { holes: [], removed: 0, added: 0 }
  const now = new MeasuredPath(run.ordered.map(({ shape, reversed }): PathCurve =>
    ({ straight: shape.type === 'line', at: (t) => evaluateShapeAt(shape, reversed ? 1 - t : t) })), path.closed)
  const joins = run.joins.flatMap((part) => (part.kind === 'join' ? [part] : []))
  const shapeNear = (point: Point) => run.ordered.reduce((best, { shape }) => {
    const gap = nearestOnShape(shape, point).distance
    return gap < best.gap - TINY ? { id: shape.id, gap } : best
  }, { id: run.ordered[0].shape.id, gap: Infinity }).id
  const split = run.ordered.length > new Set(holes.map((hole) => hole.shapeId)).size
  const runId = `run-${uid()}`
  const directionDeg = (at: MeasuredPath, s: number) => {
    const { x, y } = at.direction(s)
    return (Math.atan2(y, x) * 180) / Math.PI
  }
  let removed = 0
  const placed = holes.flatMap((hole): Array<{ hole: StitchHole; s: number }> => {
    const near = path.nearest(hole.point)
    let to = move(hole.point, near.s)
    for (const { join, at } of joins) {
      const off = [-path.length, 0, path.length].map((lap) => near.s + lap - at).find((gap) => gap > -join.trimBefore - TINY && gap < join.trimAfter + TINY)
      if (off === undefined || near.distance > ON_LINE_MM) continue
      if (Math.abs(off) < Math.max(0, -join.gain) / 2 - TINY) {
        removed += 1
        return []
      }
      if (join.trimBefore + join.trimAfter < TINY) continue
      // Along the join, as far from its end as the hole was.
      const share = off < 0 ? (off + join.trimBefore) / join.length : 1 - (join.trimAfter - off) / join.length
      const point = joinCurveAt(join.curve, Math.max(0, Math.min(1, share)))
      to = { point, turnDeg: directionDeg(now, now.nearest(point).s) - directionDeg(path, near.s) }
    }
    return [{
      s: now.nearest(to.point).s,
      hole: { ...hole, point: to.point, angleDeg: hole.angleDeg + to.turnDeg, shapeId: shapeNear(to.point), ...(split ? { chainId: hole.chainId ?? runId } : {}) },
    }]
  }).sort((a, b) => a.s - b.s)

  const steps = placed.slice(1).map(({ s }, index) => s - placed[index].s).sort((a, b) => a - b)
  const pitch = steps[Math.floor(steps.length / 2)] ?? 0
  const added: StitchHole[] = []
  if (pitch > 0.5) {
    for (const { join } of joins) {
      const middle = now.nearest(joinCurveAt(join.curve, 0.5)).s
      if (join.gain < 0) {
        // Holes that were a stitch apart across the lost leather may land on each other.
        for (let index = placed.length - 1; index > 0; index -= 1) {
          if (Math.abs(placed[index].s - middle) > join.length || placed[index].s - placed[index - 1].s >= 0.6 * pitch) continue
          placed.splice(index, 1)
          removed += 1
        }
        continue
      }
      const after = placed.findIndex(({ s }) => s > middle)
      const wraps = path.closed && after <= 0
      if (after <= 0 && !wraps) continue
      const [left, right] = wraps ? [placed[placed.length - 1], placed[0]] : [placed[after - 1], placed[after]]
      const gap = right.s - left.s + (wraps ? now.length : 0)
      // A hole far off was not part of this row of stitches.
      if (gap - join.gain > 1.6 * pitch) continue
      const count = Math.max(0, Math.round(gap / pitch) - 1)
      for (let index = 1; index <= count; index += 1) {
        const s = left.s + (gap * index) / (count + 1)
        const point = now.at(s)
        added.push({
          ...left.hole, id: uid(), point, shapeId: shapeNear(point), angleDeg: left.hole.angleDeg + directionDeg(now, s) - directionDeg(now, left.s),
          sequence: left.hole.sequence + (Math.sign(right.hole.sequence - left.hole.sequence) * index) / (count + 1),
          endHole: false, pairedHoleId: undefined, sourceStitchIn: undefined, sourceStitchOut: undefined,
        })
      }
    }
  }
  return { holes: normalizeStitchHoleSequences([...placed.map(({ hole }) => hole), ...added]), removed, added: added.length }
}

const PROBLEMS = {
  corner: 'The cut ends at a corner, which can only open. Move it a little along the edge',
  room: 'The cut is too close to a corner to close this far',
  slant: 'The cut runs too much along this edge to change its length that far. Make it squarer',
}

/**
 * Cuts a piece, turns one side about the pivot and closes the outline again, with
 * everything on the piece. Without a cut the whole piece turns.
 */
export function swingPiece(
  document: PieceDocument,
  outline: PieceOutline,
  cut: PieceCut | null,
  amount: SwingAmount,
  /** Which side of the cut turns: what is walked after it leaves the outline, or what comes before. */
  turns: 'after' | 'before' = 'after',
  wholePivot: Point = { x: 0, y: 0 },
): SwungPiece | SwingFailure {
  const { chain, path, piece } = outline
  const { byId } = documentOutlines(document)
  const contents = pieceContents(document, outline)
  const pivot = cut?.pivot ?? wholePivot
  const cuts = cut ? [cut.exit, cut.back] : []
  const lengthAfter = cut ? path.wrap(cut.back - cut.exit) : 0
  const swungOnOutline = (_: Point, s: number) => !cut || (path.wrap(s - cut.exit) < lengthAfter) === (turns === 'after')

  let angle: number
  if ('gainMm' in amount) {
    const found = cut ? swingForGain(path, cut.exit, cuts, swungOnOutline, pivot, amount.gainMm) : { angle: 0 }
    if ('problem' in found) return { reason: PROBLEMS[found.problem] }
    angle = found.angle
  } else {
    // Positive opens the exit edge, whichever way round that is.
    const arm = cut ? { x: path.at(cut.exit).x - pivot.x, y: path.at(cut.exit).y - pivot.y } : null
    const along = cut ? path.direction(cut.exit) : null
    const opens = !arm || !along ? 1 : Math.sign(-arm.y * along.x + arm.x * along.y) * (turns === 'after' ? 1 : -1)
    angle = ((amount.angleDeg * Math.PI) / 180) * (opens || 1)
  }
  const swing: Swing = { pivot, angle }
  const turnDeg = (angle * 180) / Math.PI
  const edge = swingPath(path, cuts, swungOnOutline, swing)
  if ('problem' in edge) return { reason: PROBLEMS[edge.problem] }

  // Both sides as areas, to tell where everything else lies.
  const areaBetween = (from: number, to: number) => (to - from < TINY ? [] : path.polyline(from, to))
  const after = cut ? areaBetween(cut.exit, cut.exit + lengthAfter) : []
  const before = cut ? areaBetween(cut.exit + lengthAfter, cut.exit + path.length) : []
  const [swungArea, stillArea] = turns === 'after' ? [after, before] : [before, after]
  const gapTo = (point: Point, area: Point[]) => area.reduce((best, a, index) => {
    const b = area[(index + 1) % area.length]
    const lengthSq = (b.x - a.x) ** 2 + (b.y - a.y) ** 2 || 1
    const t = Math.max(0, Math.min(1, ((point.x - a.x) * (b.x - a.x) + (point.y - a.y) * (b.y - a.y)) / lengthSq))
    return Math.min(best, Math.hypot(point.x - a.x - (b.x - a.x) * t, point.y - a.y - (b.y - a.y) * t))
  }, Infinity)
  const isSwung = (point: Point) => {
    if (!cut) return true
    if (pointInPolygon(point, swungArea)) return true
    if (pointInPolygon(point, stillArea)) return false
    return gapTo(point, swungArea) < gapTo(point, stillArea)
  }
  const move = (point: Point) => (isSwung(point) ? swingPoint(point, swing) : point)

  const outer = rejoinedShapes(chain, path, byId, edge.parts, swing)
  const outerPolygon = polygonOf(outer)
  if (selfCrossing(outerPolygon, true)) return { reason: 'The piece would fold over itself' }

  const replaced: Replaced = new Map(outer.shapes)
  const runs: Array<{ chain: OutlineChain; path: MeasuredPath; run: Rejoined; swung: (point: Point, s: number) => boolean }> = [
    { chain, path, run: outer, swung: swungOnOutline },
  ]
  const [from, to] = cut ? [path.at(cut.back), path.at(cut.exit)] : [pivot, pivot]
  const cutLength = distance(from, to)

  // Cut-outs turn whole. A cut through one would leave it open.
  const holeShapes = new Set(contents.cutOuts.flatMap((entry) => entry.chain.shapeIds))
  const holePolygons: Point[][] = []
  for (const { chain: hole } of contents.cutOuts) {
    const sides = hole.polygon.map(isSwung)
    if (cut && sides.some((side) => side !== sides[0])) return { reason: 'The cut goes through a cut-out. Move it to one side' }
    holePolygons.push(sides[0] ? hole.polygon.map((point) => swingPoint(point, swing)) : hole.polygon)
    for (const id of hole.shapeIds) replaced.set(id, [sides[0] ? rotateShape(byId.get(id)!, swing) : byId.get(id)!])
  }
  if (holePolygons.some((hole) => outlinesCross(openEnd(hole), outerPolygon) || !pointInPolygon(hole[0], outerPolygon))) {
    return { reason: 'A cut-out would end up over the edge' }
  }

  // Everything drawn on the leather, one joined run of a line type at a time.
  const drawn = contents.shapes.filter((shape) => !holeShapes.has(shape.id))
  const groups = new Map<string, Shape[]>()
  for (const shape of drawn) {
    if (shape.type === 'text') {
      const middle = { x: (shape.start.x + shape.end.x) / 2, y: (shape.start.y + shape.end.y) / 2 }
      if (isSwung(middle)) replaced.set(shape.id, [rotateShape(shape, swing)])
      continue
    }
    const key = `${shape.layerId}:${shape.lineTypeId}`
    groups.set(key, [...(groups.get(key) ?? []), shape])
  }
  for (const inner of [...groups.values()].flatMap((shapes) => detectOutlines(shapes, []))) {
    const line = pathOfChain(inner, byId)
    const crossed = cut
      ? line.crossings(from, to)
        .filter(({ along }) => along > -TINY && along < cutLength + ON_LINE_MM)
        .map(({ s }) => s)
        .filter((s) => line.closed || (s > TINY && s < line.length - TINY))
      : []
    const result = swingPath(line, crossed, isSwung, swing)
    if ('problem' in result) return { reason: 'A line on the piece turns a corner where the cut goes through it. Move the cut a little' }
    const run = rejoinedShapes(inner, line, byId, result.parts, swing)
    for (const [id, shapes] of run.shapes) replaced.set(id, shapes)
    runs.push({ chain: inner, path: line, run, swung: isSwung })
  }

  const shapes = document.shapes.flatMap((shape) => replaced.get(shape.id) ?? [shape])
  const touched = new Set(replaced.keys())
  let [removedHoles, addedHoles] = [0, 0]
  const movedHoles = new Map<string, StitchHole[]>()
  for (const entry of runs) {
    const own = document.stitchHoles.filter((hole) => entry.chain.shapeIds.includes(hole.shapeId))
    if (own.length === 0) continue
    const result = rejoinedHoles(own, entry.path, entry.run, (point, s) => {
      const swung = entry.path.nearest(point).distance <= ON_LINE_MM ? entry.swung(point, s) : isSwung(point)
      return swung ? { point: swingPoint(point, swing), turnDeg } : { point, turnDeg: 0 }
    })
    removedHoles += result.removed
    addedHoles += result.added
    movedHoles.set(own[0].id, result.holes)
  }
  const runShapeIds = new Set(runs.flatMap((entry) => entry.chain.shapeIds))
  const stitchHoles = document.stitchHoles.flatMap((hole) => {
    if (runShapeIds.has(hole.shapeId)) return movedHoles.get(hole.id) ?? []
    if (!touched.has(hole.shapeId) || !isSwung(hole.point)) return [hole]
    return [{ ...hole, point: swingPoint(hole.point, swing), angleDeg: hole.angleDeg + turnDeg }]
  })

  const gainAt = (s: number) => edge.parts.reduce((sum, part) =>
    sum + (part.kind === 'join' && Math.abs(part.at - path.wrap(s)) < TINY ? part.join.gain : 0), 0)
  const behind = cut !== null && distance(cut.pivot, from) > ON_LINE_MM
  const moved: PieceDocument = {
    ...document,
    shapes,
    stitchHoles,
    // A fold is straight, so one the cut crosses is drawn anew between its ends.
    foldLines: document.foldLines.map((fold) => {
      const middle = { x: (fold.start.x + fold.end.x) / 2, y: (fold.start.y + fold.end.y) / 2 }
      if (fold.pieceId && piece ? fold.pieceId !== piece.id : !contents.holds(middle)) return fold
      return { ...fold, start: move(fold.start), end: move(fold.end) }
    }),
    hardwareMarkers: document.hardwareMarkers.map((marker) => (contents.holds(marker.point) ? movedMarker(marker, move) : marker)),
    dimensionLines: document.dimensionLines.map((line) => (contents.holds(line.start) && contents.holds(line.end)
      ? { ...line, start: move(line.start), end: move(line.end), ...(line.labelPoint ? { labelPoint: move(line.labelPoint) } : {}) }
      : line)),
    patternPieces: document.patternPieces.map((entry) => (entry.id === piece?.id
      ? { ...entry, internalShapeIds: entry.internalShapeIds.flatMap((id) => replaced.get(id)?.map((shape) => shape.id) ?? [id]) }
      : entry)),
  }
  return { document: remapPieceEdges(moved, outline, outer.parts), move, angleRad: angle, gainMm: cut ? gainAt(cut.exit) : 0, backGainMm: behind ? gainAt(cut.back) : 0, removedHoles, addedHoles }
}

const openEnd = (polygon: Point[]) => {
  const last = polygon[polygon.length - 1]
  return polygon.length > 1 && distance(polygon[0], last) < 1e-3 ? polygon.slice(0, -1) : polygon
}

function polygonOf(run: Rejoined): Point[] {
  const points = run.ordered.flatMap(({ shape, reversed }) => {
    const samples = sampleShapePoints(shape, shape.type === 'line' ? 1 : 32)
    return reversed ? [...samples].reverse() : samples
  })
  return openEnd(points.filter((point, index) => index === 0 || distance(point, points[index - 1]) > 1e-3))
}

/** Area on each side of a cut, for choosing the one that moves. */
export function cutAreas({ path }: PieceOutline, cut: PieceCut): { after: number; before: number } {
  const lengthAfter = path.wrap(cut.back - cut.exit)
  const area = (from: number, to: number) => (to - from < TINY ? 0 : Math.abs(polygonArea(path.polyline(from, to))))
  return { after: area(cut.exit, cut.exit + lengthAfter), before: area(cut.exit + lengthAfter, cut.exit + path.length) }
}
