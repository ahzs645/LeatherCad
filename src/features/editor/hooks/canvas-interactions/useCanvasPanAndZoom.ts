import { useCallback, useEffect, useRef } from 'react'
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

  useEffect(() => {
    const svg = svgRef.current
    if (!svg) {
      return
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

    window.addEventListener('blur', cancelPan)
    svg.addEventListener('lostpointercapture', lostCapture)
    svg.addEventListener('gesturestart', preventGestureDefault, { passive: false })
    svg.addEventListener('gesturechange', preventGestureDefault, { passive: false })
    svg.addEventListener('gestureend', preventGestureDefault, { passive: false })
    svg.addEventListener('touchstart', preventMultiTouchDefault, { passive: false })
    svg.addEventListener('touchmove', preventMultiTouchDefault, { passive: false })

    return () => {
      cancelPan()
      window.removeEventListener('blur', cancelPan)
      svg.removeEventListener('lostpointercapture', lostCapture)
      svg.removeEventListener('gesturestart', preventGestureDefault)
      svg.removeEventListener('gesturechange', preventGestureDefault)
      svg.removeEventListener('gestureend', preventGestureDefault)
      svg.removeEventListener('touchstart', preventMultiTouchDefault)
      svg.removeEventListener('touchmove', preventMultiTouchDefault)
    }
  }, [cancelPan, panRef, svgRef])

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

  // React batches pointer samples. Scheduling another frame here would
  // leave the camera one frame behind input and add work on release.
  const movePan = (pan: PanState, clientX: number, clientY: number) => {
    const x = pan.originX + (clientX - pan.startX)
    const y = pan.originY + (clientY - pan.startY)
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
    // Show the final camera position before rerasterizing the sharp, static
    // drawing. A new drag or focus loss cancels either pending callback.
    releaseFrame.current = requestAnimationFrame(() => {
      releaseFrame.current = requestAnimationFrame(() => {
        releaseFrame.current = null
        svg.removeAttribute('data-panning')
      })
    })
  }

  return {
    beginPan,
    cancelPan,
    handlePanPointerMove,
    handlePanPointerUp,
  }
}
