import { useSyncExternalStore } from 'react'

/** Shared by everything that opens the cutting list or the instructions, and their window. */
let open: PrintedSheet | null = null
const listeners = new Set<() => void>()

export type PrintedSheet = 'list' | 'steps'

/** Which of the two is shown, or none. */
export function showCuttingList(sheet: PrintedSheet | null) {
  open = sheet
  for (const listener of listeners) listener()
}

export function useCuttingListOpen() {
  return useSyncExternalStore((listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }, () => open)
}
