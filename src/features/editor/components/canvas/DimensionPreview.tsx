import type { Point } from '../../cad/cad-types'
import { drawDimension } from '../../ops/dimension-drawing'
import { hoveredDimension, pendingDimension, useDimensionTool } from '../../ops/dimension-tool'
import { useEditorPanelSelector } from '../../state/providers/EditorPanelStateProvider'
import { useEditorUISelector } from '../../state/providers/EditorUIStateProvider'
import { DimensionGraphic } from './DimensionGraphic'
import { resolveAdaptiveTextFontSize } from './canvas-geometry'

/** The dimension a click would place, drawn as it will look. */
export function DimensionPreview({ draftPoints, cursorPoint, viewportScale }: { draftPoints: Point[]; cursorPoint: Point | null; viewportScale: number }) {
  const tool = useDimensionTool()
  const defaults = useEditorPanelSelector((state) => state.dimensionDefaults)
  const displayUnit = useEditorUISelector((state) => state.displayUnit)
  if (!cursorPoint) return null

  if (draftPoints.length === 1) {
    return <line x1={draftPoints[0].x} y1={draftPoints[0].y} x2={cursorPoint.x} y2={cursorPoint.y} className="dimension-extension-line" />
  }
  const pending = draftPoints.length === 0 ? null : pendingDimension({ draftPoints, pointer: cursorPoint, tool, targets: [], defaults, layerId: '', lineTypeId: '' })
  const dimension = pending ? (pending.ok ? { id: 'dimension-preview', ...pending.dimension } : null) : hoveredDimension(tool, defaults)
  const drawing = dimension && drawDimension(dimension, displayUnit, (size) => resolveAdaptiveTextFontSize(size, viewportScale))
  return drawing && <DimensionGraphic drawing={drawing} viewportScale={viewportScale} className="dimension-line-group dimension-preview" />
}
