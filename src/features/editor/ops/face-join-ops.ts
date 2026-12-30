import { polygonArea } from '@atelier/geometry'
import { sampleShapePoints, uid } from '../cad/cad-geometry'
import type { FaceJoin, FaceLine, HardwareMarker, LineType, PatternPiece, PieceFace, Point, Shape } from '../cad/cad-types'
import { getPatternPieceChain, resolvePatternPieceChains } from './pattern-piece-ops'
import { isPart, movedMarker } from './hardware-parts'
import { pointInPolygon } from './outline-detection'

type JoinDocument = {
  patternPieces: PatternPiece[]
  shapes: Shape[]
  hardwareMarkers: HardwareMarker[]
}

export const faceJoinMarkerIds = (join: FaceJoin): string[] =>
  join.kind === 'fixing' ? [join.markerId, join.ontoMarkerId] : []

/** Each marker a face join holds, with the piece it is on. */
export function pieceOfJoinedMarkers(faceJoins: readonly FaceJoin[]): Map<string, string> {
  const pieces = new Map<string, string>()
  for (const join of faceJoins) {
    if (join.kind !== 'fixing') continue
    pieces.set(join.markerId, join.pieceId)
    pieces.set(join.ontoMarkerId, join.ontoPieceId)
  }
  return pieces
}

/**
 * Clasps, magnets and trim that no join holds, with the piece each is drawn on. A window
 * cut in a lining belongs to that piece as much as its outline does.
 */
function pieceOfLooseParts(document: JoinDocument & { lineTypes: LineType[] }, joined: ReadonlyMap<string, string>): Map<string, string> {
  const parts = document.hardwareMarkers.filter((marker) => isPart(marker.kind) && !joined.has(marker.id))
  if (parts.length === 0) return new Map()
  const { byShapeId } = resolvePatternPieceChains(document.shapes, document.lineTypes)
  const outlines = document.patternPieces.flatMap((piece) => {
    const polygon = getPatternPieceChain(piece, byShapeId)?.polygon
    return polygon ? [{ id: piece.id, polygon, area: Math.abs(polygonArea(polygon)) }] : []
  }).sort((a, b) => a.area - b.area)
  return new Map(parts.flatMap((marker) => {
    const on = outlines.find(({ polygon }) => pointInPolygon(marker.point, polygon))
    return on ? [[marker.id, on.id] as const] : []
  }))
}

/** Only the joins whose pieces, markers and lines are all there. Returns the same list when nothing was lost. */
export function keepSoundFaceJoins(faceJoins: ReadonlyArray<FaceJoin | null>, document: JoinDocument): FaceJoin[] {
  const pieces = new Set(document.patternPieces.map((piece) => piece.id))
  const shapes = new Set(document.shapes.map((shape) => shape.id))
  const markers = new Set(document.hardwareMarkers.map((marker) => marker.id))
  let changed = false
  const kept = faceJoins.flatMap((join): FaceJoin[] => {
    if (!join || !pieces.has(join.pieceId) || !pieces.has(join.ontoPieceId)
      || faceJoinMarkerIds(join).some((id) => !markers.has(id))) {
      changed = true
      return []
    }
    if (join.kind === 'fixing') return [join]
    const [lines, ontoLines] = [join.lines, join.ontoLines].map((side) => side.filter(({ shapeId }) => shapes.has(shapeId)))
    if (lines.length === join.lines.length && ontoLines.length === join.ontoLines.length) return [join]
    changed = true
    return lines.length > 0 && ontoLines.length > 0 ? [{ ...join, lines, ontoLines }] : []
  })
  return changed ? kept : (faceJoins as FaceJoin[])
}

/** The same join on shapes whose ids have changed. A shape that has no new id is left out. */
export function renameFaceJoin(join: FaceJoin, shapeIds: ReadonlyMap<string, string>): FaceJoin {
  if (join.kind === 'fixing') return join
  const rename = (side: FaceLine[]) => side.flatMap((line): FaceLine[] => {
    const shapeId = shapeIds.get(line.shapeId)
    return shapeId ? [{ ...line, shapeId }] : []
  })
  return { ...join, lines: rename(join.lines), ontoLines: rename(join.ontoLines) }
}

/** New joins between copies of pieces. A join with a side that was not copied is not repeated. */
export function copyFaceJoins(
  faceJoins: readonly FaceJoin[],
  pieceIds: ReadonlyMap<string, string>,
  shapeIds: ReadonlyMap<string, string>,
  markerIds: ReadonlyMap<string, string>,
): FaceJoin[] {
  return faceJoins.flatMap((join): FaceJoin[] => {
    const [pieceId, ontoPieceId] = [pieceIds.get(join.pieceId), pieceIds.get(join.ontoPieceId)]
    if (!pieceId || !ontoPieceId) return []
    if (join.kind === 'fixing') {
      const [markerId, ontoMarkerId] = [markerIds.get(join.markerId), markerIds.get(join.ontoMarkerId)]
      return markerId && ontoMarkerId ? [{ ...join, id: uid(), pieceId, ontoPieceId, markerId, ontoMarkerId }] : []
    }
    const renamed = renameFaceJoin(join, shapeIds)
    if (renamed.kind !== 'sewn' || renamed.lines.length === 0 || renamed.ontoLines.length === 0) return []
    return [{ ...renamed, id: uid(), pieceId, ontoPieceId }]
  })
}

/** The markers and joins that go along when pieces are copied. A marker whose mate stays behind comes loose. */
export function joinsOnPieces(
  pieceIds: ReadonlySet<string>,
  faceJoins: readonly FaceJoin[],
  document: JoinDocument & { lineTypes: LineType[] },
): { hardwareMarkers: HardwareMarker[]; faceJoins: FaceJoin[] } {
  const joined = pieceOfJoinedMarkers(faceJoins)
  const pieceByMarker = new Map([...joined, ...pieceOfLooseParts(document, joined)])
  return {
    hardwareMarkers: document.hardwareMarkers.filter((marker) => pieceIds.has(pieceByMarker.get(marker.id) ?? '')),
    faceJoins: faceJoins.filter((join) => pieceIds.has(join.pieceId) && pieceIds.has(join.ontoPieceId)),
  }
}

export function pasteJoinedMarkers(
  copied: { hardwareMarkers?: HardwareMarker[]; faceJoins?: FaceJoin[] },
  offset: Point,
  layerId: string | null,
  pieceIds: ReadonlyMap<string, string>,
  shapeIds: ReadonlyMap<string, string>,
): { hardwareMarkers: HardwareMarker[]; faceJoins: FaceJoin[] } {
  const markerIds = new Map<string, string>()
  const hardwareMarkers = (copied.hardwareMarkers ?? []).map((marker) => {
    const id = uid()
    markerIds.set(marker.id, id)
    return {
      ...marker, id, layerId: layerId ?? marker.layerId,
      point: { x: marker.point.x + offset.x, y: marker.point.y + offset.y },
    }
  })
  return { hardwareMarkers, faceJoins: copyFaceJoins(copied.faceJoins ?? [], pieceIds, shapeIds, markerIds) }
}

/**
 * Keep markers and joins with the pieces they are on, in the same step as the
 * edit that moved, copied or deleted a piece, so that one undo takes back both.
 */
export function followFaceJoins<State extends JoinDocument & { faceJoins: FaceJoin[]; lineTypes: LineType[] }>(
  previous: State,
  next: State,
): State {
  if (previous.faceJoins.length === 0 && next.faceJoins.length === 0 && !next.hardwareMarkers.some(({ kind }) => isPart(kind))) return next
  let state = next
  if (previous.shapes !== next.shapes) state = followAreas(previous, moveJoinedMarkers(previous, state))
  if (previous.patternPieces !== next.patternPieces) state = dropPartsOfGonePieces(previous, state)
  if (previous.shapes === next.shapes && previous.patternPieces === next.patternPieces
    && previous.hardwareMarkers === next.hardwareMarkers) return state

  const kept = keepSoundFaceJoins(state.faceJoins, state)
  if (kept === state.faceJoins) return state
  // A deleted piece takes its half of the fixing with it. The hole in the other piece stays.
  const pieces = new Set(state.patternPieces.map((piece) => piece.id))
  const pieceByMarker = pieceOfJoinedMarkers(state.faceJoins)
  const hardwareMarkers = state.hardwareMarkers.filter((marker) => {
    const pieceId = pieceByMarker.get(marker.id)
    return !pieceId || pieces.has(pieceId)
  })
  return {
    ...state,
    faceJoins: kept,
    hardwareMarkers: hardwareMarkers.length === state.hardwareMarkers.length ? state.hardwareMarkers : hardwareMarkers,
  }
}

/** A window or a trim goes with the piece it was on. */
function dropPartsOfGonePieces<State extends JoinDocument & { faceJoins: FaceJoin[]; lineTypes: LineType[] }>(previous: State, next: State): State {
  const pieces = new Set(next.patternPieces.map(({ id }) => id))
  if (previous.patternPieces.every(({ id }) => pieces.has(id))) return next
  const pieceByPart = pieceOfLooseParts(previous, pieceOfJoinedMarkers(previous.faceJoins))
  const hardwareMarkers = next.hardwareMarkers.filter(({ id }) => pieces.has(pieceByPart.get(id) ?? '') || !pieceByPart.has(id))
  return hardwareMarkers.length === next.hardwareMarkers.length ? next : { ...next, hardwareMarkers }
}

/** Marked points follow a piece that was moved, turned, mirrored or scaled as a whole. */
function moveJoinedMarkers<State extends JoinDocument & { faceJoins: FaceJoin[]; lineTypes: LineType[] }>(
  previous: State,
  next: State,
): State {
  const pieceByMarker = pieceOfJoinedMarkers(next.faceJoins)
  const untouched = new Set(previous.hardwareMarkers)
  for (const [id, pieceId] of pieceOfLooseParts(previous, pieceByMarker)) {
    // One that this edit moved itself is where it should be.
    if (next.hardwareMarkers.some((marker) => marker.id === id && untouched.has(marker))) pieceByMarker.set(id, pieceId)
  }
  if (pieceByMarker.size === 0) return next
  const joined = new Set(pieceByMarker.values())
  const pieces = previous.patternPieces.filter((piece) => joined.has(piece.id))
  if (pieces.length === 0) return next
  const [before, after] = [previous.shapes, next.shapes].map((shapes) => new Map(shapes.map((shape) => [shape.id, shape])))
  const moves = new Map<string, (point: Point) => Point>()
  const { byShapeId } = resolvePatternPieceChains(previous.shapes, previous.lineTypes)
  // Samples keep their order when a shape is moved, mirrored included.
  const samples = (shape: Shape | undefined) => (shape ? sampleShapePoints(shape, 4) : [])
  for (const piece of pieces) {
    const outline = getPatternPieceChain(piece, byShapeId)?.shapeIds ?? [piece.boundaryShapeId]
    if (outline.every((id) => before.get(id) === after.get(id))) continue
    const move = similarityBetween(
      outline.flatMap((id) => samples(before.get(id))),
      outline.flatMap((id) => samples(after.get(id))),
    )
    if (move) moves.set(piece.id, move)
  }
  if (moves.size === 0) return next
  return {
    ...next,
    hardwareMarkers: next.hardwareMarkers.map((marker) => {
      const move = moves.get(pieceByMarker.get(marker.id) ?? '')
      return move ? movedMarker(marker, move) : marker
    }),
  }
}

/** What was put in an area, or along a line, goes where that goes. Lines that are gone let go of it. */
function followAreas<State extends JoinDocument>(previous: State, next: State): State {
  if (!next.hardwareMarkers.some(({ inArea }) => inArea)) return next
  const [before, after] = [previous.shapes, next.shapes].map((shapes) => new Map(shapes.map((shape) => [shape.id, shape])))
  const untouched = new Set(previous.hardwareMarkers)
  const samples = (shapes: ReadonlyMap<string, Shape>, ids: readonly string[]) => ids.flatMap((id) => sampleShapePoints(shapes.get(id)!, 4))
  const middle = (points: readonly Point[]) => ({ x: points.reduce((sum, { x }) => sum + x, 0) / points.length, y: points.reduce((sum, { y }) => sum + y, 0) / points.length })
  let changed = false
  const hardwareMarkers = next.hardwareMarkers.map((marker) => {
    const { inArea } = marker
    if (!inArea) return marker
    if (inArea.some((id) => !after.has(id) || !before.has(id))) {
      if (inArea.every((id) => after.has(id))) return marker
      changed = true
      return { ...marker, inArea: undefined }
    }
    if (!untouched.has(marker) || inArea.every((id) => before.get(id) === after.get(id))) return marker
    changed = true
    const [was, is] = [samples(before, inArea), samples(after, inArea)]
    const move = similarityBetween(was, is)
    if (move) return movedMarker(marker, move)
    const [from, to] = [middle(was), middle(is)]
    return { ...marker, point: { x: marker.point.x + to.x - from.x, y: marker.point.y + to.y - from.y } }
  })
  return changed ? { ...next, hardwareMarkers } : next
}

/** The move, turn, flip and even scaling that takes one set of points to the other, or null when none does. */
function similarityBetween(from: Point[], to: Point[]): ((point: Point) => Point) | null {
  if (from.length < 2 || from.length !== to.length) return null
  const middle = (points: Point[]) => ({
    x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
    y: points.reduce((sum, point) => sum + point.y, 0) / points.length,
  })
  const [a, b] = [middle(from), middle(to)]
  const span = Math.max(...from.map((point) => Math.hypot(point.x - a.x, point.y - a.y)))
  if (span < 1e-6) return null
  for (const flip of [1, -1]) {
    let [cos, sin, total] = [0, 0, 0]
    from.forEach((point, index) => {
      const [x, y] = [point.x - a.x, (point.y - a.y) * flip]
      const [u, v] = [to[index].x - b.x, to[index].y - b.y]
      cos += x * u + y * v
      sin += x * v - y * u
      total += x * x + y * y
    })
    cos /= total
    sin /= total
    const move = (point: Point) => {
      const [x, y] = [point.x - a.x, (point.y - a.y) * flip]
      return { x: b.x + x * cos - y * sin, y: b.y + x * sin + y * cos }
    }
    const tolerance = 1e-4 * Math.max(1, span)
    if (from.every((point, index) => {
      const moved = move(point)
      return Math.hypot(moved.x - to[index].x, moved.y - to[index].y) <= tolerance
    })) return move
  }
  return null
}

export type FaceJoinPatch = { side?: PieceFace; faceDown?: boolean; turnDeg?: number | null; turned?: boolean }

/**
 * Change how a join lies. Two pieces can only lie on each other one way, so a
 * change of side goes for every join between the same two.
 */
export function updateFaceJoin(faceJoins: readonly FaceJoin[], id: string, patch: FaceJoinPatch): FaceJoin[] {
  const target = faceJoins.find((join) => join.id === id)
  if (!target) return [...faceJoins]
  const [side, faceDown] = [patch.side ?? target.side, patch.faceDown ?? target.faceDown === true]
  return faceJoins.map((join): FaceJoin => {
    const alike = join.pieceId === target.pieceId && join.ontoPieceId === target.ontoPieceId
    const opposite = join.pieceId === target.ontoPieceId && join.ontoPieceId === target.pieceId && target.pieceId !== target.ontoPieceId
    if (!alike && !opposite) return join
    // Seen from the other piece, a piece lying the same way up is on the other side.
    const seen: PieceFace = opposite && !faceDown ? (side === 'front' ? 'back' : 'front') : side
    const next = { ...join, side: seen, faceDown: faceDown || undefined }
    if (join.id !== id) return next
    if (next.kind === 'fixing') return patch.turnDeg === undefined ? next : { ...next, turnDeg: patch.turnDeg ?? undefined }
    return patch.turned === undefined ? next : { ...next, turned: patch.turned || undefined }
  })
}
