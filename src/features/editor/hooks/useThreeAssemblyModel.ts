import { useEffect, useMemo } from 'react'
import type {
  AssemblyConnection,
  FoldLine,
  FaceJoin,
  HardwareMarker,
  Layer,
  PatternPiece,
  PiecePlacement3D,
  PieceInterface,
  SeamConnection,
  Shape,
  StitchHole,
  ThreePreviewSettings,
} from '../cad/cad-types'
import { buildAssemblyDiagnostics, type AssemblyDiagnostic } from '../assembly/assembly-diagnostics'
import { compileAssemblyConnections, mergeCompiledSeams } from '../assembly/assembly-connection-compiler'
import { buildFaceGapDiagnostics, buildMeetingFaceDiagnostics, buildFaceJoinDiagnostics } from '../assembly/face-join-diagnostics'
import type { SeamGap } from '../assembly/seam-gaps'
import { resolveFaceJoins, type ResolvedFaceJoin } from '../assembly/face-join-spots'
import { buildHardwareDiagnostics, buildPostTurnDiagnostics, closureFits, placedHardware } from '../assembly/hardware-checks'
import { contains } from '../three/face-join-placement'
import { setClosureFits } from '../ops/closure-fits'
import { compileExplicitSeams } from '../assembly/seam-stitch-compiler'
import { reconcileSeamConnections } from '../assembly/seam-spans'
import { buildOutlineDiagnostics } from '../assembly/outline-diagnostics'
import { setAssemblyIssues } from '../ops/assembly-issues'
import type { OutlineOpening } from '../ops/outline-bridging'
import { chainsByShape, type OutlineChain } from '../ops/outline-detection'
import type { PieceMeshData } from '../three/piece-mesh-data'
import { buildModelLayout } from '../three/model-builder'
import { joinedShapes } from '../three/turned-mesh'
import type { OutlinePolygon } from '../three/three-bridge'

export function useThreeAssemblyModel(params: {
  patternPieces: PatternPiece[]
  pieceInterfaces: PieceInterface[]
  assemblyConnections: AssemblyConnection[]
  seamConnections: SeamConnection[]
  hardwareMarkers: HardwareMarker[]
  faceJoins: FaceJoin[]
  piecePlacements3d: PiecePlacement3D[]
  stitchHoles: StitchHole[]
  foldLines: FoldLine[]
  /** Outlines as drawn in 3D, small openings bridged, with every opening found. */
  outlines: { chains: OutlineChain[]; openings: OutlineOpening[] }
  outlinePolygons: OutlinePolygon[]
  shapesIn3dView: Shape[]
  layersFor3d: Layer[]
  threePreviewSettings: ThreePreviewSettings
}) {
  const pieceMeshes = useMemo(
    () => buildModelLayout({
      patternPieces: params.patternPieces,
      outlinePolygons: params.outlinePolygons,
      shapes: params.shapesIn3dView,
      foldLines: params.foldLines,
    }).pieceMeshes,
    [params.foldLines, params.outlinePolygons, params.patternPieces, params.shapesIn3dView],
  )

  const { effectiveSeamConnections, repairedSeamIds } = useMemo(() => {
    const compiled = compileAssemblyConnections({
      pieceInterfaces: params.pieceInterfaces,
      assemblyConnections: params.assemblyConnections,
    })
    const merged = mergeCompiledSeams({
      existingSeams: params.seamConnections,
      compiledSeams: compiled.seamConnections,
    })
    // Reconcile on read rather than rewriting the document: a seam authored
    // before a fillet or a path reversal still names its boundary shape, so the
    // stale index can be re-derived every time the geometry is walked. Repairing
    // in place would mean mutating the document on render.
    const reconciled = reconcileSeamConnections({
      seamConnections: merged,
      patternPieces: params.patternPieces,
      chainsByShapeId: chainsByShape(params.outlines.chains),
    })
    return {
      effectiveSeamConnections: reconciled.connections,
      repairedSeamIds: reconciled.repairedSeamIds,
    }
  }, [
    params.assemblyConnections,
    params.patternPieces,
    params.pieceInterfaces,
    params.outlines,
    params.seamConnections,
  ])

  const resolvedFaceJoins = useMemo(
    () => resolveFaceJoins(params.faceJoins, {
      patternPieces: params.patternPieces,
      shapes: params.shapesIn3dView,
      hardwareMarkers: params.hardwareMarkers,
      stitchHoles: params.stitchHoles,
      ...joinedShapes(pieceMeshes),
    }),
    [params.faceJoins, params.hardwareMarkers, params.patternPieces, params.shapesIn3dView, params.stitchHoles, pieceMeshes],
  )

  const { hardware, hardwareDiagnostics, fits } = useMemo(() => {
    const placed = placedHardware(params.hardwareMarkers, resolvedFaceJoins, pieceMeshes)
    const scene = { joins: resolvedFaceJoins, meshes: pieceMeshes, thicknessMm: params.threePreviewSettings.thicknessMm }
    const layerOf = (pieceId: string) => params.patternPieces.find((piece) => piece.id === pieceId)?.layerId
    return { hardware: placed, hardwareDiagnostics: buildHardwareDiagnostics({ ...scene, placed, foldLines: params.foldLines, stitchHoles: params.stitchHoles, layerOf }), fits: closureFits(scene) }
  }, [params.foldLines, params.hardwareMarkers, params.patternPieces, params.stitchHoles, params.threePreviewSettings.thicknessMm, pieceMeshes, resolvedFaceJoins])
  useEffect(() => {
    setClosureFits(fits)
    return () => setClosureFits([])
  }, [fits])

  const explicitSeams = useMemo(
    () => compileExplicitSeams({ pieceMeshes, seamConnections: effectiveSeamConnections }),
    [effectiveSeamConnections, pieceMeshes],
  )

  const assemblyDiagnostics = useMemo(
    () => [...buildOutlineDiagnostics({ patternPieces: params.patternPieces, ...params.outlines }), ...buildAssemblyDiagnostics({
      patternPieces: params.patternPieces,
      pieceMeshes,
      seamConnections: effectiveSeamConnections,
      foldLines: params.foldLines,
      fallbackThicknessMm: params.threePreviewSettings.thicknessMm,
      layers: params.layersFor3d,
      hardwareMarkers: params.hardwareMarkers,
    }), ...buildFaceJoinDiagnostics(resolvedFaceJoins), ...hardwareDiagnostics],
    [
      hardwareDiagnostics,
      effectiveSeamConnections,
      params.foldLines,
      params.hardwareMarkers,
      params.layersFor3d,
      params.outlines,
      params.patternPieces,
      params.threePreviewSettings.thicknessMm,
      pieceMeshes,
      resolvedFaceJoins,
    ],
  )

  return {
    pieceMeshes,
    effectiveSeamConnections,
    resolvedFaceJoins,
    hardware,
    repairedSeamIds,
    explicitSeams,
    assemblyDiagnostics,
  }
}

/** Tells the rest of the editor what is wrong, with what was measured on the model that is shown. */
export function useReportedAssemblyIssues({ assemblyDiagnostics, resolvedFaceJoins, seamGaps, pieceMeshes, piecePlacements3d }: {
  assemblyDiagnostics: AssemblyDiagnostic[]
  resolvedFaceJoins: ResolvedFaceJoin[]
  seamGaps: readonly SeamGap[] | null
  pieceMeshes: PieceMeshData[]
  piecePlacements3d: PiecePlacement3D[]
}) {
  // Kept out of the diagnostics the model is built with.
  const gapDiagnostics = useMemo(
    () => [
      ...buildFaceGapDiagnostics(resolvedFaceJoins, seamGaps ?? [], new Set(piecePlacements3d.map(({ pieceId }) => pieceId)),
        (point, pieceId) => pieceMeshes.some((mesh) => mesh.pieceId === pieceId && contains(mesh.outer, point))),
      ...buildPostTurnDiagnostics(resolvedFaceJoins, seamGaps ?? []),
      ...buildMeetingFaceDiagnostics(resolvedFaceJoins, seamGaps ?? [], (pieceId) => pieceMeshes.find((mesh) => mesh.pieceId === pieceId)?.name ?? pieceId),
    ],
    [pieceMeshes, piecePlacements3d, resolvedFaceJoins, seamGaps],
  )
  useEffect(() => {
    setAssemblyIssues([...assemblyDiagnostics, ...gapDiagnostics])
    return () => setAssemblyIssues([])
  }, [assemblyDiagnostics, gapDiagnostics])
}
