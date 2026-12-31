import { useEffect, useMemo, useState, type PointerEvent, type MouseEventHandler, type PointerEventHandler, type ReactElement, type RefObject } from 'react'
import { CanvasContextMenu, type ContextMenuItem } from './CanvasContextMenu'
import type {
  DimensionLine,
  FoldLine,
  HardwareMarker,
  Layer,
  LeatherImageFill,
  LineType,
  Point,
  Shape,
  StitchHole,
  TracingOverlay,
  Viewport,
} from '../cad/cad-types'
import { buildTextGlyphPlacements, normalizeTextShape, textBaselineAngleDeg } from '../ops/text-shape-ops'
import type { AnnotationLabel, LegendMode, PiecePlacementGuide, SeamGuide, SketchWorkspaceMode } from '../editor-types'
import type { ConstraintSuggestion } from '../ops/auto-constraint-ops'
import type { DisplayUnit } from '../ops/unit-ops'
import type { PrintPlan } from '../preview/print-preview'
import { stopAiming } from '../ops/aiming'
import { AimMagnifier } from './canvas/AimMagnifier'
import { SnapDots } from './canvas/SnapDots'
import { useCanvasGrid } from '../hooks/useCanvasGrid'
import { CanvasEngineV2 } from '../render-v2/CanvasEngineV2'
import { isEngineV2Enabled } from '../render-v2/engine-v2-flags'
import { buildCanvasRenderModel } from '../render/canvas-render-model'
import { useEditorToolSelector } from '../state/providers/EditorToolStateProvider'
import { safeLocalStorageGet } from '../ops/safe-storage'
import type { CanvasInteractionPreview, HandlePointKey } from '../hooks/useCanvasInteractions'
import { LayerLegendPanel } from './LayerLegendPanel'
import { shownDimensions } from '../ops/dimension-drawing'
import { CanvasAnnotationLayer } from './canvas/CanvasAnnotationLayer'
import { CanvasLabelLayer } from './canvas/CanvasLabelLayer'
import { CanvasHardwareLayer } from './canvas/CanvasHardwareLayer'
import { CanvasInteractionOverlay } from './canvas/CanvasInteractionOverlay'
import { CanvasLeatherImageFillLayer } from './canvas/CanvasLeatherImageFillLayer'
import { LeatherAreas } from './canvas/LeatherAreas'
import { CanvasShapeLayer } from './canvas/CanvasShapeLayer'
import { CanvasStitchLayer } from './canvas/CanvasStitchLayer'
import { CanvasViewportChrome } from './canvas/CanvasViewportChrome'
import { CanvasEdgeRulers } from './canvas/CanvasEdgeRulers'
import { CanvasToolHint } from './canvas/CanvasToolHint'
import { CanvasTouchPad } from './canvas/CanvasTouchPad'
import { resolveGridStep } from '../ops/reference-grid'
import type { EditorToolState } from '../state/editor-domain-types'
import { useOptionalEditorDocumentApi } from '../state/providers/EditorDocumentStateProvider'
import { useDrawingCheckRunner } from '../hooks/useDrawingCheckRunner'
import { FaceJoinLayer } from './canvas/FaceJoinLayer'
import { useFaceJoinDraft } from '../ops/face-join-draft'
import { DrawingCheckBar, DrawingCheckMarkers } from './canvas/DrawingCheck'
import { HoveredShapeOutline, ShapeOutline } from './canvas/HoveredShapeOutline'
import { LinkedPointMarker } from './canvas/LinkedPointMarker'
import { COMMAND_HINTS, COMMAND_LABELS } from '../ops/tool-shortcuts'
import { setHoveredShapeId } from '../ops/shape-picking'
import { SeamIssueLayer } from './canvas/SeamIssueLayer'
import { SuggestedFoldMarks } from './canvas/SuggestedFoldMarks'
import { setLinkedPointer } from '../ops/linked-pointer'
import { getToolHint } from '../tools/tool-executor'
import { useInterfacePreferences } from '../ops/interface-preferences'
import { lineTypeColorForSurface } from '../cad/line-types'
import { CANVAS_VIEW_EVENT } from '../ops/editor-events'
import {
  boundsIntersect,
  lineBounds,
  pointInBounds,
  shapeBounds,
  type Bounds,
} from './canvas/canvas-geometry'
import { useTranslate } from '../hooks/useTranslate'
import { fillText } from '../ops/fill-text'

type StackLegendEntry = {
  stackLevel: number
  layerNames: string[]
  swatchBackground: string
}

type PieceEdgeLabel = {
  id: string
  x: number
  y: number
  label: string
  active: boolean
}

export type EditorCanvasPaneProps = {
  hideCanvasPane: boolean
  svgRef: RefObject<SVGSVGElement | null>
  onPointerDown: PointerEventHandler<SVGSVGElement>
  onPointerMove: PointerEventHandler<SVGSVGElement>
  onPointerUp: PointerEventHandler<SVGSVGElement>
  onDoubleClick: MouseEventHandler<SVGSVGElement>
  buildCanvasContextMenuItems?: () => ContextMenuItem[]
  showGrid?: boolean
  gridBackgroundMode?: 'light' | 'dark'
  onTracingOverlayOffset?: (overlayId: string, nextOffsetX: number, nextOffsetY: number) => void
  viewport: Viewport
  displayUnit: DisplayUnit
  showCanvasRuler: boolean
  showDimensions: boolean
  onZoomOut: () => void
  onZoomIn: () => void
  onFitView: () => void
  onResetView: () => void
  tracingOverlays: TracingOverlay[]
  leatherImageFills: LeatherImageFill[]
  backdrops: import('../cad/cad-types').Backdrop[]
  activeBackdropId: string | null
  onBackdropLeftTop?: (backdropId: string, nextX: number, nextY: number) => void
  onSelectBackdrop?: (backdropId: string | null) => void
  showPrintAreas: boolean
  dimensionLines: DimensionLine[]
  printPlan: PrintPlan | null
  seamGuides: SeamGuide[]
  pieceEdgeLabels: PieceEdgeLabel[]
  showAnnotations: boolean
  pieceGrainlineSegments: Array<{ pieceId: string; start: Point; end: Point }>
  pieceNotchLines: Array<{ id: string; pieceId: string; start: Point; end: Point; showOnSeam: boolean }>
  piecePlacementGuides: PiecePlacementGuide[]
  visibleShapes: Shape[]
  linkedShapes: Shape[]
  sketchWorkspaceMode: SketchWorkspaceMode
  lineTypes: LineType[]
  lineTypesById: Record<string, LineType | undefined>
  selectedShapeIdSet: Set<string>
  stitchStrokeColor: string
  foldStrokeColor: string
  cutStrokeColor: string
  displayLayerColorsById: Record<string, string>
  layerStackLevels: Record<string, number>
  onShapePointerDown: (event: PointerEvent<SVGElement>, shapeId: string) => void
  onShapeHandlePointerDown: (
    event: PointerEvent<SVGCircleElement>,
    shapeId: string,
    pointKey: HandlePointKey,
  ) => void
  onShapeHandleDoubleClick?: (shapeId: string, pointKey: HandlePointKey) => void
  showShapeHandles: boolean
  visibleStitchHoles: StitchHole[]
  selectedStitchHoleId: string | null
  showStitchSequenceLabels: boolean
  onStitchHolePointerDown: (event: PointerEvent<SVGElement>, stitchHoleId: string) => void
  simulatedStitchSegments: import('../ops/stitch-simulator-ops').ThreadSegment[]
  stitchSimulatorSettings: import('../ops/stitch-simulator-ops').StitchSimulatorSettings | null
  stitchSimulatorTerminalHoleId: string | null
  hideRawStitchHoles?: boolean
  visibleHardwareMarkers: HardwareMarker[]
  selectedHardwareMarkerId: string | null
  onHardwarePointerDown: (event: PointerEvent<SVGGElement>, markerId: string) => void
  foldLines: FoldLine[]
  annotationLabels: AnnotationLabel[]
  constraintSuggestions: ConstraintSuggestion[]
  previewElement: ReactElement | null
  interactionPreview: CanvasInteractionPreview | null
  showLayerLegend: boolean
  legendMode: LegendMode
  onSetLegendMode: (mode: LegendMode) => void
  layers: Layer[]
  layerColorsById: Record<string, string>
  fallbackLayerStroke: string
  stackLegendEntries: StackLegendEntry[]
  outlineChains: import('../ops/outline-detection').OutlineChain[]
  /** When non-null, off-layer shapes are dimmed (source `chkHighlightActiveLayer`). */
  highlightActiveLayerId?: string | null
  /** Source `chkDrawEdges` — overlay closed-outline chains for cut visualization. */
  drawEdges?: boolean
  /** Source `chkDrawFirstPos` — mark each stitch chain's first hole with a ring. */
  drawFirstPos?: boolean
}

const ESTIMATED_CANVAS_WIDTH_PX = 2600
const ESTIMATED_CANVAS_HEIGHT_PX = 1800

const NO_GUIDES: EditorToolState['angleGuideLines'] = []
const NO_POINTS: EditorToolState['markedSnapPoints'] = []

export function EditorCanvasPane({
  hideCanvasPane,
  svgRef,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onDoubleClick,
  buildCanvasContextMenuItems,
  showGrid = true,
  gridBackgroundMode = 'light',
  onTracingOverlayOffset,
  viewport,
  displayUnit,
  showCanvasRuler,
  showDimensions,
  onZoomOut,
  onZoomIn,
  onFitView,
  onResetView,
  tracingOverlays,
  leatherImageFills,
  backdrops,
  activeBackdropId,
  onBackdropLeftTop,
  onSelectBackdrop,
  showPrintAreas,
  dimensionLines,
  printPlan,
  seamGuides,
  pieceEdgeLabels,
  showAnnotations,
  pieceGrainlineSegments,
  pieceNotchLines,
  piecePlacementGuides,
  visibleShapes,
  linkedShapes,
  sketchWorkspaceMode,
  lineTypes,
  lineTypesById,
  selectedShapeIdSet,
  stitchStrokeColor,
  foldStrokeColor,
  cutStrokeColor,
  displayLayerColorsById,
  layerStackLevels,
  onShapePointerDown,
  onShapeHandlePointerDown,
  onShapeHandleDoubleClick,
  showShapeHandles,
  visibleStitchHoles,
  selectedStitchHoleId,
  showStitchSequenceLabels,
  onStitchHolePointerDown,
  simulatedStitchSegments,
  stitchSimulatorSettings,
  stitchSimulatorTerminalHoleId,
  hideRawStitchHoles,
  visibleHardwareMarkers,
  selectedHardwareMarkerId,
  onHardwarePointerDown,
  foldLines,
  annotationLabels,
  constraintSuggestions,
  previewElement,
  interactionPreview,
  showLayerLegend,
  legendMode,
  onSetLegendMode,
  layers,
  layerColorsById,
  fallbackLayerStroke,
  stackLegendEntries,
  outlineChains,
  highlightActiveLayerId,
  drawEdges = false,
  drawFirstPos = false,
}: EditorCanvasPaneProps) {
  const t = useTranslate()
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; items: ContextMenuItem[] } | null>(null)
  const { cadCommandMode, commandPreviewCut, commandPreviewMarks, commandPicks, commandPreviewHoles, commandPreviewNote, angleGuideLines, commandPreviewShapes, markedSnapPoints, snapIndicator, activeTool, cursorPoint, draftPoints } = useEditorToolSelector((state) => ({
    cadCommandMode: state.cadCommandMode,
    commandPreviewHoles: state.commandPreviewHoles,
    commandPreviewNote: state.commandPreviewNote,
    commandPreviewCut: state.commandPreviewCut,
    commandPreviewMarks: state.commandPreviewMarks,
    commandPicks: state.commandPicks,
    // Leather is placed by area, so nothing about points is shown then.
    angleGuideLines: state.cadCommandMode === 'leather' ? NO_GUIDES : state.angleGuideLines,
    commandPreviewShapes: state.commandPreviewShapes,
    markedSnapPoints: state.cadCommandMode === 'leather' ? NO_POINTS : state.markedSnapPoints,
    snapIndicator: state.cadCommandMode === 'leather' ? null : state.snapIndicator,
    activeTool: state.tool,
    cursorPoint: state.cursorPoint,
    draftPoints: state.draftPoints,
  }))
  const interfacePreferences = useInterfacePreferences()
  const surfaceMode = gridBackgroundMode ?? 'dark'
  // With edge rulers enabled, the Ruler toggle (S) shows/hides them instead of the in-canvas axis ruler.
  const showEdgeRulers = interfacePreferences.edgeRulers && showCanvasRuler
  const showAxisRuler = showCanvasRuler && !interfacePreferences.edgeRulers
  const selectionBounds = useMemo<Bounds | null>(() => {
    if (selectedShapeIdSet.size === 0) return null
    let bounds: Bounds | null = null
    for (const shape of visibleShapes) {
      if (!selectedShapeIdSet.has(shape.id)) continue
      const next = shapeBounds(shape)
      bounds = bounds
        ? { minX: Math.min(bounds.minX, next.minX), minY: Math.min(bounds.minY, next.minY), maxX: Math.max(bounds.maxX, next.maxX), maxY: Math.max(bounds.maxY, next.maxY) }
        : next
    }
    return bounds
  }, [selectedShapeIdSet, visibleShapes])
  const toolHint = cadCommandMode ? commandPreviewNote ?? COMMAND_HINTS[cadCommandMode] : getToolHint(activeTool, draftPoints)
  useEffect(() => {
    const onView = (event: Event) => {
      const action = (event as CustomEvent<'reset' | 'fit'>).detail
      if (action === 'reset') onResetView()
      else if (action === 'fit') onFitView()
    }
    window.addEventListener(CANVAS_VIEW_EVENT, onView)
    return () => window.removeEventListener(CANVAS_VIEW_EVENT, onView)
  }, [onFitView, onResetView])
  useDrawingCheckRunner(visibleShapes)
  // The hint says what to click next, which follows what has been picked.
  useFaceJoinDraft()
  const snapSettings = useOptionalEditorDocumentApi()?.state.snapSettings
  const { canvasRef: gridCanvasRef } = useCanvasGrid({ viewport, gridStepMm: snapSettings?.enabled && snapSettings.grid ? snapSettings.gridStep : 0, displayUnit, showGrid, gridBackgroundMode })
  const shapeStrokeOpacity = sketchWorkspaceMode === 'assembly' ? 0.85 : 1
  const detailPadding = Math.max(32, 96 / Math.max(viewport.scale, 0.1))
  const showOpenPathLabels = typeof window !== 'undefined' && safeLocalStorageGet('leathercad_show_open_path_labels') === '1'

  const viewBounds = useMemo<Bounds>(() => {
    return {
      minX: (-viewport.x) / viewport.scale - detailPadding,
      minY: (-viewport.y) / viewport.scale - detailPadding,
      maxX: (ESTIMATED_CANVAS_WIDTH_PX - viewport.x) / viewport.scale + detailPadding,
      maxY: (ESTIMATED_CANVAS_HEIGHT_PX - viewport.y) / viewport.scale + detailPadding,
    }
  }, [detailPadding, viewport.scale, viewport.x, viewport.y])

  const ignoredLayerIds = useMemo(() => new Set(layers.filter((layer) => layer.ignored).map((layer) => layer.id)), [layers])
  const visibleDimensions = useMemo(() => shownDimensions(dimensionLines, layers), [dimensionLines, layers])
  const renderModel = useMemo(
    () =>
      buildCanvasRenderModel({
        visibleShapes,
        linkedShapes,
        lineTypesById,
        layerStackLevels,
        selectedShapeIdSet,
        sketchWorkspaceMode,
        canvasSurface: surfaceMode,
        strokeColors: interfacePreferences.strokeColors,
        shapeStrokeOpacity,
        highlightActiveLayerId,
        ignoredLayerIds,
        displayLayerColorsById,
        fallbackLayerStroke,
        stitchStrokeColor,
        foldStrokeColor,
        cutStrokeColor,
        viewBounds,
        detailPadding,
        interactionPreview,
        transientPreviewShapes: commandPreviewShapes,
        visibleStitchHoles,
        visibleHardwareMarkers,
        foldLines,
        seamGuides,
        annotationLabels,
        dimensionLines: visibleDimensions,
        showAnnotations,
        showDimensions,
        showOpenPathLabels,
        viewportScale: viewport.scale,
        displayUnit,
        snapIndicator,
        markedSnapPoints,
        angleGuideLines,
        pieceEdgeLabels,
        constraintSuggestions,
        outlineChains,
        pieceGrainlineSegments,
        pieceNotchLines,
        piecePlacementGuides,
      }),
    [
      angleGuideLines,
      detailPadding,
      displayLayerColorsById,
      commandPreviewShapes,
      annotationLabels,
      visibleDimensions,
      displayUnit,
      fallbackLayerStroke,
      foldLines,
      foldStrokeColor,
      highlightActiveLayerId,
      ignoredLayerIds,
      interactionPreview,
      layerStackLevels,
      linkedShapes,
      lineTypesById,
      markedSnapPoints,
      pieceGrainlineSegments,
      pieceNotchLines,
      piecePlacementGuides,
      pieceEdgeLabels,
      constraintSuggestions,
      outlineChains,
      seamGuides,
      selectedShapeIdSet,
      shapeStrokeOpacity,
      sketchWorkspaceMode,
      surfaceMode,
      interfacePreferences.strokeColors,
      showAnnotations,
      showDimensions,
      showOpenPathLabels,
      snapIndicator,
      stitchStrokeColor,
      cutStrokeColor,
      viewport.scale,
      viewBounds,
      visibleHardwareMarkers,
      visibleShapes,
      visibleStitchHoles,
    ],
  )
  const renderableStitchHoles = renderModel.layers.stitchHoles
  // Holes anchored to their own marker (imported .lcad holes) draw in that
  // marker's palette colour, as in the reference; holes on a stitch line keep
  // the stitch-hole colour so they stand out from the line.
  const holeColorById = useMemo(() => {
    const markerLineTypes = new Map<string, string>()
    for (const shape of visibleShapes) if (shape.type === 'line' && shape.stitchHoleMarker) markerLineTypes.set(shape.id, shape.lineTypeId)
    const colors: Record<string, string> = {}
    if (markerLineTypes.size === 0) return colors
    for (const hole of renderableStitchHoles) {
      const lineType = lineTypesById[markerLineTypes.get(hole.shapeId) ?? '']
      if (lineType) colors[hole.id] = lineTypeColorForSurface(lineType, surfaceMode)
    }
    return colors
  }, [lineTypesById, renderableStitchHoles, surfaceMode, visibleShapes])
  const renderableSimulatedSegments = useMemo(
    () =>
      simulatedStitchSegments.filter((segment) =>
        boundsIntersect(lineBounds(segment.from, segment.to), viewBounds, detailPadding),
      ),
    [detailPadding, simulatedStitchSegments, viewBounds],
  )
  const renderableTerminalHole = useMemo(
    () =>
      renderableStitchHoles.find((hole) => hole.id === stitchSimulatorTerminalHoleId) ??
      visibleStitchHoles.find(
        (hole) => hole.id === stitchSimulatorTerminalHoleId && pointInBounds(hole.point, viewBounds, detailPadding),
      ) ??
      null,
    [detailPadding, renderableStitchHoles, stitchSimulatorTerminalHoleId, viewBounds, visibleStitchHoles],
  )
  const renderablePersistedTerminalHoles = useMemo(
    () => renderableStitchHoles.filter((hole) => hole.endHole === true),
    [renderableStitchHoles],
  )
  const renderableHardwareMarkers = renderModel.layers.hardwareMarkers
  const renderablePieceGrainlineSegments = renderModel.layers.pieceGrainlineSegments
  const renderablePieceNotchLines = renderModel.layers.pieceNotchLines
  const renderablePlacementGuides = renderModel.layers.placementGuides
  const renderableOutlineChains = useMemo(
    () =>
      outlineChains.filter((chain) =>
        chain.polygon.some((point) => pointInBounds(point, viewBounds, detailPadding)),
      ),
    [detailPadding, outlineChains, viewBounds],
  )
  const renderableFoldLines = renderModel.layers.foldLines

  const engineV2 = isEngineV2Enabled()

  return (
    <section
      className={`canvas-pane canvas-surface-${surfaceMode} ${showEdgeRulers ? 'has-edge-rulers' : ''} ${hideCanvasPane ? 'panel-hidden' : ''}`}
      style={{ position: 'relative' }}
    >
      <canvas ref={gridCanvasRef} className="canvas-grid-layer" aria-hidden="true" />
      {engineV2 && (
        <CanvasEngineV2
          viewport={viewport}
          gridSpacing={resolveGridStep(snapSettings?.gridStep ?? 0, viewport.scale, displayUnit)}
          darkMode={gridBackgroundMode === 'dark'}
          entities={renderModel.entities.all}
          width={ESTIMATED_CANVAS_WIDTH_PX}
          height={ESTIMATED_CANVAS_HEIGHT_PX}
        />
      )}
      <svg
        ref={svgRef}
        className="canvas"
        onPointerDown={onPointerDown}
        onPointerMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect()
          setLinkedPointer('2d', {
            x: (event.clientX - rect.left - viewport.x) / viewport.scale,
            y: (event.clientY - rect.top - viewport.y) / viewport.scale,
          })
          onPointerMove(event)
        }}
        onPointerLeave={() => {
          setLinkedPointer('2d', null)
          stopAiming()
          setHoveredShapeId(null)
        }}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={onDoubleClick}
        onContextMenu={(event) => {
          event.preventDefault()
          if (!buildCanvasContextMenuItems) return
          const items = buildCanvasContextMenuItems()
          if (items.length > 0) {
            setContextMenu({ x: event.clientX, y: event.clientY, items })
          }
        }}
      >
        <g id="canvas-scene" transform={`translate(${viewport.x} ${viewport.y}) scale(${viewport.scale})`}>
          <CanvasViewportChrome
            showCanvasRuler={showAxisRuler}
            displayUnit={displayUnit}
            tracingOverlays={tracingOverlays}
            onTracingOverlayOffset={onTracingOverlayOffset}
            backdrops={backdrops}
            activeBackdropId={activeBackdropId}
            onBackdropLeftTop={onBackdropLeftTop}
            onSelectBackdrop={onSelectBackdrop}
            viewport={viewport}
            showPrintAreas={showPrintAreas}
            printPlan={printPlan}
            viewBounds={viewBounds}
            detailPadding={detailPadding}
          />

          <CanvasAnnotationLayer
            showAnnotations={showAnnotations}
            viewportScale={viewport.scale}
            pieceEdgeLabelEntities={renderModel.entities.pieceEdgeLabels}
            seamGuideEntities={renderModel.entities.seamGuides}
            dimensionLabelEntities={renderModel.entities.dimensionLabels}
            dimensionLineEntities={renderModel.entities.dimensionLines}
            outlineChainLabelEntities={renderModel.entities.outlineChainLabels}
            constraintGlyphEntities={renderModel.entities.constraintGlyphs}
          />

          {!interfacePreferences.leatherHidesLines && <CanvasLeatherImageFillLayer
            leatherImageFills={leatherImageFills}
            shapes={visibleShapes}
            lineTypesById={lineTypesById}
          />}

          <CanvasShapeLayer
            linkedShapeEntities={renderModel.layers.linkedShapes}
            editableShapeEntities={renderModel.layers.editableShapes}
            selectedShapeIdSet={selectedShapeIdSet}
            onShapePointerDown={onShapePointerDown}
            previewShapeEntities={renderModel.layers.previewShapes}
            showShapeHandles={showShapeHandles}
            onShapeHandlePointerDown={onShapeHandlePointerDown}
            onShapeHandleDoubleClick={onShapeHandleDoubleClick}
            renderableFoldLines={renderableFoldLines}
            renderablePieceGrainlineSegments={renderablePieceGrainlineSegments}
            renderablePieceNotchLines={renderablePieceNotchLines}
            renderablePlacementGuides={renderablePlacementGuides}
            viewportScale={viewport.scale}
            buildTextGlyphPlacements={buildTextGlyphPlacements}
            normalizeTextShape={normalizeTextShape}
            textBaselineAngleDeg={textBaselineAngleDeg}
          />

          {interfacePreferences.leatherHidesLines && <CanvasLeatherImageFillLayer
            hidesLines
            leatherImageFills={leatherImageFills}
            shapes={visibleShapes}
            lineTypesById={lineTypesById}
          />}
          {cadCommandMode === 'leather' && (
            <LeatherAreas shapes={visibleShapes} lineTypesById={lineTypesById} scale={viewport.scale} />
          )}

          <CanvasInteractionOverlay
            previewShapeEntities={renderModel.layers.previewShapes.filter((entry) =>
              boundsIntersect(shapeBounds(entry.shape), viewBounds, detailPadding),
            )}
            selectionBoxEntities={renderModel.entities.selectionBoxes}
            snapAnchorEntities={renderModel.entities.snapAnchors}
            angleGuideEntities={renderModel.entities.angleGuides}
            viewportScale={viewport.scale}
            previewElement={previewElement}
            onShapePointerDown={onShapePointerDown}
            buildTextGlyphPlacements={buildTextGlyphPlacements}
            normalizeTextShape={normalizeTextShape}
            textBaselineAngleDeg={textBaselineAngleDeg}
          />

          {drawEdges && renderableOutlineChains.length > 0 ? (
            <g className="canvas-draw-edges-layer" pointerEvents="none">
              {renderableOutlineChains.map((chain, index) => (
                <polygon
                  key={`draw-edge-${index}`}
                  points={chain.polygon.map((p) => `${p.x},${p.y}`).join(' ')}
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth={1.4 / Math.max(viewport.scale, 0.1)}
                  strokeDasharray={`${4 / Math.max(viewport.scale, 0.1)} ${2 / Math.max(viewport.scale, 0.1)}`}
                  opacity={0.85}
                />
              ))}
            </g>
          ) : null}

          {drawFirstPos && renderableStitchHoles.length > 0 ? (
            <g className="canvas-first-pos-markers" pointerEvents="none">
              {(() => {
                const firstByChain = new Map<string, (typeof renderableStitchHoles)[number]>()
                for (const hole of renderableStitchHoles) {
                  const chainKey = hole.chainId ?? hole.shapeId
                  const current = firstByChain.get(chainKey)
                  if (!current || hole.sequence < current.sequence) {
                    firstByChain.set(chainKey, hole)
                  }
                }
                return Array.from(firstByChain.values()).map((hole) => (
                  <circle
                    key={`first-pos-${hole.id}`}
                    cx={hole.point.x}
                    cy={hole.point.y}
                    r={2.4 / Math.max(viewport.scale, 0.1)}
                    fill="none"
                    stroke="#22c55e"
                    strokeWidth={0.6 / Math.max(viewport.scale, 0.1)}
                  />
                ))
              })()}
            </g>
          ) : null}

          <CanvasStitchLayer
            renderableStitchHoles={renderableStitchHoles}
            selectedStitchHoleId={selectedStitchHoleId}
            showStitchSequenceLabels={showStitchSequenceLabels}
            onStitchHolePointerDown={onStitchHolePointerDown}
            renderableSimulatedSegments={renderableSimulatedSegments}
            stitchSimulatorSettings={stitchSimulatorSettings}
            renderableTerminalHole={renderableTerminalHole}
            renderablePersistedTerminalHoles={renderablePersistedTerminalHoles}
            hideRawStitchHoles={hideRawStitchHoles}
            holeColorById={holeColorById}
            viewportScale={viewport.scale}
          />

          <CanvasHardwareLayer
            renderableHardwareMarkers={renderableHardwareMarkers}
            selectedHardwareMarkerId={selectedHardwareMarkerId}
            onHardwarePointerDown={onHardwarePointerDown}
          />

          <CanvasLabelLayer
            entities={renderModel.entities}
            markers={renderableHardwareMarkers}
            selectedMarkerId={selectedHardwareMarkerId}
            foldLines={renderableFoldLines}
            grainlines={renderablePieceGrainlineSegments}
            shapes={visibleShapes}
            scale={viewport.scale}
          />

          <FaceJoinLayer shapes={visibleShapes} markers={renderableHardwareMarkers} viewportScale={viewport.scale} pickable={activeTool === 'pan' && !cadCommandMode} />

          {commandPreviewHoles.length > 0 && (
            <g className="stitch-hole-preview" data-testid="stitch-hole-preview" pointerEvents="none">
              {commandPreviewHoles.map((hole) => (
                <circle key={hole.id} cx={hole.point.x} cy={hole.point.y} r={Math.max((hole.diameterMm ?? 1.2) / 2, 2.5 / viewport.scale)} strokeWidth={1.25 / viewport.scale} />
              ))}
            </g>
          )}
          <HoveredShapeOutline shapes={visibleShapes} selectedShapeIdSet={selectedShapeIdSet} viewportScale={viewport.scale} />
          {commandPreviewCut && <ShapeOutline shape={commandPreviewCut} className="canvas-trim-cut" widthPx={3} viewportScale={viewport.scale} />}
          {commandPreviewMarks.map((shape) => (
            <ShapeOutline key={shape.id} shape={shape} className="canvas-command-mark" widthPx={3} viewportScale={viewport.scale} />
          ))}
          {commandPicks.filter((pick) => !pick.shapeId).map((pick, index) => (
            <circle key={index} className="canvas-command-mark" cx={pick.point.x} cy={pick.point.y} r={5 / viewport.scale} fill="none" strokeWidth={2 / viewport.scale} pointerEvents="none" />
          ))}
          <DrawingCheckMarkers viewportScale={viewport.scale} />
          {interfacePreferences.snapDots && cadCommandMode !== 'leather' && <SnapDots viewportScale={viewport.scale} />}
          <SuggestedFoldMarks viewportScale={viewport.scale} />
          <LinkedPointMarker viewportScale={viewport.scale} />
        </g>
        <AimMagnifier
          sceneId="canvas-scene"
          viewport={viewport}
          displayUnit={displayUnit}
          gridStepMm={snapSettings?.enabled && snapSettings.grid ? snapSettings.gridStep : 0}
          showGrid={showGrid}
          mode={surfaceMode}
          snapPoint={snapIndicator?.point ?? null}
          showDots={interfacePreferences.snapDots}
        />
      </svg>
      <SeamIssueLayer viewport={viewport} />

      {showEdgeRulers && (
        <CanvasEdgeRulers
          viewport={viewport}
          displayUnit={displayUnit}
          mode={surfaceMode}
          cursorPoint={cursorPoint}
          selectionBounds={selectionBounds}
          invertYAxis={interfacePreferences.invertYAxis}
        />
      )}
      {interfacePreferences.toolHints && (
        <CanvasToolHint tool={activeTool} hint={toolHint} selectionCount={selectedShapeIdSet.size} command={cadCommandMode && COMMAND_LABELS[cadCommandMode]} />
      )}
      <DrawingCheckBar shapes={visibleShapes} layers={layers} />
      <CanvasTouchPad selectionCount={selectedShapeIdSet.size} />

      <div className="canvas-view-controls" role="group" aria-label={t('2D view controls')}>
        <button type="button" onClick={onZoomOut} aria-label={t('Zoom out')} title={t('Zoom out')}>
          −
        </button>
        <button
          type="button"
          className="canvas-zoom-readout"
          onClick={onResetView}
          aria-label={fillText(t('Zoom {percent}%, reset to 100%'), { percent: Math.round(viewport.scale * 100) })}
          title={t('Reset to 100%')}
        >
          {Math.round(viewport.scale * 100)}%
        </button>
        <button type="button" onClick={onZoomIn} aria-label={t('Zoom in')} title={t('Zoom in')}>
          +
        </button>
        <button type="button" onClick={onFitView} title={t('Fit the drawing in view')}>{t('Fit')}</button>
      </div>

      <LayerLegendPanel
        show={showLayerLegend}
        legendMode={legendMode}
        onSetLegendMode={onSetLegendMode}
        sketchWorkspaceMode={sketchWorkspaceMode}
        layers={layers}
        lineTypes={lineTypes}
        layerColorsById={layerColorsById}
        fallbackLayerStroke={fallbackLayerStroke}
        stackLegendEntries={stackLegendEntries}
        cutStrokeColor={cutStrokeColor}
        stitchStrokeColor={stitchStrokeColor}
        foldStrokeColor={foldStrokeColor}
      />

      {contextMenu && (
        <CanvasContextMenu
          open
          x={contextMenu.x}
          y={contextMenu.y}
          items={contextMenu.items}
          onClose={() => setContextMenu(null)}
        />
      )}
    </section>
  )
}
