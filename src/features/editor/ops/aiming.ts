import { useSyncExternalStore } from 'react'
import type { Point, Shape, SnapSettings, Tool } from '../cad/cad-types'
import { crossingsNear, nearestOnShape, shapeBox, boxesNear } from './geometry/shape-intersections'
import { isNativeCurve, nativeCurveEndpoints, nativeCurvePointAt } from '../cad/native-curve-ops'

/**
 * Help with placing a point exactly: dots on the shape nearest the pointer show
 * what it can snap to, and resting the pointer near one opens a magnifier whose
 * finer grid is what the point then snaps to.
 */
export const MAGNIFICATION = 4
export const MAGNIFIER_RADIUS_PX = 120

const REST_MS = 400
const REST_TRAVEL_PX = 3
const OPEN_WITHIN_PX = 50
const CLOSE_SPEED_PX_PER_S = 300
const SPEED_WINDOW_MS = 60
const DOTS_WITHIN_PX = 150
const CROSSINGS_WITHIN_PX = 60
const DOT_SPACING_PX = 8
const LEVEL_WITHIN_DEG = 4
const LEVEL_WITHIN_PX = 8

export type SnapDot = { point: Point; strong: boolean }
type AimState = { dots: SnapDot[]; center: Point | null; magnified: boolean }

const IDLE: AimState = { dots: [], center: null, magnified: false }
let state: AimState = IDLE
let rest: { x: number; y: number; timer: ReturnType<typeof setTimeout> | null } | null = null
let trail: Array<{ x: number; y: number; at: number }> = []
const listeners = new Set<() => void>()

function update(next: AimState) {
  if (next.dots === state.dots && next.magnified === state.magnified && next.center?.x === state.center?.x && next.center?.y === state.center?.y) return
  state = next
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const isMagnified = () => state.magnified
/** Pixels per millimetre where the pointer is: larger inside the magnifier. */
export const aimScale = (scale: number) => (state.magnified ? scale * MAGNIFICATION : scale)
export const useAim = () => useSyncExternalStore(subscribe, () => state)
export const useMagnified = () => useSyncExternalStore(subscribe, isMagnified)

function forgetRest() {
  if (rest?.timer) clearTimeout(rest.timer)
  rest = null
}

export function stopAiming() {
  forgetRest()
  trail = []
  update(IDLE)
}

/** The points of one shape that a pointer can snap to under these settings. */
function shapeSnapDots(shape: Shape, settings: SnapSettings): SnapDot[] {
  if (shape.type === 'text') return []
  const dots: SnapDot[] = []
  const { start, end } = isNativeCurve(shape) ? nativeCurveEndpoints(shape) : shape
  if (settings.endpoints) dots.push({ point: start, strong: true }, { point: end, strong: true })
  if (settings.midpoints) {
    if (shape.type === 'ellipse') dots.push({ point: shape.center, strong: true })
    const middle = isNativeCurve(shape) ? nativeCurvePointAt(shape, 0.5)
      : shape.type === 'arc' ? shape.mid
        : shape.type === 'bezier'
          ? { x: (start.x + 2 * shape.control.x + end.x) / 4, y: (start.y + 2 * shape.control.y + end.y) / 4 }
          : { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 }
    dots.push({ point: middle, strong: false })
  }
  return dots
}

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

export function snapDotsNear(shapes: Shape[], point: Point, scale: number, settings: SnapSettings, spacingScale = scale): SnapDot[] {
  if (!settings.enabled) return []
  const pointer = { minX: point.x, minY: point.y, maxX: point.x, maxY: point.y }
  let nearest: Shape | null = null
  let distance = DOTS_WITHIN_PX / scale
  for (const shape of shapes) {
    if (shape.type === 'text' || !boxesNear(shapeBox(shape), pointer, distance)) continue
    const gap = nearestOnShape(shape, point).distance
    if (gap < distance) {
      nearest = shape
      distance = gap
    }
  }
  const dots = nearest ? shapeSnapDots(nearest, settings) : []
  if (settings.endpoints) {
    for (const crossing of crossingsNear(shapes, point, CROSSINGS_WITHIN_PX / scale)) dots.push({ point: crossing, strong: true })
  }
  // A curve drawn as many short lines has more ends than fit on screen: keep the
  // ones closest to the pointer that do not cover each other.
  const kept: SnapDot[] = []
  for (const dot of dots.sort((a, b) => Number(b.strong) - Number(a.strong) || apart(a.point, point) - apart(b.point, point))) {
    if (!kept.some((other) => apart(other.point, dot.point) * spacingScale < DOT_SPACING_PX)) kept.push(dot)
  }
  return kept
}

const sameDots = (a: SnapDot[], b: SnapDot[]) =>
  a.length === b.length && a.every((dot, index) => dot.strong === b[index].strong && apart(dot.point, b[index].point) < 1e-6)

export type AimAt = {
  /** Pointer on screen, in pixels. */
  screen: Point
  world: Point
  scale: number
  shapes: Shape[]
  settings: SnapSettings
  /** Only while a point is being placed relative to something already there. */
  mayMagnify: boolean
  now?: number
}

export function aimAt({ screen, world, scale, shapes, settings, mayMagnify, now = performance.now() }: AimAt) {
  const found = snapDotsNear(shapes, world, scale, settings, aimScale(scale))
  const dots = sameDots(found, state.dots) ? state.dots : found
  trail = [...trail.filter((entry) => now - entry.at <= SPEED_WINDOW_MS), { ...screen, at: now }]
  const elapsed = now - trail[0].at
  const speed = elapsed >= 16 ? (apart(screen, trail[0]) / elapsed) * 1000 : 0
  const near = mayMagnify && dots.some((dot) => apart(dot.point, world) * scale <= OPEN_WITHIN_PX)

  if (!near || (state.magnified && speed > CLOSE_SPEED_PX_PER_S)) {
    forgetRest()
    update({ dots, center: screen, magnified: false })
    return
  }
  update({ dots, center: screen, magnified: state.magnified })
  if (state.magnified || (rest && apart(rest, screen) <= REST_TRAVEL_PX)) return
  forgetRest()
  rest = {
    ...screen,
    timer: setTimeout(() => {
      rest = null
      update({ ...state, magnified: true })
    }, REST_MS),
  }
}

const STRAIGHT_TOOLS: ReadonlySet<Tool> = new Set<Tool>(['line', 'polyline', 'fold', 'cut-line', 'dimension'])

/**
 * A line drawn almost level or upright becomes exactly so. The grid alone cannot
 * do this for a line that starts between grid lines.
 */
export function keepLevel(tool: Tool, start: Point | undefined, pointer: Point, snapped: Point, scale: number): Point {
  if (!start || !STRAIGHT_TOOLS.has(tool)) return snapped
  const dx = Math.abs(pointer.x - start.x)
  const dy = Math.abs(pointer.y - start.y)
  const slope = Math.tan((LEVEL_WITHIN_DEG * Math.PI) / 180)
  const reach = LEVEL_WITHIN_PX / scale
  if (dy <= dx * slope && dy <= reach) return { x: snapped.x, y: start.y }
  if (dx <= dy * slope && dx <= reach) return { x: start.x, y: snapped.y }
  return snapped
}
