import type { LineShape, Point, Shape } from '../cad/cad-types'
import { boxesNear, nearestOnShape, shapeBox, shapeCrossings, shapeEnds, TOUCH_MM } from './geometry/shape-intersections'

/**
 * Finds the small drafting mistakes that look right on screen and go wrong at
 * the cutter: ends that nearly meet, lines that nearly run straight.
 */
export type DrawingFaultKind = 'zero-size' | 'gap' | 'overshoot' | 'off-axis' | 't-gap'

export type DrawingFault = {
  id: string
  kind: DrawingFaultKind
  point: Point
  shapeIds: string[]
  /** How far off, in mm. */
  sizeMm: number
}

/** Ends farther apart than this are taken as meant to be apart. */
const REPORT_MM = 0.2
const SAME_POINT_MM = 0.008
const OFF_AXIS_DEG = 0.5
const OFF_AXIS_MM = 0.01
/** The furthest a repair may move anything. */
const MAX_MOVE_MM = 1

type End = { shape: Shape; which: 0 | 1; point: Point }

const gapBetween = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const sameKind = (a: Shape, b: Shape) => a.layerId === b.layerId && a.lineTypeId === b.lineTypeId
const boxSize = (shape: Shape) => {
  const box = shapeBox(shape)
  return Math.hypot(box.maxX - box.minX, box.maxY - box.minY)
}

function offAxisMm(shape: Shape): number {
  if (shape.type !== 'line') return 0
  const dx = Math.abs(shape.end.x - shape.start.x)
  const dy = Math.abs(shape.end.y - shape.start.y)
  const across = Math.min(dx, dy)
  if (across <= OFF_AXIS_MM || (Math.atan2(across, Math.max(dx, dy)) * 180) / Math.PI > OFF_AXIS_DEG) return 0
  return across
}

function endsOf(shapes: Shape[]): End[] {
  return shapes.flatMap((shape) => (shapeEnds(shape) ?? []).map((point, which) => ({ shape, which: which as 0 | 1, point })))
}

/** Looks up ends by place, so a large drawing is not compared pair by pair. */
function endIndex(ends: End[]) {
  const cells = new Map<string, End[]>()
  const cell = (value: number) => Math.floor(value / REPORT_MM)
  for (const end of ends) {
    const key = `${cell(end.point.x)},${cell(end.point.y)}`
    const list = cells.get(key)
    if (list) list.push(end)
    else cells.set(key, [end])
  }
  return (point: Point): End[] => {
    const found: End[] = []
    for (let x = -1; x <= 1; x += 1) {
      for (let y = -1; y <= 1; y += 1) found.push(...(cells.get(`${cell(point.x) + x},${cell(point.y) + y}`) ?? []))
    }
    return found
  }
}

const BODY_CELL_MM = 25

/** Looks up shapes that may pass near a place. */
function bodyIndex(shapes: Shape[]) {
  type Body = { shape: Shape; box: ReturnType<typeof shapeBox> }
  const cells = new Map<string, Body[]>()
  const everywhere: Body[] = []
  const cell = (value: number) => Math.floor(value / BODY_CELL_MM)
  for (const shape of shapes) {
    const body = { shape, box: shapeBox(shape) }
    const [x0, x1] = [cell(body.box.minX - REPORT_MM), cell(body.box.maxX + REPORT_MM)]
    const [y0, y1] = [cell(body.box.minY - REPORT_MM), cell(body.box.maxY + REPORT_MM)]
    if ((x1 - x0 + 1) * (y1 - y0 + 1) > 200) {
      everywhere.push(body)
      continue
    }
    for (let x = x0; x <= x1; x += 1) {
      for (let y = y0; y <= y1; y += 1) {
        const list = cells.get(`${x},${y}`)
        if (list) list.push(body)
        else cells.set(`${x},${y}`, [body])
      }
    }
  }
  return (point: Point): Body[] => [...everywhere, ...(cells.get(`${cell(point.x)},${cell(point.y)}`) ?? [])]
}

export function checkDrawing(shapes: Shape[]): DrawingFault[] {
  const drawn = shapes.filter((shape) => shape.type !== 'text')
  const faults: DrawingFault[] = []
  const add = (kind: DrawingFaultKind, point: Point, shapeIds: string[], sizeMm: number) => {
    if (faults.some((fault) => fault.kind === kind && gapBetween(fault.point, point) < TOUCH_MM)) return
    faults.push({ id: `${kind}:${[...shapeIds].sort().join('+')}`, kind, point, shapeIds, sizeMm })
  }

  const sized: Shape[] = []
  for (const shape of drawn) {
    if (boxSize(shape) <= SAME_POINT_MM) {
      const box = shapeBox(shape)
      add('zero-size', { x: box.minX, y: box.minY }, [shape.id], 0)
    } else sized.push(shape)
  }

  const ends = endsOf(sized)
  const endsAt = endIndex(ends)
  const tiny = (a: Shape, b: Shape) => boxSize(a) <= REPORT_MM && boxSize(b) <= REPORT_MM
  const open: End[] = []

  for (const end of ends) {
    const others = endsAt(end.point).filter((other) => other.shape.id !== end.shape.id && sameKind(other.shape, end.shape) && !tiny(other.shape, end.shape))
    if (!others.some((other) => gapBetween(other.point, end.point) <= TOUCH_MM)) open.push(end)
    for (const other of others) {
      if (other.shape.id < end.shape.id || gapBetween(other.point, end.point) > 2 * TOUCH_MM) continue
      const crossing = shapeCrossings(end.shape, other.shape).find((entry) => {
        const own = gapBetween(entry.point, end.point)
        const their = gapBetween(entry.point, other.point)
        return own <= TOUCH_MM && their <= TOUCH_MM && Math.max(own, their) > SAME_POINT_MM && Math.min(own, their) > 1e-6
      })
      if (crossing) add('overshoot', crossing.point, [end.shape.id, other.shape.id], gapBetween(end.point, other.point))
    }
  }

  const bodiesAt = bodyIndex(sized)
  for (const end of open) {
    const near = endsAt(end.point)
      .filter((other) => other.shape.id !== end.shape.id && sameKind(other.shape, end.shape) && !tiny(other.shape, end.shape))
      .map((other) => ({ other, distance: gapBetween(other.point, end.point) }))
      .filter((entry) => entry.distance <= REPORT_MM)
      .sort((a, b) => a.distance - b.distance)[0]
    const spot = { minX: end.point.x, maxX: end.point.x, minY: end.point.y, maxY: end.point.y }
    const bodies = bodiesAt(end.point).filter(({ shape, box }) => boxesNear(box, spot, REPORT_MM) && shape.id !== end.shape.id && sameKind(shape, end.shape) && !tiny(shape, end.shape))
    const touches = bodies.map(({ shape }) => ({ shape, at: nearestOnShape(shape, end.point) })).sort((a, b) => a.at.distance - b.at.distance)[0]
    if (touches && touches.at.distance <= TOUCH_MM) continue
    if (near) {
      add('gap', { x: (end.point.x + near.other.point.x) / 2, y: (end.point.y + near.other.point.y) / 2 }, [end.shape.id, near.other.shape.id], near.distance)
    } else if (touches && touches.at.distance <= REPORT_MM) {
      add('t-gap', end.point, [end.shape.id, touches.shape.id], touches.at.distance)
    }
  }

  for (const shape of sized) {
    const across = offAxisMm(shape)
    if (across > 0 && shape.type === 'line') {
      add('off-axis', { x: (shape.start.x + shape.end.x) / 2, y: (shape.start.y + shape.end.y) / 2 }, [shape.id], across)
    }
  }
  return faults
}

/** Move one end. A curve turns and stretches with it, so its form stays. */
function withEnd(shape: Shape, which: 0 | 1, to: Point): Shape | null {
  if (shape.type === 'line') return which === 0 ? { ...shape, start: to } : { ...shape, end: to }
  if (shape.type === 'cubic') {
    const from = which === 0 ? shape.start : shape.end
    const shift = (point: Point) => ({ x: point.x + to.x - from.x, y: point.y + to.y - from.y })
    return which === 0 ? { ...shape, start: to, control1: shift(shape.control1) } : { ...shape, end: to, control2: shift(shape.control2) }
  }
  if (shape.type !== 'arc' && shape.type !== 'bezier') return null
  const start = which === 0 ? to : shape.start
  const end = which === 1 ? to : shape.end
  const ox = shape.end.x - shape.start.x
  const oy = shape.end.y - shape.start.y
  const lengthSq = ox * ox + oy * oy
  if (lengthSq < 1e-12) return null
  const nx = end.x - start.x
  const ny = end.y - start.y
  const a = (nx * ox + ny * oy) / lengthSq
  const b = (ny * ox - nx * oy) / lengthSq
  const map = (point: Point) => {
    const px = point.x - shape.start.x
    const py = point.y - shape.start.y
    return { x: start.x + a * px - b * py, y: start.y + b * px + a * py }
  }
  return shape.type === 'arc' ? { ...shape, start, mid: map(shape.mid), end } : { ...shape, start, control: map(shape.control), end }
}

/** Where two lines meet when run on past their ends. */
function meetingPoint(a: LineShape, b: LineShape): Point | null {
  const ax = a.end.x - a.start.x
  const ay = a.end.y - a.start.y
  const bx = b.end.x - b.start.x
  const by = b.end.y - b.start.y
  const cross = ax * by - ay * bx
  if (Math.abs(cross) < 1e-6 * Math.hypot(ax, ay) * Math.hypot(bx, by)) return null
  const t = ((b.start.x - a.start.x) * by - (b.start.y - a.start.y) * bx) / cross
  return { x: a.start.x + ax * t, y: a.start.y + ay * t }
}

type Change = { updates: Map<string, Shape>; removed: Set<string> }
type Move = { shapeId: string; which: 0 | 1; to: Point }

/** Apply end moves together, or give up when one is locked, impossible or too far. */
function moveEnds(byId: Map<string, Shape>, moves: Move[], locked: ReadonlySet<string>): Change | null {
  const updates = new Map<string, Shape>()
  for (const move of moves) {
    const shape = updates.get(move.shapeId) ?? byId.get(move.shapeId)
    const from = shape && shapeEnds(shape)?.[move.which]
    if (!shape || !from || locked.has(shape.id) || gapBetween(from, move.to) > MAX_MOVE_MM) return null
    const moved = withEnd(shape, move.which, move.to)
    if (!moved) return null
    updates.set(shape.id, moved)
  }
  return { updates, removed: new Set() }
}

function proposals(fault: DrawingFault, shapes: Shape[], byId: Map<string, Shape>, locked: ReadonlySet<string>): Change[] {
  const [first, second] = fault.shapeIds.map((id) => byId.get(id))
  if (!first) return []
  const endNear = (shape: Shape): End | null => {
    const ends = shapeEnds(shape)
    if (!ends) return null
    const which = gapBetween(ends[0], fault.point) <= gapBetween(ends[1], fault.point) ? 0 : 1
    return { shape, which, point: ends[which] }
  }
  const move = (end: End | null, to: Point): Move[] => (end ? [{ shapeId: end.shape.id, which: end.which, to }] : [])
  const options: Array<Change | null> = []

  if (fault.kind === 'zero-size') {
    if (!locked.has(first.id)) options.push({ updates: new Map(), removed: new Set([first.id]) })
  } else if (fault.kind === 'off-axis' && first.type === 'line') {
    const level = Math.abs(first.end.x - first.start.x) >= Math.abs(first.end.y - first.start.y)
    const all = endsOf(shapes)
    // Everything joined to the end comes along, or straightening would open a corner.
    const carry = (point: Point, value: number) => all
      .filter((end) => gapBetween(end.point, point) <= TOUCH_MM)
      .map((end): Move => ({ shapeId: end.shape.id, which: end.which, to: level ? { x: end.point.x, y: value } : { x: value, y: end.point.y } }))
    const a = level ? first.start.y : first.start.x
    const b = level ? first.end.y : first.end.x
    options.push(moveEnds(byId, carry(first.end, a), locked), moveEnds(byId, carry(first.start, b), locked))
    const middle = (a + b) / 2
    options.push(moveEnds(byId, [...carry(first.start, middle), ...carry(first.end, middle)], locked))
  } else if (second) {
    const endA = endNear(first)
    const endB = endNear(second)
    if (fault.kind === 'overshoot') {
      options.push(moveEnds(byId, [...move(endA, fault.point), ...move(endB, fault.point)], locked))
    } else {
      // Running both lines on to where they meet keeps their directions.
      const meet = first.type === 'line' && second.type === 'line' ? meetingPoint(first, second) : null
      if (fault.kind === 'gap') {
        if (meet) options.push(moveEnds(byId, [...move(endA, meet), ...move(endB, meet)], locked))
        const moveA = endB && moveEnds(byId, move(endA, endB.point), locked)
        const moveB = endA && moveEnds(byId, move(endB, endA.point), locked)
        options.push(...(first.type === 'line' && offAxisMm(first) === 0 ? [moveB, moveA] : [moveA, moveB]))
      } else {
        if (meet) options.push(moveEnds(byId, move(endA, meet), locked))
        options.push(moveEnds(byId, move(endA, nearestOnShape(second, fault.point).point), locked))
      }
    }
  }
  return options.filter((option) => option !== null)
}

const applyChange = (shapes: Shape[], change: Change) =>
  shapes.filter((shape) => !change.removed.has(shape.id)).map((shape) => change.updates.get(shape.id) ?? shape)

/** Repair one fault, or return null when every repair would leave as many faults as before. */
export function fixFault(shapes: Shape[], fault: DrawingFault, locked: ReadonlySet<string>): Shape[] | null {
  const byId = new Map(shapes.map((shape) => [shape.id, shape]))
  for (const change of proposals(fault, shapes, byId, locked)) {
    const touched = [...change.updates.keys(), ...change.removed]
    const boxes = [...touched.flatMap((id) => byId.get(id) ?? []), ...change.updates.values()].map(shapeBox)
    const ids = new Set(shapes.filter((shape) => boxes.some((box) => boxesNear(box, shapeBox(shape), MAX_MOVE_MM))).map((shape) => shape.id))
    const nearby = shapes.filter((shape) => ids.has(shape.id))
    if (checkDrawing(applyChange(nearby, change)).length < checkDrawing(nearby).length) return applyChange(shapes, change)
  }
  return null
}

export type FixAllResult = { shapes: Shape[]; before: number; after: number }

export function fixAllFaults(shapes: Shape[], locked: ReadonlySet<string>): FixAllResult {
  let current = shapes
  let faults = checkDrawing(shapes)
  const before = faults.length
  for (let pass = 0; pass < 10 && faults.length > 0; pass += 1) {
    let improved = false
    for (const fault of faults) {
      const next = fixFault(current, fault, locked)
      if (!next) continue
      current = next
      improved = true
    }
    if (!improved) break
    faults = checkDrawing(current)
  }
  return { shapes: current, before, after: faults.length }
}
