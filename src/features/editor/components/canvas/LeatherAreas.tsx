import { useEffect, useMemo, useRef, type PointerEvent } from 'react'
import type { LineType, Shape } from '../../cad/cad-types'
import { setLeatherDrag, useLeatherDrag } from '../../ops/leather-drag'
import { pointableAreas, type EnclosedArea } from '../../ops/enclosed-areas'
import { useInterfacePreferences } from '../../ops/interface-preferences'
import { leatherCovers, toggleLeather, topCoverAt } from '../../ops/leather-cover'
import { useOptionalEditorDocumentApi } from '../../state/providers/EditorDocumentStateProvider'
import { useOptionalEditorUIApi } from '../../state/providers/EditorUIStateProvider'
import { sayNow } from '../../ops/fill-text'

const DRAG_START_PX = 4

type LeatherAreasProps = {
  /** Every shown shape, also those outside the view. */
  shapes: Shape[]
  lineTypesById: Record<string, LineType | undefined>
  scale: number
}

/** In leather mode, every enclosed area can be clicked to cover or bare it, and dragged to move its leather. */
export function LeatherAreas({ shapes, lineTypesById, scale }: LeatherAreasProps) {
  const documentApi = useOptionalEditorDocumentApi()
  const uiApi = useOptionalEditorUIApi()
  const drag = useLeatherDrag()
  const pressRef = useRef<{ pointerId: number; x: number; y: number; fillId: string | null } | null>(null)
  const { areaMode } = useInterfacePreferences()
  const lineTypes = useMemo(() => Object.values(lineTypesById).filter((lineType): lineType is LineType => lineType !== undefined), [lineTypesById])
  // Smaller areas come last, on top, so a pocket can be aimed at inside its panel.
  const areas = useMemo(() => [...pointableAreas(shapes, lineTypes, areaMode)].sort((a, b) => b.area - a.area), [shapes, lineTypes, areaMode])
  // A second finger means the first was the start of a pinch, not a press.
  useEffect(() => {
    const onTouch = (event: TouchEvent) => {
      if (event.touches.length < 2) return
      pressRef.current = null
      setLeatherDrag(null)
    }
    window.addEventListener('touchstart', onTouch, { capture: true, passive: true })
    return () => window.removeEventListener('touchstart', onTouch, { capture: true })
  }, [])
  if (!documentApi || !uiApi) return null
  const { leatherImageFills, activeLeatherImageFillId } = documentApi.state
  const active = leatherImageFills.find((fill) => fill.id === activeLeatherImageFillId) ?? null
  const fillOf = (area: EnclosedArea) => topCoverAt(leatherCovers(leatherImageFills, shapes, lineTypes), area.at)?.fill

  const press = (event: PointerEvent<SVGPolygonElement>, area: EnclosedArea) => {
    if (event.button !== 0) return
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    const fill = fillOf(area)
    pressRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, fillId: fill && !fill.color ? fill.id : null }
  }
  const move = (event: PointerEvent<SVGPolygonElement>) => {
    const pressed = pressRef.current
    if (!pressed?.fillId || pressed.pointerId !== event.pointerId) return
    const x = event.clientX - pressed.x
    const y = event.clientY - pressed.y
    if (drag || Math.hypot(x, y) > DRAG_START_PX) setLeatherDrag({ fillId: pressed.fillId, dx: x / scale, dy: y / scale })
  }
  const release = (event: PointerEvent<SVGPolygonElement>, area: EnclosedArea) => {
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
    const covered = fillOf(area)?.id === active.id
    documentApi.actions.setLeatherImageFills((previous) => toggleLeather(previous, active.id, area, shapes, lineTypes))
    uiApi.actions.setStatus(covered ? 'Leather taken off' : sayNow('Covered with {leather}', { leather: active.name }))
  }
  const cancel = () => {
    pressRef.current = null
    setLeatherDrag(null)
  }

  return (
    <g className="leather-areas">
      {areas.map((area) => (
        <polygon
          key={area.id}
          data-testid="leather-area"
          className="leather-area"
          points={area.polygon.map((point) => `${point.x},${point.y}`).join(' ')}
          onPointerDown={(event) => press(event, area)}
          onPointerMove={move}
          onPointerUp={(event) => release(event, area)}
          onPointerCancel={cancel}
        />
      ))}
    </g>
  )
}
