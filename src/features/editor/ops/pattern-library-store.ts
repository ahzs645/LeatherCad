import { useSyncExternalStore } from 'react'

/** Shared by everything that opens the pattern library, and its window. */
let isOpen = false
const listeners = new Set<() => void>()

export function showPatternLibrary(open: boolean) {
  isOpen = open
  for (const listener of listeners) listener()
}

export const usePatternLibraryOpen = () => useSyncExternalStore((listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}, () => isOpen)
