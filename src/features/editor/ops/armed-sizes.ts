import { useSyncExternalStore } from 'react'
import type { Point, Tool } from '../cad/cad-types'
import type { Armed } from './tool-option-commands'

/**
 * Sizes typed in the option bar, held while drawing. They live outside editor
 * state so the canvas reads the value as it is typed: a click must place the size
 * on screen, not the one from the last committed field.
 */
let armed: Armed = {}

const listeners = new Set<() => void>()

const getArmedSizes = () => armed
export function setArmedSizes(next: Armed) {
  armed = next
  for (const listener of listeners) listener()
}
export function useArmedSizes() {
  return useSyncExternalStore((listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }, getArmedSizes)
}

const set = (value: number | null | undefined): value is number => typeof value === 'number' && value > 0

/** Move the pointer so the shape in progress has the typed size, in the direction pointed. */
export function constrainToArmed(tool: Tool, draftPoints: Point[], point: Point): Point {
  if (draftPoints.length !== 1) return point
  const [start] = draftPoints
  const dx = point.x - start.x
  const dy = point.y - start.y
  if (tool === 'rectangle') {
    return {
      x: set(armed.width) ? start.x + (dx < 0 ? -armed.width : armed.width) : point.x,
      y: set(armed.height) ? start.y + (dy < 0 ? -armed.height : armed.height) : point.y,
    }
  }
  const length = tool === 'line' ? armed.length : tool === 'circle' ? armed.radius : null
  const angleDeg = tool === 'line' ? armed.angle : null
  const reach = Math.hypot(dx, dy)
  if (typeof angleDeg === 'number') {
    // Typed angles count counter-clockwise on screen; the drawing's Y points down.
    const direction = { x: Math.cos((angleDeg * Math.PI) / 180), y: -Math.sin((angleDeg * Math.PI) / 180) }
    const amount = set(length) ? length : dx * direction.x + dy * direction.y
    return { x: start.x + direction.x * amount, y: start.y + direction.y * amount }
  }
  if (!set(length)) return point
  if (reach < 1e-9) return { x: start.x + length, y: start.y }
  return { x: start.x + (dx / reach) * length, y: start.y + (dy / reach) * length }
}
