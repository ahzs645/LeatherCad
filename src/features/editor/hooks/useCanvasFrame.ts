import { useLayoutEffect, useRef, type RefObject } from 'react'
import { watchSurface, type SurfaceFrame } from '@atelier/core'

type CanvasRef = RefObject<HTMLCanvasElement | null>

type Extent = { width: number; height: number }
const extents = new WeakMap<HTMLCanvasElement, Extent>()

/** Read CSS pixels on first use and whenever the surface reports a resize.
 * A pan changes the content, not the dimensions of the canvas. */
export function canvasExtent(canvas: HTMLCanvasElement, resized: boolean): Extent {
  const cached = extents.get(canvas)
  if (!resized && cached) return cached
  const { width, height } = canvas.getBoundingClientRect()
  const size = { width, height }
  if (width && height) extents.set(canvas, size)
  else extents.delete(canvas)
  return size
}

/** Draw committed camera changes with their SVG transform. Keep measurement
 * and visibility work on the surface's coalesced frame. */
export function useCanvasFrame(draw: (resized: boolean) => void, primary: CanvasRef, secondary?: CanvasRef, corner?: CanvasRef) {
  const latest = useRef(draw)
  const frame = useRef<SurfaceFrame | null>(null)
  useLayoutEffect(() => {
    latest.current = draw
    if (!frame.current) return
    if (primary.current?.ownerDocument.hidden) frame.current.invalidate()
    else draw(false)
  }, [draw, primary])
  useLayoutEffect(() => {
    const targets = [primary.current, secondary?.current, corner?.current].filter((canvas): canvas is HTMLCanvasElement => Boolean(canvas))
    if (!targets.length) return
    const surface = watchSurface(targets, (_, resized) => latest.current(resized))
    frame.current = surface
    return () => {
      frame.current = null
      surface.dispose()
    }
  }, [primary, secondary, corner])
}
