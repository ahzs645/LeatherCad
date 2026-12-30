import { useSyncExternalStore } from 'react'
import type { DimensionLine, Point, Shape } from '../cad/cad-types'
import type { DimensionDefaults } from '../state/editor-domain-types'
import { DEFAULT_DIMENSION_GAP_MM, measuredMm } from './dimension-drawing'
import { linkEnds, roundOf, isFullCircle, type DimensionTarget } from './dimension-links'
import { nearestOnShape, shapeEnds } from './geometry/shape-intersections'

/**
 * Placing a dimension: two points and a place for the line, or a circle or arc
 * and a place for the number. The preview and the click both read
 * `pendingDimension`, so what is drawn under the pointer is what a click makes.
 */

export type DimensionDirection = 'points' | 'horizontal' | 'vertical'

/** A circle or arc under the pointer, measured as a whole. */
export type RoundPick = { shapeId: string; kind: 'diameter' | 'radius'; center: Point; rim: Point; radius: number; arc: Shape | null }

type DimensionTool = {
  direction: DimensionDirection
  /** Typed distance from what is measured. Null follows the pointer. */
  gapMm: number | null
  /** Shift is down: level or upright, whichever way the pointer is pulled. */
  square: boolean
  /** What a first click here would measure. */
  hover: RoundPick | null
  /** Being placed. Belongs to the draft that starts at its centre. */
  round: RoundPick | null
  /** Opened in the dimension list from the canvas. */
  editing: string | null
}

let state: DimensionTool = { direction: 'points', gapMm: null, square: false, hover: null, round: null, editing: null }
const listeners = new Set<() => void>()
export const getDimensionTool = () => state
export function setDimensionTool(patch: Partial<DimensionTool>) {
  if ((Object.keys(patch) as Array<keyof DimensionTool>).every((key) => Object.is(state[key], patch[key]))) return
  state = { ...state, ...patch }
  for (const listener of listeners) listener()
}
export function useDimensionTool() {
  return useSyncExternalStore((listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }, getDimensionTool)
}

const PICK_PX = 12
/** This close, a point on or beside a circle means the point and not the circle. */
const POINT_PX = 7
const CENTER_PX = 14

const samePoint = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y) < 1e-6

type Snap = { point: Point; reason: string | null }

type AimParams = {
  pointer: Point
  /** What ordinary snapping makes of the pointer. */
  snap: Snap
  draftPoints: Point[]
  shapes: Shape[]
  scale: number
  square: boolean
  /** Ctrl: take the pointer as it is. */
  free: boolean
}

/** Where a click of the dimension tool lands, and what it would measure. */
export function aimDimension({ pointer, snap, draftPoints, shapes, scale, square, free }: AimParams): Snap {
  if (draftPoints.length >= 2) {
    setDimensionTool({ square, hover: null })
    return { point: pointer, reason: null }
  }
  const reach = (px: number) => px / scale
  const away = (point: Point) => Math.hypot(point.x - pointer.x, point.y - pointer.y)
  const near = free ? [] : shapes
    .filter((shape) => shape.type !== 'text')
    .map((shape) => ({ shape, at: nearestOnShape(shape, pointer) }))
    .filter((entry) => entry.at.distance <= reach(PICK_PX))
    .sort((a, b) => a.at.distance - b.at.distance)
  const isPoint = snap.reason !== null && snap.reason !== 'grid'

  let hover: RoundPick | null = null
  if (draftPoints.length === 0 && state.direction === 'points') {
    const entry = near.find(({ shape }) => roundOf(shape))
    const circle = entry && roundOf(entry.shape)
    if (entry && circle) {
      // Quarter points and the middle of an arc are only places on it, not something to measure from.
      const onCurve = Math.abs(Math.hypot(snap.point.x - circle.center.x, snap.point.y - circle.center.y) - circle.radius) < 1e-6
      const ownPoint = onCurve && snap.reason !== 'crossing' && !shapeEnds(entry.shape)?.some((end) => samePoint(end, snap.point))
      if (!isPoint || ownPoint || away(snap.point) > reach(POINT_PX)) {
        hover = { shapeId: entry.shape.id, kind: isFullCircle(entry.shape) ? 'diameter' : 'radius', center: circle.center, rim: entry.at.point, radius: circle.radius, arc: isFullCircle(entry.shape) ? null : entry.shape }
      }
    }
  }
  // Only a change is news to the preview.
  setDimensionTool({ square, hover: hover && state.hover && hover.shapeId === state.hover.shapeId && hover.rim.x === state.hover.rim.x && hover.rim.y === state.hover.rim.y ? state.hover : hover })
  if (hover) return { point: hover.rim, reason: null }
  if (isPoint || free) return snap
  // Ordinary snapping leaves out the centres of arcs and the lines themselves.
  const center = shapes.flatMap((shape) => (shape.type === 'arc' ? roundOf(shape)?.center ?? [] : [])).filter((point) => away(point) <= reach(CENTER_PX)).sort((a, b) => away(a) - away(b))[0]
  if (center) return { point: center, reason: 'center' }
  const line = near[0]
  if (!line) return snap
  return { point: nearestOnShape(line.shape, snap.point).distance < 1e-6 ? snap.point : line.at.point, reason: 'on line' }
}

/** The circle in the draft; one left over from an abandoned draft does not count. */
export const roundInDraft = (tool: DimensionTool, draftPoints: Point[]) => (tool.round && draftPoints.length === 2 && samePoint(draftPoints[0], tool.round.center) ? tool.round : null)

const roundTo = (value: number, step: number) => Math.round(value / step) * step

type PendingParams = {
  draftPoints: Point[]
  pointer: Point
  tool: DimensionTool
  targets: DimensionTarget[]
  defaults: DimensionDefaults
  layerId: string
  lineTypeId: string
}

export type PendingDimension = { ok: true; dimension: Omit<DimensionLine, 'id'>; note: string | null } | { ok: false; message: string }

/** The dimension a click at `pointer` would place. */
export function pendingDimension({ draftPoints, pointer, tool, targets, defaults, layerId, lineTypeId }: PendingParams): PendingDimension {
  const style = {
    fontSizeMm: defaults.fontSizeMm,
    precision: defaults.precision,
    arrowOnly: defaults.arrowOnly,
    singleLine: defaults.singleLine,
    textInside: defaults.textInside,
    textReverse: defaults.textReverse,
    layerId,
    lineTypeId,
  }
  const round = roundInDraft(tool, draftPoints)
  if (round) {
    const { center, radius } = round
    const reach = Math.hypot(pointer.x - center.x, pointer.y - center.y)
    let angle = reach < 1e-9 ? 0 : Math.atan2(pointer.y - center.y, pointer.x - center.x)
    const step = tool.square ? Math.PI / 2 : Math.PI / 4
    const nearStep = Math.round(angle / step) * step
    if (tool.square || Math.abs(angle - nearStep) < Math.PI / 60) angle = nearStep
    let end = { x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius }
    if (round.arc) {
      const on = nearestOnShape(round.arc, end)
      if (on.distance > 1e-4) end = on.point
    }
    const beyond = reach > radius ? Math.max(DEFAULT_DIMENSION_GAP_MM, roundTo(reach - radius, 0.5)) : 0
    return {
      ok: true,
      note: null,
      dimension: {
        kind: round.kind,
        startAnchor: { shapeId: round.shapeId, at: 'center' },
        start: round.kind === 'radius' ? center : { x: 2 * center.x - end.x, y: 2 * center.y - end.y },
        end,
        offsetMm: tool.gapMm ?? beyond,
        ...style,
      },
    }
  }

  const [start, end] = draftPoints
  if (!start || !end) return { ok: false, message: 'Dimension: click the first point' }
  const low = { x: Math.min(start.x, end.x), y: Math.min(start.y, end.y) }
  const high = { x: Math.max(start.x, end.x), y: Math.max(start.y, end.y) }
  let kind: 'aligned' | 'horizontal' | 'vertical' = tool.direction === 'points' ? 'aligned' : tool.direction
  if (tool.square) {
    // Pulled out above or below, the line lies flat; pulled to a side, it stands.
    const outX = Math.max(low.x - pointer.x, pointer.x - high.x)
    const outY = Math.max(low.y - pointer.y, pointer.y - high.y)
    kind = outY >= outX ? 'horizontal' : 'vertical'
  }
  let note: string | null = null
  if (kind !== 'aligned' && measuredMm({ kind, start, end } as DimensionLine) < 0.01) {
    note = kind === 'horizontal' ? 'These points are straight above each other, so the height is measured.' : 'These points are level, so the width is measured.'
    kind = kind === 'horizontal' ? 'vertical' : 'horizontal'
  }

  const typed = tool.gapMm
  let offsetMm: number
  if (kind === 'aligned') {
    const length = Math.hypot(end.x - start.x, end.y - start.y) || 1
    const across = ((pointer.y - start.y) * (end.x - start.x) - (pointer.x - start.x) * (end.y - start.y)) / length
    offsetMm = (across < 0 ? -1 : 1) * (typed ?? Math.max(DEFAULT_DIMENSION_GAP_MM, Math.abs(roundTo(across, 0.5))))
  } else {
    const axis = kind === 'horizontal' ? 'y' : 'x'
    const gap = typed ?? DEFAULT_DIMENSION_GAP_MM
    const middle = (low[axis] + high[axis]) / 2
    const at = pointer[axis] < middle
      ? typed === null ? Math.min(pointer[axis], low[axis] - gap) : low[axis] - gap
      : typed === null ? Math.max(pointer[axis], high[axis] + gap) : high[axis] + gap
    offsetMm = typed === null ? roundTo(at - start[axis], 0.5) : at - start[axis]
  }
  return { ok: true, note, dimension: { kind, ...linkEnds(start, end, targets), start, end, offsetMm, ...style } }
}

/** The dimension of the circle or arc under the pointer, before the first click. */
export function hoveredDimension(tool: DimensionTool, defaults: DimensionDefaults): DimensionLine | null {
  const pick = tool.hover
  if (!pick) return null
  const pending = pendingDimension({ draftPoints: [pick.center, pick.rim], pointer: pick.rim, tool: { ...tool, round: pick }, targets: [], defaults, layerId: '', lineTypeId: '' })
  return pending.ok ? { id: 'dimension-hover', ...pending.dimension } : null
}

export function dimensionHint(draftPoints: Point[]): string {
  if (draftPoints.length === 0) return 'Click the first point, or a circle or arc'
  if (draftPoints.length === 1) return 'Click the second point'
  return roundInDraft(state, draftPoints) ? 'Click where the number goes' : 'Click where the line goes. Hold Shift for level or upright'
}
