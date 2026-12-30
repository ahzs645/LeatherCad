import { useSyncExternalStore } from 'react'
import type { ClosureFit } from '../assembly/hardware-checks'

/** How much leather each clasp and pair of magnets has between its halves. Derived, so kept beside the document like the assembly's problems. */
let current: readonly ClosureFit[] = []
const listeners = new Set<() => void>()

export function setClosureFits(fits: readonly ClosureFit[]) {
  if (fits.length === 0 && current.length === 0) return
  current = fits
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useClosureFits = () => useSyncExternalStore(subscribe, () => current)
