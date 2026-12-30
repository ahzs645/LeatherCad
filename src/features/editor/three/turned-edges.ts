/**
 * An edge that is folded under, in 3D: one sheet, rolled over at its fold.
 *
 * What the turned part lies on is where the piece itself would lie without it, so
 * the front is pushed up there and comes back down past the turned part. At the
 * fold leather does not lie flat on itself. It keeps the round of its fold.
 */

import { meshSheet } from '@atelier/geometry'
import type { Vector3 } from 'three'
import type { PiecePlacement3D, Point } from '../cad/cad-types'
import type { PieceMeshData, TurnedEdge } from './piece-mesh-data'
import { shapedPlacement } from './shaped-placement'

/** The front comes down over this far past the edge of the turned part. */
const RAMP_MM = 8
/** The round of the fold is gone this far in from it. */
const ROUND_MM = 14
const smooth = (share: number) => { const t = Math.min(1, Math.max(0, share)); return t * t * (3 - 2 * t) }

/** From the middle of the turned part to the middle of the leather over it, so far in from the fold. */
export function riseOver({ depthMm, radiusMm }: Pick<TurnedEdge, 'depthMm' | 'radiusMm'>, thicknessMm: number, inMm: number) {
  const round = Math.max(0, 2 * radiusMm - thicknessMm) * smooth(1 - inMm / Math.min(ROUND_MM, Math.max(depthMm, 1)))
  return (thicknessMm + round) * smooth(1 - (inMm - depthMm) / RAMP_MM)
}

export function turnedPlacement(mesh: PieceMeshData, params: {
  thicknessMm: number
  /** Where the leather of the finished piece is, in mm, so far above its middle towards its own front. */
  leather: (point: Point, heightMm: number) => Vector3 | null
  /** Lies on something on that side, which holds the turned part up. */
  liesOn: (edge: TurnedEdge) => boolean
  /** How far what is in the pocket already holds the leather off the turned part, or off what is under it. */
  liftedMm?: (point: Point) => number
}): PiecePlacement3D | null {
  const { turned } = mesh
  if (!turned) return null
  const { thicknessMm, leather, liesOn, liftedMm = () => 0 } = params
  const inside = ({ start, way }: TurnedEdge, point: Point) => (point.x - start.x) * way.x + (point.y - start.y) * way.y
  /** All of a turned edge beside where it is turned, and none of it further along than leather takes to come down. */
  const besideIt = ({ start, end }: TurnedEdge, point: Point) => {
    const length = Math.hypot(end.x - start.x, end.y - start.y)
    const along = ((point.x - start.x) * (end.x - start.x) + (point.y - start.y) * (end.y - start.y)) / length
    return smooth(1 - Math.max(-along, along - length, 0) / RAMP_MM)
  }
  // Where two turned edges meet, the leather over both follows the higher.
  const apartAt = (under: TurnedEdge['under'], point: Point) => Math.max(liftedMm(point), ...turned.edges.filter((edge) => edge.under === under)
    .map((edge) => riseOver(edge, thicknessMm, inside(edge, point)) * besideIt(edge, point)))
  const edges = turned.edges.map((edge) => {
    const up = edge.under === 'back' ? 1 : -1
    const isHeld = liesOn(edge)
    const middle = { x: (edge.start.x + edge.end.x) / 2 + edge.way.x, y: (edge.start.y + edge.end.y) / 2 + edge.way.y }
    return {
      ...edge, inside: (point: Point) => inside(edge, point), beside: (point: Point) => besideIt(edge, point),
      // Half round the fold the leather is as long as half its circle.
      halfRound: (Math.PI / 4) * apartAt(edge.under, middle),
      upper: (point: Point) => leather(point, up * ((isHeld ? apartAt(edge.under, point) : 0) - liftedMm(point))),
      lower: (point: Point) => leather(point, up * ((isHeld ? 0 : -apartAt(edge.under, point)) - liftedMm(point))),
    }
  })
  const size = Math.min(mesh.bounds.width, mesh.bounds.height)
  const { rest, triangles } = meshSheet({
    outer: turned.outer, holes: turned.holes, spacing: Math.max(2.5, size / 14),
    lines: edges.flatMap(({ start, end, way, halfRound }) => [-1, -0.6, -0.2, 0.2, 0.6, 1].map((at) => {
      const moved = ({ x, y }: Point) => ({ x: x + way.x * halfRound * at, y: y + way.y * halfRound * at })
      return [moved(start), moved(end)] as const
    })),
  })
  const place = (point: Point): Vector3 | null => {
    // How far round its fold each edge has a point, from 1 inside the piece to -1 right under it.
    const edge = edges.reduce((best, entry) => (entry.inside(point) / entry.halfRound < best.inside(point) / best.halfRound ? entry : best))
    const u = edge.inside(point)
    const at = (mm: number): Point => ({ x: point.x + edge.way.x * (mm - u), y: point.y + edge.way.y * (mm - u) })
    const { halfRound } = edge
    if (u >= halfRound) return edge.upper(point)
    if (u <= -halfRound) return edge.lower(at(-u))
    const share = u > 0 ? edge.beside(point) : 1
    if (share <= 0) return edge.upper(point)
    const [top, bottom, further] = [edge.upper(at(halfRound)), edge.lower(at(halfRound)), edge.upper(at(halfRound + 1))]
    if (!top || !bottom || !further) return null
    const middle = top.clone().lerp(bottom, 0.5)
    const spoke = top.clone().sub(middle)
    const out = top.clone().sub(further)
    out.addScaledVector(spoke, -out.dot(spoke) / Math.max(spoke.lengthSq(), 1e-9)).normalize()
    const turn = (u / halfRound) * (Math.PI / 2)
    const rolled = middle.addScaledVector(spoke, Math.sin(turn)).addScaledVector(out, Math.cos(turn) * spoke.length())
    if (share >= 1) return rolled
    return edge.upper(point)?.lerp(rolled, share) ?? null
  }
  const positions = new Float64Array((rest.length / 2) * 3)
  for (let index = 0; index < rest.length / 2; index += 1) {
    const at = place({ x: rest[index * 2], y: rest[index * 2 + 1] })
    if (!at) return null
    positions.set([at.x, at.y, at.z], index * 3)
  }
  const facingUp = triangles.map((_, index, all) => all[index - (index % 3) + (2 - (index % 3))])
  return shapedPlacement(mesh, { rest, triangles: facingUp, positions })
}
