import { useSyncExternalStore } from 'react'

import { distance, sampleShapePoints } from '../cad/cad-geometry'
import type { Point, Shape } from '../cad/cad-types'
import { nearestPointOnShape } from './geometry/line-editing'
import { getInterfacePreferences } from './interface-preferences'

/** How far the pointer may travel before a press counts as a drag. */
export const DRAG_THRESHOLD_PX = 4
const TOUCH_DRAG_THRESHOLD_PX = 10
/** Adding to a selection wants a closer aim than starting one. */
const ADDITIVE_PICK_RATIO = 0.65

export function dragThresholdPx(pointerType: string) {
  return pointerType === 'touch' ? TOUCH_DRAG_THRESHOLD_PX : DRAG_THRESHOLD_PX
}

export function pickRadiusPx(pointerType: string, additive = false) {
  const preferences = getInterfacePreferences()
  const radius = pointerType === 'touch' ? preferences.touchPickRadiusPx : preferences.edgePickRadiusPx
  return additive ? radius * ADDITIVE_PICK_RATIO : radius
}

type Box = { minX: number; minY: number; maxX: number; maxY: number }

function boxOf(points: Point[]): Box {
  const box = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity }
  for (const { x, y } of points) {
    if (x < box.minX) box.minX = x
    if (y < box.minY) box.minY = y
    if (x > box.maxX) box.maxX = x
    if (y > box.maxY) box.maxY = y
  }
  return box
}

function distanceToBox(point: Point, box: Box) {
  return Math.hypot(
    Math.max(box.minX - point.x, 0, point.x - box.maxX),
    Math.max(box.minY - point.y, 0, point.y - box.maxY),
  )
}

/** The shape nearest the pointer within `radiusMm`; the topmost one on a tie. */
export function pickNearestShape(shapes: Shape[], point: Point, radiusMm: number): { shape: Shape; distanceMm: number } | null {
  let best: { shape: Shape; distanceMm: number } | null = null
  for (const shape of shapes) {
    const boxGap = distanceToBox(point, boxOf(sampleShapePoints(shape, 12)))
    // Twelve chords can cut a deep curve short, so leave the cheap test some room.
    const limit = best?.distanceMm ?? radiusMm
    if (shape.type !== 'line' && shape.type !== 'text' ? boxGap > limit * 2 + 5 : boxGap > limit + 1e-9) continue
    const distanceMm = shape.type === 'text' ? boxGap : nearestPointOnShape(shape, point)?.distance ?? Infinity
    if (distanceMm <= radiusMm && (!best || distanceMm <= best.distanceMm + 1e-9)) best = { shape, distanceMm }
  }
  return best
}

/** Does the segment enter the box? Clips the segment against each side in turn. */
function segmentMeetsBox(a: Point, b: Point, box: Box): boolean {
  let from = 0
  let to = 1
  const dx = b.x - a.x
  const dy = b.y - a.y
  for (const [step, gap] of [
    [-dx, a.x - box.minX],
    [dx, box.maxX - a.x],
    [-dy, a.y - box.minY],
    [dy, box.maxY - a.y],
  ]) {
    if (step === 0) {
      if (gap < 0) return false
      continue
    }
    const t = gap / step
    if (step < 0) from = Math.max(from, t)
    else to = Math.min(to, t)
    if (from > to) return false
  }
  return true
}

/** Selection box test: wholly inside, or touched by the box when crossing. */
export function shapeMatchesBox(shape: Shape, box: Box, contained: boolean): boolean {
  const samples = sampleShapePoints(shape, 48)
  if (samples.length === 0) return false
  if (contained) {
    return samples.every((point) => point.x >= box.minX && point.x <= box.maxX && point.y >= box.minY && point.y <= box.maxY)
  }
  if (samples.length === 1) return distanceToBox(samples[0], box) === 0
  return samples.some((point, index) => index > 0 && segmentMeetsBox(samples[index - 1], point, box))
}

/** The point of the dragged shapes nearest the press, which snapping then moves. */
export function dragAnchor(shapes: Iterable<Shape>, point: Point): Point | null {
  let best: Point | null = null
  for (const shape of shapes) {
    const points = sampleShapePoints(shape, 2)
    for (const candidate of [...points, ...(shape.type === 'ellipse' ? [shape.center] : [])]) {
      if (!best || distance(candidate, point) < distance(best, point)) best = candidate
    }
  }
  return best
}

// The hovered shape lives outside editor state: it changes on pointer moves and
// only the one highlight needs to hear about it.
let hoveredShapeId: string | null = null
const listeners = new Set<() => void>()

export function setHoveredShapeId(id: string | null) {
  if (id === hoveredShapeId) return
  hoveredShapeId = id
  for (const listener of listeners) listener()
}

export function useHoveredShapeId() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => hoveredShapeId,
  )
}
