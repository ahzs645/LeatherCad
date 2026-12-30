import { dartInto, MeasuredPath, outlinesCross, pointInPolygon, selfCrossing, type Dart } from '@atelier/geometry'

import { withMirroredSingleRefs } from '../assembly/seam-spans'
import { distance, uid } from '../cad/cad-geometry'
import type { LineShape, Point, SeamConnection, Shape, StitchHole, StitchHoleDefaults } from '../cad/cad-types'
import { copyShapeProps, evaluateShapeAt } from './geometry/path-core'
import { nearestOnShape, shapeSection } from './geometry/shape-intersections'
import type { DartSettings } from './piece-command-settings'
import { documentOutlines, outlineWith, remapPieceEdges, type OutlinePart, type PieceDocument, type PieceOutline } from './piece-outline'
import { cutAcross, edgeAround, followSeams, mm, newOverlap, openCuts, type SeamPartner } from './piece-spread'
import { pieceContents, type SwingFailure } from './piece-swing'
import { createStitchHole, normalizeStitchHoleSequences } from './stitch-hole-ops'

export type DartRequest = {
  document: PieceDocument
  shapeId: string
  /** Middle of a single dart; of several, any place on the edge they go in. */
  at: Point
  settings: DartSettings
  holeDefaults: StitchHoleDefaults
}

export type DartResult = {
  ok: true
  document: PieceDocument
  darts: number
  /** Holes along each side of one dart. */
  holesPerSide: number
  edgeBeforeMm: number
  edgeAfterMm: number
  /** Whether the sides are sewn together, which takes a piece. */
  sewn: boolean
  partners: SeamPartner[]
  overlaps: string | null
}
export type DartFailure = { ok: false; reason: string; most?: { what: 'width' | 'depth'; mm: number } }

/** Leather to leave between darts, at corners, and between the tip and anything beyond it. */
const LAND_MM = 1
const TINY = 1e-6

type Places = { from: number; to: number; middles: number[] }

function placesFor(outline: PieceOutline, at: Point, count: number, widthMm: number): Places {
  const { path } = outline
  const s = path.nearest(at).s
  const { from, to } = edgeAround(outline, s)
  if (count > 1) {
    // All the way round an outline without corners there is no end to keep clear of.
    const closed = path.corners.length === 0
    return { from, to, middles: Array.from({ length: count }, (_, index) => from + ((to - from) * (index + (closed ? 0.5 : 1))) / (closed ? count : count + 1)) }
  }
  const middle = [s - path.length, s, s + path.length].find((lap) => lap >= from - TINY && lap <= to + TINY) ?? s
  const clear = widthMm / 2 + LAND_MM
  return { from, to, middles: [to - from < 2 * clear ? (from + to) / 2 : Math.max(from + clear, Math.min(to - clear, middle))] }
}

/** The widest dart that fits beside the others and the corners. */
function widestAt({ from, to, middles }: Places): number {
  const marks = [from, ...middles, to]
  const gaps = marks.slice(1).map((mark, index) => (mark - marks[index]) * (index === 0 || index === middles.length ? 2 : 1))
  return Math.min(...gaps) - 2 * LAND_MM
}

const dartPolygon = ({ legs, tip }: Dart): Point[] => [legs[0][0], legs[0][1], ...(tip ? [tip.mid] : []), legs[1][0], legs[1][1]]

/** What is left of a drawn line outside the darts. */
function outsideDarts(shape: Shape, polygons: Point[][]): Array<{ from: number; to: number }> {
  const path = new MeasuredPath([{ straight: shape.type === 'line', at: (t) => evaluateShapeAt(shape, t) }], false)
  const stops = [0, path.length]
  for (const polygon of polygons) {
    polygon.forEach((a, index) => {
      const b = polygon[(index + 1) % polygon.length]
      for (const { s, along } of path.crossings(a, b)) if (along > -TINY && along < distance(a, b) + TINY) stops.push(s)
    })
  }
  stops.sort((a, b) => a - b)
  const kept: Array<{ from: number; to: number }> = []
  for (let index = 1; index < stops.length; index += 1) {
    const [from, to] = [stops[index - 1], stops[index]]
    if (to - from < 0.01) continue
    const middle = path.at((from + to) / 2)
    if (polygons.some((polygon) => pointInPolygon(middle, polygon))) continue
    const last = kept[kept.length - 1]
    if (last && from - last.to < 0.02) last.to = to
    else kept.push({ from, to })
  }
  const t = (s: number) => (s <= TINY ? 0 : s >= path.length - TINY ? 1 : path.locate(s).t)
  return kept.map(({ from, to }) => ({ from: t(from), to: t(to) }))
}

const alongLeg = (start: Point, end: Point, mmAlong: number, mmAside: Point): Point => {
  const length = distance(start, end) || 1
  return { x: start.x + ((end.x - start.x) * mmAlong) / length + mmAside.x, y: start.y + ((end.y - start.y) * mmAlong) / length + mmAside.y }
}

/** Cuts darts into an outline at places along it, all in one go. */
function cutDarts(document: PieceDocument, outline: PieceOutline, middles: number[], settings: DartSettings, holeDefaults: StitchHoleDefaults):
  { document: PieceDocument; holesPerSide: number } | (SwingFailure & { depth?: boolean }) {
  const { path, chain, piece } = outline
  const { byId } = documentOutlines(document)
  const darts: Dart[] = []
  for (const at of middles) {
    const dart = dartInto(path, { at, width: settings.widthMm, depth: settings.depthMm, tip: settings.tip, tipRadius: settings.tipRadiusMm })
    if (!dart) return { reason: `A tip of ${mm(settings.tipRadiusMm)} mm radius does not fit in a dart this small. Make the dart larger or the tip smaller` }
    darts.push(dart)
  }
  darts.sort((a, b) => a.from - b.from)
  const polygons = darts.map(dartPolygon)
  for (const [index, { apex, tip }] of darts.entries()) {
    const deepest = tip?.mid ?? apex
    const others = path.polyline(darts[index].to, darts[index].from + path.length)
    if (!pointInPolygon(deepest, chain.polygon) || nearestOnLine(deepest, others) < LAND_MM) {
      return { reason: 'The dart would reach the other side of the piece', depth: true }
    }
  }
  const contents = pieceContents(document, outline)
  if (contents.cutOuts.some((hole) => polygons.some((polygon) => {
    const rim = hole.chain.polygon.slice(0, -1)
    return outlinesCross(rim, polygon) || pointInPolygon(rim[0], polygon) || rim.some((point) => nearestOnLine(point, polygon) < LAND_MM)
  }))) {
    return { reason: 'The dart runs into a cut-out', depth: true }
  }
  if (document.hardwareMarkers.some((marker) => polygons.some((polygon) => pointInPolygon(marker.point, polygon)))) {
    return { reason: 'There is hardware where the dart goes', depth: true }
  }

  const replaced = new Map<string, Shape[]>(chain.shapeIds.map((id) => [id, []]))
  const parts: OutlinePart[] = []
  const walked: Array<{ shape: Shape; reversed: boolean }> = []
  const seams: Array<[string, string]> = []
  const sideLines: Array<{ start: Point; end: Point; like: Shape }> = []
  const heirs = new Map<string, { shape: Shape; worth: number }>()
  darts.forEach((dart, index) => {
    const like = byId.get(chain.segments[path.locate(dart.from, true).curve].shapeId)!
    const base = { ...copyShapeProps(like) }
    const add = (shape: Shape) => {
      replaced.get(like.id)!.push(shape)
      parts.push({ shapeId: shape.id })
      walked.push({ shape, reversed: false })
      return shape.id
    }
    const [down, up] = dart.legs
    const first = add({ ...base, id: uid(), type: 'line', start: down[0], end: down[1] })
    if (dart.tip) add({ ...base, id: uid(), type: 'arc', ...dart.tip })
    seams.push([first, add({ ...base, id: uid(), type: 'line', start: up[0], end: up[1] })])
    sideLines.push({ start: down[0], end: down[1], like }, { start: up[1], end: up[0], like })

    const next = darts[index + 1]?.from ?? darts[0].from + path.length
    for (const span of path.spans(dart.to, next)) {
      const { shapeId, reversed } = chain.segments[span.curve]
      const source = byId.get(shapeId)!
      const [from, to] = [path.distanceAt(span.curve, span.from), path.distanceAt(span.curve, span.to)]
      if (to - from < 0.01) continue
      const whole = span.from <= 0 && span.to >= 1
      const shape = whole ? source : { ...(reversed ? shapeSection(source, 1 - span.to, 1 - span.from) : shapeSection(source, span.from, span.to)), id: uid() }
      if (to - from > (heirs.get(shapeId)?.worth ?? 0)) heirs.set(shapeId, { shape, worth: to - from })
      replaced.get(shapeId)!.push(shape)
      parts.push({ shapeId: shape.id, from, to })
      walked.push({ shape, reversed })
    }
  })
  // The longest part of a line that is left keeps its id.
  for (const [id, { shape }] of heirs) {
    const part = parts.find((entry) => entry.shapeId === shape.id)!
    part.shapeId = id
    shape.id = id
  }
  const polygon = walked.flatMap(({ shape, reversed }) => {
    const count = shape.type === 'line' ? 1 : 32
    return Array.from({ length: count }, (_, step) => evaluateShapeAt(shape, reversed ? 1 - step / count : step / count))
  })
  if (selfCrossing(polygon, true)) return { reason: 'The dart runs into another edge', depth: true }

  const newIds = new Set(parts.filter((part) => part.from === undefined).map((part) => part.shapeId))
  const cutOutIds = new Set(contents.cutOuts.flatMap((hole) => hole.chain.shapeIds))
  for (const shape of contents.shapes) {
    if (cutOutIds.has(shape.id)) continue
    if (shape.type === 'text') {
      const middle = { x: (shape.start.x + shape.end.x) / 2, y: (shape.start.y + shape.end.y) / 2 }
      if (polygons.some((area) => pointInPolygon(middle, area))) replaced.set(shape.id, [])
      continue
    }
    const left = outsideDarts(shape, polygons)
    if (left.length === 1 && left[0].from === 0 && left[0].to === 1) continue
    const longest = left.reduce((best, { from, to }, index) => (to - from > left[best].to - left[best].from ? index : best), 0)
    replaced.set(shape.id, left.map(({ from, to }, index) => ({ ...shapeSection(shape, from, to), id: index === longest ? shape.id : uid() })))
  }

  const stitchLine = document.lineTypes.find((type) => type.role === 'stitch')
  const holeLines: LineShape[] = []
  const added: StitchHole[] = []
  let holesPerSide = 0
  if (settings.holes) {
    sideLines.forEach(({ start, end, like }, index) => {
      const length = distance(start, end)
      const from = settings.marginMm
      // Leaves a stitch of leather above a tip, where the two rows run into each other.
      const to = length - settings.marginMm
      const steps = Math.floor((to - from) / settings.pitchMm + 1e-6)
      if (steps < 0) return
      const dart = darts[Math.floor(index / 2)]
      const across = { x: (end.y - start.y) / length, y: (start.x - end.x) / length }
      const probe = alongLeg(start, end, length / 2, { x: across.x * 0.01, y: across.y * 0.01 })
      const sign = pointInPolygon(probe, dartPolygon(dart)) ? -settings.marginMm : settings.marginMm
      const aside = { x: across.x * sign, y: across.y * sign }
      const line: LineShape = {
        ...copyShapeProps(like), id: uid(), type: 'line', ...(stitchLine ? { lineTypeId: stitchLine.id } : {}),
        start: alongLeg(start, end, from, aside), end: alongLeg(start, end, Math.max(from + 0.1, from + steps * settings.pitchMm), aside),
      }
      holeLines.push(line)
      holesPerSide = steps + 1
      const angleDeg = (Math.atan2(end.y - start.y, end.x - start.x) * 180) / Math.PI
      for (let step = 0; step <= steps; step += 1) {
        added.push({ ...createStitchHole({ shapeId: line.id, point: alongLeg(start, end, from + step * settings.pitchMm, aside), angleDeg }, holeDefaults), sequence: step })
      }
    })
    if (added.some((hole) => !pointInPolygon(hole.point, polygon) || contents.cutOuts.some((cutOut) => pointInPolygon(hole.point, cutOut.chain.polygon)))) {
      return { reason: 'The holes along the dart would fall off the leather. Move them closer to the cut, or leave them out' }
    }
    if (added.some((hole, index) => added.slice(index + 1).some((other) => other.shapeId !== hole.shapeId && distance(hole.point, other.point) < settings.pitchMm / 2))) {
      return { reason: 'The holes along the darts would run into each other. Leave more room between the darts, or leave the holes out' }
    }
  }

  // A row already there gives way: holes too close to a side would tear out into the
  // dart, and two nearly touching would tear into one.
  const ownIds = new Set([...chain.shapeIds, ...contents.shapes.map((shape) => shape.id)])
  const clear = settings.holes ? settings.marginMm * 0.75 : LAND_MM
  const gone = (point: Point) =>
    darts.some(({ legs }, index) => pointInPolygon(point, polygons[index]) || legs.some((leg) => nearestOnLine(point, leg) < clear)) ||
    added.some((other) => distance(point, other.point) < settings.pitchMm * 0.6)
  const stitchHoles = document.stitchHoles.flatMap((hole): StitchHole[] => {
    if (!ownIds.has(hole.shapeId)) return [hole]
    if (gone(hole.point)) return []
    const shapes = replaced.get(hole.shapeId)?.filter((shape) => !newIds.has(shape.id)) ?? [byId.get(hole.shapeId)!]
    if (shapes.length === 0) return []
    const near = shapes.reduce((best, shape) => (nearestOnShape(shape, hole.point).distance < nearestOnShape(best, hole.point).distance - TINY ? shape : best))
    // Still one row of stitches: the dart is sewn shut before it.
    return [{ ...hole, shapeId: near.id, ...(shapes.length > 1 ? { chainId: hole.chainId ?? `run-${hole.shapeId}` } : {}) }]
  })

  const changed: PieceDocument = {
    ...document,
    shapes: [...document.shapes.flatMap((shape) => replaced.get(shape.id) ?? [shape]), ...holeLines],
    stitchHoles: [...normalizeStitchHoleSequences(stitchHoles), ...added],
    patternPieces: document.patternPieces.map((entry) => (entry.id === piece?.id
      ? {
          ...entry,
          internalShapeIds: [...entry.internalShapeIds.flatMap((id) => replaced.get(id)?.map((shape) => shape.id) ?? [id]), ...holeLines.map((line) => line.id)],
        }
      : entry)),
  }
  const cut = remapPieceEdges(changed, outline, parts)
  return { document: piece ? sewDarts(cut, piece.id, seams, settings) : cut, holesPerSide }
}

/** Joins the two sides of each dart: the piece sewn to itself, mouth to mouth and tip to tip. */
function sewDarts(document: PieceDocument, pieceId: string, seams: Array<[string, string]>, { pitchMm }: DartSettings): PieceDocument {
  const chain = documentOutlines(document).closed.find((entry) => entry.piece?.id === pieceId)?.chain
  const first = Math.min(...document.seamConnections.map((seam) => seam.sequence ?? Infinity))
  const connections = seams.map(([from, to], index): SeamConnection => {
    const span = (boundaryShapeId: string) =>
      ({ pieceId, edgeIndex: chain?.segments.find((segment) => segment.shapeId === boundaryShapeId)?.startIndex ?? 0, boundaryShapeId, t0: 0, t1: 1 })
    return withMirroredSingleRefs({
      id: uid(), name: seams.length > 1 ? `Dart ${index + 1}` : 'Dart', kind: 'sewn', reversed: true, stitchSpacingMm: pitchMm, from: span(from), to: span(to),
      ...(Number.isFinite(first) ? { sequence: first - seams.length + index } : {}),
    }, [span(from)], [span(to)])
  })
  // A dart is shut before the edge it is in is sewn on.
  return { ...document, seamConnections: [...connections, ...document.seamConnections] }
}

function nearestOnLine(point: Point, line: Point[]): number {
  let best = Infinity
  for (let index = 1; index < line.length; index += 1) {
    const [a, b] = [line[index - 1], line[index]]
    const lengthSq = (b.x - a.x) ** 2 + (b.y - a.y) ** 2 || 1
    const t = Math.max(0, Math.min(1, ((point.x - a.x) * (b.x - a.x) + (point.y - a.y) * (b.y - a.y)) / lengthSq))
    best = Math.min(best, Math.hypot(point.x - a.x - (b.x - a.x) * t, point.y - a.y - (b.y - a.y) * t))
  }
  return best
}

type Attempt = { document: PieceDocument; holesPerSide: number; places: Places } | (SwingFailure & { depth?: boolean })

function attempt(document: PieceDocument, outline: PieceOutline, places: Places, settings: DartSettings, holeDefaults: StitchHoleDefaults): Attempt {
  const { middles } = places
  if (!settings.keepLength) {
    const cut = cutDarts(document, outline, middles, settings, holeDefaults)
    return 'reason' in cut ? cut : { ...cut, places }
  }
  // Opened by its width at every place, a dart then takes out just what was put in.
  const cuts = middles.flatMap((s) => cutAcross(outline, s) ?? [])
  if (cuts.length < middles.length) return { reason: 'There is no edge opposite to turn about, so the edge cannot keep its length' }
  const opened = openCuts(document, outline, cuts, { gainMm: middles.length * settings.widthMm }, 'both')
  if ('reason' in opened) {
    // The leather put in goes right across the piece, which is not where the darts are.
    return { reason: `${opened.reason.includes('cut-out') ? 'The piece is opened from the darts right across, and a cut-out is in the way. Move the darts' : opened.reason}. Or let the edge get shorter` }
  }
  const id = opened.document.patternPieces.find((piece) => piece.id === outline.piece?.id)?.boundaryShapeId ?? outline.chain.shapeIds[0]
  const wide = outlineWith(opened.document, id)
  if (!wide) return { reason: 'The outline would come apart' }
  const start = wide.path.nearest(opened.move(outline.path.at(places.from))).s
  const cut = cutDarts(opened.document, wide, middles.map((s, index) => start + s - places.from + (index + 0.5) * settings.widthMm), settings, holeDefaults)
  return 'reason' in cut ? cut : { ...cut, places }
}

/** Cuts darts into an edge of a piece and sews their sides together. */
export function addDarts({ document, shapeId, at, settings, holeDefaults }: DartRequest): DartResult | DartFailure {
  const outline = outlineWith(document, shapeId)
  if (!outline) return { ok: false, reason: 'This outline is open. Close it first, so there is a piece to cut' }
  if (settings.count < 1) return { ok: false, reason: 'Set how many darts, 1 to 9' }
  const places = placesFor(outline, at, settings.count, settings.widthMm)
  const widest = widestAt(places)
  if (!settings.keepLength && settings.widthMm > widest + TINY) {
    return {
      ok: false, reason: settings.count > 1 ? 'The darts would run into each other or the corners' : 'The dart is wider than this edge',
      ...(widest > 0.5 ? { most: { what: 'width', mm: Math.floor(widest * 10) / 10 } } : {}),
    }
  }
  const done = attempt(document, outline, places, settings, holeDefaults)
  if ('reason' in done) {
    if (!done.depth) return { ok: false, reason: done.reason }
    let [works, fails] = [0, settings.depthMm]
    for (let step = 0; step < 12 && fails - works > 0.05; step += 1) {
      const depthMm = (works + fails) / 2
      if ('reason' in attempt(document, outline, places, { ...settings, depthMm }, holeDefaults)) fails = depthMm
      else works = depthMm
    }
    const deepest = Math.floor(works * 10) / 10
    return { ok: false, reason: done.reason, ...(deepest >= 1 ? { most: { what: 'depth', mm: deepest } } : {}) }
  }
  const takenMm = settings.keepLength ? 0 : settings.widthMm
  const followed = settings.keepLength
    ? { document: done.document, partners: [] }
    : followSeams(document, done.document, outline, places.middles.map((s) => ({ s: outline.path.wrap(s), gainMm: -takenMm })), 'both', settings.partner)
  return {
    ok: true,
    document: followed.document,
    darts: settings.count,
    holesPerSide: done.holesPerSide,
    edgeBeforeMm: places.to - places.from,
    edgeAfterMm: places.to - places.from - takenMm * settings.count,
    sewn: outline.piece !== null,
    partners: followed.partners,
    overlaps: newOverlap(document, followed.document),
  }
}
