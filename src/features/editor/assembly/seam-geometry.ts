/**
 * Geometry for a seam side: turning span references into the run of boundary
 * the seam actually covers, and sampling along it by arc length.
 *
 * Shared by the stitch compiler and the assembly diagnostics so both measure a
 * seam the same way. Measuring only `connection.from` would report a 110mm
 * panel side against a 380mm gusset edge as a 270mm mismatch, when the seam
 * actually runs three panel sides against that one gusset edge.
 *
 * A side always resolves in boundary-walk order. Which way a seam is *sewn* is
 * the connection's business, not a side's: `SeamConnection.reversed` is the one
 * channel for head-to-tail intent, and the stitch compiler applies it once.
 */

import type { PieceEdgeSpan, SeamConnection } from '../cad/cad-types'
import { edgeAtIndex, edgesForShape, type PieceMeshData, type PieceOutlineEdge } from '../three/piece-mesh-data'
import { resolveSeamSpans, type SeamSide } from './seam-spans'

/**
 * One contiguous stretch of boundary a seam runs along: an edge plus the portion
 * of it in play. A span that names an authored shape expands to every sampled
 * edge of that shape, so a curved side contributes its whole arc rather than one
 * 1/48 chord.
 */
export type SeamSideStretch = {
  pieceId: string
  edge: PieceOutlineEdge
  t0: number
  t1: number
  lengthMm: number
}

export function stretchesForSpan(piece: PieceMeshData, span: PieceEdgeSpan): SeamSideStretch[] {
  const t0 = Math.min(Math.max(span.t0 ?? 0, 0), 1)
  const t1 = Math.min(Math.max(span.t1 ?? 1, 0), 1)
  const shapeEdges = span.boundaryShapeId ? edgesForShape(piece, span.boundaryShapeId) : []
  const edges = shapeEdges.length > 0 ? shapeEdges : [edgeAtIndex(piece, span.edgeIndex)].filter(Boolean) as PieceOutlineEdge[]
  if (edges.length === 0) {
    return []
  }

  // A partial span applies to the side as a whole, so distribute it across the
  // side's arc length rather than clipping each sampled chord identically.
  const totalMm = edges.reduce((sum, edge) => sum + edge.lengthMm, 0)
  if (totalMm <= 0) {
    return []
  }
  const startMm = totalMm * Math.min(t0, t1)
  const endMm = totalMm * Math.max(t0, t1)

  const stretches: SeamSideStretch[] = []
  let cursorMm = 0
  for (const edge of edges) {
    const edgeStartMm = cursorMm
    const edgeEndMm = cursorMm + edge.lengthMm
    cursorMm = edgeEndMm
    const overlapStart = Math.max(edgeStartMm, startMm)
    const overlapEnd = Math.min(edgeEndMm, endMm)
    if (overlapEnd <= overlapStart) {
      continue
    }
    stretches.push({
      pieceId: piece.pieceId,
      edge,
      t0: (overlapStart - edgeStartMm) / edge.lengthMm,
      t1: (overlapEnd - edgeStartMm) / edge.lengthMm,
      lengthMm: overlapEnd - overlapStart,
    })
  }
  return stretches
}

/** Whether the boundary walk leaves one run where it enters the next. */
function follows(previous: SeamSideStretch[], next: SeamSideStretch[]) {
  const [last, first] = [previous[previous.length - 1], next[0]]
  if (last.pieceId !== first.pieceId) {
    return false
  }
  const [end, start] = [stretchPoint(last, last.t1), stretchPoint(first, first.t0)]
  return Math.hypot(end.x - start.x, end.y - start.y) < 1e-3
}

/**
 * The runs of a side in the order the boundary is walked.
 *
 * Each run resolves in walk order, but the list can name them the other way
 * round: "up the left, across the bottom, down the right" on an outline that is
 * walked right, bottom, left. Joined as listed, the side would jump from the end
 * of one run to the far end of the next. Runs that do not touch keep the order
 * they were given in, since there is no walk to put them in.
 */
function inWalkOrder(runs: SeamSideStretch[][]) {
  if (runs.length < 2 || runs.every((run, index) => index === 0 || follows(runs[index - 1], run))) {
    return runs
  }
  for (const first of runs) {
    const ordered = [first]
    const left = new Set(runs)
    left.delete(first)
    for (let next = first; left.size > 0; ordered.push(next)) {
      const found = [...left].find((run) => follows(next, run))
      if (!found) break
      left.delete(found)
      next = found
    }
    if (ordered.length === runs.length) return ordered
  }
  return runs
}

export function resolveSeamSide(
  pieceMeshesById: Map<string, PieceMeshData>,
  spans: PieceEdgeSpan[],
): { stretches: SeamSideStretch[]; lengthMm: number; pieceIds: string[] } | null {
  const runs: SeamSideStretch[][] = []
  const pieceIds: string[] = []
  for (const span of spans) {
    const piece = pieceMeshesById.get(span.pieceId)
    if (!piece) {
      return null
    }
    if (!pieceIds.includes(span.pieceId)) {
      pieceIds.push(span.pieceId)
    }
    const spanStretches = stretchesForSpan(piece, span)
    if (spanStretches.length === 0) {
      return null
    }
    // `span.reversed` records which end of the side a pick landed on. Every
    // producer already folds that into `SeamConnection.reversed` — the seam
    // tools take the two picks' XOR, `pattern-doc-builder` folds each run's walk
    // direction in the same way — so honouring it a second time here counts one
    // flip twice. A `to` side carrying both flags then resolves head to head and
    // the seam twists: on a fold-over closure it pairs a corner with the fold
    // point instead of fold with fold.
    runs.push(spanStretches)
  }
  const stretches = inWalkOrder(runs).flat()
  if (stretches.length === 0) {
    return null
  }
  return {
    stretches,
    lengthMm: stretches.reduce((sum, stretch) => sum + stretch.lengthMm, 0),
    pieceIds,
  }
}

/** A stretch's point at `t` along its edge. */
export function stretchPoint(stretch: SeamSideStretch, t: number) {
  const { start, end } = stretch.edge
  return { x: start.x + (end.x - start.x) * t, y: start.y + (end.y - start.y) * t }
}

export function flipStretch(stretch: SeamSideStretch): SeamSideStretch {
  return { ...stretch, t0: stretch.t1, t1: stretch.t0 }
}

/** The point at arc-length `distanceMm` along a side, with the edge it sits on. */
export function sampleSide(stretches: SeamSideStretch[], distanceMm: number) {
  let remaining = distanceMm
  for (const stretch of stretches) {
    if (remaining <= stretch.lengthMm || stretch === stretches[stretches.length - 1]) {
      const local = stretch.lengthMm <= 0 ? 0 : Math.min(Math.max(remaining / stretch.lengthMm, 0), 1)
      return { stretch, t: stretch.t0 + (stretch.t1 - stretch.t0) * local }
    }
    remaining -= stretch.lengthMm
  }
  const last = stretches[stretches.length - 1]
  return { stretch: last, t: last.t1 }
}


export type ResolvedSeamSide = NonNullable<ReturnType<typeof resolveSeamSide>>

/** Resolve one side of a seam straight from the connection. */
export function resolveConnectionSide(
  pieceMeshesById: Map<string, PieceMeshData>,
  connection: SeamConnection,
  side: SeamSide,
) {
  return resolveSeamSide(pieceMeshesById, resolveSeamSpans(connection, side))
}

/**
 * The two ends of a seam side, in stitching order. Used to tell a seam that runs
 * the same way on both sides from one that crosses.
 */
export function seamSideEndpoints(side: ResolvedSeamSide) {
  const first = side.stretches[0]
  const last = side.stretches[side.stretches.length - 1]
  return { start: stretchPoint(first, first.t0), end: stretchPoint(last, last.t1) }
}

/**
 * The seam side as an ordered polyline: one point per stretch boundary, in
 * stitching order. A side that runs along several boundary shapes turns corners,
 * and those corners are exactly what a rigid piece cannot follow without
 * creasing — so callers need the turns, not just the two ends.
 */
export function seamSidePolyline(side: ResolvedSeamSide) {
  const points = side.stretches.map((stretch) => stretchPoint(stretch, stretch.t0))
  const last = side.stretches[side.stretches.length - 1]
  points.push(stretchPoint(last, last.t1))
  return points
}

/** Midpoint of a seam side, for pointing a diagnostic at something visible. */
export function seamSideMidpoint(side: ResolvedSeamSide) {
  const { stretch, t } = sampleSide(side.stretches, side.lengthMm / 2)
  return stretchPoint(stretch, t)
}
