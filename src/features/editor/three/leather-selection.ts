/**
 * What a selection in the document looks like on the leather, and what a click on
 * the leather selects in the document.
 *
 * Everything here speaks flat document coordinates. Where those land in space is
 * the model's business: `SurfacePlacer` is the one thing each mode supplies.
 */

import type { ResolvedFaceJoin } from '../assembly/face-join-spots'
import { Vector3 } from 'three'
import { pointInPolygon } from '@atelier/geometry'
import type { PatternPiece, Point, SeamConnection, Shape } from '../cad/cad-types'
import { sampleShapePoints } from '../cad/cad-geometry'
import { resolveConnectionSide, stretchPoint } from '../assembly/seam-geometry'
import { resolveSeamSpans } from '../assembly/seam-spans'
import { projectSolvedPointForPreview } from './final-product-solver'
import type { SolvedFoldPanel } from './final-product-types'
import type { ModelTransform } from './model-builder-types'
import type { OutlinePolygon } from './three-bridge-types'
import type { PieceMeshData } from './piece-mesh-data'
import { distanceToSegment } from './seam-edge-picking'

/** Close enough that a line follows a rolled piece and changes panel where the leather does. */
const PATH_STEP_MM = 2
/** How near an edge a click counts as meaning it, on a piece too small to miss it. */
const EDGE_REACH_SHARE = 0.15

export type LeatherPath = { points: Point[]; pieceId?: string; layerId?: string }
/** A point on the drawn leather, and the rigid part of it that carries the point. */
export type SurfacePlacer = (point: Point, on: Omit<LeatherPath, 'points'>) => { at: Vector3; part: string } | null

type SelectionContext = {
  outlines: readonly OutlinePolygon[]
  patternPieces: readonly PatternPiece[]
  seamConnections: readonly SeamConnection[]
}

const distanceToOutline = (polygon: Point[], point: Point) =>
  Math.min(...polygon.map((start, index) => distanceToSegment(point, start, polygon[(index + 1) % polygon.length]).distance))

const offPolygon = (polygon: Point[], point: Point) =>
  pointInPolygon(point, polygon) ? 0 : distanceToOutline(polygon, point)

/** Inside an outline, or on it to within rounding. */
export const isOnOutline = (polygon: Point[], point: Point) => offPolygon(polygon, point) < 1e-3

/** The outline whose leather a flat point is on: the innermost, and on the given layer when one is known. */
export function outlineAt(outlines: readonly OutlinePolygon[], point: Point, layerId?: string): OutlinePolygon | null {
  const layered = outlines.filter((outline) => outline.layerId === layerId)
  const candidates = (layered.length > 0 ? layered : outlines)
    .filter((outline) => isOnOutline(outline.polygon, point))
    .map((outline) => ({ outline, area: polygonSize(outline.polygon) }))
  return candidates.sort((left, right) => left.area - right.area)[0]?.outline ?? null
}

function polygonSize(polygon: Point[]) {
  const xs = polygon.map((point) => point.x)
  const ys = polygon.map((point) => point.y)
  return (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys))
}

/**
 * What clicking a flat point selects: the edge it is next to, with the seam that
 * edge is sewn by, or else the whole piece.
 */
export function selectionAt(
  { outlines, patternPieces, seamConnections }: SelectionContext,
  point: Point,
  reachMm: number,
  layerId?: string,
): { shapeIds: string[]; seamId: string | null } | null {
  const outline = outlineAt(outlines, point, layerId)
  if (!outline) {
    return null
  }
  const edges = outline.polygon.map((start, index) => ({
    index,
    ...distanceToSegment(point, start, outline.polygon[(index + 1) % outline.polygon.length]),
  }))
  const nearest = edges.reduce((left, right) => (right.distance < left.distance ? right : left))
  const reach = Math.min(reachMm, Math.sqrt(polygonSize(outline.polygon)) * EDGE_REACH_SHARE)
  const side = outline.segments?.find((entry) => nearest.index >= entry.startIndex && nearest.index < entry.endIndex)

  if (nearest.distance > reach || !side) {
    const piece = patternPieces.find((entry) => outline.shapeIds.includes(entry.boundaryShapeId))
    // A piece is selected through its boundary shape, as the document list does it.
    return { shapeIds: piece ? [piece.boundaryShapeId] : outline.shapeIds, seamId: null }
  }
  const walked = (nearest.index - side.startIndex + nearest.t) / (side.endIndex - side.startIndex)
  const seam = seamConnections.find((entry) =>
    [...resolveSeamSpans(entry, 'from'), ...resolveSeamSpans(entry, 'to')].some((span) =>
      (span.boundaryShapeId ? span.boundaryShapeId === side.shapeId : span.edgeIndex === nearest.index) &&
      walked >= Math.min(span.t0, span.t1) - 1e-6 &&
      walked <= Math.max(span.t0, span.t1) + 1e-6))
  return { shapeIds: [side.shapeId], seamId: seam?.id ?? null }
}

/**
 * The lines to draw for a selection. A piece picked by its boundary shape is
 * outlined whole; a seam runs along both of the edges it joins.
 *
 * A seam outlives the selection it was picked with, so it only shows while one
 * of the pieces it joins is still part of that selection.
 */
export function selectionPaths(params: SelectionContext & {
  shapes: readonly Shape[]
  pieceMeshes: readonly PieceMeshData[]
  selectedShapeIds: readonly string[]
  selectedSeamId: string | null
  faceJoins?: readonly ResolvedFaceJoin[]
}): { shapes: LeatherPath[]; seam: LeatherPath[] } {
  const { outlines, patternPieces, seamConnections, pieceMeshes, selectedSeamId } = params
  const selected = new Set(params.selectedShapeIds)
  const outlineOf = (shapeId: string) => outlines.find((outline) => outline.shapeIds.includes(shapeId))
  const pieceOf = (shapeId: string) => {
    const outline = outlineOf(shapeId)
    return patternPieces.find((piece) =>
      outline?.shapeIds.includes(piece.boundaryShapeId) || piece.internalShapeIds.includes(shapeId))
  }

  const shapes = params.shapes
    .filter((shape) => selected.has(shape.id) && shape.type !== 'text')
    .map((shape): LeatherPath => {
      const piece = pieceOf(shape.id)
      const outline = piece?.boundaryShapeId === shape.id ? outlineOf(shape.id) : undefined
      const points = outline ? [...outline.polygon, outline.polygon[0]] : sampleShapePoints(shape, 48)
      return { points, layerId: shape.layerId, pieceId: piece?.id }
    })

  const seam = seamConnections.find((entry) => entry.id === selectedSeamId)
  const meshById = new Map(pieceMeshes.map((mesh) => [mesh.pieceId, mesh]))
  const joined = seam ? [...resolveSeamSpans(seam, 'from'), ...resolveSeamSpans(seam, 'to')].map((span) => span.pieceId) : []
  const touched = [...selected].some((shapeId) => joined.includes(pieceOf(shapeId)?.id ?? ''))
  const stretches = seam && touched
    ? (['from', 'to'] as const).flatMap((side) => resolveConnectionSide(meshById, seam, side)?.stretches ?? [])
    : []
  const join = params.faceJoins?.find((entry) => entry.id === selectedSeamId)
  const onFaces = join ? (['at', 'on'] as const).map((side): LeatherPath => {
    const pieceId = side === 'at' ? join.pieceId : join.ontoPieceId
    const layerId = patternPieces.find((piece) => piece.id === pieceId)?.layerId
    return { points: spotPath(join.spots.map((spot) => spot[side])), pieceId, layerId }
  }) : []
  return {
    shapes,
    seam: [...onFaces, ...stretches.map((stretch) => ({
      points: [stretchPoint(stretch, 0), stretchPoint(stretch, 1)],
      pieceId: stretch.pieceId,
      layerId: patternPieces.find((piece) => piece.id === stretch.pieceId)?.layerId,
    }))],
  }
}

/** Along the stitches, or a ring round the one hole. */
function spotPath(spots: readonly Point[]): Point[] {
  if (spots.length > 1) return [...spots]
  return Array.from({ length: 25 }, (_, step) => {
    const angle = (step * Math.PI) / 12
    return { x: spots[0].x + 5 * Math.cos(angle), y: spots[0].y + 5 * Math.sin(angle) }
  })
}

/** The paths as line segments in space, broken wherever the leather itself is. */
export function pathSegments(paths: readonly LeatherPath[], place: SurfacePlacer): Float32Array {
  const segments: number[] = []
  for (const { points, ...on } of paths) {
    let previous: ReturnType<SurfacePlacer> = null
    const visit = (point: Point) => {
      const next = place(point, on)
      if (previous && next && previous.part === next.part) {
        segments.push(...previous.at.toArray(), ...next.at.toArray())
      }
      previous = next
    }
    points.forEach((point, index) => {
      const from = points[index - 1]
      const steps = from ? Math.max(1, Math.ceil(Math.hypot(point.x - from.x, point.y - from.y) / PATH_STEP_MM)) : 1
      for (let step = 1; step < steps; step += 1) {
        visit({ x: from.x + ((point.x - from.x) * step) / steps, y: from.y + ((point.y - from.y) * step) / steps })
      }
      visit(point)
    })
  }
  return new Float32Array(segments)
}

/** The folded panel that carries a flat point. Of panels lying over one another, the top one. */
export function finalPanelAt(panels: readonly SolvedFoldPanel[], point: Point, layerId?: string): SolvedFoldPanel | null {
  const layered = panels.filter((panel) => panel.layerId === layerId)
  let best: { panel: SolvedFoldPanel; distance: number } | null = null
  for (const panel of layered.length > 0 ? layered : panels) {
    if (panel.polygon.length < 3) continue
    const distance = offPolygon(panel.polygon, point)
    const above = best !== null && distance === best.distance && (panel.stackLevel ?? 0) > (best.panel.stackLevel ?? 0)
    if (!best || distance < best.distance || above) {
      best = { panel, distance }
    }
  }
  // A shape drawn on an edge is a rounding error off it; anything further is on no leather.
  return best && best.distance <= PATH_STEP_MM ? best.panel : null
}

/** Where a flat point sits on a folded panel, raised off its middle by a world height. */
export function finalPanelPoint(panel: SolvedFoldPanel, point: Point, transform: ModelTransform, height = 0) {
  const at = projectSolvedPointForPreview(panel, point, transform)
  if (height !== 0) {
    const right = projectSolvedPointForPreview(panel, { x: point.x + 1, y: point.y }, transform).sub(at)
    const down = projectSolvedPointForPreview(panel, { x: point.x, y: point.y + 1 }, transform).sub(at)
    at.addScaledVector(right.cross(down).normalize(), height)
  }
  return at
}
