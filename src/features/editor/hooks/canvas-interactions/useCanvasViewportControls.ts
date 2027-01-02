import { useEffect, useLayoutEffect, useRef, type Dispatch, type RefObject, type SetStateAction } from 'react'
import { clamp, getBounds } from '../../cad/cad-geometry'
import type { Shape, Viewport } from '../../cad/cad-types'
import { MAX_ZOOM, MIN_ZOOM } from '../../editor-constants'
import { CANVAS_POINT_EVENT, type CanvasPointRequest } from '../../ops/editor-events'
import { fitViewportToShapes, isAllInView } from '../../ops/viewport-fit'

type UseCanvasViewportControlsParams = {
  svgRef: RefObject<SVGSVGElement | null>
  displayShapes: Shape[]
  viewport: Viewport
  setViewport: Dispatch<SetStateAction<Viewport>>
  setStatus: (status: string) => void
}

export function useCanvasViewportControls({
  svgRef,
  displayShapes,
  viewport,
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

  // A drawing that was all in view stays so when its pane changes size, as when a
  // panel opens or the 3D view comes beside it. A view someone zoomed into is left alone.
  const latest = useRef({ displayShapes, viewport })
  const sizeBefore = useRef({ width: 0, height: 0 })
  const observer = useRef<ResizeObserver | null>(null)
  const observed = useRef<SVGSVGElement | null>(null)
  useLayoutEffect(() => {
    latest.current = { displayShapes, viewport }
    // The canvas is another element once it moves to another pane.
    const svg = svgRef.current
    if (!svg || svg === observed.current || typeof ResizeObserver === 'undefined') return
    observer.current?.disconnect()
    observed.current = svg
    observer.current = new ResizeObserver(() => {
      const { width, height } = svg.getBoundingClientRect()
      const old = sizeBefore.current
      if (width < 1 || height < 1) return
      const now = { width, height }
      sizeBefore.current = now
      const { displayShapes: shapes, viewport: view } = latest.current
      if (old.width < 1 || shapes.length === 0 || (Math.abs(old.width - width) < 1 && Math.abs(old.height - height) < 1)) return
      const bounds = getBounds(shapes, 0)
      if (isAllInView(bounds, view, old) && !isAllInView(bounds, view, now)) setViewport(fitViewportToShapes(shapes, now))
    })
    observer.current.observe(svg)
  })
  useEffect(() => () => {
    observer.current?.disconnect()
    observed.current = null
  }, [])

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
