/**
 * Where the writing on a pattern goes, so that no two texts lie on each other.
 *
 * Every label says where it would like to be. They are placed in order of importance;
 * each takes the best free place near its wish, clear of the texts and symbols already
 * there and, where it can, of lines. A label that finds no place is left out: zoomed in
 * there is more room, and it comes back.
 */

import type { Point } from '../cad/cad-types'
import { pointInPolygon } from './outline-detection'

export type Box = { minX: number; minY: number; maxX: number; maxY: number }

export type LabelWish = {
  id: string
  text: string
  /** Middle of the text on its base line, or the spot it names when it stands beside something. */
  at: Point
  size: number
  /** May be written this much smaller to fit. */
  minSize?: number
  rotationDeg?: number
  /** Stays inside this outline. */
  within?: readonly Point[]
  /** Stands beside `at`, this far from it. */
  beside?: number
  /** Stands just outside this box: under it, above it or at a side. With `within`, only when it does not fit inside. */
  around?: Box
  /** Someone put it there: it stays, and the others keep clear of it. */
  isFixed?: boolean
}

export type LabelPlace = { at: Point; size: number; /** Did not fit inside, and lies level outside. */ isOutside?: boolean }

/** Letters are a little over half as wide as they are high, East Asian ones as wide as high. */
export const textWidth = (text: string, size: number) =>
  [...text].reduce((sum, letter) => sum + (letter.charCodeAt(0) > 0x2e7f ? 1 : 0.57), 0) * size

/** The corners of a text whose base line has its middle at `at`. */
function cornersOf(text: string, at: Point, size: number, rotationDeg: number): Point[] {
  const half = textWidth(text, size) / 2
  const [cos, sin] = [Math.cos((rotationDeg * Math.PI) / 180), Math.sin((rotationDeg * Math.PI) / 180)]
  return [[-half, -0.82 * size], [half, -0.82 * size], [half, 0.24 * size], [-half, 0.24 * size]]
    .map(([x, y]) => ({ x: at.x + x * cos - y * sin, y: at.y + x * sin + y * cos }))
}

export function boxAround(points: readonly Point[], margin = 0): Box {
  return {
    minX: Math.min(...points.map(({ x }) => x)) - margin, minY: Math.min(...points.map(({ y }) => y)) - margin,
    maxX: Math.max(...points.map(({ x }) => x)) + margin, maxY: Math.max(...points.map(({ y }) => y)) + margin,
  }
}

export const textBox = (text: string, at: Point, size: number, rotationDeg = 0) => boxAround(cornersOf(text, at, size, rotationDeg))

const isClear = (a: Box, b: Box, gap: number) => a.minX - gap >= b.maxX || a.maxX + gap <= b.minX || a.minY - gap >= b.maxY || a.maxY + gap <= b.minY

/** Whether a line passes through a box. */
function crosses(box: Box, [from, to]: readonly [Point, Point]) {
  let [start, end] = [0, 1]
  for (const [value, step, low, high] of [[from.x, to.x - from.x, box.minX, box.maxX], [from.y, to.y - from.y, box.minY, box.maxY]]) {
    if (Math.abs(step) < 1e-9) {
      if (value < low || value > high) return false
      continue
    }
    const [a, b] = [(low - value) / step, (high - value) / step]
    start = Math.max(start, Math.min(a, b))
    end = Math.min(end, Math.max(a, b))
  }
  return start < end
}

/** What a line through a text weighs, against standing one text height further off. */
const LINE_COST = 3
const MAX_TRIES = 600

function insidePlaces(wish: LabelWish, size: number): Point[] {
  const box = boxAround(wish.within!)
  const step = Math.max(size * 0.6, Math.sqrt(((box.maxX - box.minX) * (box.maxY - box.minY)) / MAX_TRIES))
  const [left, right] = [Math.ceil((box.minX - wish.at.x) / step), Math.floor((box.maxX - wish.at.x) / step)]
  const [top, bottom] = [Math.ceil((box.minY - wish.at.y) / step), Math.floor((box.maxY - wish.at.y) / step)]
  const places: Point[] = [wish.at]
  for (let row = top; row <= bottom; row += 1) {
    for (let column = left; column <= right; column += 1) places.push({ x: wish.at.x + column * step, y: wish.at.y + row * step })
  }
  return places
}

/** Round the spot: to the right first, as one reads, then above and below, then further off. */
function besidePlaces({ at, beside = 0, text }: LabelWish, size: number): Point[] {
  const half = textWidth(text, size) / 2
  return [0, 1.2 * size, 2.4 * size].flatMap((further) => {
    const away = beside + further
    const [right, middle, up, down] = [away + half, 0.29 * size, -away - 0.24 * size, away + 0.82 * size]
    return [[right, middle], [0, up], [0, down], [-right, middle], [right, up], [right, down], [-right, up], [-right, down]]
      .map(([x, y]) => ({ x: at.x + x, y: at.y + y }))
  })
}

/** Outside a box: under it first, in the middle and then to either side; then above, right and left of it. */
function aroundPlaces({ around, text }: LabelWish, size: number): Point[] {
  const { minX, minY, maxX, maxY } = around!
  const [half, gap] = [textWidth(text, size) / 2, 0.35 * size]
  const across = [(minX + maxX) / 2, maxX - half, minX + half]
  const down = [(minY + maxY) / 2, minY + size, maxY]
  return [
    ...[maxY + gap + 0.82 * size, minY - gap - 0.24 * size].flatMap((y) => across.map((x) => ({ x, y }))),
    ...[maxX + gap + half, minX - gap - half].flatMap((x) => down.map((y) => ({ x, y }))),
  ]
}

/** Places for `wishes`, the most important first. What is not in the answer found no room. */
export function placeLabels(wishes: readonly LabelWish[], obstacles: { boxes?: readonly Box[]; lines?: ReadonlyArray<readonly [Point, Point]> } = {}): Map<string, LabelPlace> {
  const places = new Map<string, LabelPlace>()
  const fixed = wishes.filter(({ isFixed }) => isFixed)
  const taken = [...(obstacles.boxes ?? []), ...fixed.map(({ text, at, size, rotationDeg }) => textBox(text, at, size, rotationDeg))]
  for (const { id, at, size } of fixed) places.set(id, { at, size })
  for (const wish of wishes) {
    if (wish.isFixed) continue
    const tries = [1, 0.85, 0.7].filter((share) => share === 1 || wish.size * share >= (wish.minSize ?? wish.size))
      .map((share) => ({ size: wish.size * share, isInside: wish.within !== undefined }))
    // What does not fit in its piece stands outside it.
    if (wish.within && wish.around) tries.push({ size: tries.at(-1)!.size, isInside: false })
    for (const { size, isInside } of tries) {
      let best: { at: Point; box: Box; cost: number } | null = null
      const spots = (isInside ? insidePlaces : wish.around ? aroundPlaces : besidePlaces)(wish, size)
        .map((at, index) => ({ at, cost: isInside ? Math.hypot(at.x - wish.at.x, at.y - wish.at.y) / size : index * 0.4 }))
        .sort((a, b) => a.cost - b.cost)
      for (const { at, cost } of spots) {
        if (best && cost >= best.cost) break
        const corners = cornersOf(wish.text, at, size, isInside ? wish.rotationDeg ?? 0 : 0)
        const box = boxAround(corners)
        if (!taken.every((other) => isClear(box, other, size * 0.12))) continue
        if (isInside && !corners.every((corner) => pointInPolygon(corner, wish.within as Point[]))) continue
        const lines = (obstacles.lines ?? []).filter((line) => crosses(box, line)).length
        if (!best || cost + lines * LINE_COST < best.cost) best = { at, box, cost: cost + lines * LINE_COST }
      }
      if (!best) continue
      taken.push(best.box)
      places.set(wish.id, { at: best.at, size, ...(isInside || !wish.within ? {} : { isOutside: true }) })
      break
    }
  }
  return places
}
