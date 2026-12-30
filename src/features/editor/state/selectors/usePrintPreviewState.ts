import { useCallback, useMemo } from 'react'
import type { DocFile, FoldLine, LineType, PatternPiece, StitchHole } from '../../cad/cad-types'
import { shouldIgnoreLineTypeInPrint } from '../../cad/line-types'
import { buildAnnotationExportShapes } from '../../ops/annotation-export-shapes'
import { dimensionShapes, shownDimensions } from '../../ops/dimension-drawing'
import { openPrintTilesWindow } from '../../preview/print-output'
import { buildPrintPlan } from '../../preview/print-preview'
import { useEditorDocumentSelector } from '../providers/EditorDocumentStateProvider'
import { useEditorLayerSelector } from '../providers/EditorLayerStateProvider'
import { useEditorPanelSelector } from '../providers/EditorPanelStateProvider'
import { useEditorUIActions, useEditorUISelector } from '../providers/EditorUIStateProvider'
import { hardwareShapes } from '../../ops/hardware-parts'

type UsePrintPreviewStateParams = {
  lineTypes: LineType[]
  activeLineTypeId: string
  activeLayerId: string
  showAnnotations: boolean
  selectedShapeIdSet: Set<string>
  patternPiecesById: Record<string, PatternPiece | undefined>
  annotationLabels: import('../../editor-types').AnnotationLabel[]
  pieceGrainlineSegments: Array<{ pieceId: string; start: import('../../cad/cad-types').Point; end: import('../../cad/cad-types').Point }>
  pieceNotchLines: Array<{ id: string; pieceId: string; start: import('../../cad/cad-types').Point; end: import('../../cad/cad-types').Point; showOnSeam: boolean }>
  piecePlacementGuides: import('../../editor-types').PiecePlacementGuide[]
  printableShapes: DocFile['objects']
  stitchHoles: StitchHole[]
  foldLines: FoldLine[]
  lineTypesById: Record<string, LineType | undefined>
}

export function usePrintPreviewState({
  lineTypes,
  activeLineTypeId,
  activeLayerId,
  showAnnotations,
  selectedShapeIdSet,
  patternPiecesById,
  annotationLabels,
  pieceGrainlineSegments,
  pieceNotchLines,
  piecePlacementGuides,
  printableShapes,
  stitchHoles,
  foldLines,
  lineTypesById,
}: UsePrintPreviewStateParams) {
  const {
    printSelectedOnly,
    printPaper,
    printOrientation,
    printIntoMargin,
    printMarginMm,
    printOverlapMm,
    printTileX,
    printTileY,
    printScalePercent,
    printInColor,
    printStitchAsDots,
    printLineThicknessScalePercent,
    printShowIgnoredLineTypes,
    printRulerInside,
    printCalibrationXPercent,
    printCalibrationYPercent,
  } = useEditorPanelSelector((state) => ({
    printSelectedOnly: state.printSelectedOnly,
    printPaper: state.printPaper,
    printOrientation: state.printOrientation,
    printIntoMargin: state.printIntoMargin,
    printMarginMm: state.printMarginMm,
    printOverlapMm: state.printOverlapMm,
    printTileX: state.printTileX,
    printTileY: state.printTileY,
    printScalePercent: state.printScalePercent,
    printInColor: state.printInColor,
    printStitchAsDots: state.printStitchAsDots,
    printLineThicknessScalePercent: state.printLineThicknessScalePercent,
    printShowIgnoredLineTypes: state.printShowIgnoredLineTypes,
    printRulerInside: state.printRulerInside,
    printCalibrationXPercent: state.printCalibrationXPercent,
    printCalibrationYPercent: state.printCalibrationYPercent,
  }))
  const { setStatus } = useEditorUIActions()
  const annotationLineTypeId = useMemo(
    () => lineTypes.find((lineType) => lineType.role === 'mark')?.id ?? lineTypes[0]?.id ?? activeLineTypeId,
    [lineTypes, activeLineTypeId],
  )

  const printableAnnotationShapes = useMemo(
    () =>
      buildAnnotationExportShapes({
        showAnnotations,
        onlySelected: printSelectedOnly,
        selectedShapeIdSet,
        patternPiecesById,
        annotationLabels,
        pieceGrainlineSegments,
        pieceNotchLines,
        piecePlacementGuides,
        fallbackLayerId: activeLayerId,
        annotationLineTypeId,
      }),
    [
      showAnnotations,
      printSelectedOnly,
      selectedShapeIdSet,
      patternPiecesById,
      annotationLabels,
      pieceGrainlineSegments,
      pieceNotchLines,
      piecePlacementGuides,
      activeLayerId,
      annotationLineTypeId,
    ],
  )

  const { dimensionLines, showDimensions, hardwareMarkers, sketchGroups } = useEditorDocumentSelector((state) => ({
    dimensionLines: state.dimensionLines, showDimensions: state.showDimensions, hardwareMarkers: state.hardwareMarkers, sketchGroups: state.sketchGroups,
  }))
  const layers = useEditorLayerSelector((state) => state.layers)
  const displayUnit = useEditorUISelector((state) => state.displayUnit)
  const printableDimensions = useMemo(
    () => showDimensions ? dimensionShapes({
      dimensions: shownDimensions(dimensionLines, layers),
      unit: displayUnit,
      onlyShapeIds: printSelectedOnly ? selectedShapeIdSet : null,
      lineTypesById,
      markLineTypeId: annotationLineTypeId,
    }) : [],
    [annotationLineTypeId, dimensionLines, displayUnit, layers, lineTypesById, printSelectedOnly, selectedShapeIdSet, showDimensions],
  )

  // Printed like the exports: holes and windows as cuts, plates and magnets as marks.
  const printableHardware = useMemo(() => {
    if (printSelectedOnly) return []
    const cut = Object.values(lineTypesById).find((lineType) => lineType?.role === 'cut')?.id ?? activeLineTypeId
    const shownLayers = new Set(layers.filter((layer) => layer.visible).map((layer) => layer.id))
    const hiddenGroups = new Set(sketchGroups.filter((group) => !group.visible).map((group) => group.id))
    return hardwareMarkers
      .filter((marker) => marker.visible && shownLayers.has(marker.layerId) && !hiddenGroups.has(marker.groupId ?? ''))
      .flatMap((marker) => {
        const { cuts, marks } = hardwareShapes(marker, { cut, mark: annotationLineTypeId })
        return [...cuts, ...marks]
      })
  }, [activeLineTypeId, annotationLineTypeId, hardwareMarkers, layers, lineTypesById, printSelectedOnly, sketchGroups])

  const printOutputShapes = useMemo(
    () =>
      [...printableShapes, ...printableHardware, ...printableDimensions, ...printableAnnotationShapes].filter(
        (shape) => printShowIgnoredLineTypes || !shouldIgnoreLineTypeInPrint(lineTypesById[shape.lineTypeId]),
      ),
    [printableShapes, printableHardware, printableDimensions, printableAnnotationShapes, lineTypesById, printShowIgnoredLineTypes],
  )

  // Source `chkPrintIntoMergin` — when enabled, treat printable area as the
  // full paper so content can render into what was previously the gutter.
  const effectivePrintMarginMm = printIntoMargin ? 0 : printMarginMm
  const printOutputPlan = useMemo(
    () =>
      buildPrintPlan(printOutputShapes, {
        paper: printPaper,
        orientation: printOrientation,
        marginMm: effectivePrintMarginMm,
        overlapMm: printOverlapMm,
        tileX: printTileX,
        tileY: printTileY,
        scalePercent: printScalePercent,
        calibrationXPercent: printCalibrationXPercent,
        calibrationYPercent: printCalibrationYPercent,
      }),
    [
      printOutputShapes,
      printPaper,
      printOrientation,
      effectivePrintMarginMm,
      printOverlapMm,
      printTileX,
      printTileY,
      printScalePercent,
      printCalibrationXPercent,
      printCalibrationYPercent,
    ],
  )

  const printableLineTypesById = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(lineTypesById)
          .filter((entry): entry is [string, LineType] => entry[1] !== undefined)
          .filter(([, lineType]) => printShowIgnoredLineTypes || !shouldIgnoreLineTypeInPrint(lineType)),
      ),
    [lineTypesById, printShowIgnoredLineTypes],
  )

  const handleOpenPrintTiles = useCallback(() => {
    if (!printOutputPlan || printOutputShapes.length === 0) {
      setStatus('No printable content available')
      return
    }

    const printedShapeIds = new Set(printOutputShapes.map(shape => shape.id))
    let opened: boolean
    try {
      opened = openPrintTilesWindow({
        shapes: printOutputShapes,
        stitchHoles: stitchHoles.filter((stitchHole) => printedShapeIds.has(stitchHole.shapeId)),
        foldLines,
        lineTypesById: printableLineTypesById,
        printPlan: printOutputPlan,
        printInColor,
        printStitchAsDots,
        lineThicknessScalePercent: printLineThicknessScalePercent,
        showIgnoredLineTypes: printShowIgnoredLineTypes,
        printRulerInside,
        calibrationXPercent: printCalibrationXPercent,
        calibrationYPercent: printCalibrationYPercent,
      })
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Printable output could not be prepared')
      return
    }

    if (!opened) {
      setStatus('Could not open print window (popup may be blocked)')
      return
    }

    setStatus(`Opened printable tiles (${printOutputPlan.tiles.length} page${printOutputPlan.tiles.length === 1 ? '' : 's'})`)
  }, [
    foldLines,
    printableLineTypesById,
    printCalibrationXPercent,
    printCalibrationYPercent,
    printInColor,
    printLineThicknessScalePercent,
    printOutputPlan,
    printOutputShapes,
    printRulerInside,
    printShowIgnoredLineTypes,
    printStitchAsDots,
    stitchHoles,
    setStatus,
  ])

  return {
    annotationLineTypeId,
    printableAnnotationShapes,
    printOutputShapes,
    printOutputPlan,
    handleOpenPrintTiles,
  }
}
