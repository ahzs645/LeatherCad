import { useEffect, type Dispatch, type RefObject, type SetStateAction } from 'react'
import { clamp } from '../../cad/cad-geometry'
import type { Shape, Viewport } from '../../cad/cad-types'
import { MAX_ZOOM, MIN_ZOOM } from '../../editor-constants'
import { CANVAS_POINT_EVENT, type CanvasPointRequest } from '../../ops/editor-events'
import { fitViewportToShapes } from '../../ops/viewport-fit'

type UseCanvasViewportControlsParams = {
  svgRef: RefObject<SVGSVGElement | null>
  displayShapes: Shape[]
  setViewport: Dispatch<SetStateAction<Viewport>>
  setStatus: (status: string) => void
}

export function useCanvasViewportControls({
  svgRef,
  displayShapes,
  setViewport,
  setStatus,
}: UseCanvasViewportControlsParams) {
  const zoomAtScreenPoint = (screenX: number, screenY: number, zoomFactor: number) => {
    setViewport((previous) => {
      const nextScale = clamp(previous.scale * zoomFactor, MIN_ZOOM, MAX_ZOOM)
      const worldX = (screenX - previous.x) / previous.scale
      const worldY = (screenY - previous.y) / previous.scale
      return {
        x: screenX - worldX * nextScale,
        y: screenY - worldY * nextScale,
        scale: nextScale,
      }
    })
  }

  const handleZoomStep = (zoomFactor: number) => {
    const svg = svgRef.current
    if (!svg) {
      return
    }

    const rect = svg.getBoundingClientRect()
    zoomAtScreenPoint(rect.width / 2, rect.height / 2, zoomFactor)
  }

  const handleResetView = () => {
    setViewport({ x: 560, y: 360, scale: 1 })
    setStatus('View reset')
  }

  const handleFitView = () => {
    const svg = svgRef.current
    if (!svg) {
      return
    }

    if (displayShapes.length === 0) {
      handleResetView()
      return
    }

    const rect = svg.getBoundingClientRect()
    // A tool with many settings wraps its bar over the top of the canvas.
    const bar = document.querySelector('.tool-options-bar')?.getBoundingClientRect()
    setViewport(fitViewportToShapes(displayShapes, rect, 40, bar ? Math.max(0, bar.bottom - rect.top) : 0))
    setStatus('View fit to current sketch view')
  }

  useEffect(() => {
    const onPoint = (event: Event) => {
      const rect = svgRef.current?.getBoundingClientRect()
      if (!rect) return
      const { point, spanMm } = (event as CustomEvent<CanvasPointRequest>).detail
      const scale = clamp(Math.min(rect.width, rect.height) / spanMm, MIN_ZOOM, MAX_ZOOM)
      setViewport({ x: rect.width / 2 - point.x * scale, y: rect.height / 2 - point.y * scale, scale })
    }
    window.addEventListener(CANVAS_POINT_EVENT, onPoint)
    return () => window.removeEventListener(CANVAS_POINT_EVENT, onPoint)
  }, [setViewport, svgRef])

  return {
    handleZoomStep,
    handleResetView,
    handleFitView,
    zoomAtScreenPoint,
  }
}
