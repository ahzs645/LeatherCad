import { useLayoutEffect, useRef } from 'react'
import type { DocumentTransferReview } from '../components/DocumentTransferReviewModal'
import { resolveLineTypeStrokeWidthMm, shouldIgnoreLineTypeInPrint } from '../cad/line-types'
import type { FoldLine, HardwareMarker, Layer, LineType, PatternPiece, Shape, SketchGroup, StitchHole } from '../cad/cad-types'
import { downloadFile } from '../editor-utils'
import { buildAnnotationExportShapes } from '../ops/annotation-export-shapes'
import { CUTTER_STEPS, cutterStep } from '../ops/cutter-plan'
import { hardwareShapes } from '../ops/hardware-parts'
import { buildCutterSvg, buildDrawingSvg } from '../io/io-svg-export'
import type { DisplayUnit } from '../ops/unit-ops'
import { dimensionShapes } from '../ops/dimension-drawing'
import { documentFileName } from '../ops/document-name'
import { useEditorDocumentSelector } from '../state/providers/EditorDocumentStateProvider'
import { useEditorPanelSelector } from '../state/providers/EditorPanelStateProvider'
import { useEditorUIActions, useEditorUISelector } from '../state/providers/EditorUIStateProvider'

type UseExportActionsParams = {
  documentSessionKey?: number
  onReviewExport?: (review: DocumentTransferReview) => void
  layers?: Layer[]
  shapes: Shape[]
  foldLines: FoldLine[]
  hardwareMarkers?: HardwareMarker[]
  stitchHoles: StitchHole[]
  lineTypes: LineType[]
  lineTypesById: Record<string, LineType>
  patternPiecesById: Record<string, PatternPiece | undefined>
  lineTypeStylesById: Record<string, LineType['style']>
  sketchGroupsById: Record<string, SketchGroup>
  selectedShapeIdSet: Set<string>
  visibleLayerIdSet: Set<string>
  showAnnotations: boolean
  annotationLabels: import('../editor-types').AnnotationLabel[]
  pieceGrainlineSegments: Array<{ pieceId: string; start: { x: number; y: number }; end: { x: number; y: number } }>
  pieceNotchLines: Array<{ id: string; pieceId: string; start: { x: number; y: number }; end: { x: number; y: number }; showOnSeam: boolean }>
  piecePlacementGuides: import('../editor-types').PiecePlacementGuide[]
  exportUnit: DisplayUnit
}

const FOLD_EXPORT_TYPE: LineType = { id: 'fold-export', name: 'Fold', role: 'fold', style: 'dashed', color: '#dc2626', visible: true }
const HOLE_EXPORT_TYPE: LineType = { id: 'hardware-hole-export', name: 'Hardware holes', role: 'cut', style: 'solid', color: '#0f172a', visible: true }
const HARDWARE_MARK_EXPORT_TYPE: LineType = { id: 'hardware-mark-export', name: 'Hardware marks', role: 'mark', style: 'solid', color: '#64748b', visible: true }

export function useExportActions(params: UseExportActionsParams) {
  const documentName = useEditorDocumentSelector((state) => state.documentName)
  const fileName = (extension: string) => documentFileName(documentName?.trim() || 'leathercraft-export', extension)
  const documentSession = useRef(params.documentSessionKey)
  useLayoutEffect(() => { documentSession.current = params.documentSessionKey }, [params.documentSessionKey])
  const {
    shapes,
    foldLines,
    hardwareMarkers = [],
    stitchHoles,
    lineTypes,
    lineTypesById,
    patternPiecesById,
    lineTypeStylesById,
    sketchGroupsById,
    selectedShapeIdSet,
    visibleLayerIdSet,
    showAnnotations,
    annotationLabels,
    pieceGrainlineSegments,
    pieceNotchLines,
    piecePlacementGuides,
    exportUnit,
  } = params
  const {
    exportOnlySelectedShapes,
    exportOnlyVisibleLineTypes,
    exportRoleFilters,
    exportForceSolidStrokes,
    exportStitchHoleRenderMode,
    exportStitchDotRadiusMm,
    dxfFlipY,
    dxfVersion,
    dxfLayersBy,
  } = useEditorPanelSelector((state) => ({
    exportOnlySelectedShapes: state.exportOnlySelectedShapes,
    exportOnlyVisibleLineTypes: state.exportOnlyVisibleLineTypes,
    exportRoleFilters: state.exportRoleFilters,
    exportForceSolidStrokes: state.exportForceSolidStrokes,
    exportStitchHoleRenderMode: state.exportStitchHoleRenderMode,
    exportStitchDotRadiusMm: state.exportStitchDotRadiusMm,
    dxfFlipY: state.dxfFlipY,
    dxfVersion: state.dxfVersion,
    dxfLayersBy: state.dxfLayersBy,
  }))
  const { setStatus } = useEditorUIActions()
  const { dimensionLines, showDimensions } = useEditorDocumentSelector((state) => ({ dimensionLines: state.dimensionLines, showDimensions: state.showDimensions }))
  const { displayUnit, exportIncludeText, exportIncludeTemplateMetadata } = useEditorUISelector((state) => ({
    displayUnit: state.displayUnit,
    exportIncludeText: state.exportIncludeText,
    exportIncludeTemplateMetadata: state.exportIncludeTemplateMetadata,
  }))

  const shapesById = Object.fromEntries(shapes.map((shape) => [shape.id, shape] as const))

  const isShapeEligibleForExport = (shape: Shape) => {
    if (exportOnlySelectedShapes && !selectedShapeIdSet.has(shape.id)) {
      return false
    }
    if (!visibleLayerIdSet.has(shape.layerId)) {
      return false
    }
    if (shape.groupId) {
      const group = sketchGroupsById[shape.groupId]
      if (group && !group.visible) {
        return false
      }
    }
    const lineType = lineTypesById[shape.lineTypeId]
    if (shouldIgnoreLineTypeInPrint(lineType)) {
      return false
    }
    const isVisible = lineType?.visible ?? true
    if (exportOnlyVisibleLineTypes && !isVisible) {
      return false
    }
    return true
  }

  const getExportableShapes = () =>
    shapes.filter((shape) => {
      if (!isShapeEligibleForExport(shape)) {
        return false
      }
      if (!exportIncludeText && shape.type === 'text') {
        return false
      }
      const lineType = lineTypesById[shape.lineTypeId]
      const role = lineType?.role ?? 'cut'
      return exportRoleFilters[role]
    })

  const getExportableStitchHoles = () =>
    stitchHoles.filter((stitchHole) => {
      const shape = shapesById[stitchHole.shapeId]
      if (!shape || !isShapeEligibleForExport(shape)) {
        return false
      }
      return exportRoleFilters.stitch
    })

  const annotationLineTypeId = lineTypes.find((lineType) => lineType.role === 'mark')?.id ?? lineTypes[0]?.id ?? 'annotation'

  const getExportableAnnotationShapes = (withDimensions = true) =>
    [...(withDimensions && showDimensions ? dimensionShapes({
      dimensions: dimensionLines,
      unit: displayUnit,
      onlyShapeIds: exportOnlySelectedShapes ? selectedShapeIdSet : null,
      lineTypesById,
      markLineTypeId: annotationLineTypeId,
    }) : []), ...buildAnnotationExportShapes({
      showAnnotations,
      onlySelected: exportOnlySelectedShapes,
      selectedShapeIdSet,
      patternPiecesById,
      annotationLabels,
      pieceGrainlineSegments,
      pieceNotchLines,
      piecePlacementGuides,
      fallbackLayerId: Array.from(visibleLayerIdSet)[0] ?? shapes[0]?.layerId ?? 'layer-1',
      annotationLineTypeId,
    })].filter(
      (shape) =>
        visibleLayerIdSet.has(shape.layerId) &&
        exportRoleFilters[lineTypesById[shape.lineTypeId]?.role ?? 'mark'] &&
        !shouldIgnoreLineTypeInPrint(lineTypesById[shape.lineTypeId]) &&
        (!exportOnlyVisibleLineTypes || (lineTypesById[shape.lineTypeId]?.visible ?? true)),
    )

  /** Folds as dashed red lines for the formats that only take shapes. SVG writes its own. */
  const getExportableFoldShapes = (): Shape[] =>
    exportRoleFilters.fold
      ? foldLines.map((fold) => ({
          id: `fold-export-${fold.id}`, type: 'line', layerId: shapes[0]?.layerId ?? 'layer-1', lineTypeId: FOLD_EXPORT_TYPE.id, start: fold.start, end: fold.end,
        }))
      : []

  /** What hardware cuts out, and where plates and magnets go: not lines of the drawing. */
  const getExportableHardware = (): Shape[] =>
    exportOnlySelectedShapes
      ? []
      : hardwareMarkers
          .filter((marker) => marker.visible && visibleLayerIdSet.has(marker.layerId) && !(marker.groupId && sketchGroupsById[marker.groupId]?.visible === false))
          .flatMap((marker) => {
            const { cuts, marks } = hardwareShapes(marker, { cut: HOLE_EXPORT_TYPE.id, mark: HARDWARE_MARK_EXPORT_TYPE.id })
            return [...(exportRoleFilters.cut ? cuts : []), ...(exportRoleFilters.mark ? marks : [])]
          })

  const exportTypes = [...lineTypes, FOLD_EXPORT_TYPE, HOLE_EXPORT_TYPE, HARDWARE_MARK_EXPORT_TYPE]
  const exportTypesById = { ...lineTypesById, [FOLD_EXPORT_TYPE.id]: FOLD_EXPORT_TYPE, [HOLE_EXPORT_TYPE.id]: HOLE_EXPORT_TYPE, [HARDWARE_MARK_EXPORT_TYPE.id]: HARDWARE_MARK_EXPORT_TYPE }

  const svgInput = (kind: 'drawing' | 'cutter') => ({
    // A machine would burn the numbers of dimensions into the leather.
    shapes: [...getExportableShapes(), ...getExportableHardware(), ...getExportableAnnotationShapes(kind === 'drawing')],
    stitchHoles: getExportableStitchHoles(),
    foldLines: exportRoleFilters.fold ? foldLines : [],
    lineTypesById: exportTypesById,
    stitchHoleRenderMode: exportStitchHoleRenderMode,
    stitchDotRadiusMm: exportStitchDotRadiusMm,
    unit: exportUnit,
  })
  const countOf = (input: ReturnType<typeof svgInput>) =>
    `${input.shapes.length} shapes, ${input.stitchHoles.length} stitch holes, ${input.foldLines.length} folds`

  /** The finished text of an SVG, or null after saying why there is none. */
  const buildSvg = (kind: 'drawing' | 'cutter') => {
    const input = svgInput(kind)
    // Guide lines are for the eye; a machine would cut or draw them.
    if (kind === 'cutter') input.shapes = input.shapes.filter((shape) => exportTypesById[shape.lineTypeId]?.role !== 'guide')
    const comment = exportIncludeTemplateMetadata
      ? `leathercad:template shapes=${input.shapes.length} stitchHoles=${input.stitchHoles.length} folds=${input.foldLines.length} unit=${exportUnit}`
      : undefined
    const nothing = input.shapes.length === 0 && input.stitchHoles.length === 0
    const svg = nothing ? null : kind === 'cutter' ? buildCutterSvg(input) : buildDrawingSvg(input, { solidStrokes: exportForceSolidStrokes, comment })
    if (!svg) setStatus('No shapes matched the current export filters')
    return svg && { svg, counts: countOf(input) }
  }

  const handleCopySvg = (kind: 'drawing' | 'cutter') => {
    const built = buildSvg(kind)
    if (!built) return
    const failed = () => setStatus('The browser did not allow copying. Export the file instead')
    if (!navigator.clipboard) return failed()
    navigator.clipboard.writeText(built.svg).then(() => setStatus(`Copied SVG (${built.counts})`), failed)
  }

  const handleExportSvg = () => {
    const built = buildSvg('drawing')
    if (!built) return
    downloadFile(fileName('svg'), built.svg, 'image/svg+xml;charset=utf-8')
    setStatus(`Exported SVG (${built.counts})`)
  }

  const handleExportDxf = () => {
    const startedSession = documentSession.current
    const exportShapes = [...getExportableShapes(), ...getExportableHardware(), ...getExportableFoldShapes(), ...getExportableAnnotationShapes()]
    const exportStitchHoles = getExportableStitchHoles()
    if (exportShapes.length === 0 && exportStitchHoles.length === 0) {
      setStatus('No shapes matched the current export filters')
      return
    }
    void import('../io/io-dxf')
      .then(({ buildDxfFromShapes }) => {
        if (documentSession.current !== startedSession) return
        const byPurpose = dxfLayersBy === 'purpose'
        const { content, segmentCount, warnings } = buildDxfFromShapes(byPurpose ? exportShapes.map((shape) => ({ ...shape, layerId: cutterStep(shape, exportTypesById[shape.lineTypeId]?.role) })) : exportShapes, {
          stitchHoleLayerId: byPurpose ? 'HOLES' : undefined,
          stitchHoles: exportStitchHoles,
          stitchHoleRenderMode: exportStitchHoleRenderMode,
          stitchDotRadiusMm: exportStitchDotRadiusMm,
          flipY: dxfFlipY,
          version: dxfVersion,
          unit: exportUnit,
          forceSolidLineStyle: exportForceSolidStrokes,
          lineTypeStyles: { ...lineTypeStylesById, [FOLD_EXPORT_TYPE.id]: FOLD_EXPORT_TYPE.style, [HOLE_EXPORT_TYPE.id]: HOLE_EXPORT_TYPE.style, [HARDWARE_MARK_EXPORT_TYPE.id]: HARDWARE_MARK_EXPORT_TYPE.style },
          layers: byPurpose ? CUTTER_STEPS.map(({ id }) => ({ id, name: id, visible: true, locked: false })) : params.layers, lineTypes: exportTypes, curveToleranceMm: 0.02,
        })
        const download = () => {
          if (documentSession.current !== startedSession) return
          downloadFile(fileName('dxf'), content, 'application/dxf')
          setStatus(`Exported DXF ${dxfVersion.toUpperCase()} (${segmentCount} segments, ${exportStitchHoles.length} stitch holes, flipY ${dxfFlipY ? 'on' : 'off'})${warnings.length ? ` — ${warnings.join('; ')}` : ''}`)
        }
        if (warnings.length && params.onReviewExport) params.onReviewExport({
          fileName: fileName('dxf'), title: 'Review DXF export', actionLabel: 'Download DXF',
          summary: [{ label: 'Shapes', value: String(exportShapes.length) }, { label: 'Output units', value: exportUnit }, { label: 'Curve tolerance', value: '0.02 mm' }],
          shapes: exportShapes, warnings, onApply: download, onClose: () => setStatus('DXF export canceled'),
        })
        else download()
      })
      .catch((error: unknown) => {
        if (documentSession.current === startedSession) setStatus(`DXF export failed: ${error instanceof Error ? error.message : 'Could not load export tools'}`)
      })
  }

  const handleExportPdf = () => {
    const exportShapes = [...getExportableShapes(), ...getExportableHardware(), ...getExportableFoldShapes(), ...getExportableAnnotationShapes()]
    const exportStitchHoles = getExportableStitchHoles()
    if (exportShapes.length === 0 && exportStitchHoles.length === 0) {
      setStatus('No shapes matched the current export filters')
      return
    }

    void import('../io/io-pdf')
      .then(({ buildPdfFromShapes }) => {
        const pdf = buildPdfFromShapes(exportShapes, {
          stitchHoles: exportStitchHoles,
          stitchHoleRenderMode: exportStitchHoleRenderMode,
          stitchDotRadiusMm: exportStitchDotRadiusMm,
          forceSolidLineStyle: exportForceSolidStrokes,
          lineTypeStyles: { ...lineTypeStylesById, [FOLD_EXPORT_TYPE.id]: FOLD_EXPORT_TYPE.style, [HOLE_EXPORT_TYPE.id]: HOLE_EXPORT_TYPE.style, [HARDWARE_MARK_EXPORT_TYPE.id]: HARDWARE_MARK_EXPORT_TYPE.style },
          lineTypeStrokeWidthsMm: Object.fromEntries(
            exportTypes.map((lineType) => [lineType.id, resolveLineTypeStrokeWidthMm(lineType)]),
          ),
          lineTypeColors: Object.fromEntries(exportTypes.map((lineType) => [lineType.id, lineType.color])),
        })

        downloadFile(fileName('pdf'), pdf, 'application/pdf')
        setStatus(`Exported PDF (${exportShapes.length} shapes, ${exportStitchHoles.length} stitch holes)`)
      })
      .catch(() => {
        setStatus('PDF export tools failed to load')
      })
  }

  const handleExportLaserSvg = () => {
    const built = buildSvg('cutter')
    if (!built) return
    downloadFile('leathercraft-laser-export.svg', built.svg, 'image/svg+xml;charset=utf-8')
    setStatus(`Exported SVG for a cutter (${built.counts})`)
  }

  return {
    handleExportSvg,
    handleExportDxf,
    handleExportPdf,
    handleExportLaserSvg,
    handleCopySvg,
  }
}
