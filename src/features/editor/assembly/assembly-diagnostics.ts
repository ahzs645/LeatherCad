import type { FoldLine, HardwareMarker, Layer, PatternPiece, PieceEdgeRef, Point, SeamConnection } from '../cad/cad-types'
import { MIN_FOLD_RADIUS_RATIO } from '../ops/fold-line-ops'
import { edgeAtIndex, type PieceMeshData } from '../three/piece-mesh'
import { resolveConnectionSide, seamSideEndpoints, seamSideMidpoint, stretchesForSpan, stretchPoint, type SeamSideStretch } from './seam-geometry'
import { resolveSeamSpans } from './seam-spans'

export type AssemblyDiagnosticSeverity = 'fatal' | 'error' | 'warning' | 'info'

export type AssemblyDiagnosticGate =
  | 'import-normalize'
  | 'draft-edit'
  | 'assembly-preflight'
  | 'fold-preflight'
  | 'simulation-qc'
  | 'manufacturing-export'

export type AssemblyDiagnosticEntityKind =
  | 'piece'
  | 'seam'
  | 'fold'
  | 'stitchHole'
  | 'layer'
  | 'shape'
  | 'notch'
  | 'hardware'
  | 'faceJoin'

export type AssemblyDiagnostic = {
  id: string
  code: string
  severity: AssemblyDiagnosticSeverity
  gate: AssemblyDiagnosticGate
  message: string
  entityRefs: Array<{
    kind: AssemblyDiagnosticEntityKind
    id: string
    label?: string
  }>
  metrics?: Record<string, number | string | boolean>
  locations?: Array<{ x: number; y: number; z?: number; edgeIndex?: number; t?: number }>
  suggestedFixes?: Array<{
    action:
      | 'reverse-seam'
      | 'split-edge'
      | 'match-stitch-count'
      | 'assign-layer-order'
      | 'increase-fold-radius'
      | 'mark-on-fold'
      | 'delete-duplicate-seam'
      | 'match-hole-size'
      | 'turn-post'
      | 'move-mate'
      | 'swap-join-faces'
      | 'cut-lining-window'
    label: string
    confidence: number
  }>
  blocking: boolean
}

/** Two spans on the same shape must overlap by more than this to conflict. */
const SPAN_OVERLAP_TOLERANCE = 1e-6

const DEFAULT_SEAM_LENGTH_TOLERANCE_MM = 1
/** Sizes are kept to the hundredth, so a hundredth short is not short. */
const RADIUS_SLACK_MM = 0.006

function pieceLabel(pieceById: Map<string, PatternPiece>, pieceId: string) {
  return pieceById.get(pieceId)?.name ?? pieceId
}

function diagnostic(params: Omit<AssemblyDiagnostic, 'blocking'> & { blocking?: boolean }): AssemblyDiagnostic {
  return {
    ...params,
    blocking: params.blocking ?? (params.severity === 'fatal' || params.severity === 'error'),
  }
}

export function buildPieceMeshMap(pieceMeshes: PieceMeshData[]) {
  return new Map(pieceMeshes.map((piece) => [piece.pieceId, piece]))
}

export function resolvePieceEdge(
  pieceMeshesById: Map<string, PieceMeshData>,
  ref: PieceEdgeRef,
) {
  const piece = pieceMeshesById.get(ref.pieceId)
  if (!piece) {
    return null
  }
  // Look up by polygon index, not array position: buildEdges drops degenerate
  // edges, so the two diverge as soon as a piece has one.
  const edge = edgeAtIndex(piece, ref.edgeIndex)
  return edge ? { piece, edge } : null
}

/** A lost edge has no place of its own. The pieces the seam joins do. */
function missingRefLocations(pieceMeshesById: Map<string, PieceMeshData>, refs: PieceEdgeRef[]) {
  return refs.flatMap((ref) => {
    const edge = resolvePieceEdge(pieceMeshesById, ref)?.edge
    const at = edge?.midpoint ?? pieceMeshesById.get(ref.pieceId)?.center
    return at ? [at] : []
  })
}

export function buildSeamAssemblyDiagnostics(params: {
  patternPieces: PatternPiece[]
  pieceMeshes: PieceMeshData[]
  seamConnections: SeamConnection[]
  lengthToleranceMm?: number
}) {
  const { patternPieces, pieceMeshes, seamConnections } = params
  const lengthToleranceMm = params.lengthToleranceMm ?? DEFAULT_SEAM_LENGTH_TOLERANCE_MM
  const pieceById = new Map(patternPieces.map((piece) => [piece.id, piece]))
  const pieceMeshesById = buildPieceMeshMap(pieceMeshes)
  const diagnostics: AssemblyDiagnostic[] = []
  const sewnEdgeUsers = new Map<string, Array<{ connection: SeamConnection; t0: number; t1: number; stretches: SeamSideStretch[] }>>()

  for (const connection of seamConnections) {
    // Measure the whole side, not just the first edge: a seam that runs three
    // panel sides against one gusset edge is not a 270mm mismatch.
    const fromSide = resolveConnectionSide(pieceMeshesById, connection, 'from')
    const toSide = resolveConnectionSide(pieceMeshesById, connection, 'to')
    const from = fromSide
      ? { piece: pieceMeshesById.get(fromSide.pieceIds[0])!, lengthMm: fromSide.lengthMm, side: fromSide }
      : null
    const to = toSide
      ? { piece: pieceMeshesById.get(toSide.pieceIds[0])!, lengthMm: toSide.lengthMm, side: toSide }
      : null

    if (!from || !to) {
      const missingRef = !from ? connection.from : connection.to
      diagnostics.push(diagnostic({
        id: `piece-edge-invalid-ref-${connection.id}`,
        code: 'piece.edge.invalid_ref',
        severity: 'fatal',
        gate: 'draft-edit',
        message: `Seam "${connection.id}" references an edge that no longer exists.`,
        entityRefs: [
          { kind: 'seam', id: connection.id },
          { kind: 'piece', id: missingRef.pieceId, label: pieceLabel(pieceById, missingRef.pieceId) },
        ],
        metrics: { edgeIndex: missingRef.edgeIndex },
        locations: missingRefLocations(pieceMeshesById, [connection.from, connection.to]),
        suggestedFixes: [{
          action: 'delete-duplicate-seam',
          label: 'Remove the stale seam connection',
          confidence: 0.7,
        }],
      }))
      continue
    }

    const deltaMm = Math.abs(from.lengthMm - to.lengthMm)
    const connectionToleranceMm = connection.toleranceMm ?? lengthToleranceMm
    if (deltaMm > connectionToleranceMm) {
      diagnostics.push(diagnostic({
        id: `seam-length-mismatch-${connection.id}`,
        code: 'seam.length_mismatch',
        severity: deltaMm > connectionToleranceMm * 4 ? 'error' : 'warning',
        gate: 'assembly-preflight',
        message: `Seam lengths differ by ${deltaMm.toFixed(1)} mm between "${from.piece.name}" and "${to.piece.name}".`,
        entityRefs: [
          { kind: 'seam', id: connection.id },
          { kind: 'piece', id: from.piece.pieceId, label: from.piece.name },
          { kind: 'piece', id: to.piece.pieceId, label: to.piece.name },
        ],
        metrics: {
          fromLengthMm: from.lengthMm,
          toLengthMm: to.lengthMm,
          deltaMm,
          toleranceMm: connectionToleranceMm,
        },
        locations: [
          { ...seamSideMidpoint(from.side), edgeIndex: connection.from.edgeIndex, t: 0.5 },
          { ...seamSideMidpoint(to.side), edgeIndex: connection.to.edgeIndex, t: 0.5 },
        ],
        blocking: deltaMm > connectionToleranceMm * 4,
      }))
    }

    const fromEnds = seamSideEndpoints(from.side)
    const toEnds = seamSideEndpoints(to.side)
    const directEndpointError =
      Math.hypot(fromEnds.start.x - toEnds.start.x, fromEnds.start.y - toEnds.start.y) +
      Math.hypot(fromEnds.end.x - toEnds.end.x, fromEnds.end.y - toEnds.end.y)
    const reversedEndpointError =
      Math.hypot(fromEnds.start.x - toEnds.end.x, fromEnds.start.y - toEnds.end.y) +
      Math.hypot(fromEnds.end.x - toEnds.start.x, fromEnds.end.y - toEnds.start.y)
    if (connection.reversed !== true && reversedEndpointError + connectionToleranceMm < directEndpointError) {
      diagnostics.push(diagnostic({
        id: `seam-direction-crossed-${connection.id}`,
        code: 'seam.direction_crossed',
        severity: 'warning',
        gate: 'assembly-preflight',
        message: `Seam "${connection.id}" may be reversed; toggle reverse edge direction if the preview twists.`,
        entityRefs: [{ kind: 'seam', id: connection.id }],
        metrics: { directEndpointError, reversedEndpointError },
        locations: [seamSideMidpoint(from.side), seamSideMidpoint(to.side)],
        suggestedFixes: [{
          action: 'reverse-seam',
          label: 'Reverse one side of the seam',
          confidence: 0.6,
        }],
      }))
    }

    if (connection.kind === 'sewn') {
      for (const ref of [...resolveSeamSpans(connection, 'from'), ...resolveSeamSpans(connection, 'to')]) {
        // Key on the authored shape where there is one, so a curved side is not
        // treated as ~48 independently sewable edges.
        const key = `${ref.pieceId}:${ref.boundaryShapeId ?? ref.edgeIndex}`
        const users = sewnEdgeUsers.get(key) ?? []
        const mesh = pieceMeshesById.get(ref.pieceId)
        users.push({ connection, t0: Math.min(ref.t0, ref.t1), t1: Math.max(ref.t0, ref.t1), stretches: mesh ? stretchesForSpan(mesh, ref) : [] })
        sewnEdgeUsers.set(key, users)
      }
    }
  }

  for (const [key, entries] of sewnEdgeUsers) {
    // Two seams may share a boundary shape as long as they cover different
    // stretches of it — a handle tacked down at each end is one shape, two
    // seams, and no conflict.
    const overlapping = entries.filter((entry, index) =>
      entries.some(
        (other, otherIndex) =>
          otherIndex !== index &&
          other.connection.id !== entry.connection.id &&
          Math.min(entry.t1, other.t1) - Math.max(entry.t0, other.t0) > SPAN_OVERLAP_TOLERANCE,
      ),
    )
    const users = Array.from(new Map(overlapping.map((entry) => [entry.connection.id, entry.connection])).values())
    if (users.length <= 1) {
      continue
    }
    const [pieceId, edgeIndex] = key.split(':')
    const shared = overlapping[0].stretches[0]
    diagnostics.push(diagnostic({
      id: `seam-duplicate-connection-${pieceId}-${edgeIndex}`,
      code: 'seam.duplicate_connection',
      severity: 'error',
      gate: 'assembly-preflight',
      message: `One edge of "${pieceLabel(pieceById, pieceId)}" is sewn more than once: ${users.map((seam) => `"${seam.name ?? seam.id}"`).join(', ')}.`,
      entityRefs: [
        { kind: 'piece', id: pieceId, label: pieceLabel(pieceById, pieceId) },
        ...users.map((connection) => ({ kind: 'seam' as const, id: connection.id })),
      ],
      metrics: { seamCount: users.length },
      ...(shared ? { locations: [stretchPoint(shared, 0.5)] } : {}),
      suggestedFixes: [{
        action: 'delete-duplicate-seam',
        label: 'Keep one seam connection for this edge',
        confidence: 0.8,
      }],
    }))
  }

  return diagnostics
}

function pointDistanceToSegment(point: Point, start: Point, end: Point) {
  const dx = end.x - start.x
  const dy = end.y - start.y
  const lengthSquared = dx * dx + dy * dy
  if (lengthSquared <= 1e-9) {
    return Math.hypot(point.x - start.x, point.y - start.y)
  }
  const t = Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared))
  return Math.hypot(point.x - (start.x + dx * t), point.y - (start.y + dy * t))
}

function boundsOverlap(left: PieceMeshData['bounds'], right: PieceMeshData['bounds']) {
  return left.minX <= right.maxX && left.maxX >= right.minX && left.minY <= right.maxY && left.maxY >= right.minY
}

function overlapCenter(left: PieceMeshData['bounds'], right: PieceMeshData['bounds']) {
  return {
    x: (Math.max(left.minX, right.minX) + Math.min(left.maxX, right.maxX)) / 2,
    y: (Math.max(left.minY, right.minY) + Math.min(left.maxY, right.maxY)) / 2,
  }
}

function pointInBounds(point: Point, bounds: PieceMeshData['bounds']) {
  return point.x >= bounds.minX && point.x <= bounds.maxX && point.y >= bounds.minY && point.y <= bounds.maxY
}

export function buildFoldAssemblyDiagnostics(params: {
  patternPieces?: PatternPiece[]
  foldLines: FoldLine[]
  pieceMeshes: PieceMeshData[]
  fallbackThicknessMm: number
}) {
  const diagnostics: AssemblyDiagnostic[] = []
  const { foldLines, pieceMeshes, fallbackThicknessMm } = params
  const onFoldPieceIds = new Set(params.patternPieces?.filter((piece) => piece.onFold).map((piece) => piece.id))

  for (const foldLine of foldLines) {
    const middle = { x: (foldLine.start.x + foldLine.end.x) / 2, y: (foldLine.start.y + foldLine.end.y) / 2 }
    const thicknessMm = foldLine.thicknessMm ?? fallbackThicknessMm
    const radiusMm = foldLine.radiusMm ?? foldLine.bendRadiusMm
    const minRadiusMm = thicknessMm * MIN_FOLD_RADIUS_RATIO
    if (typeof radiusMm === 'number' && Number.isFinite(radiusMm) && radiusMm > 0 && radiusMm < minRadiusMm - RADIUS_SLACK_MM) {
      diagnostics.push(diagnostic({
        id: `fold-radius-too-small-${foldLine.id}`,
        code: 'fold.radius_too_small',
        severity: radiusMm < thicknessMm ? 'error' : 'warning',
        gate: 'fold-preflight',
        message: `Fold radius is too tight for ${thicknessMm.toFixed(1)} mm leather.`,
        entityRefs: [{ kind: 'fold', id: foldLine.id, label: foldLine.name }],
        metrics: { radiusMm, thicknessMm, minRadiusMm },
        locations: [middle],
        suggestedFixes: [{
          action: 'increase-fold-radius',
          label: `Increase radius to at least ${minRadiusMm.toFixed(1)} mm`,
          confidence: 0.75,
        }],
        blocking: radiusMm < thicknessMm,
      }))
    }

    for (const piece of pieceMeshes) {
      // An edge that is folded under ends at its fold, as it should.
      if (onFoldPieceIds.has(piece.pieceId) || foldLine.turnsUnder) {
        continue
      }
      const onBoundary = piece.edges.some((edge) =>
        Math.max(
          pointDistanceToSegment(edge.start, foldLine.start, foldLine.end),
          pointDistanceToSegment(edge.end, foldLine.start, foldLine.end),
        ) <= 0.2,
      )
      if (onBoundary) {
        diagnostics.push(diagnostic({
          id: `fold-on-cut-boundary-${foldLine.id}-${piece.pieceId}`,
          code: 'fold.on_cut_boundary',
          severity: 'warning',
          gate: 'fold-preflight',
          message: `Fold line "${foldLine.name}" appears to lie on a cut boundary.`,
          entityRefs: [
            { kind: 'fold', id: foldLine.id, label: foldLine.name },
            { kind: 'piece', id: piece.pieceId, label: piece.name },
          ],
          locations: [middle],
          suggestedFixes: [{
            action: 'mark-on-fold',
            label: 'Mark the piece as on-fold or move the fold line',
            confidence: 0.55,
          }],
        }))
      }
    }
  }

  return diagnostics
}

export function buildAssemblyDiagnostics(params: {
  patternPieces: PatternPiece[]
  pieceMeshes: PieceMeshData[]
  seamConnections: SeamConnection[]
  foldLines: FoldLine[]
  fallbackThicknessMm: number
  layers?: Layer[]
  hardwareMarkers?: HardwareMarker[]
}) {
  const stackDiagnostics: AssemblyDiagnostic[] = []
  if (params.layers) {
    const layerById = new Map(params.layers.map((layer) => [layer.id, layer]))
    for (let leftIndex = 0; leftIndex < params.pieceMeshes.length; leftIndex += 1) {
      for (let rightIndex = leftIndex + 1; rightIndex < params.pieceMeshes.length; rightIndex += 1) {
        const left = params.pieceMeshes[leftIndex]
        const right = params.pieceMeshes[rightIndex]
        const leftPiece = params.patternPieces.find((piece) => piece.id === left.pieceId)
        const rightPiece = params.patternPieces.find((piece) => piece.id === right.pieceId)
        if (!leftPiece || !rightPiece || !boundsOverlap(left.bounds, right.bounds)) {
          continue
        }
        const leftStack = layerById.get(leftPiece.layerId)?.stackLevel
        const rightStack = layerById.get(rightPiece.layerId)?.stackLevel
        if (leftStack === rightStack || leftStack === undefined || rightStack === undefined) {
          stackDiagnostics.push(diagnostic({
            id: `layer-stack-missing-${left.pieceId}-${right.pieceId}`,
            code: 'layer.stack_missing',
            severity: 'warning',
            gate: 'assembly-preflight',
            message: `Layer order is ambiguous where "${left.name}" overlaps "${right.name}".`,
            entityRefs: [
              { kind: 'piece', id: left.pieceId, label: left.name },
              { kind: 'piece', id: right.pieceId, label: right.name },
            ],
            metrics: {
              leftStackLevel: leftStack ?? 'unset',
              rightStackLevel: rightStack ?? 'unset',
            },
            locations: [overlapCenter(left.bounds, right.bounds)],
            suggestedFixes: [{
              action: 'assign-layer-order',
              label: 'Assign layer stack levels',
              confidence: 0.65,
            }],
          }))
        }
      }
    }
  }

  const hardwareDiagnostics: AssemblyDiagnostic[] = []
  for (const marker of params.hardwareMarkers ?? []) {
    if (!marker.throughLayerIds || marker.throughLayerIds.length === 0) {
      continue
    }
    const actualPieces = params.pieceMeshes.filter((piece) => pointInBounds(marker.point, piece.bounds))
    if (actualPieces.length !== marker.throughLayerIds.length) {
      hardwareDiagnostics.push(diagnostic({
        id: `hardware-layer-count-mismatch-${marker.id}`,
        code: 'hardware.layer_count_mismatch',
        severity: 'warning',
        gate: 'assembly-preflight',
        message: `"${marker.label}" passes through ${actualPieces.length} piece(s), expected ${marker.throughLayerIds.length}.`,
        entityRefs: [{ kind: 'hardware', id: marker.id, label: marker.label }],
        metrics: { actual: actualPieces.length, expected: marker.throughLayerIds.length },
        locations: [marker.point],
      }))
    }
  }

  return [
    ...buildSeamAssemblyDiagnostics(params),
    ...buildFoldAssemblyDiagnostics(params),
    ...stackDiagnostics,
    ...hardwareDiagnostics,
  ]
}
