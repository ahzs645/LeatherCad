import { useSyncExternalStore } from 'react'

/** Shared by everything that opens the cutting list, and its window. */
let isOpen = false
const listeners = new Set<() => void>()

export function showCuttingList(open: boolean) {
  isOpen = open
  for (const listener of listeners) listener()
}

export function useCuttingListOpen() {
  return useSyncExternalStore((listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }, () => isOpen)
}
