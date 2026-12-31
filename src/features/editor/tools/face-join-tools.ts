import type { FaceFixing, FaceJoin, FaceLine, FaceSewing, HardwareMarker, Point, Shape } from '../cad/cad-types'
import { pointInPolygon } from '@atelier/geometry'
import { faceLinePoints, liesAmong, pointAlong, polylineLengthMm, shareAlong } from '../assembly/face-join-spots'
import { getFaceJoinDraft, getFaceJoinSettings, setFaceJoinDraft, type FaceJoinDraft } from '../ops/face-join-draft'
import { getPatternPieceChain, resolvePatternPieceChains } from '../ops/pattern-piece-ops'
import { clamp, distance, edgePickOptions, pickToolPoint, uid } from './tool-helpers'
import type { ToolDefinition, ToolRuntime } from './tool-types'
import { isPair, isPart, otherHalf } from '../ops/hardware-parts'
import { freshMarker } from './fresh-marker'
import { sayNow } from '../ops/fill-text'

/** Lines this nearly alike in length are taken whole, end on end. */
const SAME_LENGTH_MM = 1
/** The end of a part of a line snaps to the end of the line from this near. */
const END_SNAP_SHARE = 0.12

type PieceOutline = { id: string; name: string; polygon: Point[]; shapeIds: string[]; area: number }

let lastOutlines: { from: unknown[]; outlines: PieceOutline[] } | null = null

/** Walked again only when the drawing changed: the pointer asks for them as it moves. */
function outlinesOf(runtime: ToolRuntime): PieceOutline[] {
  const from = [runtime.stitchTargetShapes, runtime.lineTypesById, runtime.patternPieces]
  if (!lastOutlines || from.some((entry, index) => entry !== lastOutlines!.from[index])) lastOutlines = { from, outlines: walkOutlines(runtime) }
  return lastOutlines.outlines
}

function walkOutlines(runtime: ToolRuntime): PieceOutline[] {
  const { byShapeId } = resolvePatternPieceChains(runtime.stitchTargetShapes, Object.values(runtime.lineTypesById))
  return runtime.patternPieces.flatMap((piece) => {
    const chain = getPatternPieceChain(piece, byShapeId)
    return chain ? [{ id: piece.id, name: piece.name, polygon: chain.polygon, shapeIds: chain.shapeIds, area: Math.abs(chain.area) }] : []
  })
}

/** Pieces can be drawn one inside another. The smaller one is meant. */
const pieceAt = (outlines: readonly PieceOutline[], point: Point) =>
  outlines.filter(({ polygon }) => pointInPolygon(point, polygon)).sort((a, b) => a.area - b.area)[0] ?? null

/** Two pieces that are joined already go on lying as they do. */
function alikeJoin(joins: readonly FaceJoin[], a: string, b: string) {
  return joins.find(({ pieceId, ontoPieceId }) => (pieceId === a && ontoPieceId === b) || (pieceId === b && ontoPieceId === a))
}

function markerNear(runtime: ToolRuntime, point: Point): HardwareMarker | undefined {
  // As far as the mark is drawn, or half what a line is picked from: rivets stand close together.
  const reach = Math.max(4.2, edgePickOptions(runtime).pickRadiusPx / 2 / Math.max(0.1, runtime.viewportScale))
  return (runtime.hardwareMarkers ?? [])
    .filter((marker) => marker.visible && distance(marker.point, point) <= reach)
    .sort((a, b) => distance(a.point, point) - distance(b.point, point))[0]
}

/** The half that goes with another, or the flap's half: the piece clicked first goes on top. */
function newMarker(runtime: ToolRuntime, point: Point, layerId: string, like?: HardwareMarker): HardwareMarker {
  if (like) return { ...like, id: uid(), groupId: undefined, layerId, point, ...(isPair(like.kind) ? { half: otherHalf(like.half) } : {}) }
  return freshMarker(runtime, point, layerId, { half: 'flap' })
}

/** A hole this near the edge would tear out, so the pointer was not aiming for it. */
const EDGE_MARGIN_MM = 1

/** Fixings on one end of a strap are nearer than this. Further off, the leather between can arch. */
const SAME_END_MM = 60

/**
 * The second of two rivets on a strap end has to stand as far from the first on
 * both pieces, or neither lies flat. A click near that distance is taken as meant so.
 */
function evenlySpaced(point: Point, runtime: ToolRuntime): Point {
  const draft = getFaceJoinDraft()
  const piece = pieceAt(outlinesOf(runtime), point)
  if (draft?.kind !== 'fixing' || !piece || piece.id === draft.pieceId) return point
  const markerAt = (id: string) => runtime.hardwareMarkers?.find((marker) => marker.id === id)?.point
  let near: { on: Point; apart: number } | null = null
  for (const join of runtime.faceJoins ?? []) {
    if (join.kind !== 'fixing' || !alikeJoin([join], draft.pieceId, piece.id)) continue
    const [mine, theirs] = [markerAt(join.markerId), markerAt(join.ontoMarkerId)]
    if (!mine || !theirs) continue
    const [at, on] = join.pieceId === draft.pieceId ? [mine, theirs] : [theirs, mine]
    const apart = distance(at, draft.at)
    if (apart < SAME_END_MM && (!near || apart < near.apart)) near = { on, apart }
  }
  if (!near) return point
  const clicked = distance(near.on, point)
  const reach = Math.max(near.apart * 0.35, edgePickOptions(runtime).pickRadiusPx / Math.max(0.1, runtime.viewportScale))
  if (clicked < 1 || Math.abs(clicked - near.apart) > reach) return point
  const share = near.apart / clicked
  const even = { x: near.on.x + (point.x - near.on.x) * share, y: near.on.y + (point.y - near.on.y) * share }
  return pieceAt(outlinesOf(runtime), even) === piece ? even : point
}

/**
 * Where a click puts a fixing: on a marker that is there, else on what the pointer
 * snaps to, unless that is on the edge of the piece or off it. The grid is often
 * too coarse for a strap.
 */
export function fixingSpot(raw: Point, snapped: Point, runtime: ToolRuntime): Point {
  const marker = markerNear(runtime, raw)
  if (marker) return marker.point
  // The next rivet beside one that is there is a rivet of its own.
  if (markerNear(runtime, snapped)) return evenlySpaced(raw, runtime)
  const outlines = outlinesOf(runtime)
  const piece = pieceAt(outlines, raw)
  if (!piece || pieceAt(outlines, snapped) !== piece) return evenlySpaced(raw, runtime)
  const closed = [...piece.polygon, piece.polygon[0]]
  const length = polylineLengthMm(closed)
  const kept = distance(pointAlong(closed, shareAlong(closed, snapped) * length), snapped) > EDGE_MARGIN_MM ? snapped : raw
  return evenlySpaced(kept, runtime)
}

/** Whether a piece is sewn onto another by its back there, so that only its front is free. */
function isSewnDownAt(pieceId: string, point: Point, runtime: ToolRuntime) {
  const shapes = new Map(Object.entries(runtime.shapesById))
  return (runtime.faceJoins ?? []).some((join) =>
    join.kind === 'sewn' && join.pieceId === pieceId && !join.faceDown && liesAmong(point, join.lines.flatMap((line) => faceLinePoints(line, shapes))))
}

const fixingTool: ToolDefinition = {
  onPointerDown(clicked, runtime) {
    const outlines = outlinesOf(runtime)
    const marker = markerNear(runtime, clicked)
    const point = marker?.point ?? clicked
    const piece = pieceAt(outlines, point)
    if (!piece) {
      runtime.setStatus('Click inside a pattern piece. Make a piece of a closed outline first.')
      return
    }
    pickToolPoint(runtime, point)
    const draft = getFaceJoinDraft()
    if (draft?.kind !== 'fixing' || !outlines.some(({ id }) => id === draft.pieceId)) {
      setFaceJoinDraft({ kind: 'fixing', pieceId: piece.id, at: point, ...(marker ? { markerId: marker.id } : {}) })
      runtime.setStatus(sayNow('{piece} goes on top. Click the matching spot on the other piece.', { piece: piece.name }))
      return
    }
    if (distance(draft.at, point) < 0.5) {
      setFaceJoinDraft(null)
      runtime.setStatus('Started again. Click the spot on the piece that goes on top.')
      return
    }
    const layerOf = (pieceId: string) => runtime.patternPieces.find((entry) => entry.id === pieceId)?.layerId ?? runtime.activeLayerId
    if ([draft.pieceId, piece.id].some((id) => runtime.layers.find((layer) => layer.id === layerOf(id))?.locked)) {
      runtime.setStatus('One of the two pieces is on a locked layer. Unlock it first.')
      return
    }
    const joins = runtime.faceJoins ?? []
    const first = runtime.hardwareMarkers?.find(({ id }) => id === draft.markerId)
    const laid = first ?? newMarker(runtime, draft.at, layerOf(draft.pieceId), marker)
    const under = marker ?? newMarker(runtime, point, layerOf(piece.id), laid)
    if (joins.some((join) => join.kind === 'fixing' && [laid.id, under.id].every((id) => id === join.markerId || id === join.ontoMarkerId))) {
      setFaceJoinDraft(null)
      runtime.setStatus('Those two spots are joined already')
      return
    }
    const alike = alikeJoin(joins, draft.pieceId, piece.id)
    const swapped = alike !== undefined && alike.pieceId !== draft.pieceId
    const { side, faceDown = false } = alike ?? getFaceJoinSettings()
    const isLining = !alike && !faceDown && isSewnDownAt(draft.pieceId, draft.at, runtime)
    const join: FaceFixing = {
      id: uid(),
      kind: 'fixing',
      pieceId: swapped ? piece.id : draft.pieceId,
      ontoPieceId: swapped ? draft.pieceId : piece.id,
      side,
      ...(faceDown || isLining ? { faceDown: true } : {}),
      markerId: swapped ? under.id : laid.id,
      ontoMarkerId: swapped ? laid.id : under.id,
    }
    const made = [first ? null : laid, marker ? null : under].filter((entry) => entry !== null)
    if (made.length > 0) runtime.setHardwareMarkers((previous) => [...previous, ...made])
    runtime.setFaceJoins?.((previous) => [...previous, join])
    runtime.setSelectedSeamId?.(join.id)
    setFaceJoinDraft(null)
    const [top, bottom] = [join.pieceId, join.ontoPieceId].map((id) => outlines.find((entry) => entry.id === id)!.name)
    const count = joins.filter((entry) => alikeJoin([entry], piece.id, draft.pieceId)).length + 1
    const sizes = isPart(laid.kind) || Math.abs(laid.holeDiameterMm - under.holeDiameterMm) < 0.1
      ? ''
      : sayNow('The holes differ: {first} and {second} mm.', { first: laid.holeDiameterMm.toFixed(1), second: under.holeDiameterMm.toFixed(1) })
    const isHeld = joins.some((entry) => entry.kind === 'sewn' && entry.pieceId === draft.pieceId)
    const names = { top, bottom, count }
    runtime.setStatus([
      sayNow(count > 1 ? '{top} is fixed to {bottom} in {count} places' : isHeld ? '{top} is fixed to {bottom}.' : '{top} is fixed to {bottom}. It can still turn about that point; a second fixing holds it.', names),
      isLining ? sayNow('{top} is sewn down by its back, so its front meets {bottom}.', names) : '',
      sizes,
    ].filter(Boolean).join(' '))
  },
  getHint() {
    return getFaceJoinDraft()?.kind === 'fixing' ? 'Click the matching spot on the other piece' : null
  },
}

/** The line under the pointer and the piece it belongs to. */
export function faceLineAt(point: Point, runtime: ToolRuntime): { shape: Shape; piece: PieceOutline; share: number } | null {
  const outlines = outlinesOf(runtime)
  const reach = edgePickOptions(runtime).pickRadiusPx / Math.max(0.1, runtime.viewportScale)
  let best: { shape: Shape; piece: PieceOutline; share: number; off: number } | null = null
  for (const shape of runtime.stitchTargetShapes) {
    if (shape.type === 'text') continue
    const points = faceLinePoints({ shapeId: shape.id }, new Map([[shape.id, shape]]))
    if (points.length < 2) continue
    const share = shareAlong(points, point)
    const [at] = faceLinePoints({ shapeId: shape.id, from: share, to: share }, new Map([[shape.id, shape]]))
    const off = distance(at, point)
    if (off > reach || (best && off >= best.off)) continue
    const piece = outlines.find(({ shapeIds }) => shapeIds.includes(shape.id)) ?? pieceAt(outlines, at)
    if (piece) best = { shape, piece, share, off }
  }
  return best
}

const lengthOf = (lines: readonly FaceLine[], runtime: ToolRuntime) => {
  const shapes = new Map(Object.entries(runtime.shapesById))
  return lines.reduce((sum, line) => sum + polylineLengthMm(faceLinePoints(line, shapes)), 0)
}

/** As much of a line as is needed, about where it was clicked, and to its end when that is near. */
export function partOfLine(shape: Shape, share: number, neededMm: number): FaceLine {
  const length = polylineLengthMm(faceLinePoints({ shapeId: shape.id }, new Map([[shape.id, shape]])))
  if (neededMm <= 0 || length <= neededMm + SAME_LENGTH_MM) return { shapeId: shape.id }
  const part = neededMm / length
  let from = clamp(share - part / 2, 0, 1 - part)
  if (from < END_SNAP_SHARE * (1 - part)) from = 0
  else if (1 - part - from < END_SNAP_SHARE * (1 - part)) from = 1 - part
  return { shapeId: shape.id, from, to: from + part }
}

type SewnDraft = Extract<FaceJoinDraft, { kind: 'sewn' }>

/** How much of the next line clicked on the other piece is wanted. */
export const nextNeededMm = (draft: SewnDraft, runtime: ToolRuntime) =>
  lengthOf(draft.lines.slice(draft.ontoLines.length, draft.ontoLines.length + 1), runtime)

function finishSewing(draft: SewnDraft, runtime: ToolRuntime): string {
  if (!draft.ontoPieceId || draft.ontoLines.length === 0) {
    return 'Now click where these lines go on the other piece'
  }
  const { side, faceDown } = alikeJoin(runtime.faceJoins ?? [], draft.pieceId, draft.ontoPieceId) ?? getFaceJoinSettings()
  const join: FaceSewing = {
    id: uid(),
    kind: 'sewn',
    pieceId: draft.pieceId,
    ontoPieceId: draft.ontoPieceId,
    side,
    ...(faceDown ? { faceDown: true } : {}),
    lines: draft.lines,
    ontoLines: draft.ontoLines,
  }
  runtime.setFaceJoins?.((previous) => [...previous, join])
  runtime.setSelectedSeamId?.(join.id)
  setFaceJoinDraft(null)
  const nameOf = (id: string) => runtime.patternPieces.find((piece) => piece.id === id)?.name ?? id
  const [mine, theirs] = [lengthOf(join.lines, runtime), lengthOf(join.ontoLines, runtime)]
  const off = Math.abs(mine - theirs) > SAME_LENGTH_MM ? ` ${sayNow('The lines differ: {first} and {second} mm.', { first: mine.toFixed(1), second: theirs.toFixed(1) })}` : ''
  return `${sayNow('{top} is sewn onto {bottom}.', { top: nameOf(join.pieceId), bottom: nameOf(join.ontoPieceId) })}${off}`
}

const sewTool: ToolDefinition = {
  onPointerDown(point, runtime) {
    const found = faceLineAt(point, runtime)
    if (!found) {
      runtime.setStatus('Click a line or an edge of a pattern piece')
      return
    }
    const { shape, piece, share } = found
    pickToolPoint(runtime, point)
    const draft = getFaceJoinDraft()
    if (draft?.kind !== 'sewn') {
      setFaceJoinDraft({ kind: 'sewn', pieceId: piece.id, lines: [{ shapeId: shape.id }], ontoLines: [] })
      runtime.setStatus(sayNow('{piece}: 1 line. Click its other lines, or where this one goes on the other piece.', { piece: piece.name }))
      return
    }
    const toggled = (lines: FaceLine[], line: FaceLine) =>
      lines.some(({ shapeId }) => shapeId === line.shapeId) ? lines.filter(({ shapeId }) => shapeId !== line.shapeId) : [...lines, line]
    if (piece.id === draft.pieceId) {
      if (draft.ontoLines.length > 0) {
        runtime.setStatus('Go on with the other piece, or press Esc to start again')
        return
      }
      const lines = toggled(draft.lines, { shapeId: shape.id })
      setFaceJoinDraft(lines.length > 0 ? { ...draft, lines } : null)
      runtime.setStatus(sayNow(lines.length === 1 ? '{piece}: {count} line, {length} mm. Then click where they go, in the same order.' : '{piece}: {count} lines, {length} mm. Then click where they go, in the same order.', { piece: piece.name, count: lines.length, length: lengthOf(lines, runtime).toFixed(1) }))
      return
    }
    if (draft.ontoPieceId && draft.ontoPieceId !== piece.id) {
      const name = runtime.patternPieces.find(({ id }) => id === draft.ontoPieceId)?.name ?? ''
      runtime.setStatus(sayNow('These lines go on {piece}. A piece is sewn onto one other at a time.', { piece: name }))
      return
    }
    const ontoLines = toggled(draft.ontoLines, partOfLine(shape, share, nextNeededMm(draft, runtime)))
    const next: SewnDraft = { ...draft, ontoPieceId: ontoLines.length > 0 ? piece.id : undefined, ontoLines }
    if (ontoLines.length === draft.lines.length &&
      Math.abs(lengthOf(ontoLines, runtime) - lengthOf(draft.lines, runtime)) <= SAME_LENGTH_MM * draft.lines.length) {
      runtime.setStatus(finishSewing(next, runtime))
      return
    }
    setFaceJoinDraft(next)
    runtime.setStatus(sayNow('{done} of {count} lines on {piece}, {length} of {total} mm. Click the next, or Finish.', { done: ontoLines.length, count: draft.lines.length, piece: piece.name, length: lengthOf(ontoLines, runtime).toFixed(1), total: lengthOf(draft.lines, runtime).toFixed(1) }))
  },
  onCommand(command, { runtime }) {
    if (!['next', 'finish', 'done', 'enter'].includes(command.trim().toLowerCase())) return ''
    const draft = getFaceJoinDraft()
    return draft?.kind === 'sewn' ? finishSewing(draft, runtime) : 'Click the lines of the piece that is sewn on'
  },
  getHint() {
    const draft = getFaceJoinDraft()
    if (draft?.kind !== 'sewn') return null
    return draft.ontoLines.length > 0
      ? 'Click the next line on the other piece, or Finish'
      : 'Click more of its lines, or where they go'
  },
}

export const faceJoinToolDefinitions = {
  'face-fixing': fixingTool,
  'face-sew': sewTool,
} satisfies Partial<Record<string, ToolDefinition>>
