import { useMemo } from 'react'
import { buildGroupAccess, isShapeLocked } from '../ops/shape-access'
import { countShapesByLineType } from '../ops/line-type-ops'
import { countStitchHolesByShape } from '../ops/stitch-hole-ops'
import { buildPrintPlan } from '../preview/print-preview'
import type { TemplateRepositoryEntry } from '../templates/template-repository'
import { lineTypeStrokeDasharray, shouldIgnoreLineTypeInPrint } from '../cad/line-types'
import type {
  EditorSnapshot,
  ResolvedThemeMode,
} from '../editor-types'
import {
  DEFAULT_FRONT_LAYER_COLOR,
  FOLD_COLOR_DARK,
  FOLD_COLOR_LIGHT,
  STITCH_COLOR_DARK,
  STITCH_COLOR_LIGHT,
} from '../editor-constants'
import { buildDocSnapshotSignature, interpolateHexColor } from '../editor-utils'
import { deepClone } from '../ops/history-ops'
import { buildLinkedProjectionShapes } from '../ops/sketch-link-ops'
import { resolvePatternPieceChains } from '../ops/pattern-piece-ops'
import { useEditorDocumentSelector } from '../state/providers/EditorDocumentStateProvider'
import { useEditorHistorySelector } from '../state/providers/EditorHistoryStateProvider'
import { useEditorLayerSelector } from '../state/providers/EditorLayerStateProvider'
import { useEditorPanelSelector } from '../state/providers/EditorPanelStateProvider'
import { useEditorSelectionSelector } from '../state/providers/EditorSelectionStateProvider'
import { useEditorUISelector } from '../state/providers/EditorUIStateProvider'
import { useEditorDerivedAnnotations } from './useEditorDerivedAnnotations'

type UseEditorDerivedStateParams = {
  templateRepository: TemplateRepositoryEntry[]
  selectedTemplateEntryId: string | null
  themeMode: ResolvedThemeMode
}

export function useEditorDerivedState(params: UseEditorDerivedStateParams) {
  const {
    templateRepository,
    selectedTemplateEntryId,
    themeMode,
  } = params
  const { historyState, opHistory } = useEditorHistorySelector((state) => ({
    historyState: state.historyState,
    opHistory: state.opHistory,
  }))
  const {
    printSelectedOnly,
    printPaper,
    printOrientation,
    printIntoMargin,
    printCalibrationXPercent,
    printCalibrationYPercent,
    printMarginMm,
    printOverlapMm,
    printTileX,
    printTileY,
    printScalePercent,
    printShowIgnoredLineTypes,
    exportRoleFilters,
  } = useEditorPanelSelector((state) => ({
    printSelectedOnly: state.printSelectedOnly,
    printPaper: state.printPaper,
    printOrientation: state.printOrientation,
    printIntoMargin: state.printIntoMargin,
    printCalibrationXPercent: state.printCalibrationXPercent,
    printCalibrationYPercent: state.printCalibrationYPercent,
    printMarginMm: state.printMarginMm,
    printOverlapMm: state.printOverlapMm,
    printTileX: state.printTileX,
    printTileY: state.printTileY,
    printScalePercent: state.printScalePercent,
    printShowIgnoredLineTypes: state.printShowIgnoredLineTypes,
    exportRoleFilters: state.exportRoleFilters,
  }))
  const {
    layers,
    activeLayerId,
    frontLayerColor,
    backLayerColor,
    layerColorOverrides,
  } = useEditorLayerSelector((state) => ({
    layers: state.layers,
    activeLayerId: state.activeLayerId,
    frontLayerColor: state.frontLayerColor,
    backLayerColor: state.backLayerColor,
    layerColorOverrides: state.layerColorOverrides,
  }))
  const {
    sketchGroups,
    activeSketchGroupId,
    lineTypes,
    activeLineTypeId,
    shapes,
    foldLines,
    stitchHoles,
    constraints,
    patternPieces,
    pieceInterfaces,
    assemblyConnections,
    pieceGrainlines,
    pieceLabels,
    piecePlacementLabels,
    piecePlacements3d,
    seamConnections,
    faceJoins,
    seamAllowances,
    pieceNotches,
    hardwareMarkers,
    dimensionLines,
    snapSettings,
    showAnnotations,
    tracingOverlays,
    backdrops,
    projectMemo,
    communityProvenance,
    manufacturing,
    making,
    stitchAlwaysShapeIds,
    stitchThreadColor,
    threePreviewSettings,
    avatars,
    threeTextureSource,
    threeTextureShapeIds,
    leatherImageFills,
    activeLeatherImageFillId,
    showCanvasRuler,
    showDimensions,
    activeTracingOverlayId,
  } = useEditorDocumentSelector((state) => ({
    sketchGroups: state.sketchGroups,
    activeSketchGroupId: state.activeSketchGroupId,
    lineTypes: state.lineTypes,
    activeLineTypeId: state.activeLineTypeId,
    shapes: state.shapes,
    foldLines: state.foldLines,
    stitchHoles: state.stitchHoles,
    constraints: state.constraints,
    patternPieces: state.patternPieces,
    pieceInterfaces: state.pieceInterfaces,
    assemblyConnections: state.assemblyConnections,
    pieceGrainlines: state.pieceGrainlines,
    pieceLabels: state.pieceLabels,
    piecePlacementLabels: state.piecePlacementLabels,
    piecePlacements3d: state.piecePlacements3d,
    seamConnections: state.seamConnections,
    faceJoins: state.faceJoins,
    seamAllowances: state.seamAllowances,
    pieceNotches: state.pieceNotches,
    hardwareMarkers: state.hardwareMarkers,
    dimensionLines: state.dimensionLines,
    snapSettings: state.snapSettings,
    showAnnotations: state.showAnnotations,
    tracingOverlays: state.tracingOverlays,
    backdrops: state.backdrops,
    projectMemo: state.projectMemo,
    communityProvenance: state.communityProvenance,
    manufacturing: state.manufacturing,
    making: state.making,
    stitchAlwaysShapeIds: state.stitchAlwaysShapeIds,
    stitchThreadColor: state.stitchThreadColor,
    threePreviewSettings: state.threePreviewSettings,
    avatars: state.avatars,
    threeTextureSource: state.threeTextureSource,
    threeTextureShapeIds: state.threeTextureShapeIds,
    leatherImageFills: state.leatherImageFills,
    activeLeatherImageFillId: state.activeLeatherImageFillId,
    showCanvasRuler: state.showCanvasRuler,
    showDimensions: state.showDimensions,
    activeTracingOverlayId: state.activeTracingOverlayId,
  }))
  const {
    selectedShapeIds,
    selectedStitchHoleId,
    selectedHardwareMarkerId,
  } = useEditorSelectionSelector((state) => ({
    selectedShapeIds: state.selectedShapeIds,
    selectedStitchHoleId: state.selectedStitchHoleId,
    selectedHardwareMarkerId: state.selectedHardwareMarkerId,
  }))
  const { legendMode, sketchWorkspaceMode } = useEditorUISelector((state) => ({
    legendMode: state.legendMode,
    sketchWorkspaceMode: state.sketchWorkspaceMode,
  }))

  const activeLayer = useMemo(() => layers.find((layer) => layer.id === activeLayerId) ?? layers[0] ?? null, [layers, activeLayerId])
  const sketchGroupsById = useMemo(
    () => Object.fromEntries(sketchGroups.map((group) => [group.id, group])),
    [sketchGroups],
  )
  const groupAccess = useMemo(() => buildGroupAccess(sketchGroups), [sketchGroups])
  const activeSketchGroup = useMemo(
    () => (activeSketchGroupId ? sketchGroups.find((group) => group.id === activeSketchGroupId) ?? null : null),
    [sketchGroups, activeSketchGroupId],
  )
  const activeLineType = useMemo(
    () => lineTypes.find((lineType) => lineType.id === activeLineTypeId) ?? lineTypes[0] ?? null,
    [lineTypes, activeLineTypeId],
  )
  const lineTypesById = useMemo(
    () => Object.fromEntries(lineTypes.map((lineType) => [lineType.id, lineType])),
    [lineTypes],
  )
  const shapesById = useMemo(
    () => Object.fromEntries(shapes.map((shape) => [shape.id, shape])),
    [shapes],
  )
  const patternPieceChains = useMemo(
    () => resolvePatternPieceChains(shapes, lineTypes),
    [shapes, lineTypes],
  )
  const patternPiecesById = useMemo(
    () => Object.fromEntries(patternPieces.map((piece) => [piece.id, piece])),
    [patternPieces],
  )
  const patternPieceByBoundaryShapeId = useMemo(
    () => Object.fromEntries(patternPieces.map((piece) => [piece.boundaryShapeId, piece])),
    [patternPieces],
  )
  const allSelectedShapeIdSet = useMemo(() => new Set(selectedShapeIds), [selectedShapeIds])
  const selectedShapeIdSet = useMemo(() => {
    const lockedLayers = new Set(layers.filter(layer => layer.locked).map(layer => layer.id))
    return new Set(selectedShapeIds.filter(id => {
      const shape = shapesById[id]
      return shape && !lockedLayers.has(shape.layerId) && !isShapeLocked(shape, groupAccess)
    }))
  }, [selectedShapeIds, shapesById, layers, groupAccess])
  const shapeCountsByLineType = useMemo(() => countShapesByLineType(shapes), [shapes])
  const stitchHoleCountsByShape = useMemo(() => countStitchHolesByShape(stitchHoles), [stitchHoles])
  const selectedShapeCount = selectedShapeIds.length
  const selectedStitchHoleCount = useMemo(
    () => selectedShapeIds.reduce((sum, shapeId) => sum + (stitchHoleCountsByShape[shapeId] ?? 0), 0),
    [selectedShapeIds, stitchHoleCountsByShape],
  )
  const selectedStitchHole = useMemo(
    () => stitchHoles.find((stitchHole) => stitchHole.id === selectedStitchHoleId) ?? null,
    [stitchHoles, selectedStitchHoleId],
  )
  const selectedHardwareMarker = useMemo(
    () => hardwareMarkers.find((marker) => marker.id === selectedHardwareMarkerId) ?? null,
    [hardwareMarkers, selectedHardwareMarkerId],
  )
  const activeTracingOverlay = useMemo(
    () => tracingOverlays.find((overlay) => overlay.id === activeTracingOverlayId) ?? null,
    [tracingOverlays, activeTracingOverlayId],
  )
  const selectedTemplateEntry = useMemo(
    () => templateRepository.find((entry) => entry.id === selectedTemplateEntryId) ?? null,
    [templateRepository, selectedTemplateEntryId],
  )
  const canUndo = opHistory.past.length > 0 || historyState.past.length > 0
  const canRedo = opHistory.future.length > 0 || historyState.future.length > 0

  const visibleLayerIdSet = useMemo(() => new Set(layers.filter((layer) => layer.visible).map((layer) => layer.id)), [layers])
  const visibleLineTypeIdSet = useMemo(
    () => new Set(lineTypes.filter((lineType) => lineType.visible).map((lineType) => lineType.id)),
    [lineTypes],
  )

  const visibleShapes = useMemo(() => {
    return shapes.filter((shape) => {
      if (!visibleLayerIdSet.has(shape.layerId) || !visibleLineTypeIdSet.has(shape.lineTypeId)) {
        return false
      }
      if (!shape.groupId) {
        return true
      }
      return groupAccess[shape.groupId]?.visible ?? true
    })
  }, [shapes, visibleLayerIdSet, visibleLineTypeIdSet, groupAccess])

  const independentLayerIdSet = useMemo(
    () => new Set(layers.filter((layer) => layer.independent === true).map((layer) => layer.id)),
    [layers],
  )
  const linkedProjectionShapes = useMemo(
    () => buildLinkedProjectionShapes(shapes, sketchGroups, independentLayerIdSet),
    [shapes, sketchGroups, independentLayerIdSet],
  )

  const visibleLinkedProjectionShapes = useMemo(
    () =>
      linkedProjectionShapes.filter((shape) => {
        if (!visibleLayerIdSet.has(shape.layerId) || !visibleLineTypeIdSet.has(shape.lineTypeId)) {
          return false
        }
        if (!shape.groupId) {
          return true
        }
        return groupAccess[shape.groupId]?.visible ?? false
      }),
    [linkedProjectionShapes, visibleLayerIdSet, visibleLineTypeIdSet, groupAccess],
  )

  const assemblyShapes = useMemo(
    () => [...visibleShapes, ...visibleLinkedProjectionShapes],
    [visibleShapes, visibleLinkedProjectionShapes],
  )

  const workspaceEditableShapes = useMemo(() => {
    if (sketchWorkspaceMode === 'assembly') {
      return visibleShapes
    }

    if (!activeLayer) {
      return []
    }

    if (activeSketchGroup) {
      return visibleShapes.filter(
        (shape) =>
          shape.layerId === activeLayer.id &&
          (shape.groupId === activeSketchGroup.id || shape.groupId === undefined),
      )
    }

    return visibleShapes.filter((shape) => shape.layerId === activeLayer.id)
  }, [sketchWorkspaceMode, visibleShapes, activeLayer, activeSketchGroup])

  const workspaceLinkedShapes = useMemo(() => {
    if (sketchWorkspaceMode === 'assembly') {
      return visibleLinkedProjectionShapes
    }

    if (!activeSketchGroup) {
      return []
    }

    return visibleLinkedProjectionShapes.filter((shape) => shape.groupId === activeSketchGroup.id)
  }, [sketchWorkspaceMode, visibleLinkedProjectionShapes, activeSketchGroup])

  const workspaceShapes = useMemo(
    () => [...workspaceEditableShapes, ...workspaceLinkedShapes],
    [workspaceEditableShapes, workspaceLinkedShapes],
  )

  /** What the pointer can pick and snap to: an ignored layer is only looked at. */
  const pickableShapes = useMemo(() => {
    const ignored = new Set(layers.filter((layer) => layer.ignored).map((layer) => layer.id))
    return ignored.size === 0 ? workspaceShapes : workspaceShapes.filter((shape) => !ignored.has(shape.layerId))
  }, [workspaceShapes, layers])
  /** An independent layer snaps only to itself, and no other layer snaps to it. */
  const snapShapes = useMemo(() => {
    if (independentLayerIdSet.size === 0) return pickableShapes
    const activeStandsAlone = activeLayer !== null && independentLayerIdSet.has(activeLayer.id)
    return pickableShapes.filter((shape) => activeStandsAlone ? shape.layerId === activeLayer.id : !independentLayerIdSet.has(shape.layerId))
  }, [pickableShapes, independentLayerIdSet, activeLayer])

  const visibleShapeIdSet = useMemo(() => new Set(visibleShapes.map((shape) => shape.id)), [visibleShapes])
  const workspaceEditableShapeIdSet = useMemo(
    () => new Set(workspaceEditableShapes.map((shape) => shape.id)),
    [workspaceEditableShapes],
  )

  const visibleStitchHoles = useMemo(
    () =>
      stitchHoles.filter((stitchHole) => {
        // Holes follow their line, whatever its type: a hidden hole would still be cut.
        const shape = shapesById[stitchHole.shapeId]
        return Boolean(shape) && visibleShapeIdSet.has(shape.id)
      }),
    [stitchHoles, shapesById, visibleShapeIdSet],
  )

  const visibleHardwareMarkers = useMemo(
    () =>
      hardwareMarkers.filter((marker) => {
        if (!marker.visible || !visibleLayerIdSet.has(marker.layerId)) {
          return false
        }
        if (!marker.groupId) {
          return true
        }
        return groupAccess[marker.groupId]?.visible ?? true
      }),
    [hardwareMarkers, visibleLayerIdSet, groupAccess],
  )

  const workspaceStitchHoles = useMemo(
    () =>
      visibleStitchHoles.filter((stitchHole) => workspaceEditableShapeIdSet.has(stitchHole.shapeId)),
    [visibleStitchHoles, workspaceEditableShapeIdSet],
  )

  const workspaceHardwareMarkers = useMemo(() => {
    if (sketchWorkspaceMode === 'assembly') {
      return visibleHardwareMarkers
    }

    if (!activeLayer) {
      return []
    }

    if (activeSketchGroup) {
      return visibleHardwareMarkers.filter(
        (marker) =>
          marker.layerId === activeLayer.id &&
          (marker.groupId === activeSketchGroup.id || marker.groupId === undefined),
      )
    }

    return visibleHardwareMarkers.filter((marker) => marker.layerId === activeLayer.id)
  }, [sketchWorkspaceMode, visibleHardwareMarkers, activeLayer, activeSketchGroup])

  const {
    seamGuides,
    annotationLabels,
    pieceGrainlineSegments,
    pieceNotchLines,
    piecePlacementGuides,
  } = useEditorDerivedAnnotations({
    showAnnotations,
    layers,
    sketchGroups,
    workspaceShapes,
    workspaceHardwareMarkers,
    patternPieces,
    pieceGrainlines,
    pieceLabels,
    piecePlacementLabels,
    pieceNotches,
    seamAllowances,
    patternPiecesById,
    patternPieceChains,
    visibleLayerIdSet,
    visibleShapeIdSet,
    shapesById,
    foldLines,
  })

  const lineTypeStylesById = useMemo(
    () =>
      Object.fromEntries(
        lineTypes.map((lineType) => [lineType.id, lineType.style] as const),
      ),
    [lineTypes],
  )

  const printableShapes = useMemo(() => {
    const printEligibleShapes = assemblyShapes.filter(
      (shape) => printShowIgnoredLineTypes || !shouldIgnoreLineTypeInPrint(lineTypesById[shape.lineTypeId]),
    )
    if (!printSelectedOnly) {
      return printEligibleShapes
    }
    return printEligibleShapes.filter((shape) => allSelectedShapeIdSet.has(shape.id))
  }, [printSelectedOnly, assemblyShapes, allSelectedShapeIdSet, lineTypesById, printShowIgnoredLineTypes])

  const printPlan = useMemo(
    () =>
      buildPrintPlan(printableShapes, {
        paper: printPaper,
        orientation: printOrientation,
        marginMm: printIntoMargin ? 0 : printMarginMm,
        overlapMm: printOverlapMm,
        tileX: printTileX,
        tileY: printTileY,
        scalePercent: printScalePercent,
        calibrationXPercent: printCalibrationXPercent,
        calibrationYPercent: printCalibrationYPercent,
      }),
    [printableShapes, printPaper, printOrientation, printIntoMargin, printMarginMm, printOverlapMm, printTileX, printTileY, printScalePercent, printCalibrationXPercent, printCalibrationYPercent],
  )

  const activeExportRoleCount = useMemo(
    () => Object.values(exportRoleFilters).filter((value) => value).length,
    [exportRoleFilters],
  )

  const layerColorsById = useMemo(() => {
    const colorMap: Record<string, string> = {}
    const denominator = Math.max(layers.length - 1, 1)

    for (const [index, layer] of layers.entries()) {
      const continuumColor = interpolateHexColor(frontLayerColor, backLayerColor, index / denominator)
      colorMap[layer.id] = layerColorOverrides[layer.id] ?? continuumColor
    }

    return colorMap
  }, [layers, frontLayerColor, backLayerColor, layerColorOverrides])

  const layerStackLevels = useMemo(() => {
    const stackMap: Record<string, number> = {}
    for (const [index, layer] of layers.entries()) {
      stackMap[layer.id] =
        typeof layer.stackLevel === 'number' && Number.isFinite(layer.stackLevel)
          ? Math.max(0, Math.round(layer.stackLevel))
          : index
    }
    return stackMap
  }, [layers])

  const stackColorsByLevel = useMemo(() => {
    const uniqueStackLevels = Array.from(new Set(layers.map((layer) => layerStackLevels[layer.id] ?? 0))).sort(
      (left, right) => left - right,
    )
    const denominator = Math.max(uniqueStackLevels.length - 1, 1)
    const colorMap: Record<number, string> = {}

    uniqueStackLevels.forEach((stackLevel, index) => {
      colorMap[stackLevel] = interpolateHexColor(frontLayerColor, backLayerColor, index / denominator)
    })

    return colorMap
  }, [layers, layerStackLevels, frontLayerColor, backLayerColor])

  const stackColorsByLayerId = useMemo(() => {
    const colorMap: Record<string, string> = {}
    for (const [index, layer] of layers.entries()) {
      const stackLevel = layerStackLevels[layer.id] ?? index
      colorMap[layer.id] = stackColorsByLevel[stackLevel] ?? DEFAULT_FRONT_LAYER_COLOR
    }
    return colorMap
  }, [layers, layerStackLevels, stackColorsByLevel])

  const stackLegendEntries = useMemo(() => {
    const grouped = new Map<number, { layerNames: string[]; layerColors: string[] }>()
    for (const layer of layers) {
      const stackLevel = layerStackLevels[layer.id] ?? 0
      const entry = grouped.get(stackLevel) ?? { layerNames: [], layerColors: [] }
      entry.layerNames.push(layer.name)
      entry.layerColors.push(layerColorsById[layer.id] ?? stackColorsByLevel[stackLevel] ?? DEFAULT_FRONT_LAYER_COLOR)
      grouped.set(stackLevel, entry)
    }

    return Array.from(grouped.entries())
      .map(([stackLevel, entry]) => {
        const uniqueColors = Array.from(new Set(entry.layerColors))
        return {
          stackLevel,
          layerNames: entry.layerNames,
          swatchBackground:
            uniqueColors.length > 1
              ? `linear-gradient(90deg, ${uniqueColors.join(', ')})`
              : uniqueColors[0] ?? DEFAULT_FRONT_LAYER_COLOR,
        }
      })
      .sort((left, right) => left.stackLevel - right.stackLevel)
  }, [layers, layerStackLevels, layerColorsById, stackColorsByLevel])

  const displayLayerColorsById = legendMode === 'stack' ? stackColorsByLayerId : layerColorsById
  const activeLayerColor = activeLayer
    ? displayLayerColorsById[activeLayer.id] ?? DEFAULT_FRONT_LAYER_COLOR
    : DEFAULT_FRONT_LAYER_COLOR

  const fallbackLayerStroke = themeMode === 'light' ? '#0f172a' : '#e2e8f0'
  const cutStrokeColor = lineTypes.find((lineType) => lineType.role === 'cut')?.color ?? fallbackLayerStroke
  const stitchStrokeColor = themeMode === 'light' ? STITCH_COLOR_LIGHT : STITCH_COLOR_DARK
  const foldStrokeColor = themeMode === 'light' ? FOLD_COLOR_LIGHT : FOLD_COLOR_DARK
  const activeLineTypeStrokeColor = activeLineType?.color ?? activeLayerColor
  const activeLineTypeDasharray = lineTypeStrokeDasharray(activeLineType?.style ?? 'solid')

  const currentSnapshot = useMemo<EditorSnapshot>(
    () => ({
      layers: deepClone(layers),
      activeLayerId,
      sketchGroups: deepClone(sketchGroups),
      activeSketchGroupId,
      lineTypes: deepClone(lineTypes),
      activeLineTypeId,
      shapes: deepClone(shapes),
      foldLines: deepClone(foldLines),
      stitchHoles: deepClone(stitchHoles),
      constraints: deepClone(constraints),
      patternPieces: deepClone(patternPieces),
      pieceInterfaces: deepClone(pieceInterfaces),
      assemblyConnections: deepClone(assemblyConnections),
      pieceGrainlines: deepClone(pieceGrainlines),
      pieceLabels: deepClone(pieceLabels),
      piecePlacementLabels: deepClone(piecePlacementLabels),
      piecePlacements3d: deepClone(piecePlacements3d),
      seamConnections: deepClone(seamConnections),
      faceJoins: deepClone(faceJoins),
      seamAllowances: deepClone(seamAllowances),
      pieceNotches: deepClone(pieceNotches),
      hardwareMarkers: deepClone(hardwareMarkers),
      dimensionLines: deepClone(dimensionLines),
      snapSettings: deepClone(snapSettings),
      showAnnotations,
      tracingOverlays: deepClone(tracingOverlays),
      backdrops: deepClone(backdrops),
      projectMemo,
      communityProvenance: deepClone(communityProvenance),
      manufacturing: manufacturing ? deepClone(manufacturing) : undefined,
      making: making ? deepClone(making) : undefined,
      stitchAlwaysShapeIds: deepClone(stitchAlwaysShapeIds),
      stitchThreadColor,
      threePreviewSettings: deepClone(threePreviewSettings),
      avatars: deepClone(avatars),
      threeTextureSource: deepClone(threeTextureSource),
      threeTextureShapeIds: deepClone(threeTextureShapeIds),
      leatherImageFills: deepClone(leatherImageFills),
      activeLeatherImageFillId,
      showCanvasRuler,
      showDimensions,
      layerColorOverrides: deepClone(layerColorOverrides),
      frontLayerColor,
      backLayerColor,
    }),
    [
      layers,
      activeLayerId,
      sketchGroups,
      activeSketchGroupId,
      lineTypes,
      activeLineTypeId,
      shapes,
      foldLines,
      stitchHoles,
      constraints,
      patternPieces,
      pieceInterfaces,
      assemblyConnections,
      pieceGrainlines,
      pieceLabels,
      piecePlacementLabels,
      piecePlacements3d,
      seamConnections,
      faceJoins,
      seamAllowances,
      pieceNotches,
      hardwareMarkers,
      dimensionLines,
      snapSettings,
      showAnnotations,
      tracingOverlays,
      backdrops,
      projectMemo,
      communityProvenance,
      manufacturing,
      making,
      stitchAlwaysShapeIds,
      stitchThreadColor,
      threePreviewSettings,
      avatars,
      threeTextureSource,
      threeTextureShapeIds,
      leatherImageFills,
      activeLeatherImageFillId,
      showCanvasRuler,
      showDimensions,
      layerColorOverrides,
      frontLayerColor,
      backLayerColor,
    ],
  )

  const currentSnapshotSignature = useMemo(
    () => buildDocSnapshotSignature(currentSnapshot),
    [currentSnapshot],
  )

  return {
    activeLayer,
    sketchGroupsById,
    activeSketchGroup,
    activeLineType,
    lineTypesById,
    shapesById,
    patternPiecesById,
    patternPieceByBoundaryShapeId,
    patternPieceChains,
    selectedShapeIdSet,
    shapeCountsByLineType,
    stitchHoleCountsByShape,
    selectedShapeCount,
    selectedStitchHoleCount,
    selectedStitchHole,
    selectedHardwareMarker,
    activeTracingOverlay,
    selectedTemplateEntry,
    canUndo,
    canRedo,
    assemblyShapes,
    visibleShapes,
    visibleLinkedProjectionShapes,
    visibleShapeIdSet,
    visibleStitchHoles,
    visibleLayerIdSet,
    visibleHardwareMarkers,
    pickableShapes,
    snapShapes,
    workspaceShapes,
    workspaceEditableShapes,
    workspaceLinkedShapes,
    workspaceStitchHoles,
    workspaceHardwareMarkers,
    seamGuides,
    annotationLabels,
    pieceGrainlineSegments,
    pieceNotchLines,
    piecePlacementGuides,
    lineTypeStylesById,
    printableShapes,
    printPlan,
    activeExportRoleCount,
    layerColorsById,
    layerStackLevels,
    stackColorsByLevel,
    stackColorsByLayerId,
    stackLegendEntries,
    displayLayerColorsById,
    activeLayerColor,
    fallbackLayerStroke,
    cutStrokeColor,
    stitchStrokeColor,
    foldStrokeColor,
    activeLineTypeStrokeColor,
    activeLineTypeDasharray,
    currentSnapshot,
    currentSnapshotSignature,
  }
}
