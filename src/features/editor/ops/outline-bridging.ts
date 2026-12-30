/**
 * Leather from an outline that does not quite close.
 *
 * Nudging one side of a rectangle by a millimetre opens it at two corners. The
 * drawing is right to call that open: it cannot be cut. A preview that drops the
 * whole piece over it tells the maker nothing, so here small openings are
 * bridged for drawing, and every opening is reported with its place and width.
 */

import type { Point } from '../cad/cad-types'
import { OUTLINE_JOIN_TOLERANCE_MM, type OutlineChain } from './outline-detection'
import { polygonArea } from './polygon-ops'

/** Widest opening that is still plainly a slip rather than a missing side. */
export const OUTLINE_BRIDGE_MAX_MM = 3
/** An open path is taken for an outline with a hole in it when the hole is at most this share of its length. */
const NEARLY_CLOSED_SHARE = 0.1

export type OutlineOpening = {
  /** Every shape on the outline the opening is in. */
  shapeIds: string[]
  start: Point
  end: Point
  gapMm: number
  bridged: boolean
}

type End = 'first' | 'last'
type Run = { chain: OutlineChain; openings: OutlineOpening[]; parts: OutlineChain[] }

const distance = (left: Point, right: Point) => Math.hypot(left.x - right.x, left.y - right.y)
const endPoint = ({ chain }: Run, end: End) => (end === 'first' ? chain.polygon[0] : chain.polygon[chain.polygon.length - 1])

function reversedChain(chain: OutlineChain): OutlineChain {
  const last = chain.polygon.length - 1
  return {
    ...chain,
    polygon: [...chain.polygon].reverse(),
    segments: chain.segments
      .map((segment) => ({
        ...segment,
        startIndex: last - segment.endIndex,
        endIndex: last - segment.startIndex,
        reversed: !segment.reversed,
      }))
      .reverse(),
  }
}

function opening(start: Point, end: Point): OutlineOpening {
  return { shapeIds: [], start, end, gapMm: distance(start, end), bridged: true }
}

/** A corner the walk happened to start or stop at is no opening. */
const openingsBetween = (start: Point, end: Point) =>
  distance(start, end) > OUTLINE_JOIN_TOLERANCE_MM ? [opening(start, end)] : []

/** One run after another. A step over an opening belongs to neither; at a shared corner there is none. */
function join(left: Run, leftEnd: End, right: Run, rightEnd: End): Run {
  const head = leftEnd === 'last' ? left.chain : reversedChain(left.chain)
  const tail = rightEnd === 'first' ? right.chain : reversedChain(right.chain)
  const corner = head.polygon[head.polygon.length - 1]
  const found = openingsBetween(corner, tail.polygon[0])
  const rest = found.length > 0 ? tail.polygon : tail.polygon.slice(1)
  const offset = head.polygon.length + rest.length - tail.polygon.length
  return {
    chain: {
      ...head,
      shapeIds: [...head.shapeIds, ...tail.shapeIds],
      polygon: [...head.polygon, ...rest],
      segments: [
        ...head.segments,
        ...tail.segments.map((segment) => ({
          ...segment,
          startIndex: segment.startIndex + offset,
          endIndex: segment.endIndex + offset,
        })),
      ],
    },
    openings: [...left.openings, ...right.openings, ...found],
    parts: [...left.parts, ...right.parts],
  }
}

function closed({ chain, openings }: Run): OutlineChain & { openings: OutlineOpening[] } {
  const first = chain.polygon[0]
  const last = chain.polygon[chain.polygon.length - 1]
  const found = openingsBetween(last, first)
  const polygon = found.length > 0 ? [...chain.polygon, first] : chain.polygon
  return {
    ...chain,
    id: [...chain.shapeIds].sort().join('+'),
    polygon,
    isClosed: true,
    area: Math.abs(polygonArea(polygon)),
    openings: [...openings, ...found].map((entry) => ({ ...entry, shapeIds: chain.shapeIds })),
  }
}

function meanWidth({ polygon, area }: OutlineChain) {
  const perimeter = polygon.slice(1).reduce((sum, point, index) => sum + distance(point, polygon[index]), 0)
  return (2 * area) / perimeter
}

/** Closed chains as they are, and open ones closed wherever only small gaps stop them. */
export function bridgeOpenOutlines(
  chains: OutlineChain[],
  maxGapMm = OUTLINE_BRIDGE_MAX_MM,
): { chains: OutlineChain[]; openings: OutlineOpening[] } {
  const result = chains.filter((chain) => chain.isClosed)
  const openings: OutlineOpening[] = []
  let runs: Run[] = chains
    .filter((chain) => !chain.isClosed && chain.polygon.length >= 2)
    .map((chain) => ({ chain, openings: [], parts: [chain] }))

  // Nearest ends first, so that a corner closes on itself before it reaches for
  // a neighbour that merely happens to lie close.
  for (;;) {
    let best: { left: Run; leftEnd: End; right: Run; rightEnd: End; gap: number } | null = null
    for (const [index, left] of runs.entries()) {
      if (left.chain.polygon.length >= 3) {
        const gap = distance(endPoint(left, 'first'), endPoint(left, 'last'))
        if (gap <= (best?.gap ?? maxGapMm)) best = { left, leftEnd: 'last', right: left, rightEnd: 'first', gap }
      }
      for (const right of runs.slice(index + 1)) {
        for (const leftEnd of ['last', 'first'] as const) {
          for (const rightEnd of ['first', 'last'] as const) {
            const gap = distance(endPoint(left, leftEnd), endPoint(right, rightEnd))
            if (gap <= maxGapMm && (!best || gap < best.gap)) best = { left, leftEnd, right, rightEnd, gap }
          }
        }
      }
    }
    if (!best) break
    const { left, leftEnd, right, rightEnd } = best
    runs = runs.filter((run) => run !== left && run !== right)
    if (left === right) {
      const { openings: found, ...chain } = closed(left)
      if (meanWidth(chain) > maxGapMm) {
        result.push(chain)
        openings.push(...found)
      } else {
        // Two cuts lying side by side, not the two sides of a piece.
        result.push(...left.parts)
      }
    } else {
      runs.push(join(left, leftEnd, right, rightEnd))
    }
  }

  // What is left stays open. Say how far each loose end is from the nearest
  // other one, which is the side that has to be moved or drawn. Two ends that
  // are each other's nearest are one opening, in the outline of both.
  for (const run of runs) {
    result.push(...run.parts)
    for (const end of ['first', 'last'] as const) {
      const start = endPoint(run, end)
      const others = runs.flatMap((other) =>
        (['first', 'last'] as const)
          .filter((otherEnd) => other !== run || otherEnd !== end)
          .map((otherEnd) => endPoint(other, otherEnd)))
      const nearest = others.reduce((left, right) => (distance(start, right) < distance(start, left) ? right : left))
      const same = openings.find((entry) => !entry.bridged && entry.start === nearest && entry.end === start)
      if (same) {
        same.shapeIds = [...new Set([...same.shapeIds, ...run.chain.shapeIds])]
      } else {
        openings.push({ ...opening(start, nearest), shapeIds: run.chain.shapeIds, bridged: false })
      }
    }
  }
  return { chains: result, openings }
}

/** Whether an opening that was not bridged is a hole in an outline, not the end of a loose line. */
export function isNearlyClosed(opening: OutlineOpening, chains: readonly OutlineChain[]) {
  const lengthMm = chains
    .filter((chain) => chain.shapeIds.some((shapeId) => opening.shapeIds.includes(shapeId)))
    .flatMap(({ polygon }) => polygon.slice(1).map((point, index) => distance(point, polygon[index])))
    .reduce((sum, length) => sum + length, 0)
  return opening.gapMm > 0 && opening.gapMm <= lengthMm * NEARLY_CLOSED_SHARE
}
