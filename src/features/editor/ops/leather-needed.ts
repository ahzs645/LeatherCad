/**
 * How much leather the pieces take once they are laid next to each other, and not only
 * their own areas added up. A corner between two round pieces is leather that is bought too.
 */

import { nestSearch, type NestSearchItem } from '@atelier/geometry'
import type { Point } from '../cad/cad-types'
import type { CuttingList } from './cutting-list'

/** Room for the knife between two pieces, and round the outside. A judgement. */
export const CUT_GAP_MM = 5
/** More pieces than this are not laid out: it would take too long to wait for. */
const MOST_LAID_OUT = 40
/** How many widths are tried, from the widest piece up. */
const WIDTHS = 10

/** Where the leather comes from, and how much more than the pieces is usually lost with it. Rules of thumb: see docs/MATERIALS_AND_WASTE.md. */
export const LEATHER_SOURCES = [
  { id: 'panel', name: 'A panel cut to size', wastePercent: 15 },
  { id: 'shoulder', name: 'A shoulder, back or side', wastePercent: 25 },
  { id: 'marked', name: 'Belly, or leather with scars and brands', wastePercent: 35 },
] as const

export type LeatherLayout = { widthMm: number; heightMm: number }

const boundsOf = (points: readonly Point[]) => {
  const [xs, ys] = [points.map(({ x }) => x), points.map(({ y }) => y)]
  return { width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) }
}

/** The smallest piece of leather these were found to fit on, or null when they are too many to try. */
export function layOutPieces(pieces: ReadonlyArray<{ id: string; polygon: Point[]; quantity: number }>): LeatherLayout | null {
  const items: NestSearchItem[] = []
  for (const { id, polygon, quantity } of pieces) {
    // Check the limit before allocating copies. A quantity can exceed an array's maximum length.
    const copies = Math.floor(quantity)
    if (items.length + copies > MOST_LAID_OUT) return null
    for (let index = 0; index < copies; index += 1) items.push({ id, instanceId: `${id}-${index}`, shape: polygon })
  }
  if (items.length === 0) return null
  const sizes = items.map(({ shape }) => boundsOf(shape))
  const narrowest = Math.max(...sizes.map(({ width, height }) => Math.min(width, height)))
  const longest = Math.max(...sizes.map(({ width, height }) => Math.max(width, height)))
  const areaMm2 = sizes.reduce((sum, { width, height }) => sum + (width + CUT_GAP_MM) * (height + CUT_GAP_MM), 0)
  const margins = 2 * CUT_GAP_MM
  const widest = Math.max(longest, Math.sqrt(areaMm2) * 1.3)
  // On a narrow strip long pieces only go upright, which the search does not find out by itself.
  const upright = items.map((item, index) => (sizes[index].width > sizes[index].height ? { ...item, shape: item.shape.map(({ x, y }) => ({ x: -y, y: x })) } : item))
  let best: LeatherLayout | null = null
  for (let at = 0; at < 2 * WIDTHS; at += 1) {
    const isUpright = at >= WIDTHS
    const width = narrowest + ((widest - narrowest) * (at % WIDTHS)) / (WIDTHS - 1) + margins + 0.01
    // Always the same seed: the same drawing has to come out the same every time.
    const { placements } = nestSearch(isUpright ? upright : items, { binWidth: width, spacing: CUT_GAP_MM, rotations: isUpright ? [0, 180] : [0, 90], generations: 8, population: 8, strategy: 'corners', seed: 1, curveTolerance: 0.5 })
    if (placements.length < items.length) continue
    const used = boundsOf(placements.flatMap(({ shape }) => shape))
    const found = { widthMm: used.width + margins, heightMm: used.height + margins }
    if (!best || found.widthMm * found.heightMm < best.widthMm * best.heightMm) best = found
  }
  return best
}

const known = new WeakMap<CuttingList['study'], Map<string, LeatherLayout | null>>()

/** What the pieces of one material fit on. Worked out once for each list. */
export function layoutOf({ pieces, study }: Pick<CuttingList, 'pieces' | 'study'>, material: string): LeatherLayout | null {
  const layouts = known.get(study) ?? new Map<string, LeatherLayout | null>()
  known.set(study, layouts)
  if (!layouts.has(material)) {
    layouts.set(material, layOutPieces(pieces.filter((piece) => piece.material === material).flatMap(({ id, count }) => {
      const outline = study.outlines.find(({ piece }) => piece.id === id)
      return outline ? [{ id, polygon: outline.chain.polygon, quantity: count }] : []
    })))
  }
  return layouts.get(material)!
}

/** Leather to have, in mm²: what is usually lost on top of the pieces, and never less than they fit on. */
export function leatherNeeded(list: Pick<CuttingList, 'pieces' | 'study'>, material: string, areaMm2: number, wastePercent: number): number {
  const layout = layoutOf(list, material)
  return Math.max(areaMm2 * (1 + wastePercent / 100), layout ? layout.widthMm * layout.heightMm : 0)
}
