import { useMemo, useRef, type PointerEvent } from 'react'
import type { LineType } from '../../cad/cad-types'
import { setLeatherDrag, useLeatherDrag } from '../../ops/leather-drag'
import { toggleLeatherArea } from '../../ops/leather-image-fill-ops'
import { detectOutlines, type OutlineChain } from '../../ops/outline-detection'
import type { CanvasRenderShapeEntity } from '../../render/canvas-render-model'
import { useOptionalEditorDocumentApi } from '../../state/providers/EditorDocumentStateProvider'
import { useOptionalEditorUIApi } from '../../state/providers/EditorUIStateProvider'

const DRAG_START_PX = 4

function boxOf(outline: OutlineChain) {
  const xs = outline.polygon.map((point) => point.x)
  const ys = outline.polygon.map((point) => point.y)
  const minX = Math.min(...xs)
  const minY = Math.min(...ys)
  return { minX, minY, width: Math.max(...xs) - minX, height: Math.max(...ys) - minY }
}

type LeatherAreasProps = {
  editableShapeEntities: CanvasRenderShapeEntity[]
  lineTypesById: Record<string, LineType | undefined>
  scale: number
}

/** In leather mode, every closed outline can be clicked to cover or bare it, and dragged to move its leather. */
export function LeatherAreas({ editableShapeEntities, lineTypesById, scale }: LeatherAreasProps) {
  const documentApi = useOptionalEditorDocumentApi()
  const uiApi = useOptionalEditorUIApi()
  const drag = useLeatherDrag()
  const pressRef = useRef<{ pointerId: number; x: number; y: number; fillId: string | null } | null>(null)
  // Smaller areas come last, on top, so a pocket can be aimed at inside its panel.
  const areas = useMemo(
    () =>
      detectOutlines(
        editableShapeEntities.map((entity) => entity.shape),
        Object.values(lineTypesById).filter((lineType): lineType is LineType => lineType !== undefined),
      )
        .filter((outline) => outline.isClosed && outline.area > 0)
        .sort((a, b) => b.area - a.area),
    [editableShapeEntities, lineTypesById],
  )
  if (!documentApi || !uiApi) return null
  const { leatherImageFills, activeLeatherImageFillId } = documentApi.state
  const active = leatherImageFills.find((fill) => fill.id === activeLeatherImageFillId) ?? null
  const fillOf = (outline: OutlineChain) => [...leatherImageFills].reverse().find((fill) => fill.visible && fill.assignedShapeIds.some((id) => outline.shapeIds.includes(id)))

  const press = (event: PointerEvent<SVGPolygonElement>, outline: OutlineChain) => {
    if (event.button !== 0) return
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    const fill = fillOf(outline)
    pressRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, fillId: fill && !fill.color ? fill.id : null }
  }
  const move = (event: PointerEvent<SVGPolygonElement>) => {
    const pressed = pressRef.current
    if (!pressed?.fillId || pressed.pointerId !== event.pointerId) return
    const x = event.clientX - pressed.x
    const y = event.clientY - pressed.y
    if (drag || Math.hypot(x, y) > DRAG_START_PX) setLeatherDrag({ fillId: pressed.fillId, dx: x / scale, dy: y / scale })
  }
  const release = (event: PointerEvent<SVGPolygonElement>, outline: OutlineChain) => {
    const pressed = pressRef.current
    if (pressed?.pointerId !== event.pointerId) return
    event.stopPropagation()
    pressRef.current = null
    setLeatherDrag(null)
    if (drag) {
      documentApi.actions.setLeatherImageFills((previous) => previous.map((fill) => (fill.id === drag.fillId ? { ...fill, x: fill.x + drag.dx, y: fill.y + drag.dy } : fill)))
      documentApi.actions.setActiveLeatherImageFillId(drag.fillId)
      uiApi.actions.setStatus('Leather moved')
      return
    }
    if (Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) > DRAG_START_PX) return
    if (!active) {
      uiApi.actions.setStatus('Add a leather image or a colour first')
      return
    }
    const covered = active.assignedShapeIds.some((id) => outline.shapeIds.includes(id))
    documentApi.actions.setLeatherImageFills((previous) => toggleLeatherArea(previous, active.id, outline.shapeIds, boxOf(outline)))
    uiApi.actions.setStatus(covered ? 'Leather taken off' : `Covered with ${active.name}`)
  }
  const cancel = () => {
    pressRef.current = null
    setLeatherDrag(null)
  }

  return (
    <g className="leather-areas">
      {areas.map((outline) => (
        <polygon
          key={outline.id}
          data-testid="leather-area"
          className="leather-area"
          points={outline.polygon.map((point) => `${point.x},${point.y}`).join(' ')}
          onPointerDown={(event) => press(event, outline)}
          onPointerMove={move}
          onPointerUp={(event) => release(event, outline)}
          onPointerCancel={cancel}
        />
      ))}
    </g>
  )
}
