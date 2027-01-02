import { useEffect, useMemo, useRef, useState, type Dispatch, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type RefObject, type SetStateAction } from 'react'
import type {
  DimensionLine,
  FoldLine,
  HardwareMarker,
  Layer,
  LineShape,
  LineType,
  PatternPiece,
  PieceNotch,
  Point,
  SeamConnection,
  Shape,
  SketchGroup,
  SnapSettings,
  StitchHole,
  Viewport,
} from '../cad/cad-types'
import { resolveExtendPreview } from '../ops/geometry/line-editing'
import { dimensionTargets } from '../ops/dimension-links'
import { dimensionNumberAt, shownDimensions } from '../ops/dimension-drawing'
import { aimDimension, setDimensionTool } from '../ops/dimension-tool'
import { constrainToArmed, constrainToShift, drawsByDragging } from '../ops/armed-sizes'
import { applyEditResult, applyStitchEdit, connectedRunIds, cornerEdit, editableShapes, offsetEdit, stitchEdit, type EditResult, type StitchEditResult } from '../ops/edit-commands'
import { isPointingCommand, POINTING_COMMANDS, type PointingAim } from '../ops/pointing-commands'
import { aimAt, aimScale, isMagnified, keepLevel, stopAiming, useMagnified } from '../ops/aiming'
import { magnifiedGridStep, resolveGridStep } from '../ops/reference-grid'
import { COMMAND_HINTS } from '../ops/tool-shortcuts'
import { trimEdit, trimStitchHoles } from '../ops/trim-edit'
import { getInterfacePreferences, useInterfacePreferences } from '../ops/interface-preferences'
import { dragThresholdPx, pickNearestShape, pickRadiusPx, setHoveredShapeId, shapeMatchesBox } from '../ops/shape-picking'
import { computeMandalaIntersectionCandidates, snapPointToContext } from '../ops/pattern-ops'
import { fixingSpot } from '../tools/face-join-tools'
import { SEAM_TOOLS } from '../tools/tool-session'
import type { ToolRuntime } from '../tools/tool-types'
import { usePieceWorkspace } from './canvas-interactions/usePieceWorkspace'
import { useOptionalEditorDocumentApi } from '../state/providers/EditorDocumentStateProvider'
import { useOptionalEditorSelection } from '../state/providers/EditorSelectionStateProvider'
import { useEditorPanelSelector } from '../state/providers/EditorPanelStateProvider'
import { useEditorToolActions, useEditorToolSelector } from '../state/providers/EditorToolStateProvider'
import { useEditorUIActions, useEditorUISelector } from '../state/providers/EditorUIStateProvider'
import type { CanvasInteractionPreview, PanState } from './canvas-interactions/canvas-interaction-types'
import { useCanvasPanAndZoom } from './canvas-interactions/useCanvasPanAndZoom'
import { useCanvasTouchGestures } from './canvas-interactions/useCanvasTouchGestures'
import { useCanvasSelectionInteractions } from './canvas-interactions/useCanvasSelectionInteractions'
import { useCanvasShapeDragInteractions } from './canvas-interactions/useCanvasShapeDragInteractions'
import { useCanvasToolExecution } from './canvas-interactions/useCanvasToolExecution'
import { useCanvasViewportControls } from './canvas-interactions/useCanvasViewportControls'

export type UseCanvasInteractionsParams = {
  svgRef: RefObject<SVGSVGElement | null>
  panRef: RefObject<PanState | null>
  viewport: Viewport
  activeLayerId: string
  activeLineTypeId: string
  activeSketchGroup: SketchGroup | null
  snapSettings: SnapSettings
  foldLines: FoldLine[]
  displayShapes: Shape[]
  snapShapes: Shape[]
  customSnapPoint: Point | null
  reverseZoomDirection?: boolean
  incrementalSelection?: boolean
  lineToolConstraint?: 'none' | 'horizontal' | 'vertical' | 'relative-angle'
  relativeAngleStepDeg?: number
  lastLineAngleRad?: number | null
  reduceOneBlade?: boolean
  tangentCircleMode?: boolean
  tangentCircleDispStep?: number
  dimensionLineTypeId?: string | null
  arcDrawMode?: 'three-point' | 'radius' | 'half-moon'
  arcRadiusMm?: number
  arcHalfMoonRatio?: number
  setLastLineAngleRad?: (value: number | null) => void
  onWheelRotateSelection?: (deltaDeg: number) => void
  onWheelScaleSelection?: (factor: number) => void
  onWheelAdjustThickness?: (deltaSteps: number) => void
  onPickLineTypeFromShape?: (shapeId: string) => void
  onBezierSplitAtPoint?: (shapeId: string, worldPoint: Point) => void
  stitchTargetShapes: Shape[]
  visibleHardwareMarkers: HardwareMarker[]
  lineTypesById: Record<string, LineType>
  shapesById: Record<string, Shape>
  layers: Layer[]
  stitchHoles: StitchHole[]
  patternPieces: PatternPiece[]
  pieceNotches: PieceNotch[]
  seamConnections: SeamConnection[]
  hardwareMarkers: HardwareMarker[]
  selectedShapeIds: string[]
  selectedStitchHoleId: string | null
  selectedHardwareMarkerId: string | null
  setViewport: Dispatch<SetStateAction<Viewport>>
  setShapes: Dispatch<SetStateAction<Shape[]>>
  setStitchHoles: Dispatch<SetStateAction<StitchHole[]>>
  setSelectedStitchHoleId: Dispatch<SetStateAction<string | null>>
  setPieceNotches: Dispatch<SetStateAction<PieceNotch[]>>
  setSeamConnections: Dispatch<SetStateAction<SeamConnection[]>>
  setHardwareMarkers: Dispatch<SetStateAction<HardwareMarker[]>>
  setSelectedHardwareMarkerId: Dispatch<SetStateAction<string | null>>
  setFoldLines: Dispatch<SetStateAction<FoldLine[]>>
  setDimensionLines: Dispatch<SetStateAction<DimensionLine[]>>
  dimensionLines?: DimensionLine[]
  showDimensions?: boolean
  setShowDimensions?: Dispatch<SetStateAction<boolean>>
  setSelectedShapeIds: Dispatch<SetStateAction<string[]>>
  ensureActiveLayerWritable: () => boolean
  ensureActiveLineTypeWritable: () => boolean
}

export type { HandlePointKey } from './canvas-interactions/useCanvasShapeDragInteractions'
export type { CanvasInteractionPreview } from './canvas-interactions/canvas-interaction-types'

/** A shorter stroke than this is a click that shook. */
const DRAW_DRAG_PX = 8

export function useCanvasInteractions(params: UseCanvasInteractionsParams) {
  const {
    svgRef,
    panRef,
    viewport,
    activeLayerId,
    activeLineTypeId,
    activeSketchGroup,
    snapSettings,
    foldLines,
    displayShapes,
    snapShapes,
    customSnapPoint,
    reverseZoomDirection,
    incrementalSelection,
    lineToolConstraint = 'none',
    relativeAngleStepDeg = 15,
    lastLineAngleRad = null,
    reduceOneBlade = false,
    tangentCircleMode = false,
    tangentCircleDispStep = 12,
    dimensionLineTypeId = null,
    arcDrawMode = 'three-point',
    arcRadiusMm = 20,
    arcHalfMoonRatio = 0.5,
    setLastLineAngleRad,
    onWheelRotateSelection,
    onWheelScaleSelection,
    onWheelAdjustThickness,
    onPickLineTypeFromShape,
    onBezierSplitAtPoint,
    stitchTargetShapes,
    visibleHardwareMarkers,
    lineTypesById,
    shapesById,
    layers,
    stitchHoles,
    patternPieces,
    pieceNotches,
    seamConnections,
    hardwareMarkers,
    selectedShapeIds,
    selectedStitchHoleId,
    selectedHardwareMarkerId,
    setViewport,
    setShapes,
    setStitchHoles,
    setSelectedStitchHoleId,
    setPieceNotches,
    setSeamConnections,
    setHardwareMarkers,
    setSelectedHardwareMarkerId,
    setFoldLines,
    setDimensionLines,
    dimensionLines = [],
    showDimensions = false,
    setShowDimensions,
    setSelectedShapeIds,
    ensureActiveLayerWritable,
    ensureActiveLineTypeWritable,
  } = params

  const {
    tool,
    cadCommandMode,
    cursorPoint,
    draftPoints,
    markedSnapPoints,
    commandPicks,
    stitchHoleDefaults,
    stitchPitchMm,
    textDraftValue,
    textFontFamily,
    textFontSizeMm,
    textTransformMode,
    textRadiusMm,
    textSweepDeg,
  } = useEditorToolSelector((state) => ({
    tool: state.tool,
    cadCommandMode: state.cadCommandMode,
    cursorPoint: state.cursorPoint,
    draftPoints: state.draftPoints,
    markedSnapPoints: state.markedSnapPoints,
    commandPicks: state.commandPicks,
    stitchHoleDefaults: state.stitchHoleDefaults,
    stitchPitchMm: state.stitchPitchMm,
    textDraftValue: state.textDraftValue,
    textFontFamily: state.textFontFamily,
    textFontSizeMm: state.textFontSizeMm,
    textTransformMode: state.textTransformMode,
    textRadiusMm: state.textRadiusMm,
    textSweepDeg: state.textSweepDeg,
  }))
  const { hardwarePreset, customHardwareDiameterMm, customHardwareSpacingMm, dimensionDefaults } = useEditorPanelSelector(
    (state) => ({
      hardwarePreset: state.hardwarePreset,
      customHardwareDiameterMm: state.customHardwareDiameterMm,
      customHardwareSpacingMm: state.customHardwareSpacingMm,
      dimensionDefaults: state.dimensionDefaults,
    }),
  )
  const { setStatus, setShowDimensionInspectorModal } = useEditorUIActions()
  const documentApi = useOptionalEditorDocumentApi()
  const selectSeam = useOptionalEditorSelection()?.actions.setSelectedSeamId
  const displayUnit = useEditorUISelector((state) => state.displayUnit)
  const {
    setActiveTool,
    setAngleGuideLines,
    setCadCommandMode,
    setCommandPreviewHoles,
    setCommandPreviewCut,
    setCommandPreviewNote,
    setCommandPreviewMarks,
    setCommandPicks,
    setCommandPreviewShapes,
    setDraftPoints,
    setCursorPoint,
    setMarkedSnapPoints,
    setSnapIndicator,
    clearDraft,
  } = useEditorToolActions()
  const selectionBoxRef = useRef<{ pointerId: number; start: Point; current: Point; didMove: boolean; additive: boolean; startClient: Point } | null>(null)
  const [selectionBoxPreview, setSelectionBoxPreview] = useState<CanvasInteractionPreview | null>(null)
  const lastSnapRef = useRef<{ key: string; firstSeen: number } | null>(null)

  const toWorldPoint = (clientX: number, clientY: number): Point | null => {
    const svg = svgRef.current
    if (!svg) {
      return null
    }

    const rect = svg.getBoundingClientRect()
    return {
      x: (clientX - rect.left - viewport.x) / viewport.scale,
      y: (clientY - rect.top - viewport.y) / viewport.scale,
    }
  }

  const mandalaIntersections = useMemo(
    () => computeMandalaIntersectionCandidates(snapShapes),
    [snapShapes],
  )

  const gridStepHere = () => isMagnified()
    ? magnifiedGridStep(snapSettings.gridStep, aimScale(viewport.scale), displayUnit)
    : resolveGridStep(snapSettings.gridStep, viewport.scale, displayUnit)

  const getSnappedPoint = (point: Point, ignoreShapeIds?: ReadonlySet<string>) =>
    snapPointToContext(point, { ...snapSettings, gridStep: gridStepHere() }, {
      shapes: ignoreShapeIds ? snapShapes.filter((shape) => !ignoreShapeIds.has(shape.id)) : snapShapes,
      foldLines,
      hardwareMarkers: visibleHardwareMarkers,
      viewportScale: aimScale(viewport.scale),
      customSnapPoints: [
        ...(customSnapPoint ? [customSnapPoint] : []),
        ...markedSnapPoints.map((entry) => entry.point),
      ],
      mandalaIntersections: mandalaIntersections.length > 0 ? mandalaIntersections : undefined,
      draftAnchor: draftPoints.length > 0 ? draftPoints[0] : undefined,
      tangentCircleMode,
      tangentCircleDispStep,
    })

  const { handleZoomStep, handleResetView, handleFitView } = useCanvasViewportControls({
    svgRef,
    displayShapes,
    viewport,
    setViewport,
    setStatus,
  })

  const { attachCanvas, beginPan, cancelPan, handlePanPointerMove, handlePanPointerUp } = useCanvasPanAndZoom({
    svgRef,
    panRef,
    viewport,
    setViewport,
    reverseZoomDirection,
    onWheelRotateSelection,
    onWheelScaleSelection,
    onWheelAdjustThickness,
  })

  // A touch tap with a drawing tool is applied when the finger lifts, so a
  // second finger can still turn the touch into a pinch without placing a point.
  const pendingTouchRef = useRef<{ pointerId: number; point: Point } | null>(null)
  const { gestureActiveRef } = useCanvasTouchGestures({
    svgRef,
    viewport,
    setViewport,
    onGestureStart: () => {
      cancelPan()
      selectionBoxRef.current = null
      pendingTouchRef.current = null
      setSelectionBoxPreview(null)
    },
  })

  const { handleStitchHolePointerDown: pressStitchHole, handleHardwarePointerDown: pressHardware } = useCanvasSelectionInteractions({
    tool,
    stitchHoles,
    hardwareMarkers,
    selectedStitchHoleId,
    selectedHardwareMarkerId,
    setSelectedShapeIds,
    setSelectedStitchHoleId,
    setSelectedHardwareMarkerId,
    setStatus,
    faceJoins: documentApi?.state.faceJoins,
    selectSeam,
  })

  /** Shows what the pointer can snap to, and enlarges the spot when it rests there. */
  const aim = (event: ReactPointerEvent<SVGSVGElement>, world: Point, mayMagnify: boolean) => {
    const { snapDots, magnifier } = getInterfacePreferences()
    if (event.pointerType === 'touch' || (!snapDots && !magnifier) || event.ctrlKey || event.metaKey) {
      stopAiming()
      return
    }
    const screen = { x: world.x * viewport.scale + viewport.x, y: world.y * viewport.scale + viewport.y }
    aimAt({ screen, world, scale: viewport.scale, shapes: snapShapes, settings: snapSettings, mayMagnify: mayMagnify && magnifier })
  }

  const {
    interactionPreview,
    handleShapePointerDown: pressShape,
    handleShapeHandlePointerDown: pressHandle,
    handleDragPointerMove,
    handleDragPointerUp,
  } = useCanvasShapeDragInteractions({
    tool,
    selectedShapeIds,
    shapesById,
    setShapes,
    setSelectedShapeIds,
    setSelectedStitchHoleId,
    setSelectedHardwareMarkerId,
    setCursorPoint,
    setStatus,
    toWorldPoint,
    getSnappedPoint,
    onAimPoint: (event, point) => aim(event, point, true),
    incrementalSelection,
    onPickLineTypeFromShape,
    onBezierSplitAtPoint,
  })

  let toolSessionRef: ToolRuntime['toolSession'] | null = null
  const createToolRuntime = (): ToolRuntime => {
    if (!toolSessionRef) {
      throw new Error('Tool session not initialized')
    }
    return {
      draftPoints,
      activeLayerId,
      activeLineTypeId,
      activeSketchGroup,
      viewportScale: viewport.scale,
      lineToolConstraint,
      relativeAngleStepDeg,
      lastLineAngleRad,
      tangentCircleMode,
      dimensionLineTypeId,
      dimensionTargets: tool === 'dimension' ? dimensionTargets(snapShapes, foldLines, visibleHardwareMarkers) : undefined,
      showDimensions: () => setShowDimensions?.(true),
      displayUnit,
      arcDrawMode,
      arcRadiusMm,
      arcHalfMoonRatio,
      setLastLineAngleRad,
      stitchHoleDefaults: reduceOneBlade
        ? { ...stitchHoleDefaults, reduceOneBlade: true }
        : stitchHoleDefaults,
      hardwarePreset,
      customHardwareDiameterMm,
      customHardwareSpacingMm,
      textDraftValue,
      textFontFamily,
      textFontSizeMm,
      textTransformMode,
      textRadiusMm,
      textSweepDeg,
      stitchTargetShapes,
      patternPieces,
      lineTypesById,
      shapesById,
      layers,
      stitchHoles,
      pieceNotches,
      seamConnections,
      hardwareMarkers,
      leatherMm: documentApi?.state.threePreviewSettings.thicknessMm,
      faceJoins: documentApi?.state.faceJoins,
      setFaceJoins: documentApi?.actions.setFaceJoins,
      setSelectedSeamId: selectSeam,
      dimensionDefaults,
      setDraftPoints,
      clearDraft,
      setStatus,
      setShapes,
      setFoldLines,
      setDimensionLines,
      setStitchHoles,
      setSelectedStitchHoleId,
      setPieceNotches,
      setSeamConnections,
      setHardwareMarkers,
      setSelectedHardwareMarkerId,
      ensureActiveLayerWritable,
      ensureActiveLineTypeWritable,
      cursorPoint,
      toolSession: toolSessionRef,
      selectedShapeIds,
      setSelectedShapeIds,
      setActiveTool,
      cadCommandMode,
      setCadCommandMode,
    }
  }

  const { toolSession, handleToolPointerDown, runPrecisionCommand, getToolHint: resolveToolHint } = useCanvasToolExecution({
    tool,
    createToolRuntime,
    setStatus,
  })
  toolSessionRef = toolSession

  /** Snapping for the active tool: a typed size wins over a snap, Ctrl turns snapping off. */
  const snapForTool = (point: Point, keys: { shiftKey: boolean; ctrlKey: boolean; metaKey: boolean }) => {
    // A seam takes the edge under the pointer. Snapping to a corner first picked
    // whichever edge happened to share it.
    if (SEAM_TOOLS.includes(tool) || tool === 'face-sew') return { point, reason: null }
    const snap = keys.ctrlKey || keys.metaKey ? { point, reason: null } : getSnappedPoint(point)
    if (tool === 'dimension') {
      return aimDimension({ pointer: point, snap, draftPoints, shapes: snapShapes, scale: aimScale(viewport.scale), square: keys.shiftKey, free: keys.ctrlKey || keys.metaKey })
      }
    if (tool === 'face-fixing') {
      const spot = fixingSpot(point, snap.point, createToolRuntime())
      return spot === snap.point ? snap : { point: spot, reason: null }
    }
    if (keys.shiftKey) {
      const straight = constrainToShift(tool, draftPoints, snap.point)
      const sized = constrainToArmed(tool, draftPoints, straight)
      if (sized !== snap.point) return { point: sized, reason: null }
    }
    const free = !snap.reason || snap.reason === 'grid'
    const level = free && !keys.ctrlKey && !keys.metaKey
      ? keepLevel(tool, draftPoints[draftPoints.length - 1], point, snap.point, aimScale(viewport.scale))
      : snap.point
    const constrained = constrainToArmed(tool, draftPoints, level)
    return constrained === snap.point ? snap : { ...snap, point: constrained, reason: null }
  }

  const updateSnapGuides = (snap: ReturnType<typeof getSnappedPoint>, now = performance.now()) => {
    if (!snap.reason || snap.reason === 'grid') {
      lastSnapRef.current = null
      return
    }
    const key = `${snap.reason}:${snap.point.x.toFixed(3)}:${snap.point.y.toFixed(3)}`
    const previous = lastSnapRef.current
    if (!previous || previous.key !== key) {
      lastSnapRef.current = { key, firstSeen: now }
      return
    }
    if (now - previous.firstSeen < 320) {
      return
    }

    setMarkedSnapPoints((entries) => {
      if (entries.some((entry) => Math.hypot(entry.point.x - snap.point.x, entry.point.y - snap.point.y) < 0.001)) {
        return entries
      }
      return [{ point: snap.point, reason: snap.reason ?? 'snap', markedAt: now }, ...entries].slice(0, 3)
    })
  }

  const updateAngleGuides = (point: Point | null) => {
    const placing = tool === 'dimension' && draftPoints.length >= 2
    if (!point || placing || (markedSnapPoints.length === 0 && draftPoints.length === 0)) {
      setAngleGuideLines([])
      return
    }
    const anchors = [
      ...draftPoints.slice(-1),
      ...markedSnapPoints.map((entry) => entry.point),
    ].slice(0, 4)
    const stepDeg = Math.max(15, relativeAngleStepDeg || 45)
    const guideLength = Math.max(5000, 2200 / Math.max(0.1, viewport.scale))
    const lines = anchors.flatMap((anchor, anchorIndex) => {
      const angleToCursor = Math.atan2(point.y - anchor.y, point.x - anchor.x)
      const stepRad = (stepDeg * Math.PI) / 180
      const snappedAngle = Math.round(angleToCursor / stepRad) * stepRad
      return [{
        id: `guide-${anchorIndex}-${snappedAngle.toFixed(4)}`,
        start: {
          x: anchor.x - Math.cos(snappedAngle) * guideLength,
          y: anchor.y - Math.sin(snappedAngle) * guideLength,
        },
        end: {
          x: anchor.x + Math.cos(snappedAngle) * guideLength,
          y: anchor.y + Math.sin(snappedAngle) * guideLength,
        },
      }]
    })
    setAngleGuideLines(lines)
  }

  const preferences = useInterfacePreferences()
  const lastRawPointRef = useRef<Point | null>(null)
  const { workspace, applyDocument } = usePieceWorkspace(layers)
  const drawPressRef = useRef<{ pointerId: number; x: number; y: number } | null>(null)

  // Offset is mostly aimed at areas, so a line has to be pointed at closely there.
  const nearestShape = (point: Point, pointerType: string, additive = false) =>
    pickNearestShape(displayShapes, point, pickRadiusPx(pointerType, additive) * (cadCommandMode === 'offset' ? 0.4 : 1) / viewport.scale)

  /** What a click would do in offset or corner mode, given where the pointer is. */
  const buildEdit = (point: Point | null, pointerType = 'mouse'): EditResult | null => {
    if (cadCommandMode === 'offset') {
      return offsetEdit({
        shapes: displayShapes,
        selectedShapeIds,
        lineTypesById,
        lineTypeId: activeLineTypeId,
        distanceMm: preferences.offsetDistanceMm,
        point,
        areaMode: preferences.areaMode,
      })
    }
    if (cadCommandMode === 'corner') {
      return cornerEdit({
        shapes: editableShapes(displayShapes, layers),
        selectedShapeIds,
        amountMm: preferences.cornerAmountMm,
        style: preferences.cornerStyle,
        point,
        pickRadiusMm: pickRadiusPx(pointerType) / viewport.scale,
      })
    }
    return null
  }

  /** Holes for the line pointed at, or for the selection when none is. */
  const buildStitch = (point: Point | null, pointerType = 'mouse'): StitchEditResult => {
    const editable = editableShapes(displayShapes, layers)
    const picked = point ? pickNearestShape(editable, point, pickRadiusPx(pointerType) / viewport.scale)?.shape : null
    return stitchEdit({
      shapes: editable,
      shapeIds: picked && !selectedShapeIds.includes(picked.id) ? connectedRunIds(editable, picked) : selectedShapeIds,
      settings: {
        pitchMm: stitchPitchMm,
        spacing: preferences.stitchSpacing,
        count: preferences.stitchCount,
        corners: preferences.stitchCorners,
      },
      defaults: stitchHoleDefaults,
      stitchHoles,
    })
  }

  const buildTrim = (point: Point, pointerType: string) =>
    trimEdit(displayShapes, editableShapes(displayShapes, layers), point, pickRadiusPx(pointerType) / viewport.scale)

  const aimPointing = (point: Point | null, pointerType = 'mouse'): PointingAim | null =>
    isPointingCommand(cadCommandMode)
      ? POINTING_COMMANDS[cadCommandMode]({
          shapes: displayShapes,
          editable: editableShapes(displayShapes, layers),
          foldLines,
          stitchHoles,
          workspace,
          selectedShapeIds,
          picks: commandPicks,
          point,
          snapped: point && getSnappedPoint(point).point,
          reachMm: pickRadiusPx(pointerType) / viewport.scale,
          layerId: activeLayerId,
          lineTypeId: activeLineTypeId,
          holeDefaults: stitchHoleDefaults,
          preferences,
        })
      : null

  const previewEdit = (point: Point | null, pointerType = 'mouse') => {
    const aimed = aimPointing(point, pointerType)
    if (aimed) {
      setCommandPreviewShapes(aimed.preview ?? [])
      setCommandPreviewHoles(aimed.previewHoles ?? [])
      setCommandPreviewMarks(aimed.marked ?? [])
      setCommandPreviewNote(aimed.message)
      return
    }
    if (cadCommandMode === 'trim') {
      const trim = point && buildTrim(point, pointerType)
      setCommandPreviewShapes(trim ? [...trim.updated, ...trim.created] : [])
      setCommandPreviewCut(trim ? trim.cut : null)
      setCommandPreviewNote(trim ? trim.message : null)
      return
    }
    if (cadCommandMode === 'stitch') {
      const edit = buildStitch(point, pointerType)
      setCommandPreviewHoles(edit.holes)
      setCommandPreviewNote(edit.ok ? edit.message : null)
      return
    }
    const wantsLine = cadCommandMode === 'offset' && selectedShapeIds.length === 0 && point && nearestShape(point, pointerType)
    const edit = wantsLine ? null : buildEdit(point, pointerType)
    setCommandPreviewShapes(edit?.ok ? [...edit.updated, ...edit.created] : [])
    setCommandPreviewNote(edit?.message ?? null)
  }

  // A change of size, style or selection redraws the preview without waiting for
  // the pointer to move. Offset needs a side, so it waits for one.
  useEffect(() => {
    if (cadCommandMode !== 'offset' && cadCommandMode !== 'corner' && cadCommandMode !== 'stitch' && !isPointingCommand(cadCommandMode)) return
    if (cadCommandMode === 'offset' && !lastRawPointRef.current) return
    previewEdit(lastRawPointRef.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the pointer handlers cover the rest
  }, [cadCommandMode, preferences, stitchPitchMm, stitchHoleDefaults, selectedShapeIds, displayShapes, commandPicks, workspace])

  /**
   * A click in trim, offset, corner or stitch mode. The mode stays on, so several can be
   * done in a row; Escape or Done ends it.
   */
  const clickEdit = (point: Point, pointerType: string, additive: boolean) => {
    const picked = nearestShape(point, pointerType, additive)?.shape
    if (additive) {
      if (picked) {
        setSelectedShapeIds(selectedShapeIds.includes(picked.id) ? selectedShapeIds.filter((id) => id !== picked.id) : [...selectedShapeIds, picked.id])
      }
      return
    }
    const aimed = aimPointing(point, pointerType)
    if (aimed) {
      if (aimed.select) setSelectedShapeIds(aimed.select)
      if (aimed.pick) setCommandPicks([...commandPicks, aimed.pick])
      if (aimed.change) {
        // A changed piece stays on its own layers; only new lines go on the active one.
        if (!aimed.change.document && !ensureActiveLayerWritable()) return
        if (aimed.change.shapes) setShapes(aimed.change.shapes)
        if (aimed.change.stitchHoles) setStitchHoles(aimed.change.stitchHoles)
        if (aimed.change.dimensionLines) setDimensionLines(aimed.change.dimensionLines)
        if (aimed.change.document) applyDocument(aimed.change.document)
        if (!aimed.keepPicks) {
          setCommandPicks([])
          setSelectedShapeIds([])
        }
      }
      setStatus(aimed.done ?? aimed.message)
      return
    }
    if (cadCommandMode === 'trim') {
      const trim = buildTrim(point, pointerType)
      setStatus(trim.ok ? 'Trimmed' : trim.message)
      if (!trim.ok) return
      setShapes((previous) => applyEditResult(previous, trim))
      setStitchHoles((previous) => trimStitchHoles(previous, trim))
      setSelectedShapeIds((previous) => previous.filter((id) => !trim.removedIds.has(id)))
      setCommandPreviewShapes([])
      setCommandPreviewCut(null)
      return
    }
    if (cadCommandMode === 'stitch') {
      const edit = buildStitch(point, pointerType)
      setStatus(edit.ok ? `Stitched: ${edit.message}` : edit.message)
      if (edit.ok) setStitchHoles((previous) => applyStitchEdit(previous, edit))
      return
    }
    if (cadCommandMode === 'offset' && selectedShapeIds.length === 0 && picked) {
      // Clicking a line takes the whole run it belongs to; the next click picks the side.
      setSelectedShapeIds(connectedRunIds(displayShapes, picked))
      setStatus('Offset: click on the side to add the new line')
      return
    }
    const edit = buildEdit(point, pointerType)
    if (!edit) return
    setStatus(edit.message)
    if (!edit.ok) return
    setShapes((previous) => applyEditResult(previous, edit))
    setSelectedShapeIds([])
    setCommandPreviewShapes([])
  }

  const buildCadCommandPreview = (point: Point): Shape[] => {
    const selectedShapes = editableShapes(selectedShapeIds.map((id) => shapesById[id]).filter((shape): shape is Shape => Boolean(shape)), layers)
    if (cadCommandMode === 'extend') {
      const selectedLineCandidates = selectedShapes.filter((shape): shape is LineShape => shape.type === 'line')
      const lineCandidates = selectedLineCandidates.length > 0
        ? selectedLineCandidates
        : editableShapes(displayShapes, layers).filter((shape): shape is LineShape => shape.type === 'line')
      const targetCandidates = selectedShapes.length > 0 && (selectedLineCandidates.length === 0 || selectedShapes.length > 1)
        ? selectedShapes
        : displayShapes
      const extendPreview = resolveExtendPreview(lineCandidates, targetCandidates, point)
      return extendPreview ? [extendPreview.preview] : []
    }
    return []
  }

  const updateCadCommandPreview = (point: Point, rawPoint: Point, pointerType: string) => {
    if (!cadCommandMode) {
      return
    }
    if (cadCommandMode !== 'extend') {
      previewEdit(rawPoint, pointerType)
      return
    }
    setCommandPreviewShapes(buildCadCommandPreview(point))
  }

  const commitCadCommandPreview = (point: Point, rawPoint: Point, pointerType: string, additive: boolean) => {
    if (!cadCommandMode) {
      return false
    }
    if (cadCommandMode !== 'extend') {
      clickEdit(rawPoint, pointerType, additive)
      return true
    }
    const previews = buildCadCommandPreview(point)
    if (previews.length === 0) {
      setStatus('Extend: no line can reach another here')
      return true
    }
    const updatesById = new Map(previews.map((shape) => [shape.id, shape]))
    setShapes((previous) => previous.map((shape) => updatesById.get(shape.id) ?? shape))
    // Stays on until Done like the other commands. A selection left behind would
    // limit the next click to the line just extended.
    setSelectedShapeIds([])
    setCommandPreviewShapes([])
    setStatus('Extended')
    return true
  }

  // While a command waits for a click, a press on a shape belongs to the command:
  // leaving it to bubble lets the canvas handler below run it.
  const handleShapePointerDown = (event: ReactPointerEvent<SVGElement>, shapeId: string) => {
    if (!cadCommandMode) pressShape(event, shapeId)
  }
  const handleShapeHandlePointerDown: typeof pressHandle = (...args) => {
    if (!cadCommandMode) pressHandle(...args)
  }
  const handleStitchHolePointerDown = (event: ReactPointerEvent<SVGElement>, stitchHoleId: string) => {
    if (!cadCommandMode) pressStitchHole(event, stitchHoleId)
  }
  const handleHardwarePointerDown = (event: ReactPointerEvent<SVGGElement>, markerId: string) => {
    if (!cadCommandMode) pressHardware(event, markerId)
  }

  const handlePointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (event.pointerType === 'touch' && gestureActiveRef.current) {
      return
    }
    if (event.pointerType !== 'touch' && event.button !== 0 && !(event.button === 1 || event.button === 2)) {
      return
    }

    if (event.pointerType === 'touch' && panRef.current && panRef.current.pointerId !== event.pointerId) {
      return
    }

    // Presses are handled here, so the browser does not move focus itself. A size
    // box left focused would swallow every shortcut that follows.
    if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur()

    if (tool === 'pan' && event.button === 0) {
      const rawPoint = toWorldPoint(event.clientX, event.clientY)
      if (!rawPoint) {
        return
      }
      const snap = getSnappedPoint(rawPoint)
      const additive = event.shiftKey || event.ctrlKey || event.metaKey || incrementalSelection === true
      if (commitCadCommandPreview(snap.point, rawPoint, event.pointerType, additive)) {
        event.preventDefault()
        return
      }
      // Pressing near a selected shape grabs it. Near an unselected one it may
      // still become a selection box, so that waits for the release.
      const near = nearestShape(rawPoint, event.pointerType, additive)
      if (near && !additive && selectedShapeIds.includes(near.shape.id)) {
        pressShape(event, near.shape.id)
        event.preventDefault()
        return
      }
      setHoveredShapeId(null)
      selectionBoxRef.current = {
        startClient: { x: event.clientX, y: event.clientY },
        pointerId: event.pointerId,
        start: rawPoint,
        current: rawPoint,
        didMove: false,
        additive,
      }
      event.preventDefault()
      try {
        event.currentTarget.setPointerCapture(event.pointerId)
      } catch {
        // Safe no-op for browsers that fail pointer capture checks.
      }
      return
    }

    if (event.button === 1 || event.button === 2) {
      event.preventDefault()
      beginPan(event.clientX, event.clientY, event.pointerId)
      if (event.pointerType !== 'touch') {
        try {
          event.currentTarget.setPointerCapture(event.pointerId)
        } catch {
          // Touch browsers can throw here; pan still works without capture.
        }
      }
      return
    }

    if (event.pointerType !== 'touch' && event.button !== 0) {
      return
    }

    const rawPoint = toWorldPoint(event.clientX, event.clientY)
    if (!rawPoint) {
      return
    }
    const snap = snapForTool(rawPoint, event)
    setCursorPoint(snap.point)
    setSnapIndicator(snap.reason ? { point: snap.point, reason: snap.reason } : null)
    updateSnapGuides(snap)
    updateAngleGuides(snap.point)
    if (event.pointerType === 'touch' && tool !== 'freehand') {
      pendingTouchRef.current = { pointerId: event.pointerId, point: snap.point }
      return
    }
    drawPressRef.current = draftPoints.length === 0 && drawsByDragging(tool)
      ? { pointerId: event.pointerId, x: event.clientX, y: event.clientY }
      : null
    if (drawPressRef.current) {
      try {
        event.currentTarget.setPointerCapture(event.pointerId)
      } catch {
        // Drawing still works by clicking when the pointer cannot be captured.
      }
    }
    handleToolPointerDown(snap.point)
  }

  const handlePointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (event.pointerType === 'touch' && gestureActiveRef.current) {
      return
    }
    if (handlePanPointerMove(event.clientX, event.clientY, event.pointerId)) {
      return
    }
    if (handleDragPointerMove(event)) {
      return
    }

    const selectionBox = selectionBoxRef.current
    if (selectionBox) {
      if (event.pointerType === 'touch' && event.pointerId !== selectionBox.pointerId) {
        return
      }
      const point = toWorldPoint(event.clientX, event.clientY)
      if (!point) {
        return
      }
      selectionBox.current = point
      selectionBox.didMove = selectionBox.didMove ||
        Math.hypot(event.clientX - selectionBox.startClient.x, event.clientY - selectionBox.startClient.y) >= dragThresholdPx(event.pointerType)
      if (!selectionBox.didMove) {
        return
      }
      setSelectionBoxPreview({
        kind: 'selection-box',
        start: selectionBox.start,
        end: point,
        mode: point.x >= selectionBox.start.x ? 'contained' : 'crossing',
      })
      return
    }

    const point = toWorldPoint(event.clientX, event.clientY)
    if (point) {
      lastRawPointRef.current = point
      if (tool === 'pan') stopAiming()
      else aim(event, point, draftPoints.length > 0)
      const snap = snapForTool(point, event)
      setHoveredShapeId(
        tool === 'pan' && event.pointerType !== 'touch' && (!cadCommandMode || cadCommandMode === 'stitch' || (cadCommandMode === 'offset' && selectedShapeIds.length === 0))
          ? nearestShape(point, event.pointerType, event.shiftKey || incrementalSelection === true)?.shape.id ?? null
          : null,
      )
      setCursorPoint(snap.point)
      setSnapIndicator(snap.reason ? { point: snap.point, reason: snap.reason } : null)
      updateSnapGuides(snap)
      updateAngleGuides(snap.point)
      updateCadCommandPreview(snap.point, point, event.pointerType)
      // Sliding a finger before lifting moves the pending tap point.
      if (pendingTouchRef.current?.pointerId === event.pointerId) {
        pendingTouchRef.current = { pointerId: event.pointerId, point: snap.point }
      }
    }
  }

  const handlePointerUp = (event: ReactPointerEvent<SVGSVGElement>) => {
    const pendingTouch = pendingTouchRef.current
    if (pendingTouch && pendingTouch.pointerId === event.pointerId) {
      pendingTouchRef.current = null
      if (!gestureActiveRef.current && event.type !== 'pointercancel') {
        handleToolPointerDown(pendingTouch.point)
      }
    }
    // Holding the button from the first point draws the shape in one stroke.
    const press = drawPressRef.current
    if (press?.pointerId === event.pointerId) {
      drawPressRef.current = null
      const travelled = Math.hypot(event.clientX - press.x, event.clientY - press.y)
      const point = event.type !== 'pointercancel' && travelled >= DRAW_DRAG_PX ? toWorldPoint(event.clientX, event.clientY) : null
      if (point && draftPoints.length > 0) handleToolPointerDown(snapForTool(point, event).point)
    }
    const selectionBox = selectionBoxRef.current
    if (selectionBox && !(event.pointerType === 'touch' && event.pointerId !== selectionBox.pointerId)) {
      selectionBoxRef.current = null
      setSelectionBoxPreview(null)
      if (!selectionBox.didMove) {
        const picked = event.type === 'pointercancel' ? null : nearestShape(selectionBox.start, event.pointerType, selectionBox.additive)?.shape
        if (picked) {
          const next = !selectionBox.additive
            ? [picked.id]
            : selectedShapeIds.includes(picked.id)
              ? selectedShapeIds.filter((id) => id !== picked.id)
              : [...selectedShapeIds, picked.id]
          setSelectedHardwareMarkerId(null)
          setSelectedShapeIds(next)
          setStatus(next.length === 0 ? 'Shape selection cleared' : `${next.length} shape${next.length === 1 ? '' : 's'} selected`)
        } else if (!selectionBox.additive) {
          setSelectedShapeIds([])
          setStatus('Shape selection cleared')
        }
      } else {
        const minX = Math.min(selectionBox.start.x, selectionBox.current.x)
        const minY = Math.min(selectionBox.start.y, selectionBox.current.y)
        const maxX = Math.max(selectionBox.start.x, selectionBox.current.x)
        const maxY = Math.max(selectionBox.start.y, selectionBox.current.y)
        const contained = selectionBox.current.x >= selectionBox.start.x
        const picked = displayShapes
          .filter((shape) => shapeMatchesBox(shape, { minX, minY, maxX, maxY }, contained))
          .map((shape) => shape.id)
        const nextSelection = selectionBox.additive ? Array.from(new Set([...selectedShapeIds, ...picked])) : picked
        setSelectedShapeIds(nextSelection)
        setStatus(`${contained ? 'Contained' : 'Crossing'} selected ${picked.length} shape${picked.length === 1 ? '' : 's'}`)
      }
    }
    const pan = panRef.current
    const moved = pan && Math.hypot(event.clientX - pan.startX, event.clientY - pan.startY) >= dragThresholdPx(event.pointerType)
    handlePanPointerUp(event.pointerId, event.type === 'pointerup' && (event.button !== 2 || moved || pan?.didMove)
      ? { x: event.clientX, y: event.clientY }
      : undefined)
    handleDragPointerUp(event)
    if (tool === 'pan') stopAiming()

    if (event.pointerType !== 'touch') {
      try {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId)
        }
      } catch {
        // Safe no-op for browsers that fail pointer capture checks.
      }
    }
  }

  // Opening the magnifier refines the grid without the pointer moving, so the point
  // on screen is worked out again; otherwise a click would land elsewhere.
  const magnified = useMagnified()
  const resnapRef = useRef<() => void>(() => {})
  const resnap = () => {
    const point = lastRawPointRef.current
    if (tool === 'pan' || draftPoints.length === 0 || !point) return
    const snap = snapForTool(point, { shiftKey: false, ctrlKey: false, metaKey: false })
    setCursorPoint(snap.point)
    setSnapIndicator(snap.reason ? { point: snap.point, reason: snap.reason } : null)
  }
  useEffect(() => {
    resnapRef.current = resnap
  })
  useEffect(() => resnapRef.current(), [magnified])
  useEffect(() => stopAiming, [tool, draftPoints.length])

  /** Double-clicking a line selects everything joined to it; the number of a dimension opens it. */
  const handleDoubleClick = (event: ReactMouseEvent<SVGSVGElement>) => {
    if (tool !== 'pan' || cadCommandMode) return
    const point = toWorldPoint(event.clientX, event.clientY)
    const dimension = point && showDimensions && dimensionNumberAt(shownDimensions(dimensionLines, layers), point, displayUnit, viewport.scale)
    if (dimension) {
      setDimensionTool({ editing: dimension.id })
      setShowDimensionInspectorModal(true)
      return
    }
    const picked = point && nearestShape(point, 'mouse')?.shape
    if (!picked) return
    const run = connectedRunIds(displayShapes, picked)
    const next = event.shiftKey ? [...new Set([...selectedShapeIds, ...run])] : run
    setSelectedShapeIds(next)
    setStatus(`${next.length} joined shape${next.length === 1 ? '' : 's'} selected`)
  }

  const toolHint = cadCommandMode ? COMMAND_HINTS[cadCommandMode] : resolveToolHint(draftPoints)

  return {
    attachCanvas,
    handleZoomStep,
    handleResetView,
    handleFitView,
    handlePointerDown,
    handleShapePointerDown,
    handleShapeHandlePointerDown,
    handleStitchHolePointerDown,
    handleHardwarePointerDown,
    handlePointerMove,
    handlePointerUp,
    handleDoubleClick,
    interactionPreview: selectionBoxPreview ?? interactionPreview,
    runPrecisionCommand,
    toolHint,
  }
}
