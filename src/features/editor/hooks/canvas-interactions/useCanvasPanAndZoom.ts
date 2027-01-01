import { useCallback, useLayoutEffect, useRef } from 'react'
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
  const releaseFrame = useRef<number | null>(null)
  const cancelPan = useCallback(() => {
    panRef.current = null
    if (releaseFrame.current !== null) cancelAnimationFrame(releaseFrame.current)
    releaseFrame.current = null
    svgRef.current?.removeAttribute('data-panning')
  }, [panRef, svgRef])

  const wheelAction = useRef<((event: WheelEvent, svg: SVGSVGElement) => void) | null>(null)

  // Shell changes and the 3D loading boundary replace the SVG independently
  // of the editor controller. Keep native events on the mounted canvas.
  const attachCanvas = useCallback((svg: SVGSVGElement | null) => {
    if (!svg) return
    svgRef.current = svg
    const handleWheel = (event: WheelEvent) => wheelAction.current?.(event, svg)
    const handleVisibility = () => {
      if (document.hidden) cancelPan()
    }
    const lostCapture = (event: PointerEvent) => {
      if (event.pointerId === panRef.current?.pointerId) cancelPan()
    }
    const preventGestureDefault = (event: Event) => {
      event.preventDefault()
    }
    const preventMultiTouchDefault = (event: TouchEvent) => {
      if (event.touches.length > 1) {
        event.preventDefault()
      }
    }

    document.addEventListener('visibilitychange', handleVisibility)
    window.addEventListener('pagehide', cancelPan)
    window.addEventListener('blur', cancelPan)
    svg.addEventListener('wheel', handleWheel, { passive: false })
    svg.addEventListener('lostpointercapture', lostCapture)
    svg.addEventListener('gesturestart', preventGestureDefault, { passive: false })
    svg.addEventListener('gesturechange', preventGestureDefault, { passive: false })
    svg.addEventListener('gestureend', preventGestureDefault, { passive: false })
    svg.addEventListener('touchstart', preventMultiTouchDefault, { passive: false })
    svg.addEventListener('touchmove', preventMultiTouchDefault, { passive: false })

    return () => {
      if (svgRef.current === svg) {
        cancelPan()
        svgRef.current = null
      }
      document.removeEventListener('visibilitychange', handleVisibility)
      window.removeEventListener('pagehide', cancelPan)
      window.removeEventListener('blur', cancelPan)
      svg.removeEventListener('wheel', handleWheel)
      svg.removeEventListener('lostpointercapture', lostCapture)
      svg.removeEventListener('gesturestart', preventGestureDefault)
      svg.removeEventListener('gesturechange', preventGestureDefault)
      svg.removeEventListener('gestureend', preventGestureDefault)
      svg.removeEventListener('touchstart', preventMultiTouchDefault)
      svg.removeEventListener('touchmove', preventMultiTouchDefault)
    }
  }, [cancelPan, panRef, svgRef])

  // Selection handlers can change on every render. Refresh the action
  // without removing the wheel listener or interrupting the current drag.
  useLayoutEffect(() => {
    wheelAction.current = (event, svg) => {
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
      const navigate = (previous: Viewport) =>
        navigateWithWheel(previous, event, { wheelMode, trackpadSensitivity }, { x: screenX, y: screenY, height: rect.height }, reverseZoomDirection)
      const pan = panRef.current
      if (!pan) {
        setViewport(navigate)
        return
      }

      // A move, multiple wheel ticks and pointerup can share a render. Apply
      // each tick to the last sample and keep the original press for hit tests.
      const dx = pan.dx ?? 0, dy = pan.dy ?? 0
      const next = navigate({ x: pan.originX + dx, y: pan.originY + dy, scale: pan.wheelScale ?? viewport.scale })
      pan.originX = next.x - dx
      pan.originY = next.y - dy
      pan.wheelScale = next.scale
      setViewport(next)
    }
  })

  // React batches pointer samples. Scheduling another frame here would
  // leave the camera one frame behind input and add work on release.
  const movePan = (pan: PanState, clientX: number, clientY: number) => {
    pan.dx = clientX - pan.startX
    pan.dy = clientY - pan.startY
    const x = pan.originX + pan.dx
    const y = pan.originY + pan.dy
    setViewport(previous => previous.x === x && previous.y === y ? previous : { ...previous, x, y })
  }

  const beginPan = (clientX: number, clientY: number, pointerId: number) => {
    cancelPan()
    panRef.current = { startX: clientX, startY: clientY, originX: viewport.x, originY: viewport.y, pointerId }
  }

  const handlePanPointerMove = (clientX: number, clientY: number, pointerId: number) => {
    const pan = panRef.current
    if (!pan) return false
    if (pointerId !== pan.pointerId) return true
    if (!pan.didMove && svgRef.current?.hasAttribute('data-dense-stitches')) {
      svgRef.current.setAttribute('data-panning', '')
    }
    pan.didMove = true
    movePan(pan, clientX, clientY)
    return true
  }

  const handlePanPointerUp = (pointerId: number, point?: { x: number; y: number }) => {
    const pan = panRef.current
    if (!pan || pointerId !== pan.pointerId) return
    if (point) movePan(pan, point.x, point.y)
    panRef.current = null
    const svg = svgRef.current
    if (!point || !svg?.hasAttribute('data-panning')) {
      cancelPan()
      return
    }
    // Give the final camera position one paint before rebuilding the sharp
    // drawing. Once a long frame (50 ms) has passed, avoid another wait.
    const deadline = performance.now() + 50
    const release = () => {
      releaseFrame.current = null
      svg.removeAttribute('data-panning')
    }
    releaseFrame.current = requestAnimationFrame(() => {
      if (performance.now() >= deadline) release()
      else releaseFrame.current = requestAnimationFrame(release)
    })
  }

  return {
    attachCanvas,
    beginPan,
    cancelPan,
    handlePanPointerMove,
    handlePanPointerUp,
  }
}
