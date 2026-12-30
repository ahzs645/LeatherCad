import { useSyncExternalStore } from 'react'
import type { DrawingFault } from './drawing-check'

/** Shared by the canvas, which runs the check, and the status bar, which counts. */
type DrawingCheckState = {
  open: boolean
  faults: DrawingFault[]
  activeId: string | null
}

let state: DrawingCheckState = { open: false, faults: [], activeId: null }
const listeners = new Set<() => void>()

export function updateDrawingCheck(patch: Partial<DrawingCheckState>) {
  state = { ...state, ...patch }
  if (state.activeId && !state.faults.some((fault) => fault.id === state.activeId)) state.activeId = null
  for (const listener of listeners) listener()
}

export function useDrawingCheck() {
  return useSyncExternalStore((listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }, () => state)
}
