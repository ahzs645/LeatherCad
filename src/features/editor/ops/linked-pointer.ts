import { useSyncExternalStore } from 'react'
import type { Point } from '../cad/cad-types'

/**
 * Where the pointer is on the leather, shared by the flat canvas and the 3D model
 * so that pointing at one marks the same place on the other.
 *
 * It lives outside editor state: it changes on every pointer move, belongs to no
 * document, and only the two markers need to hear about it.
 */
export type LinkedPointer = { view: '2d' | '3d'; point: Point }

export const LINKED_POINT_COLOR = '#f97316'

let current: LinkedPointer | null = null
const listeners = new Set<() => void>()

export function getLinkedPointer() {
  return current
}

/** Report the pointer over one view. Null clears it, but only for the view that set it. */
export function setLinkedPointer(view: LinkedPointer['view'], point: Point | null) {
  if (point ? current?.view === view && current.point.x === point.x && current.point.y === point.y : current?.view !== view) {
    return
  }
  current = point ? { view, point } : null
  for (const listener of listeners) listener()
}

export function subscribeLinkedPointer(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** The point to mark in this view: one being pointed at in the other. */
export function useLinkedPointFrom(view: LinkedPointer['view']): Point | null {
  return useSyncExternalStore(subscribeLinkedPointer, () => (current?.view === view ? current.point : null))
}
