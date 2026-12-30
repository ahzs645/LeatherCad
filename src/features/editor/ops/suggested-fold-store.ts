import { useSyncExternalStore } from 'react'
import type { FoldLine } from '../cad/cad-types'

/**
 * Creases the 3D model is folded along that nobody has drawn, for the drawing to
 * show. Whoever builds the assembly reports them, as it does its problems.
 */
const NONE: readonly FoldLine[] = []
let current = NONE
const listeners = new Set<() => void>()

export function setSuggestedFolds(folds: readonly FoldLine[]) {
  const next = folds.length > 0 ? folds : NONE
  if (next === current) {
    return
  }
  current = next
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useSuggestedFolds(): readonly FoldLine[] {
  return useSyncExternalStore(subscribe, () => current)
}
