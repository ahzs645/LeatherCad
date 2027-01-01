import { useSyncExternalStore } from 'react'
import type { WalletDesign } from './spec'

/** Small enough to keep in the main bundle. The studio itself loads only on request. */
type StudioTarget = WalletDesign | 'resume' | null
let active: StudioTarget = null
const listeners = new Set<() => void>()

export function showWalletStudio(design: StudioTarget = 'resume') {
  active = design
  for (const listener of listeners) listener()
}

export function useWalletStudio() {
  return useSyncExternalStore((listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }, () => active, () => null)
}
