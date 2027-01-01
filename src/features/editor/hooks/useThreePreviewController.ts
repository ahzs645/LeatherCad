import { bendingTemper } from '../ops/leather-bending'
import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import type {
  AvatarSpec,
  AssemblyConnection,
  FoldLine,
  FaceJoin,
  HardwareMarker,
  Layer,
  LineType,
  PatternPiece,
  PieceInterface,
  PiecePlacement3D,
  SeamConnection,
  Shape,
  StitchHole,
  LeatherImageFill,
  TextureSource,
  ThreePreviewSettings,
} from '../cad/cad-types'
import { bridgeOpenOutlines } from '../ops/outline-bridging'
import { detectOutlines } from '../ops/outline-detection'
import { buildFinalProductDocumentBounds } from '../three/final-product-document-bounds'
import { analyzeFinalProductFoldSweep } from '../three/final-product-fold-sweep'
import { buildFinalProductRegions } from '../three/final-product-regions'
import { solveFinalProduct } from '../three/final-product-solver'
import { useEditorDocumentActions } from '../state/providers/EditorDocumentStateProvider'
import { useEditorToolSession } from '../state/providers/EditorToolSessionProvider'
import { useEditorToolSelector } from '../state/providers/EditorToolStateProvider'
import { applySeamPick, seamToolHint, type SeamPick } from '../tools/seam-tool-state'
import { buildSeamSewPlan, resolveSewProgress } from '../assembly/seam-sew-order'
import { keepSharedCorners } from '../assembly/seam-direction'
import { seamPieceIds, withMirroredSingleRefs } from '../assembly/seam-spans'
import { uid } from '../cad/cad-geometry'
import type { FinalProductDiagnostic } from '../three/final-product-types'
import { buildFoldTimelinePreview, retargetFoldTimeline } from '../three/fold-timeline'
import type { SeamGap } from '../assembly/seam-gaps'
import { foldLinesForPiece } from '../three/assembled-fold-regions'
import { useOpening } from './useOpening'
import { useOpeningFilm } from './useOpeningFilm'
import { useMakingSteps } from './useMakingSteps'
import { usePresentation, usePresentationMotion, usePresentationPosition } from './usePresentation'
import { useResize } from './useResize'
import { useWhatFits } from './useWhatFits'
import { useSeamAssembly } from './useSeamAssembly'
import { useUndoGesture } from './useUndoGesture'
import { LEATHER_PRESETS } from '../three/material-presets'
import { closedWhenFilled } from '../fit/room'
import { useReportedAssemblyIssues, useThreeAssemblyModel } from './useThreeAssemblyModel'
import { getLinkedPointer, setLinkedPointer, subscribeLinkedPointer } from '../ops/linked-pointer'
import type { TickLadder } from '../ops/reference-grid'
import { useEditorSelectionActions, useEditorSelectionSelector } from '../state/providers/EditorSelectionStateProvider'
import { useOptionalDisplayUnit } from '../state/providers/EditorUIStateProvider'
import type { OutlinePolygon, ThreeBridge as ThreeBridgeClass } from '../three/three-bridge'
import { describeStop } from '../workbench/what-fits-text'
import { leatherCovers, type LeatherCover } from '../ops/leather-cover'
import { useOptionalEditorDocumentApi } from '../state/providers/EditorDocumentStateProvider'
import type { ThreeBridgeDocument, ThreeBridgePresentationState, ThreeMaterialState } from '../three/three-bridge-types'
import { sayNow, translateNow } from '../ops/fill-text'
import { useTranslate } from './useTranslate'

export type ThreePreviewControllerProps = {
  shapes: Shape[]
  selectedShapeIds: string[]
  stitchHoles: StitchHole[]
  stitchThreadColor: string
  onSetStitchThreadColor: (color: string) => void
  patternPieces: PatternPiece[]
  pieceInterfaces: PieceInterface[]
  assemblyConnections: AssemblyConnection[]
  piecePlacements3d: PiecePlacement3D[]
  seamConnections: SeamConnection[]
  hardwareMarkers: HardwareMarker[]
  faceJoins: FaceJoin[]
  threePreviewSettings: ThreePreviewSettings
  avatars: AvatarSpec[]
  onSetPiecePlacements3d: Dispatch<SetStateAction<PiecePlacement3D[]>>
  onSetThreePreviewSettings: Dispatch<SetStateAction<ThreePreviewSettings>>
  onSetAvatars: Dispatch<SetStateAction<AvatarSpec[]>>
  threeTextureSource: TextureSource | null
  onSetThreeTextureSource: (source: TextureSource | null) => void
  threeTextureShapeIds: string[]
  onSetThreeTextureShapeIds: (shapeIds: string[]) => void
  foldLines: FoldLine[]
  layers: Layer[]
  lineTypes: LineType[]
  themeMode: 'dark' | 'light'
  onUpdateFoldLine: (foldLineId: string, updates: Partial<FoldLine>) => void
}

const NO_FILLS: LeatherImageFill[] = []
const NO_COVERS: readonly LeatherCover[] = []

const DEFAULT_TEXTURE_FORM: TextureSource = {
  sourceUrl: '',
  license: '',
  albedoUrl: '',
  normalUrl: '',
  roughnessUrl: '',
}

const DEFAULT_MATERIAL_STATE: ThreeMaterialState = {
  presetId: null,
  leatherColor: null,
  shadowsEnabled: false,
}

function normalizeTextureSource(value: TextureSource): TextureSource {
  const source: TextureSource = {
    sourceUrl: value.sourceUrl.trim(),
    license: value.license.trim(),
    albedoUrl: value.albedoUrl.trim(),
  }

  const normalUrl = (value.normalUrl ?? '').trim()
  if (normalUrl.length > 0) {
    source.normalUrl = normalUrl
  }

  const roughnessUrl = (value.roughnessUrl ?? '').trim()
  if (roughnessUrl.length > 0) {
    source.roughnessUrl = roughnessUrl
  }

  return source
}

function defaultPiecePlacement(pieceId: string): PiecePlacement3D {
  return {
    pieceId,
    translationMm: { x: 0, y: 0, z: 0 },
    rotationDeg: { x: 0, y: 0, z: 0 },
    flipped: false,
  }
}

const sameGaps = (before: SeamGap[] | null, after: SeamGap[] | null) =>
  before?.length === after?.length && (before ?? []).every((gap, index) => {
    const other = after![index]
    return gap.seamId === other.seamId && gap.name === other.name && gap.closed === other.closed && Math.abs(gap.gapMm - other.gapMm) < 0.05 && Math.abs(gap.swappedGapMm - other.swappedGapMm) < 0.05
  })

export function useThreePreviewController(props: ThreePreviewControllerProps) {
  const t = useTranslate()
  const {
    shapes,
    selectedShapeIds,
    stitchHoles,
    stitchThreadColor,
    patternPieces,
    pieceInterfaces,
    assemblyConnections,
    piecePlacements3d,
    seamConnections,
    hardwareMarkers,
    faceJoins,
    threePreviewSettings,
    avatars,
    onSetPiecePlacements3d,
    onSetThreePreviewSettings,
    threeTextureSource,
    onSetThreeTextureSource,
    threeTextureShapeIds,
    onSetThreeTextureShapeIds,
    foldLines,
    layers,
    lineTypes,
    themeMode,
    onUpdateFoldLine,
  } = props

  const containerRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const bridgeRef = useRef<ThreeBridgeClass | null>(null)
  const [isBridgeReady, setIsBridgeReady] = useState(false)
  const [displayUnit] = useOptionalDisplayUnit()
  const leatherImageFills = useOptionalEditorDocumentApi()?.state.leatherImageFills ?? NO_FILLS
  const [measuredGaps, setSeamGaps] = useState<SeamGap[] | null>(null)
  /** The folds are still finding their shape, so how far apart the seams are is not known yet. */
  const [isMeasuringSeams, setIsMeasuringSeams] = useState(false)
  const [gridLadder, setGridLadder] = useState<TickLadder | null>(null)

  const [textureForm, setTextureForm] = useState<TextureSource>(() => threeTextureSource ?? DEFAULT_TEXTURE_FORM)
  const [textureStatus, setTextureStatus] = useState('Default leather material active')
  const [studioRenderStatus, setStudioRenderStatus] = useState<string | null>(null)
  const [isStudioRendering, setIsStudioRendering] = useState(false)
  const [hidden3dLayerIds, setHidden3dLayerIds] = useState<string[]>([])
  const [materialState, setMaterialState] = useState<ThreeMaterialState>(DEFAULT_MATERIAL_STATE)

  const effectiveHidden3dLayerIds = useMemo(
    () => hidden3dLayerIds.filter((layerId) => layers.some((layer) => layer.id === layerId)),
    [hidden3dLayerIds, layers],
  )

  const visible3dLayerIdSet = useMemo(
    () =>
      new Set(
        layers
          .filter((layer) => layer.visible && !effectiveHidden3dLayerIds.includes(layer.id))
          .map((layer) => layer.id),
      ),
    [layers, effectiveHidden3dLayerIds],
  )

  const layersFor3d = useMemo(
    () =>
      layers.map((layer) =>
        effectiveHidden3dLayerIds.includes(layer.id)
          ? {
              ...layer,
              visible: false,
            }
          : layer,
      ),
    [layers, effectiveHidden3dLayerIds],
  )

  const shapesIn3dView = useMemo(
    () => shapes.filter((shape) => visible3dLayerIdSet.has(shape.layerId)),
    [shapes, visible3dLayerIdSet],
  )

  const visibleLayerCountIn3d = useMemo(
    () => layers.filter((layer) => layer.visible && !effectiveHidden3dLayerIds.includes(layer.id)).length,
    [layers, effectiveHidden3dLayerIds],
  )

  const outlines = useMemo(() => bridgeOpenOutlines(detectOutlines(shapesIn3dView, lineTypes)), [shapesIn3dView, lineTypes])

  const outlinePolygons = useMemo<OutlinePolygon[]>(() => {
    const { chains } = outlines
    const result: OutlinePolygon[] = []
    for (const chain of chains) {
      if (!chain.isClosed || chain.area < 1) continue
      const firstShape = shapesIn3dView.find((shape) => shape.id === chain.shapeIds[0])
      if (!firstShape) continue
      result.push({
        polygon: chain.polygon,
        shapeIds: chain.shapeIds,
        segments: chain.segments,
        layerId: firstShape.layerId,
      })
    }
    return result
  }, [outlines, shapesIn3dView])

  const {
    pieceMeshes,
    effectiveSeamConnections,
    resolvedFaceJoins,
    hardware,
    explicitSeams,
    assemblyDiagnostics,
  } = useThreeAssemblyModel({
    patternPieces,
    pieceInterfaces,
    assemblyConnections,
    seamConnections,
    hardwareMarkers,
    faceJoins,
    piecePlacements3d,
    stitchHoles,
    foldLines,
    outlines,
    outlinePolygons,
    shapesIn3dView,
    layersFor3d,
    threePreviewSettings,
  })
  /** Folds marked as an edge folded under that go right across their piece. */
  const turnedFoldIds = useMemo(() => new Set(pieceMeshes.flatMap(({ turned }) => turned?.edges.map(({ foldId }) => foldId) ?? [])), [pieceMeshes])
  const whatFits = useWhatFits({
    enabled: threePreviewSettings.mode === 'assembled',
    patternPieces,
    pieceMeshes,
    shapes: shapesIn3dView,
    stitchHoles,
    foldLines,
    piecePlacements3d,
    seamConnections: effectiveSeamConnections,
    faceJoins,
    resolvedJoins: resolvedFaceJoins,
    thicknessMm: threePreviewSettings.thicknessMm,
    contents: threePreviewSettings.contents,
    onSetThreePreviewSettings,
  })
  const closing = whatFits.filled?.closing ?? null
  const seamGaps = useMemo(
    () => measuredGaps && closedWhenFilled(measuredGaps, closing, new Set(resolvedFaceJoins.filter(({ opens }) => opens).map(({ id }) => id))),
    [closing, measuredGaps, resolvedFaceJoins],
  )
  useReportedAssemblyIssues({ assemblyDiagnostics, resolvedFaceJoins, seamGaps, pieceMeshes, piecePlacements3d })
  const openClose = useOpening({
    enabled: threePreviewSettings.mode === 'assembled',
    patternPieces,
    pieceMeshes,
    foldLines,
    piecePlacements3d,
    seamConnections: effectiveSeamConnections,
    faceJoins: resolvedFaceJoins,
    timeline: threePreviewSettings.foldTimeline,
    temper: bendingTemper(threePreviewSettings),
    closing,
  })
  const { setRolledReach } = openClose.player
  const resize = useResize({ layers, placements: piecePlacements3d, settings: threePreviewSettings, onSetThreePreviewSettings, unit: displayUnit })
  const drawnRef = useRef<{ bridge: ThreeBridgeClass; documentState: ThreeBridgeDocument } | null>(null)
  const outlineWarnings = useMemo(
    () => assemblyDiagnostics.filter((entry) => entry.code === 'piece.outline_open'),
    [assemblyDiagnostics],
  )

  const finalProductSolveResult = useMemo(() => {
    if (threePreviewSettings.mode !== 'final') {
      return null
    }

    const foldTimelinePreview = buildFoldTimelinePreview({
      foldLines,
      instructions: threePreviewSettings.foldTimeline,
      progress: threePreviewSettings.finalFoldProgress,
    })

    const assemblyFinalDiagnostics: FinalProductDiagnostic[] = assemblyDiagnostics.map((diagnostic) => ({
      id: diagnostic.id,
      code: diagnostic.code,
      severity: diagnostic.severity === 'fatal' ? 'error' : diagnostic.severity,
      message: diagnostic.message,
      foldLineIds: diagnostic.entityRefs.filter((entry) => entry.kind === 'fold').map((entry) => entry.id),
      chainIds: diagnostic.entityRefs.filter((entry) => entry.kind === 'stitchHole').map((entry) => entry.id),
    }))
    const explicitDiagnostics = [...assemblyFinalDiagnostics, ...foldTimelinePreview.diagnostics]

    const regions = buildFinalProductRegions({
      layers: layersFor3d,
      lineTypes,
      shapes: shapesIn3dView,
      outlinePolygons,
    })
    const documentBounds = buildFinalProductDocumentBounds(shapesIn3dView, foldLines, outlinePolygons)
    const result = solveFinalProduct({
      foldLines: foldTimelinePreview.foldLines,
      stitchHoles,
      explicitStitchChains: explicitSeams.chains,
      explicitStitchPairs: explicitSeams.pairs,
      explicitDiagnostics,
      regions,
      outlinePolygons,
      documentBounds,
      thicknessMm: threePreviewSettings.thicknessMm,
    })
    const foldSweep = analyzeFinalProductFoldSweep({
      foldLines,
      instructions: threePreviewSettings.foldTimeline,
      stitchHoles,
      explicitStitchChains: explicitSeams.chains,
      explicitStitchPairs: explicitSeams.pairs,
      regions,
      outlinePolygons,
      documentBounds,
      thicknessMm: threePreviewSettings.thicknessMm,
      sampleCount: 21,
    })
    result.foldSweepCollisionCount = foldSweep.collisionCount
    result.foldSweepWorstProgress = foldSweep.worstProgress
    result.foldSweepSampleCount = foldSweep.sampleCount
    result.diagnostics.push(...foldSweep.diagnostics)
    return result
  }, [
    foldLines,
    explicitSeams,
    assemblyDiagnostics,
    layersFor3d,
    lineTypes,
    outlinePolygons,
    shapesIn3dView,
    stitchHoles,
    threePreviewSettings.mode,
    threePreviewSettings.finalFoldProgress,
    threePreviewSettings.foldTimeline,
    threePreviewSettings.thicknessMm,
  ])

  const piecePlacementById = useMemo(
    () => Object.fromEntries(piecePlacements3d.map((placement) => [placement.pieceId, placement])),
    [piecePlacements3d],
  )

  const visiblePatternPieces = useMemo(
    // What only goes round hidden metal is as hidden as the metal.
    () => patternPieces.filter((piece) => visible3dLayerIdSet.has(piece.layerId) && !piece.goesWith),
    [patternPieces, visible3dLayerIdSet],
  )

  const invalidPatternPieces = useMemo(
    () =>
      visiblePatternPieces.filter(
        (piece) => !outlinePolygons.some((outline) => outline.shapeIds.includes(piece.boundaryShapeId)),
      ),
    [visiblePatternPieces, outlinePolygons],
  )

  // Assembled and Avatar mode build their geometry from pattern pieces, so a document
  // that only holds raw 2D shapes renders an empty scene (Avatar mode still shows the
  // mannequin). Both the desktop viewport and the mobile panel use this to explain why.
  const showPatternPieceEmptyState =
    (threePreviewSettings.mode === 'assembled' || threePreviewSettings.mode === 'avatar') &&
    visiblePatternPieces.length === 0

  const activeAvatarId = threePreviewSettings.avatarId ?? avatars[0]?.id ?? ''
  const activeAvatar = useMemo(() => avatars.find((entry) => entry.id === activeAvatarId), [avatars, activeAvatarId])
  const avatarFormResetKey = activeAvatar
    ? `${activeAvatar.id}:${activeAvatar.name}:${activeAvatar.sourceUrl}:${activeAvatar.scaleMm}`
    : '__default-avatar__'

  // Leather is textured by the piece, so picking one side of an outline means all of it.
  const selectedOutlines = useMemo(
    () => outlines.chains.filter((chain) =>
      chain.isClosed && chain.shapeIds.some((shapeId) => selectedShapeIds.includes(shapeId))),
    [outlines, selectedShapeIds],
  )
  const selectedClosedShapeIds = useMemo(
    () => selectedOutlines.flatMap((outline) => outline.shapeIds),
    [selectedOutlines],
  )

  /**
   * The seams laid end to end on one stitch axis, so the scrubber's range and
   * its caption both come from the same place the renderer clips against.
   */
  const seamSewPlan = useMemo(
    () => buildSeamSewPlan({ seamConnections: effectiveSeamConnections, stitchPairs: explicitSeams.pairs }),
    [effectiveSeamConnections, explicitSeams],
  )

  const sewProgress = useMemo(
    () => resolveSewProgress(seamSewPlan, threePreviewSettings.sewnStitchCount ?? seamSewPlan.stitchCount),
    [seamSewPlan, threePreviewSettings.sewnStitchCount],
  )

  const documentState = useMemo<ThreeBridgeDocument>(
    () => ({
      layers: layersFor3d,
      lineTypes,
      shapes: shapesIn3dView,
      foldLines,
      stitchHoles,
      outlinePolygons,
      patternPieces,
      piecePlacements3d,
      seamConnections: effectiveSeamConnections,
      avatars,
      stitchPairs: explicitSeams.pairs,
      faceJoins: resolvedFaceJoins,
      hardware,
    }),
    [
      layersFor3d,
      lineTypes,
      shapesIn3dView,
      foldLines,
      stitchHoles,
      outlinePolygons,
      patternPieces,
      piecePlacements3d,
      effectiveSeamConnections,
      avatars,
      explicitSeams,
      resolvedFaceJoins,
      hardware,
    ],
  )
  const film = useOpeningFilm(bridgeRef, openClose, documentState)
  const { setSelectedShapeIds, setSelectedSeamId } = useEditorSelectionActions()
  const selectPieces = useCallback((pieceIds: readonly string[]) => {
    setSelectedSeamId(null)
    setSelectedShapeIds([...new Set(pieceMeshes.filter(({ pieceId }) => pieceIds.includes(pieceId)).flatMap(({ shapeSegments }) => shapeSegments.map(({ shapeId }) => shapeId)))])
  }, [pieceMeshes, setSelectedSeamId, setSelectedShapeIds])
  const selectedPieceIds = useMemo(() => {
    const selected = new Set(selectedShapeIds)
    return new Set(pieceMeshes.filter(({ shapeSegments }) => shapeSegments.some(({ shapeId }) => selected.has(shapeId))).map(({ pieceId }) => pieceId))
  }, [pieceMeshes, selectedShapeIds])
  const presentationPlace = usePresentationPosition()
  const making = useMakingSteps({ enabled: threePreviewSettings.mode === 'assembled', isPresenting: presentationPlace.position !== null, document: documentState, openedAt: openClose.openedAt, onSelect: selectPieces })
  const presentation = usePresentation({ place: presentationPlace, making, openClose, document: documentState, selectedPieceIds })
  const { presented } = presentation
  const shownStep = presentation.isOpen ? presentation.shown : making.shown

  const leatherCoversIn3d = useMemo(
    () => (leatherImageFills.length > 0 ? leatherCovers(leatherImageFills, shapesIn3dView, lineTypes) : NO_COVERS),
    [leatherImageFills, shapesIn3dView, lineTypes],
  )

  const presentationState = useMemo<ThreeBridgePresentationState>(
    () => ({
      themeMode,
      displayUnit,
      previewSettings: threePreviewSettings,
      textureSource: threeTextureSource,
      textureShapeIds: threeTextureShapeIds,
      leatherCovers: leatherCoversIn3d,
      threadColor: stitchThreadColor,
      threadMm: making.plan?.threadMm,
      material: materialState,
    }),
    [
      themeMode,
      displayUnit,
      threePreviewSettings,
      threeTextureSource,
      threeTextureShapeIds,
      leatherCoversIn3d,
      stitchThreadColor,
      making.plan?.threadMm,
      materialState,
    ],
  )

  useEffect(() => {
    if (!canvasRef.current) {
      return
    }

    let cancelled = false
    let observer: ResizeObserver | null = null
    let activeBridge: ThreeBridgeClass | null = null

    void import('../three/three-bridge')
      .then(({ ThreeBridge }) => {
        if (cancelled || !canvasRef.current) {
          return
        }

        const bridge = new ThreeBridge(canvasRef.current)
        bridge.onGridLadderChange = setGridLadder
        // Swinging a flap measures every seam again and finds them as they were.
        bridge.onSeamGapsChange = (gaps, isSettling) => {
          setIsMeasuringSeams(isSettling)
          setSeamGaps((previous) => (sameGaps(previous, gaps) ? previous : gaps))
        }
        bridge.onReachChange = setRolledReach
        activeBridge = bridge
        bridgeRef.current = bridge
        setIsBridgeReady(true)

        observer = new ResizeObserver(() => {
          const container = containerRef.current
          if (!container) {
            return
          }
          bridge.resize(container.clientWidth, container.clientHeight)
        })

        if (containerRef.current) {
          observer.observe(containerRef.current)
          bridge.resize(containerRef.current.clientWidth, containerRef.current.clientHeight)
        }
      })
      .catch((error) => {
        console.error('Failed to load 3D preview bridge', error)
      })

    return () => {
      cancelled = true
      setIsBridgeReady(false)
      observer?.disconnect()
      activeBridge?.dispose()
      bridgeRef.current = null
    }
  }, [setRolledReach])

  // Pointing at one view marks the same place on the leather in the other.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !isBridgeReady) {
      return
    }
    let frame = 0
    let pending: { x: number; y: number } | null = null
    const report = () => {
      frame = 0
      setLinkedPointer('3d', pending && (bridgeRef.current?.documentPointAt(pending.x, pending.y) ?? null))
    }
    const onMove = (event: PointerEvent) => {
      // A held button is turning the model, not pointing at it.
      pending = event.buttons === 0 ? { x: event.clientX, y: event.clientY } : null
      frame ||= requestAnimationFrame(report)
    }
    const onLeave = () => {
      pending = null
      frame ||= requestAnimationFrame(report)
    }
    const unsubscribe = subscribeLinkedPointer(() => {
      const pointer = getLinkedPointer()
      bridgeRef.current?.setLinkedPoint(pointer?.view === '2d' ? pointer.point : null)
    })
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerleave', onLeave)
    return () => {
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerleave', onLeave)
      cancelAnimationFrame(frame)
      unsubscribe()
      setLinkedPointer('3d', null)
    }
  }, [isBridgeReady])

  useEffect(() => {
    if (isBridgeReady) bridgeRef.current?.setPresented(presented)
  }, [isBridgeReady, presented])

  useEffect(() => {
    const bridge = bridgeRef.current
    if (!isBridgeReady || !bridge) {
      return
    }
    if (shownStep) {
      drawnRef.current = null
      bridge.updateDocument(shownStep.document, shownStep.opened, shownStep.view)
      return
    }
    // Opening a finished piece only moves it, so the view is not framed again.
    if (drawnRef.current?.bridge === bridge && drawnRef.current.documentState === documentState) {
      bridge.setOpened(openClose.opened())
    } else {
      drawnRef.current = { bridge, documentState }
      bridge.updateDocument(documentState, openClose.opened())
    }
    return openClose.player.subscribe(() => bridge.setOpened(openClose.opened()))
  }, [documentState, isBridgeReady, openClose, shownStep])
  usePresentationMotion({ bridgeRef, presentation, place: presentationPlace, openClose })

  useEffect(() => {
    if (isBridgeReady) {
      bridgeRef.current?.setFilled(whatFits.filled)
    }
  }, [isBridgeReady, whatFits.filled])

  // What is selected in one view is selected in the other: there is one selection.
  const selectedSeamId = useEditorSelectionSelector((state) => state.selectedSeamId)
  useEffect(() => {
    if (isBridgeReady) {
      bridgeRef.current?.setSelection(selectedShapeIds, selectedSeamId)
    }
  }, [isBridgeReady, selectedSeamId, selectedShapeIds])
  const handleSelectPiece = (pieceId: string) => {
    if (pieceMeshes.some((entry) => entry.pieceId === pieceId)) selectPieces([pieceId])
  }

  const handleViewportSelect = (clientX: number, clientY: number, extend: boolean) => {
    const picked = bridgeRef.current?.selectionAt(clientX, clientY) ?? null
    if (extend && !picked) {
      return
    }
    setSelectedShapeIds((previous) => {
      const shapeIds = picked?.shapeIds ?? []
      if (!extend) {
        return shapeIds
      }
      return shapeIds.every((shapeId) => previous.includes(shapeId))
        ? previous.filter((shapeId) => !shapeIds.includes(shapeId))
        : [...new Set([...previous, ...shapeIds])]
    })
    setSelectedSeamId(picked?.seamId ?? null)
  }

  /** Select a seam the way the document list does: with the pieces it joins. */
  const handleSelectSeam = (seamId: string) => {
    const seam = effectiveSeamConnections.find((entry) => entry.id === seamId)
    if (!seam) {
      if (faceJoins.some((join) => join.id === seamId)) {
        setSelectedShapeIds([])
        setSelectedSeamId(seamId)
      }
      return
    }
    const joined = seamPieceIds(seam)
    setSelectedShapeIds(patternPieces.filter((piece) => joined.includes(piece.id)).map((piece) => piece.boundaryShapeId))
    setSelectedSeamId(seamId)
  }

  const lastTextureSyncRef = useRef('')

  useEffect(() => {
    const bridge = bridgeRef.current
    if (!bridge || !isBridgeReady) {
      return
    }

    let cancelled = false
    const textureSyncKey = JSON.stringify({
      textureSource: threeTextureSource,
      textureShapeIds: threeTextureShapeIds,
    })
    const textureChanged = lastTextureSyncRef.current !== textureSyncKey

    const apply = async () => {
      try {
        await bridge.updatePresentation(presentationState)
        if (!textureChanged || cancelled) {
          return
        }
        if (!threeTextureSource || !threeTextureSource.albedoUrl.trim()) {
          setTextureStatus('Default leather material active')
          return
        }
        setTextureStatus(
          threeTextureShapeIds.length > 0
            ? 'Texture loaded'
            : 'Texture loaded (nothing uses it yet)',
        )
      } catch (error) {
        if (!textureChanged || cancelled) {
          return
        }
        const message = error instanceof Error ? error.message : 'unknown error'
        setTextureStatus(sayNow('Texture load failed: {reason}', { reason: message }))
      } finally {
        lastTextureSyncRef.current = textureSyncKey
      }
    }

    void apply()
    return () => {
      cancelled = true
    }
  }, [isBridgeReady, presentationState, threeTextureShapeIds, threeTextureSource])

  const updatePlacement = (pieceId: string, updater: (current: PiecePlacement3D) => PiecePlacement3D) => {
    onSetPiecePlacements3d((previous) => {
      const existing = previous.find((entry) => entry.pieceId === pieceId) ?? defaultPiecePlacement(pieceId)
      const next = updater(existing)
      const others = previous.filter((entry) => entry.pieceId !== pieceId)
      return [...others, next]
    })
  }

  /** What a layout command keeps of a piece's placement. It lays pieces out flat. */
  const flatPlacement = (pieceId: string): PiecePlacement3D => {
    const placement: PiecePlacement3D = { ...(piecePlacementById[pieceId] ?? defaultPiecePlacement(pieceId)) }
    delete placement.bend
    delete placement.fit
    return placement
  }

  const updateVisiblePlacements = (factory: (piece: PatternPiece, index: number, total: number) => PiecePlacement3D) => {
    onSetPiecePlacements3d((previous) => {
      const nextById = new Map(previous.map((entry) => [entry.pieceId, entry]))
      visiblePatternPieces.forEach((piece, index) => {
        nextById.set(piece.id, factory(piece, index, visiblePatternPieces.length))
      })
      return Array.from(nextById.values())
    })
  }

  const handleSpreadPieces = () => {
    updateVisiblePlacements((piece, index, total) => ({
      ...flatPlacement(piece.id),
      translationMm: {
        x: (index - (total - 1) / 2) * 140,
        y: 0,
        z: 0,
      },
      rotationDeg: { x: 0, y: 0, z: 0 },
    }))
  }

  const handleStackByLayer = () => {
    const layerOrder = new Map(layers.map((layer, index) => [layer.id, index]))
    updateVisiblePlacements((piece, index) => ({
      ...flatPlacement(piece.id),
      translationMm: {
        x: 0,
        y: 0,
        z: (layerOrder.get(piece.layerId) ?? index) * 12,
      },
      rotationDeg: { x: 0, y: 0, z: 0 },
      flipped: false,
    }))
  }

  const handleMirrorPairLayout = () => {
    const mirrorPieces = visiblePatternPieces.filter((piece) => piece.mirrorPair)
    updateVisiblePlacements((piece, index) => {
      const mirrorIndex = mirrorPieces.findIndex((entry) => entry.id === piece.id)
      const mirrored = mirrorIndex >= 0
      const spreadIndex = mirrored ? mirrorIndex : index
      const direction = spreadIndex % 2 === 0 ? -1 : 1
      return {
        ...flatPlacement(piece.id),
        translationMm: {
          x: mirrored ? direction * (120 + Math.floor(spreadIndex / 2) * 55) : 0,
          y: 0,
          z: mirrored ? Math.floor(spreadIndex / 2) * 18 : 0,
        },
        rotationDeg: { x: 0, y: mirrored ? direction * 8 : 0, z: 0 },
        flipped: mirrored ? direction < 0 : false,
      }
    })
  }

  // The 2D canvas and this view share one seam-tool state machine, so a seam can
  // be started by clicking a flat edge and finished by clicking the matching
  // edge on the assembled model.
  const toolSession = useEditorToolSession()
  const { setSeamConnections } = useEditorDocumentActions()
  const activeTool = useEditorToolSelector((state) => state.tool)
  const seamToolKind = activeTool === 'seam-multi' ? 'multi' : activeTool === 'seam' ? 'single' : null
  const [seamPickStatus, setSeamPickStatus] = useState<string | null>(null)

  const commitSeamFromPicks = (from: SeamPick[], to: SeamPick[]) => {
    const spanFor = (pick: SeamPick) => ({
      pieceId: pick.pieceId,
      edgeIndex: pick.edgeIndex,
      boundaryShapeId: pick.boundaryShapeId,
      t0: 0,
      t1: 1,
      reversed: pick.reversed,
    })
    const fromSpans = from.map(spanFor)
    const toSpans = to.map(spanFor)
    const seam = keepSharedCorners(withMirroredSingleRefs(
      {
        id: uid(),
        from: { pieceId: fromSpans[0].pieceId, edgeIndex: fromSpans[0].edgeIndex },
        to: { pieceId: toSpans[0].pieceId, edgeIndex: toSpans[0].edgeIndex },
        kind: 'sewn',
        reversed: fromSpans[0].reversed !== toSpans[0].reversed,
      },
      fromSpans,
      toSpans,
    ), pieceMeshes)
    setSeamConnections((previous) => [...previous, seam])
    setSeamPickStatus(sayNow('Created seam: {from} to {to}', { from: from[0].pieceName, to: to[to.length - 1].pieceName }))
  }

  const handleViewportSeamPick = (clientX: number, clientY: number) => {
    if (!seamToolKind) {
      return false
    }
    const picked = bridgeRef.current?.pickSeamEdgeAt(clientX, clientY) ?? null
    if (!picked) {
      setSeamPickStatus(translateNow('Seam: click an edge of a piece in the model'))
      return false
    }

    const result = applySeamPick(seamToolKind, toolSession.getSeamToolState(), {
      pieceId: picked.pieceId,
      pieceName: picked.pieceName,
      edgeIndex: picked.edgeIndex,
      boundaryShapeId: picked.boundaryShapeId,
      // Same rule the 2D tool uses: past the midpoint means the far end was
      // pointed at, so the edge runs backwards.
      reversed: picked.parameter > 0.5,
    })
    toolSession.setSeamToolState(result.state)
    if (result.commit) {
      commitSeamFromPicks(result.commit.from, result.commit.to)
    } else if (result.message) {
      setSeamPickStatus(result.message)
    }
    return true
  }

  const seamToolActive = seamToolKind !== null
  const seamToolStatus = seamToolActive
    ? (seamPickStatus ?? seamToolHint(seamToolKind, toolSession.getSeamToolState(), t))
    : null

  /** The piece a fold is on, and what else is folded there. */
  const foldOutline = (fold: FoldLine) => {
    for (const piece of patternPieces) {
      const mesh = pieceMeshes.find(({ pieceId }) => pieceId === piece.id)
      const folds = mesh ? foldLinesForPiece(piece, foldLines, mesh) : []
      if (mesh && folds.some(({ id }) => id === fold.id)) return { outer: mesh.outer, folds }
    }
    return null
  }

  const { clearSeamPlacementStatus, ...seamAssembly } = useSeamAssembly({
    patternPieces,
    pieceMeshes,
    seamConnections: effectiveSeamConnections,
    faceJoins: resolvedFaceJoins,
    foldLines,
    piecePlacements3d,
    thicknessMm: threePreviewSettings.thicknessMm,
    onSetPiecePlacements3d,
  })

  /** One drag of a 3D slider, whichever of these it moves, is one undo step. */
  const beginSliderGesture = useUndoGesture(useCallback(() => {
    onSetPiecePlacements3d((previous) => [...previous])
  }, [onSetPiecePlacements3d]))

  /**
   * A fold angle set by hand is where the fold ends up. The authored timeline can
   * hold a target of its own, which would otherwise keep winning.
   */
  const updateFoldLine = (foldLineId: string, updates: Partial<FoldLine>) => {
    onUpdateFoldLine(foldLineId, updates)
    const { angleDeg } = updates
    if (angleDeg !== undefined) {
      onSetThreePreviewSettings((previous) => {
        const foldTimeline = retargetFoldTimeline(previous.foldTimeline, foldLineId, angleDeg)
        return foldTimeline === previous.foldTimeline ? previous : { ...previous, foldTimeline }
      })
    }
  }

  const handleResetAssembly = () => {
    clearSeamPlacementStatus()
    onSetPiecePlacements3d((previous) => previous.filter((entry) => !visiblePatternPieces.some((piece) => piece.id === entry.pieceId)))
  }

  const applyPreset = (presetId: string) => {
    if (!presetId) {
      return
    }
    setMaterialState((previous) => ({
      ...previous,
      presetId,
    }))
    setTextureStatus(sayNow('Applied {preset} preset', { preset: translateNow(LEATHER_PRESETS[presetId]?.label ?? presetId) }))
  }

  const setLeatherColor = (color: string) => {
    if (!color) {
      return
    }
    setMaterialState((previous) => ({
      ...previous,
      leatherColor: color,
    }))
  }

  const enableShadows = (enabled: boolean) => {
    setMaterialState((previous) => ({
      ...previous,
      shadowsEnabled: enabled,
    }))
  }

  const captureStudioStill = async () => {
    const bridge = bridgeRef.current
    if (!bridge || isStudioRendering) {
      return
    }
    setIsStudioRendering(true)
    setStudioRenderStatus('Preparing studio render…')
    try {
      const result = await bridge.captureStudioStill({
        onProgress: (progress) => {
          const percent = Math.round(progress.progress * 100)
          setStudioRenderStatus(sayNow('Studio render: {stage} {percent}%', { stage: translateNow(progress.stage), percent }))
        },
      })
      const url = URL.createObjectURL(result.blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'leathercad-studio-render.png'
      link.click()
      URL.revokeObjectURL(url)
      setStudioRenderStatus(
        sayNow(result.denoised ? 'Studio render saved ({count} samples, denoised)' : 'Studio render saved ({count} samples)', { count: result.samples }),
      )
    } catch (error) {
      const message = error instanceof Error ? error.message : 'unknown error'
      setStudioRenderStatus(sayNow('Studio render failed: {reason}', { reason: message }))
    } finally {
      setIsStudioRendering(false)
    }
  }

  const rotateLeatherTexture = (deltaDeg: number) => {
    const bridge = bridgeRef.current
    if (!bridge) {
      return
    }
    const nextDeg = deltaDeg === 0 ? 0 : bridge.getLeatherTextureRotationDeg() + deltaDeg
    bridge.setLeatherTextureRotationDeg(nextDeg)
    setTextureStatus(
      deltaDeg === 0
        ? 'Reset leather texture rotation'
        : sayNow('Rotated leather texture to {angle}°', { angle: Math.round(((nextDeg % 360) + 360) % 360) }),
    )
  }

  const applyTextureToSelection = async () => {
    if (selectedClosedShapeIds.length === 0) {
      setTextureStatus('Select a piece or a closed outline first')
      return
    }

    const nextSource = normalizeTextureSource(textureForm)
    if (!nextSource.albedoUrl) {
      setTextureStatus('Set at least an albedo URL before applying texture')
      return
    }

    setTextureStatus('Loading texture set...')
    setTextureForm(nextSource)
    const nextAssignedIds = Array.from(new Set([...threeTextureShapeIds, ...selectedClosedShapeIds]))
    onSetThreeTextureSource(nextSource)
    onSetThreeTextureShapeIds(nextAssignedIds)
  }

  const applyTextureGlobally = async () => {
    const nextSource = normalizeTextureSource(textureForm)
    if (!nextSource.albedoUrl) {
      setTextureStatus('Set at least an albedo URL before applying texture')
      return
    }

    const allShapeIds = outlinePolygons.flatMap((outline) => outline.shapeIds)
    if (allShapeIds.length === 0) {
      setTextureStatus('No closed outlines to put a texture on')
      return
    }

    setTextureStatus('Loading texture set...')
    setTextureForm(nextSource)
    onSetThreeTextureSource(nextSource)
    onSetThreeTextureShapeIds(allShapeIds)
  }

  const clearSelectionTexture = () => {
    if (selectedClosedShapeIds.length === 0) {
      setTextureStatus('Select a piece or a closed outline first')
      return
    }
    const selectedIdSet = new Set(selectedClosedShapeIds)
    const nextAssignedIds = threeTextureShapeIds.filter((shapeId) => !selectedIdSet.has(shapeId))
    onSetThreeTextureShapeIds(nextAssignedIds)
    setTextureStatus(sayNow(selectedOutlines.length === 1 ? 'Removed the texture from {count} outline' : 'Removed the texture from {count} outlines', { count: selectedOutlines.length }))
  }

  const resetMaterial = () => {
    onSetThreeTextureSource(null)
    onSetThreeTextureShapeIds([])
    setMaterialState(DEFAULT_MATERIAL_STATE)
    setTextureForm(DEFAULT_TEXTURE_FORM)
    setTextureStatus('Switched back to default leather material')
  }

  return {
    ...props,
    seamConnections: effectiveSeamConnections,
    containerRef,
    canvasRef,
    bridgeRef,
    isBridgeReady,
    displayUnit,
    gridLadder,
    documentState,
    presentationState,
    textureForm,
    setTextureForm,
    textureStatus,
    hidden3dLayerIds,
    setHidden3dLayerIds,
    effectiveHidden3dLayerIds,
    shapesIn3dView,
    visibleLayerCountIn3d,
    visiblePatternPieces,
    invalidPatternPieces,
    outlineWarnings,
    showPatternPieceEmptyState,
    finalProductSolveResult,
    assemblyDiagnostics,
    effectiveSeamConnections,
    activeAvatarId,
    avatarFormResetKey,
    selectedClosedShapeIds,
    piecePlacementById,
    foldOutline,
    materialState,
    setMaterialState,
    updatePlacement,
    seamToolActive,
    seamToolStatus,
    onViewportSeamPick: handleViewportSeamPick,
    onViewportSelect: handleViewportSelect,
    handleSelectSeam,
    ...seamAssembly,
    openClose,
    whyItStops: whatFits.filled ? describeStop(whatFits.filled.closing, displayUnit, t) : null,
    film,
    making,
    presentation,
    whatFits,
    selectedPieceIds,
    handleSelectPiece,
    resize,
    seamSewPlan,
    sewProgress,
    handleSpreadPieces,
    handleStackByLayer,
    handleMirrorPairLayout,
    handleResetAssembly,
    applyPreset,
    setLeatherColor,
    enableShadows,
    captureStudioStill,
    studioRenderStatus,
    isStudioRendering,
    rotateLeatherTexture,
    applyTextureToSelection,
    applyTextureGlobally,
    clearSelectionTexture,
    resetMaterial,
    onUpdateFoldLine: updateFoldLine,
    turnedFoldIds,
    seamGaps,
    isMeasuringSeams,
    beginSliderGesture,
  }
}

export type ThreePreviewController = ReturnType<typeof useThreePreviewController>
