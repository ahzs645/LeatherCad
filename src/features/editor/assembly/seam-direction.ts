/**
 * Which way two sewn edges of one piece run against each other.
 *
 * Where a click lands says which end of an edge was meant, and near its middle
 * that is a coin toss. But when the two sides share a corner, as at a dart or the
 * foot of a gusset, there is nothing to choose: the corner is one point of the
 * leather, so it has to be sewn to itself.
 */

import type { Point, SeamConnection } from '../cad/cad-types'
import type { PieceMeshData } from '../three/piece-mesh-data'
import { resolveSeamSide, sampleSide, stretchPoint, type ResolvedSeamSide } from './seam-geometry'
import { resolveSeamSpans, withMirroredSingleRefs } from './seam-spans'

const SAME_POINT_MM = 0.5

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

/** The seam, turned if need be so that corners both sides share meet themselves. */
export function keepSharedCorners(seam: SeamConnection, pieceMeshes: readonly PieceMeshData[]): SeamConnection {
  const meshById = new Map(pieceMeshes.map((mesh) => [mesh.pieceId, mesh]))
  const [from, to] = [resolveSeamSpans(seam, 'from'), resolveSeamSpans(seam, 'to')]
  if (new Set([...from, ...to].map(({ pieceId }) => pieceId)).size !== 1) return seam

  /** Shared corners that meet themselves, less those that meet something else. */
  const score = (fromSide: ResolvedSeamSide, toSide: ResolvedSeamSide, reversed: boolean) => {
    const corners = (side: ResolvedSeamSide) => {
      let along = 0
      return side.stretches.flatMap((stretch) => {
        const ends = [{ along, point: stretchPoint(stretch, stretch.t0) }, { along: along + stretch.lengthMm, point: stretchPoint(stretch, stretch.t1) }]
        along += stretch.lengthMm
        return ends
      })
    }
    const partners = corners(toSide)
    return corners(fromSide).reduce((sum, { along, point }) => {
      if (!partners.some((other) => apart(other.point, point) < SAME_POINT_MM)) return sum
      const share = along / fromSide.lengthMm
      const met = sampleSide(toSide.stretches, toSide.lengthMm * (reversed ? 1 - share : share))
      return sum + (apart(stretchPoint(met.stretch, met.t), point) < SAME_POINT_MM ? 1 : -1)
    }, 0)
  }

  const orders = <T,>(spans: T[]) => (spans.length > 1 ? [spans, [...spans].reverse()] : [spans])
  const asPicked = seam.reversed !== false
  let best: { from: typeof from; to: typeof to; reversed: boolean; score: number } | null = null
  // What was picked comes first, and only a better one replaces it.
  for (const reversed of [asPicked, !asPicked]) {
    for (const fromSpans of orders(from)) {
      for (const toSpans of orders(to)) {
        const [fromSide, toSide] = [resolveSeamSide(meshById, fromSpans), resolveSeamSide(meshById, toSpans)]
        if (!fromSide || !toSide) return seam
        const next = score(fromSide, toSide, reversed)
        if (!best || next > best.score) best = { from: fromSpans, to: toSpans, reversed, score: next }
      }
    }
  }
  if (!best || (best.reversed === asPicked && best.from === from && best.to === to)) return seam
  return withMirroredSingleRefs({ ...seam, reversed: best.reversed }, best.from, best.to)
}
