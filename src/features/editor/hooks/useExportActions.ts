import { isNativeCurve, nativeCurvePath } from '../cad/native-curve-ops'
import { useLayoutEffect, useRef } from 'react'
import type { DocumentTransferReview } from '../components/DocumentTransferReviewModal'
import { arcPath, getBounds, round } from '../cad/cad-geometry'
import { lineTypeStrokeDasharray, resolveLineTypeStrokeWidthMm, shouldIgnoreLineTypeInPrint } from '../cad/line-types'
import type { FoldLine, Layer, LineType, PatternPiece, Shape, SketchGroup, StitchHole } from '../cad/cad-types'
import { downloadFile } from '../editor-utils'
import { buildAnnotationExportShapes } from '../ops/annotation-export-shapes'
import { dimensionShapes } from '../ops/dimension-drawing'
import { createStitchHolePrimitive } from '../ops/stitch-hole-render'
import { buildTextGlyphPlacements, normalizeTextShape, textBaselineAngleDeg } from '../ops/text-shape-ops'
import { MM_PER_INCH, type DisplayUnit } from '../ops/unit-ops'
import { useEditorDocumentSelector } from '../state/providers/EditorDocumentStateProvider'
import { useEditorPanelSelector } from '../state/providers/EditorPanelStateProvider'
import { useEditorUIActions, useEditorUISelector } from '../state/providers/EditorUIStateProvider'

type UseExportActionsParams = {
  documentSessionKey?: number
  onReviewExport?: (review: DocumentTransferReview) => void
  layers?: Layer[]
  shapes: Shape[]
  foldLines: FoldLine[]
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

export function useExportActions(params: UseExportActionsParams) {
  const documentSession = useRef(params.documentSessionKey)
  useLayoutEffect(() => { documentSession.current = params.documentSessionKey }, [params.documentSessionKey])
  const {
    shapes,
    foldLines,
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
  } = useEditorPanelSelector((state) => ({
    exportOnlySelectedShapes: state.exportOnlySelectedShapes,
    exportOnlyVisibleLineTypes: state.exportOnlyVisibleLineTypes,
    exportRoleFilters: state.exportRoleFilters,
    exportForceSolidStrokes: state.exportForceSolidStrokes,
    exportStitchHoleRenderMode: state.exportStitchHoleRenderMode,
    exportStitchDotRadiusMm: state.exportStitchDotRadiusMm,
    dxfFlipY: state.dxfFlipY,
    dxfVersion: state.dxfVersion,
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

  // Left out of the laser file: a machine would burn the numbers into the leather.
  const getExportableAnnotationShapes = () =>
    [...(showDimensions ? dimensionShapes({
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

  const escapeXml = (value: string) =>
    value.replace(/[<>&"]/g, (char) => {
      if (char === '<') {
        return '&lt;'
      }
      if (char === '>') {
        return '&gt;'
      }
      if (char === '&') {
        return '&amp;'
      }
      return '&quot;'
    })

  const buildExportBounds = (exportShapes: Shape[], exportStitchHoles: StitchHole[], includeFoldLines: boolean) => {
    let minX = Number.POSITIVE_INFINITY
    let minY = Number.POSITIVE_INFINITY
    let maxX = Number.NEGATIVE_INFINITY
    let maxY = Number.NEGATIVE_INFINITY

    const includePoint = (x: number, y: number) => {
      minX = Math.min(minX, x)
      minY = Math.min(minY, y)
      maxX = Math.max(maxX, x)
      maxY = Math.max(maxY, y)
    }

    const includeCircle = (cx: number, cy: number, radius: number) => {
      includePoint(cx - radius, cy - radius)
      includePoint(cx + radius, cy + radius)
    }

    if (exportShapes.length > 0) {
      const shapeBounds = getBounds(exportShapes)
      includePoint(shapeBounds.minX, shapeBounds.minY)
      includePoint(shapeBounds.minX + shapeBounds.width, shapeBounds.minY + shapeBounds.height)
    }

    for (const stitchHole of exportStitchHoles) {
      const primitive = createStitchHolePrimitive(stitchHole, {
        mode: exportStitchHoleRenderMode,
        dotRadiusMm: exportStitchDotRadiusMm,
      })

      if (primitive.kind === 'circle') {
        includeCircle(primitive.center.x, primitive.center.y, primitive.radiusMm)
        continue
      }

      if (primitive.kind === 'segment') {
        includePoint(primitive.start.x, primitive.start.y)
        includePoint(primitive.end.x, primitive.end.y)
        continue
      }

      primitive.points.forEach((point) => includePoint(point.x, point.y))
    }

    if (includeFoldLines) {
      for (const foldLine of foldLines) {
        includePoint(foldLine.start.x, foldLine.start.y)
        includePoint(foldLine.end.x, foldLine.end.y)
      }
    }

    if (!Number.isFinite(minX) || !Number.isFinite(minY) || !Number.isFinite(maxX) || !Number.isFinite(maxY)) {
      return null
    }

    return {
      minX,
      minY,
      maxX,
      maxY,
      width: Math.max(1, maxX - minX),
      height: Math.max(1, maxY - minY),
    }
  }

  const shapeToExportSvg = (shape: Shape) => {
    const lineType = lineTypesById[shape.lineTypeId]
    const stroke = lineType?.color ?? '#0f172a'
    const shapeStrokeWidth =
      'strokeWidthOverride' in shape && typeof shape.strokeWidthOverride === 'number'
        ? shape.strokeWidthOverride
        : undefined
    const strokeWidth = round(shapeStrokeWidth ?? resolveLineTypeStrokeWidthMm(lineType))
    const strokeDasharray = exportForceSolidStrokes ? undefined : lineTypeStrokeDasharray(lineType?.style ?? 'solid')
    const dashAttribute = strokeDasharray ? ` stroke-dasharray="${strokeDasharray}"` : ''
    const arrowParts: string[] = []
    if ('arrowStart' in shape && shape.arrowStart) arrowParts.push('marker-start="url(#arrow-start)"')
    if ('arrowEnd' in shape && shape.arrowEnd) arrowParts.push('marker-end="url(#arrow-end)"')
    const opacityAttribute = shape.opacity === undefined ? '' : ` opacity="${round(shape.opacity)}"`
    const arrowAttribute = (arrowParts.length > 0 ? ' ' + arrowParts.join(' ') : '') + opacityAttribute

    if (isNativeCurve(shape)) return `<path d="${nativeCurvePath(shape)}" stroke="${stroke}" stroke-width="${strokeWidth}" fill="none"${dashAttribute}${arrowAttribute} />`
    if (shape.type === 'line') {
      return `<line x1="${round(shape.start.x)}" y1="${round(shape.start.y)}" x2="${round(shape.end.x)}" y2="${round(shape.end.y)}" stroke="${stroke}" stroke-width="${strokeWidth}" fill="none"${dashAttribute}${arrowAttribute} />`
    }

    if (shape.type === 'arc') {
      return `<path d="${arcPath(shape.start, shape.mid, shape.end)}" stroke="${stroke}" stroke-width="${strokeWidth}" fill="none"${dashAttribute}${arrowAttribute} />`
    }

    if (shape.type === 'bezier') {
      return `<path d="M ${round(shape.start.x)} ${round(shape.start.y)} Q ${round(shape.control.x)} ${round(shape.control.y)} ${round(shape.end.x)} ${round(shape.end.y)}" stroke="${stroke}" stroke-width="${strokeWidth}" fill="none"${dashAttribute}${arrowAttribute} />`
    }

    const textShape = normalizeTextShape(shape)
    const fontFamily = textShape.fontFamily.replace(/"/g, '&quot;')
    const content = textShape.text.replace(/[<>&]/g, (char) => (char === '<' ? '&lt;' : char === '>' ? '&gt;' : '&amp;'))
    const fontSize = round(textShape.fontSizeMm)

    if (textShape.transform === 'none') {
      const angle = round(textBaselineAngleDeg(textShape))
      return `<text x="${round(textShape.start.x)}" y="${round(textShape.start.y)}" fill="${stroke}" font-size="${fontSize}" font-family="${fontFamily}"${opacityAttribute} transform="rotate(${angle} ${round(textShape.start.x)} ${round(textShape.start.y)})">${content}</text>`
    }

    const glyphs = buildTextGlyphPlacements(textShape)
    return glyphs
      .map(
        (glyph) =>
          `<text x="${round(glyph.x)}" y="${round(glyph.y)}" text-anchor="middle" dominant-baseline="middle" fill="${stroke}" font-size="${fontSize}" font-family="${fontFamily}"${opacityAttribute} transform="rotate(${round(glyph.rotationDeg)} ${round(glyph.x)} ${round(glyph.y)})">${glyph.char.replace(/[<>&]/g, (char) => (char === '<' ? '&lt;' : char === '>' ? '&gt;' : '&amp;'))}</text>`,
      )
      .join('')
  }

  const stitchHoleToExportSvg = (stitchHole: StitchHole) => {
    const parentShape = shapesById[stitchHole.shapeId]
    const lineType = parentShape ? lineTypesById[parentShape.lineTypeId] : undefined
    const stroke = lineType?.color ?? '#0f172a'
    const primitive = createStitchHolePrimitive(stitchHole, {
      mode: exportStitchHoleRenderMode,
      dotRadiusMm: exportStitchDotRadiusMm,
    })

    if (primitive.kind === 'circle') {
      return `<circle cx="${round(primitive.center.x)}" cy="${round(primitive.center.y)}" r="${round(primitive.radiusMm)}" fill="${stroke}" data-type="stitch-hole" />`
    }

    if (primitive.kind === 'segment') {
      return `<line x1="${round(primitive.start.x)}" y1="${round(primitive.start.y)}" x2="${round(primitive.end.x)}" y2="${round(primitive.end.y)}" stroke="${stroke}" stroke-width="${round(Math.max(0.2, primitive.strokeWidthMm))}" fill="none" stroke-linecap="round" data-type="stitch-hole" />`
    }

    return `<polygon points="${primitive.points.map((point) => `${round(point.x)},${round(point.y)}`).join(' ')}" stroke="${stroke}" stroke-width="${round(Math.max(0.2, stitchHole.widthMm ?? 0.9))}" fill="none" stroke-linejoin="round" data-type="stitch-hole" />`
  }

  // Outlines only: a filled hole would be engraved instead of cut.
  const stitchHoleToLaserSvg = (stitchHole: StitchHole) => {
    const primitive = createStitchHolePrimitive(stitchHole, {
      mode: exportStitchHoleRenderMode,
      dotRadiusMm: exportStitchDotRadiusMm,
    })
    const attributes = 'stroke="#000000" stroke-width="0.1" fill="none" data-type="stitch-hole"'

    if (primitive.kind === 'circle') {
      return `<circle cx="${round(primitive.center.x)}" cy="${round(primitive.center.y)}" r="${round(primitive.radiusMm)}" ${attributes} />`
    }
    if (primitive.kind === 'segment') {
      return `<line x1="${round(primitive.start.x)}" y1="${round(primitive.start.y)}" x2="${round(primitive.end.x)}" y2="${round(primitive.end.y)}" ${attributes} />`
    }
    return `<polygon points="${primitive.points.map((point) => `${round(point.x)},${round(point.y)}`).join(' ')}" ${attributes} />`
  }

  const handleExportSvg = () => {
    const exportShapes = [...getExportableShapes(), ...getExportableAnnotationShapes()]
    const exportStitchHoles = getExportableStitchHoles()
    if (exportShapes.length === 0 && exportStitchHoles.length === 0) {
      setStatus('No shapes matched the current export filters')
      return
    }

    const includeFoldLines = exportRoleFilters.fold
    const bounds = buildExportBounds(exportShapes, exportStitchHoles, includeFoldLines)
    if (!bounds) {
      setStatus('No shapes matched the current export filters')
      return
    }
    const exportWidth = exportUnit === 'in' ? bounds.width / MM_PER_INCH : bounds.width
    const exportHeight = exportUnit === 'in' ? bounds.height / MM_PER_INCH : bounds.height
    const objectMarkup = exportShapes.map(shapeToExportSvg).join('\n  ')
    const stitchHoleMarkup = exportStitchHoles.map(stitchHoleToExportSvg).join('\n  ')
    const foldMarkup = includeFoldLines
      ? foldLines
          .map(
            (foldLine) =>
              `<line x1="${round(foldLine.start.x)}" y1="${round(foldLine.start.y)}" x2="${round(foldLine.end.x)}" y2="${round(foldLine.end.y)}" stroke="#dc2626" stroke-width="1.5" stroke-dasharray="6 4" fill="none" data-type="fold-line"/>`,
          )
          .join('\n  ')
      : ''

    const templateMetadata = exportIncludeTemplateMetadata
      ? `<!-- leathercad:template shapes=${exportShapes.length} stitchHoles=${exportStitchHoles.length} folds=${includeFoldLines ? foldLines.length : 0} unit=${exportUnit} -->\n  `
      : ''
    const svg = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="${round(bounds.minX)} ${round(bounds.minY)} ${round(bounds.width)} ${round(bounds.height)}" width="${round(exportWidth)}${exportUnit}" height="${round(exportHeight)}${exportUnit}">\n  ${templateMetadata}<rect x="${round(bounds.minX)}" y="${round(bounds.minY)}" width="${round(bounds.width)}" height="${round(bounds.height)}" fill="white"/>\n  ${objectMarkup}\n  ${stitchHoleMarkup}\n  ${foldMarkup}\n</svg>`

    downloadFile('leathercraft-export.svg', svg, 'image/svg+xml;charset=utf-8')
    setStatus(
      `Exported SVG (${exportShapes.length} shapes, ${exportStitchHoles.length} stitch holes, ${includeFoldLines ? foldLines.length : 0} folds)`,
    )
  }

  const handleExportDxf = () => {
    const startedSession = documentSession.current
    const exportShapes = [...getExportableShapes(), ...getExportableFoldShapes(), ...getExportableAnnotationShapes()]
    const exportStitchHoles = getExportableStitchHoles()
    if (exportShapes.length === 0 && exportStitchHoles.length === 0) {
      setStatus('No shapes matched the current export filters')
      return
    }
    void import('../io/io-dxf')
      .then(({ buildDxfFromShapes }) => {
        if (documentSession.current !== startedSession) return
        const { content, segmentCount, warnings } = buildDxfFromShapes(exportShapes, {
          stitchHoles: exportStitchHoles,
          stitchHoleRenderMode: exportStitchHoleRenderMode,
          stitchDotRadiusMm: exportStitchDotRadiusMm,
          flipY: dxfFlipY,
          version: dxfVersion,
          unit: exportUnit,
          forceSolidLineStyle: exportForceSolidStrokes,
          lineTypeStyles: { ...lineTypeStylesById, [FOLD_EXPORT_TYPE.id]: FOLD_EXPORT_TYPE.style },
          layers: params.layers, lineTypes: [...lineTypes, FOLD_EXPORT_TYPE], curveToleranceMm: 0.02,
        })
        const download = () => {
          if (documentSession.current !== startedSession) return
          downloadFile('leathercraft-export.dxf', content, 'application/dxf')
          setStatus(`Exported DXF ${dxfVersion.toUpperCase()} (${segmentCount} segments, ${exportStitchHoles.length} stitch holes, flipY ${dxfFlipY ? 'on' : 'off'})${warnings.length ? ` — ${warnings.join('; ')}` : ''}`)
        }
        if (warnings.length && params.onReviewExport) params.onReviewExport({
          fileName: 'leathercraft-export.dxf', title: 'Review DXF export', actionLabel: 'Download DXF',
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
    const exportShapes = [...getExportableShapes(), ...getExportableFoldShapes(), ...getExportableAnnotationShapes()]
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
          lineTypeStyles: { ...lineTypeStylesById, [FOLD_EXPORT_TYPE.id]: FOLD_EXPORT_TYPE.style },
          lineTypeStrokeWidthsMm: Object.fromEntries(
            lineTypes.map((lineType) => [lineType.id, resolveLineTypeStrokeWidthMm(lineType)]),
          ),
          lineTypeColors: Object.fromEntries([...lineTypes, FOLD_EXPORT_TYPE].map((lineType) => [lineType.id, lineType.color])),
        })

        downloadFile('leathercraft-export.pdf', pdf, 'application/pdf')
        setStatus(`Exported PDF (${exportShapes.length} shapes, ${exportStitchHoles.length} stitch holes)`)
      })
      .catch(() => {
        setStatus('PDF export tools failed to load')
      })
  }

  const handleExportLaserSvg = () => {
    const laserRoleSet = new Set(['cut', 'stitch', 'mark'])
    const exportShapes = shapes.filter((shape) => {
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
      const role = lineType?.role ?? 'cut'
      return laserRoleSet.has(role)
    })

    if (exportShapes.length === 0) {
      setStatus('No cut/stitch/mark shapes available for laser export')
      return
    }

    const exportShapeIds = new Set(exportShapes.map((shape) => shape.id))
    const exportStitchHoles = stitchHoles.filter((stitchHole) => {
      const shape = shapesById[stitchHole.shapeId]
      return shape && exportShapeIds.has(shape.id)
    })
    const bounds = buildExportBounds(exportShapes, exportStitchHoles, false) ?? getBounds(exportShapes)
    const shapeMarkup = exportShapes
      .map((shape) => {
        if (isNativeCurve(shape)) return `<path d="${nativeCurvePath(shape)}" stroke="#000000" stroke-width="0.1" fill="none" />`
        if (shape.type === 'line') {
          return `<line x1="${round(shape.start.x)}" y1="${round(shape.start.y)}" x2="${round(shape.end.x)}" y2="${round(shape.end.y)}" stroke="#000000" stroke-width="0.1" fill="none" />`
        }
        if (shape.type === 'arc') {
          return `<path d="${arcPath(shape.start, shape.mid, shape.end)}" stroke="#000000" stroke-width="0.1" fill="none" />`
        }
        if (shape.type === 'bezier') {
          return `<path d="M ${round(shape.start.x)} ${round(shape.start.y)} Q ${round(shape.control.x)} ${round(shape.control.y)} ${round(shape.end.x)} ${round(shape.end.y)}" stroke="#000000" stroke-width="0.1" fill="none" />`
        }
        const textShape = normalizeTextShape(shape)
        const fontSize = Math.max(4, round(textShape.fontSizeMm))
        const fontFamily = escapeXml(textShape.fontFamily)
        if (textShape.transform === 'none') {
          const angle = round(textBaselineAngleDeg(textShape))
          return `<text x="${round(textShape.start.x)}" y="${round(textShape.start.y)}" font-size="${fontSize}" fill="none" stroke="#000000" stroke-width="0.1" font-family="${fontFamily}" transform="rotate(${angle} ${round(textShape.start.x)} ${round(textShape.start.y)})">${escapeXml(textShape.text)}</text>`
        }

        return buildTextGlyphPlacements(textShape)
          .map(
            (glyph) =>
              `<text x="${round(glyph.x)}" y="${round(glyph.y)}" text-anchor="middle" dominant-baseline="middle" font-size="${fontSize}" fill="none" stroke="#000000" stroke-width="0.1" font-family="${fontFamily}" transform="rotate(${round(glyph.rotationDeg)} ${round(glyph.x)} ${round(glyph.y)})">${escapeXml(glyph.char)}</text>`,
          )
          .join('')
      })
      .join('\n  ')

    const svg = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="${round(bounds.minX)} ${round(bounds.minY)} ${round(bounds.width)} ${round(bounds.height)}" width="${round(bounds.width)}mm" height="${round(bounds.height)}mm">\n  ${[shapeMarkup, ...exportStitchHoles.map(stitchHoleToLaserSvg)].join('\n  ')}\n</svg>`
    downloadFile('leathercraft-laser-export.svg', svg, 'image/svg+xml;charset=utf-8')
    setStatus(`Exported laser SVG (${exportShapes.length} shapes, ${exportStitchHoles.length} stitch holes)`)
  }

  return {
    handleExportSvg,
    handleExportDxf,
    handleExportPdf,
    handleExportLaserSvg,
  }
}
