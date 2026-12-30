/** What has been put into the pockets, and where each thing lies on the flat pattern. */

import type { PocketContent, Point } from '../cad/cad-types'
import { pocketItem, type PocketItem } from './pocket-items'
import { fitItem, type ItemFit, type Pocket } from './pockets'

export type Stack = {
  pocket: Pocket
  item: PocketItem
  count: number
  fit: ItemFit
  /** Whole thickness, coins lying side by side counted once. */
  thickMm: number
  /** Above what lies under it in the same pocket. */
  baseMm: number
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
    let baseMm = 0
    return contents.filter(({ pocketId, count }) => pocketId === pocket.id && count > 0).flatMap(({ itemId, count }) => {
      const item = pocketItem(itemId)
      if (!item) return []
      const stack = item.round ? coins(pocket, item, count) : flatStack(pocket, item, count)
      const placed = { ...stack, baseMm }
      baseMm += stack.thickMm
      return [placed]
    })
  })
}

function flatStack(pocket: Pocket, item: PocketItem, count: number): Omit<Stack, 'baseMm'> {
  const once = fitItem(pocket, item)
  const thickMm = count * item.thicknessMm * once.layers
  const fit = item.soft ? once : fitItem(pocket, item, thickMm)
  const rise = pocket.riseMm(fit.acrossMm)
  return {
    pocket, item, count, fit, thickMm: count * item.thicknessMm * fit.layers,
    from: { x: rise, y: -fit.acrossMm / 2 }, to: { x: rise + fit.alongMm, y: fit.acrossMm / 2 },
  }
}

function coins(pocket: Pocket, item: PocketItem, count: number): Omit<Stack, 'baseMm'> {
  const pitch = item.longMm + GAP_MM
  const columns = Math.max(1, Math.floor((pocket.widthMm + GAP_MM) / pitch))
  const rows = Math.max(1, Math.floor((pocket.mouthMm[0] + GAP_MM) / pitch))
  const inRow = Math.min(columns, count)
  const rise = pocket.riseMm(Math.min(pocket.widthMm, inRow * pitch - GAP_MM))
  const places = Array.from({ length: count }, (_, index) => {
    const layer = Math.floor(index / (columns * rows))
    const [row, column] = [Math.floor((index % (columns * rows)) / columns), index % columns]
    return { layer, at: { x: rise + pitch * row + item.longMm / 2, y: (column - (inRow - 1) / 2) * pitch } }
  })
  const half = item.longMm / 2
  return {
    pocket, item, count, places, fit: fitItem(pocket, item),
    thickMm: Math.ceil(count / (columns * rows)) * item.thicknessMm,
    from: { x: rise, y: Math.min(...places.map(({ at }) => at.y)) - half },
    to: { x: Math.max(...places.map(({ at }) => at.x)) + half, y: Math.max(...places.map(({ at }) => at.y)) + half },
  }
}

/** A place in a pocket, on the leather it lies on. */
export const onCarrier = ({ floor, out, across }: Pocket, { x, y }: Point): Point =>
  ({ x: floor.x + out.x * x + across.x * y, y: floor.y + out.y * x + across.y * y })

/** How far outside the area a stack covers a place on the carrying leather is; 0 on it. */
export function outsideStack({ pocket: { floor, out, across }, from, to }: Stack, point: Point) {
  const [dx, dy] = [point.x - floor.x, point.y - floor.y]
  const [u, v] = [dx * out.x + dy * out.y, dx * across.x + dy * across.y]
  return Math.hypot(Math.max(from.x - u, 0, u - to.x), Math.max(from.y - v, 0, v - to.y))
}
