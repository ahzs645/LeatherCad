import { useSyncExternalStore } from 'react'
import type { WalletDesign } from './spec'

/** Small enough to keep in the main bundle. The studio itself loads only on request. */
let active: WalletDesign | null = null
const listeners = new Set<() => void>()

export function showWalletStudio(design: WalletDesign | null = 'trifold') {
  active = design
  for (const listener of listeners) listener()
}

export function useWalletStudio() {
  return useSyncExternalStore((listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }, () => active, () => null)
}
