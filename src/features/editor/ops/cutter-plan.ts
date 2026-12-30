import { sampleShapePoints } from '../cad/cad-geometry'
import type { LineTypeRole, Shape } from '../cad/cad-types'
import { DIMENSION_SHAPE_PREFIX } from './dimension-drawing'
import { shapeEnds, TOUCH_MM } from './geometry/shape-intersections'

/**
 * What a cutting machine does with each part of a drawing, in the order it should
 * do it: writing and scoring while the leather still lies flat and whole, then the
 * holes, and the cuts last. The colours are ones cutter software tells apart.
 */
export const CUTTER_STEPS = [
  // Only for reading: DXF has them on a layer to switch off, the cutter's SVG has none.
  { id: 'DIMENSIONS', name: 'Dimensions', color: '#808080' },
  { id: 'LABELS', name: 'Labels', color: '#ff00ff' },
  { id: 'MARKS', name: 'Marks', color: '#00a000' },
  { id: 'STITCH_LINES', name: 'Stitch lines', color: '#ff8000' },
  { id: 'FOLDS', name: 'Folds', color: '#0000ff' },
  { id: 'HOLES', name: 'Holes', color: '#ff0000' },
  { id: 'CUTS', name: 'Cuts', color: '#000000' },
] as const

export type CutterStep = (typeof CUTTER_STEPS)[number]['id']

const STEP_FOR_ROLE: Record<LineTypeRole, CutterStep> = { cut: 'CUTS', stitch: 'STITCH_LINES', fold: 'FOLDS', guide: 'MARKS', mark: 'MARKS' }

/** Ids of the shapes that stand for the holes, windows and slits of hardware in an export. */
export const HARDWARE_HOLE_PREFIX = 'hardware-hole-'

export function cutterStep(shape: Shape, role: LineTypeRole | undefined): CutterStep {
  if (shape.id.startsWith(HARDWARE_HOLE_PREFIX)) return 'HOLES'
  if (shape.id.startsWith(DIMENSION_SHAPE_PREFIX)) return 'DIMENSIONS'
  return shape.type === 'text' ? 'LABELS' : STEP_FOR_ROLE[role ?? 'cut']
}

export type JoinedRun = {
  parts: Array<{ shape: Shape; reversed: boolean }>
  closed: boolean
}

type End = { shape: Shape; index: 0 | 1 }

/**
 * Shapes that touch end to end, in drawing order from one end to the other. Where
 * three or more meet there is no one way on, so a run stops there.
 */
export function joinTouching(shapes: Shape[], gapMm = TOUCH_MM): JoinedRun[] {
  const ends = new Map(shapes.map((shape) => [shape.id, shapeEnds(shape)]))
  const cell = Math.max(gapMm, 1e-6)
  const grid = new Map<string, End[]>()
  for (const shape of shapes) {
    for (const [index, end] of (ends.get(shape.id) ?? []).entries()) {
      const key = `${Math.floor(end.x / cell)},${Math.floor(end.y / cell)}`
      const list = grid.get(key)
      if (list) list.push({ shape, index: index as 0 | 1 })
      else grid.set(key, [{ shape, index: index as 0 | 1 }])
    }
  }
  const nextAt = (from: End): End | null => {
    const point = ends.get(from.shape.id)![from.index]
    const near: End[] = []
    const column = Math.floor(point.x / cell)
    const row = Math.floor(point.y / cell)
    for (let x = column - 1; x <= column + 1; x += 1) {
      for (let y = row - 1; y <= row + 1; y += 1) {
        for (const end of grid.get(`${x},${y}`) ?? []) {
          if (end.shape.id === from.shape.id && end.index === from.index) continue
          const other = ends.get(end.shape.id)![end.index]
          if (Math.hypot(other.x - point.x, other.y - point.y) <= gapMm) near.push(end)
        }
      }
    }
    return near.length === 1 ? near[0] : null
  }

  const used = new Set<string>()
  const runs: JoinedRun[] = []
  for (const shape of shapes) {
    if (used.has(shape.id)) continue
    used.add(shape.id)
    const own = ends.get(shape.id)
    if (!own) {
      runs.push({ parts: [{ shape, reversed: false }], closed: shape.type !== 'text' })
      continue
    }
    const parts: JoinedRun['parts'] = [{ shape, reversed: false }]
    let closed = false
    const walk = (start: End, add: (part: JoinedRun['parts'][number]) => void, entering: 0 | 1) => {
      let at = start
      for (;;) {
        const next = nextAt(at)
        if (!next) return
        if (used.has(next.shape.id)) {
          if (next.shape.id === shape.id && next.index !== start.index) closed = true
          return
        }
        used.add(next.shape.id)
        add({ shape: next.shape, reversed: next.index !== entering })
        at = { shape: next.shape, index: next.index === 0 ? 1 : 0 }
      }
    }
    walk({ shape, index: 1 }, (part) => parts.push(part), 0)
    if (!closed) walk({ shape, index: 0 }, (part) => parts.unshift(part), 1)
    runs.push({ parts, closed })
  }
  return runs
}

function runArea(run: JoinedRun): number {
  const points = run.parts.flatMap(({ shape, reversed }) => {
    const sampled = sampleShapePoints(shape, 24)
    return reversed ? sampled.reverse() : sampled
  })
  return Math.abs(points.reduce((sum, point, index) => {
    const next = points[(index + 1) % points.length]
    return sum + point.x * next.y - next.x * point.y
  }, 0)) / 2
}

/**
 * Open cuts first, then closed ones from small to large: whatever lies inside a
 * piece is smaller than it, so it is cut before the piece comes loose.
 */
export function insideOut(runs: JoinedRun[]): JoinedRun[] {
  return runs
    .map((run) => ({ run, area: run.closed ? runArea(run) : 0 }))
    .sort((a, b) => a.area - b.area)
    .map(({ run }) => run)
}
