import { useSyncExternalStore } from 'react'

/** How far a leather is being dragged; it moves in the document when let go. */
export type LeatherDrag = { fillId: string; dx: number; dy: number }

let current: LeatherDrag | null = null
const listeners = new Set<() => void>()

export function setLeatherDrag(next: LeatherDrag | null) {
  if (current === next) return
  current = next
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useLeatherDrag = () => useSyncExternalStore(subscribe, () => current, () => current)
