import { useLayoutEffect, useRef, type RefObject } from 'react'
import { watchSurface, type SurfaceFrame } from '@atelier/core'

type CanvasRef = RefObject<HTMLCanvasElement | null>

/** Observe stable elements once. A pending frame always reads the last committed draw. */
export function useCanvasFrame(draw: (resized: boolean) => void, primary: CanvasRef, secondary?: CanvasRef) {
  const latest = useRef(draw)
  const frame = useRef<SurfaceFrame | null>(null)
  useLayoutEffect(() => {
    latest.current = draw
    frame.current?.invalidate()
  }, [draw])
  useLayoutEffect(() => {
    const targets = [primary.current, secondary?.current].filter((canvas): canvas is HTMLCanvasElement => Boolean(canvas))
    if (!targets.length) return
    const surface = watchSurface(targets, (_, resized) => latest.current(resized))
    frame.current = surface
    return () => {
      frame.current = null
      surface.dispose()
    }
  }, [primary, secondary])
}
