import { useEffect } from 'react'
import type { Shape } from '../cad/cad-types'
import { checkDrawing } from '../ops/drawing-check'
import { updateDrawingCheck } from '../ops/drawing-check-store'

const RECHECK_MS = 400

/** Checks what is on screen shortly after each edit. */
export function useDrawingCheckRunner(shapes: Shape[]) {
  useEffect(() => {
    const timer = window.setTimeout(() => updateDrawingCheck({ faults: checkDrawing(shapes) }), RECHECK_MS)
    return () => window.clearTimeout(timer)
  }, [shapes])
}
