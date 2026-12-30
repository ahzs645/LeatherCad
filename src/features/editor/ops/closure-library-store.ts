import { useSyncExternalStore } from 'react'

/** Shared by everything that opens the magnet library, and its window. */
let isOpen = false
const listeners = new Set<() => void>()

export function showClosureLibrary(open: boolean) {
  isOpen = open
  for (const listener of listeners) listener()
}

export const useClosureLibraryOpen = () => useSyncExternalStore((listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}, () => isOpen)
