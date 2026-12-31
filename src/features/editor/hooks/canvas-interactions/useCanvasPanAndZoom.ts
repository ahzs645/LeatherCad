import { useEffect, useRef } from 'react'
import type { Dispatch, RefObject, SetStateAction } from 'react'
import type { Viewport } from '../../cad/cad-types'
import { useInterfacePreferences } from '../../ops/interface-preferences'
import { navigateWithWheel } from '../../ops/wheel-navigation'
import type { PanState } from './canvas-interaction-types'

type UseCanvasPanAndZoomParams = {
  svgRef: RefObject<SVGSVGElement | null>
  panRef: RefObject<PanState | null>
  viewport: Viewport
  setViewport: Dispatch<SetStateAction<Viewport>>
  reverseZoomDirection?: boolean
  onWheelRotateSelection?: (deltaDeg: number) => void
  onWheelScaleSelection?: (factor: number) => void
  onWheelAdjustThickness?: (deltaSteps: number) => void
}

export function useCanvasPanAndZoom({
  svgRef,
  panRef,
  viewport,
  setViewport,
  reverseZoomDirection = false,
  onWheelRotateSelection,
  onWheelScaleSelection,
  onWheelAdjustThickness,
}: UseCanvasPanAndZoomParams) {
  const { wheelMode, trackpadSensitivity } = useInterfacePreferences()
  useEffect(() => {
    const svg = svgRef.current
    if (!svg) {
      return
    }

    const preventGestureDefault = (event: Event) => {
      event.preventDefault()
    }
    const preventMultiTouchDefault = (event: TouchEvent) => {
      if (event.touches.length > 1) {
        event.preventDefault()
      }
    }

    svg.addEventListener('gesturestart', preventGestureDefault, { passive: false })
    svg.addEventListener('gesturechange', preventGestureDefault, { passive: false })
    svg.addEventListener('gestureend', preventGestureDefault, { passive: false })
    svg.addEventListener('touchstart', preventMultiTouchDefault, { passive: false })
    svg.addEventListener('touchmove', preventMultiTouchDefault, { passive: false })

    return () => {
      svg.removeEventListener('gesturestart', preventGestureDefault)
      svg.removeEventListener('gesturechange', preventGestureDefault)
      svg.removeEventListener('gestureend', preventGestureDefault)
      svg.removeEventListener('touchstart', preventMultiTouchDefault)
      svg.removeEventListener('touchmove', preventMultiTouchDefault)
    }
  }, [svgRef])

  useEffect(() => {
    const svg = svgRef.current
    if (!svg) {
      return
    }

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault()
      if (event.deltaX === 0 && event.deltaY === 0) return

      // Mouse-wheel modifiers (mirror source-app):
      // - Alt+Shift wheel  → scale selection (1% per tick)
      // - Alt wheel        → adjust line thickness on selection
      // - Shift wheel      → rotate selection (1° per tick)
      // Pinch/Ctrl/Command always navigates, including in Pan mode.
      if (!event.ctrlKey && !event.metaKey && event.altKey && event.shiftKey && onWheelScaleSelection) {
        const factor = event.deltaY < 0 ? 1.01 : 0.99
        onWheelScaleSelection(factor)
        return
      }
      if (!event.ctrlKey && !event.metaKey && event.altKey && onWheelAdjustThickness) {
        const deltaSteps = event.deltaY < 0 ? 1 : -1
        onWheelAdjustThickness(deltaSteps)
        return
      }
      if (event.shiftKey && !event.ctrlKey && !event.metaKey && onWheelRotateSelection) {
        const deltaDeg = event.deltaY < 0 ? 1 : -1
        onWheelRotateSelection(deltaDeg)
        return
      }

      const rect = svg.getBoundingClientRect()
      const screenX = event.clientX - rect.left
      const screenY = event.clientY - rect.top
      setViewport(previous => navigateWithWheel(previous, event, { wheelMode, trackpadSensitivity }, { x: screenX, y: screenY, height: rect.height }, reverseZoomDirection))
    }

    svg.addEventListener('wheel', handleWheel, { passive: false })

    return () => {
      svg.removeEventListener('wheel', handleWheel)
    }
  }, [
    setViewport,
    svgRef,
    reverseZoomDirection,
    wheelMode,
    trackpadSensitivity,
    onWheelRotateSelection,
    onWheelScaleSelection,
    onWheelAdjustThickness,
  ])

  // Coalesce camera input only. Drawing tools still receive every sample.
  const frame = useRef<number | null>(null)
  const pending = useRef<{ pan: PanState; x: number; y: number } | null>(null)
  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
  }, [])

  const flushPan = () => {
    frame.current = null
    const next = pending.current
    pending.current = null
    if (!next || panRef.current !== next.pan) return
    const { x, y } = next
    setViewport(previous => previous.x === x && previous.y === y ? previous : { ...previous, x, y })
  }

  const beginPan = (clientX: number, clientY: number, pointerId: number) => {
    panRef.current = { startX: clientX, startY: clientY, originX: viewport.x, originY: viewport.y, pointerId }
  }

  const handlePanPointerMove = (clientX: number, clientY: number, pointerId: number) => {
    const pan = panRef.current
    if (!pan) return false
    if (pointerId !== pan.pointerId) return true
    pan.didMove = true
    pending.current = { pan, x: pan.originX + (clientX - pan.startX), y: pan.originY + (clientY - pan.startY) }
    frame.current ??= requestAnimationFrame(flushPan)
    return true
  }

  const handlePanPointerUp = (pointerId: number, point?: { x: number; y: number }) => {
    const pan = panRef.current
    if (!pan || pointerId !== pan.pointerId) return
    if (point) {
      pending.current = { pan, x: pan.originX + (point.x - pan.startX), y: pan.originY + (point.y - pan.startY) }
    }
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    flushPan()
    panRef.current = null
  }

  return {
    beginPan,
    handlePanPointerMove,
    handlePanPointerUp,
  }
}
