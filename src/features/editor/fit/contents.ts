/** What has been put into the pockets, and where each thing lies on the flat pattern. */

import type { PocketContent, Point } from '../cad/cad-types'
import { pocketItem, type PocketItem } from './pocket-items'
import { distanceToPolyline, fitItem, meets, type ItemFit, type Pocket } from './pockets'

export type Stack = {
  pocket: Pocket
  item: PocketItem
  count: number
  fit: ItemFit
  /** Whole thickness, coins lying side by side counted once. */
  thickMm: number
  /** Above what lies under it in the same pocket, the pocket's own turned edge included. */
  baseMm: number
  /** How far it lifts the leather over it. */
  liftMm: number
  /** The area it covers, in the pocket: along the way out from the floor, and across from the middle. */
  from: Point
  to: Point
  /** Where each round thing lies, layer by layer. */
  places?: Array<{ at: Point; layer: number }>
}

const GAP_MM = 0.5
export const MOST_OF_ONE = 60

export function stacksIn(pockets: readonly Pocket[], contents: readonly PocketContent[]): Stack[] {
  return pockets.flatMap((pocket) => {
    let baseMm = pocket.turnedMm
    return contents.filter(({ pocketId, count }) => pocketId === pocket.id && count > 0).flatMap(({ itemId, count }) => {
      const item = pocketItem(itemId)
      if (!item) return []
      const stack = item.round ? coins(pocket, item, count) : flatStack(pocket, item, count)
      // The first one lies on the turned edge, and that is lifted over as well.
      const placed = offTheFloor({ ...stack, baseMm, liftMm: stack.thickMm + (baseMm === pocket.turnedMm ? baseMm : 0) })
      baseMm += stack.thickMm
      return [placed]
    })
  })
}

/** The leather needs a little way from its stitches to get over an edge, so a thick thing stops short of them. */
function offTheFloor(stack: Stack): Stack {
  if (stack.pocket.slidesThrough) return stack
  const off = Math.min(3, stack.thickMm)
  const moved = ({ x, y }: Point) => ({ x: x + off, y })
  return { ...stack, from: moved(stack.from), to: moved(stack.to), places: stack.places?.map(({ at, layer }) => ({ at: moved(at), layer })) }
}

function flatStack(pocket: Pocket, item: PocketItem, count: number): Omit<Stack, 'baseMm' | 'liftMm'> {
  const once = fitItem(pocket, item)
  const thickMm = count * item.thicknessMm * once.layers
  const fit = item.soft ? once : fitItem(pocket, item, thickMm)
  return {
    pocket, item, count, fit, thickMm: count * item.thicknessMm * fit.layers,
    from: { x: fit.fromFloorMm, y: fit.asideMm - fit.acrossMm / 2 }, to: { x: fit.fromFloorMm + fit.alongMm, y: fit.asideMm + fit.acrossMm / 2 },
  }
}

/**
 * Loose coins do not stand in one pile. Each slides to where the least lies under it,
 * so they come to lie half on each other rather than on top.
 */
function settled(acrossMm: number, count: number, wideMm: number, deepMm: number): Array<{ at: Point; layer: number }> {
  const free = (sizeMm: number) => {
    const slack = Math.max(0, sizeMm - acrossMm)
    const steps = Math.ceil(slack)
    return Array.from({ length: steps + 1 }, (_, index) => acrossMm / 2 + (steps > 0 ? (slack * index) / steps : 0))
  }
  const ups = free(deepMm)
  const spots = ups.flatMap((x) => free(wideMm).map((y): Point => ({ x, y: y - Math.max(wideMm, acrossMm) / 2 })))
  const coins: Array<{ at: Point; layer: number }> = []
  for (let coin = 0; coin < count; coin += 1) {
    const layerAt = (spot: Point) => coins.reduce((top, { at, layer }) => (Math.hypot(at.x - spot.x, at.y - spot.y) < acrossMm - 0.01 ? Math.max(top, layer + 1) : top), 0)
    let best = { at: spots[0], layer: layerAt(spots[0]) }
    for (const at of spots) {
      if (best.layer === 0) break
      const layer = layerAt(at)
      if (layer < best.layer) best = { at, layer }
    }
    coins.push(best)
  }
  return coins
}

function coins(pocket: Pocket, item: PocketItem, count: number): Omit<Stack, 'baseMm' | 'liftMm'> {
  const pitch = item.longMm + GAP_MM
  const fit = fitItem(pocket, item)
  const wideMm = pocket.flat.toMm - pocket.flat.fromMm
  const columns = Math.max(1, Math.floor((wideMm + GAP_MM) / pitch))
  const rows = Math.max(1, Math.floor((pocket.mouthMm[0] + GAP_MM) / pitch))
  const inRow = Math.min(columns, count)
  const isTight = count > columns * rows
  const rise = pocket.riseMm(isTight ? wideMm : inRow * pitch - GAP_MM)
  const places = isTight
    ? settled(item.longMm, count, wideMm, pocket.mouthMm[0] - rise).map(({ at, layer }) => ({ layer, at: { x: rise + at.x, y: fit.asideMm + at.y } }))
    : Array.from({ length: count }, (_, index) => {
      const [row, column] = [Math.floor(index / columns), index % columns]
      return { layer: 0, at: { x: rise + pitch * row + item.longMm / 2, y: fit.asideMm + (column - (inRow - 1) / 2) * pitch } }
    })
  const half = item.longMm / 2
  return {
    pocket, item, count, places, fit,
    thickMm: (1 + Math.max(...places.map(({ layer }) => layer))) * item.thicknessMm,
    from: { x: rise, y: Math.min(...places.map(({ at }) => at.y)) - half },
    to: { x: Math.max(...places.map(({ at }) => at.x)) + half, y: Math.max(...places.map(({ at }) => at.y)) + half },
  }
}

/** A place in a pocket, on the leather it lies on. */
export const onCarrier = ({ floor, out, across }: Pocket, { x, y }: Point): Point =>
  ({ x: floor.x + out.x * x + across.x * y, y: floor.y + out.y * x + across.y * y })

/** Leather comes back down over this far: from what lies under it to nothing. */
const RAMP_MM = 9
const smooth = (share: number) => { const t = Math.min(1, Math.max(0, share)); return t * t * (3 - 2 * t) }

/**
 * How much a stack lifts the leather over it, by place. Nothing at the stitches
 * and beyond them, all of its thickness where it lies, less further out.
 */
export function liftOf(stack: Stack): (point: Point) => number {
  const { pocket: { walls, floor, out, across }, from, to, liftMm } = stack
  const corners = [from, { x: from.x, y: to.y }, to, { x: to.x, y: from.y }].map((corner) => onCarrier(stack.pocket, corner))
  const gap = Math.min(...walls.flatMap((wall) => [
    ...wall.points.map((point) => outsideStack(stack, point)), ...corners.map((corner) => distanceToPolyline(corner, wall.points)),
  ].map((away) => away - wall.insetMm)))
  const ramp = Math.min(RAMP_MM, Math.max(1.5, gap))
  return (point) => {
    const outside = outsideStack(stack, point)
    if (outside >= RAMP_MM) return 0
    const [dx, dy] = [point.x - floor.x, point.y - floor.y]
    const inside = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))
    const near = onCarrier(stack.pocket, {
      x: inside(dx * out.x + dy * out.y, from.x + 0.5, to.x - 0.5), y: inside(dx * across.x + dy * across.y, from.y + 0.5, to.y - 0.5),
    })
    const way = { x: point.x - near.x, y: point.y - near.y }
    if (walls.some(({ points }) => meets(near, way, points) < 1)) return 0
    return liftMm * smooth(1 - outside / RAMP_MM) * smooth(Math.min(...walls.map(({ points, insetMm }) => distanceToPolyline(point, points) - insetMm)) / ramp)
  }
}

/** How far outside the area a stack covers a place on the carrying leather is; 0 on it. */
export function outsideStack({ pocket: { floor, out, across }, from, to }: Pick<Stack, 'pocket' | 'from' | 'to'>, point: Point) {
  const [dx, dy] = [point.x - floor.x, point.y - floor.y]
  const [u, v] = [dx * out.x + dy * out.y, dx * across.x + dy * across.y]
  return Math.hypot(Math.max(from.x - u, 0, u - to.x), Math.max(from.y - v, 0, v - to.y))
}
