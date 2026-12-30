/**
 * Pieces with an edge folded under.
 *
 * The pattern keeps the piece flat, turned part included, as that is how it is
 * cut. Finished, the piece ends at the fold. What is laid out, sewn and filled is
 * therefore the finished outline, and the turned part is remembered beside it.
 */

import { pointInPolygon } from '@atelier/geometry'
import type { FoldLine, PatternPiece, Point } from '../cad/cad-types'
import type { OutlineChain } from '../ops/outline-detection'
import { boundsFromPolygon, buildEdges, buildPieceMeshes, type PieceMeshData, type PieceShapeSegment, type TurnedEdge } from './piece-mesh-data'

const ON_LINE_MM = 1e-4
const LEAST_DEPTH_MM = 1

type Corner = { point: Point; off: number }

/** The loop with a corner wherever it crosses the line, and which edge of the loop every new edge was. */
function cutLoop(loop: readonly Point[], offOf: (point: Point) => number) {
  const corners: Corner[] = []
  const source: number[] = []
  loop.forEach((point, index) => {
    const next = loop[(index + 1) % loop.length]
    const [here, there] = [point, next].map((at) => { const off = offOf(at); return Math.abs(off) <= ON_LINE_MM ? 0 : off })
    corners.push({ point, off: here })
    source.push(index)
    if (here * there < 0) {
      const share = here / (here - there)
      corners.push({ point: { x: point.x + (next.x - point.x) * share, y: point.y + (next.y - point.y) * share }, off: 0 })
      source.push(index)
    }
  })
  /** Corners on the line where the loop goes on to its other side. */
  const crossings = corners.flatMap(({ off }, index) => {
    if (off !== 0) return []
    const away = (step: number) => {
      for (let count = 1; count < corners.length; count += 1) {
        const { off: found } = corners[(index + step * count + corners.length * count) % corners.length]
        if (found !== 0) return found
      }
      return 0
    }
    const [before, after] = [away(-1), away(1)]
    // Of a stretch along the line, only its last corner counts.
    return before * after < 0 && corners[(index + 1) % corners.length].off !== 0 ? [index] : []
  })
  return { corners, source, crossings }
}

/** The part of a cut loop from one crossing to the next, both ends included. */
function run({ corners, source }: ReturnType<typeof cutLoop>, from: number, to: number) {
  const count = (to - from + corners.length) % corners.length
  const indices = Array.from({ length: count + 1 }, (_, step) => (from + step) % corners.length)
  return { points: indices.map((index) => corners[index].point), source: indices.slice(0, -1).map((index) => source[index]), off: indices.reduce((sum, index) => sum + corners[index].off, 0) }
}

const areaOf = (loop: readonly Point[]) => Math.abs(loop.reduce((sum, a, index) => {
  const b = loop[(index + 1) % loop.length]
  return sum + a.x * b.y - b.x * a.y
}, 0)) / 2

/** The piece as it is with one edge turned, or null when the fold does not go from edge to edge once. */
function turnOne(mesh: PieceMeshData, fold: FoldLine): PieceMeshData | null {
  const length = Math.hypot(fold.end.x - fold.start.x, fold.end.y - fold.start.y)
  if (length < 1) return null
  const along = { x: (fold.end.x - fold.start.x) / length, y: (fold.end.y - fold.start.y) / length }
  const offOf = ({ x, y }: Point) => along.x * (y - fold.start.y) - along.y * (x - fold.start.x)
  const atOf = ({ x, y }: Point) => along.x * (x - fold.start.x) + along.y * (y - fold.start.y)

  const outline = cutLoop(mesh.outer, offOf)
  if (outline.crossings.length !== 2) return null
  const [first, second] = outline.crossings
  const parts = [run(outline, first, second), run(outline, second, first)]
  const [kept, turned] = areaOf(parts[0].points) >= areaOf(parts[1].points) ? parts : [parts[1], parts[0]]
  const side = Math.sign(kept.off)
  const depthMm = Math.max(...turned.points.map((point) => -side * offOf(point)))
  if (side === 0 || depthMm < LEAST_DEPTH_MM) return null
  const [end, start] = [kept.points[0], kept.points[kept.points.length - 1]]
  const [low, high] = [atOf(start), atOf(end)].sort((a, b) => a - b)
  if (Math.min(high, length) - Math.max(low, 0) < (high - low) / 2) return null

  // Cut-outs over the fold open the finished edge there.
  const holes: Point[][] = []
  const notches: Point[][] = []
  for (const hole of mesh.holes) {
    const cut = cutLoop(hole, offOf)
    if (cut.crossings.length === 0) {
      if (side * offOf(hole[0]) > 0) holes.push(hole)
      continue
    }
    if (cut.crossings.length !== 2) return null
    const halves = [run(cut, cut.crossings[0], cut.crossings[1]), run(cut, cut.crossings[1], cut.crossings[0])]
    const { points } = halves.find(({ off }) => off * side > 0)!
    const isForward = (atOf(points[points.length - 1]) - atOf(points[0])) * (atOf(end) - atOf(start)) > 0
    notches.push(isForward ? points : [...points].reverse())
  }
  const fromStart = (point: Point) => Math.abs(atOf(point) - atOf(start))
  notches.sort((a, b) => fromStart(a[0]) - fromStart(b[0]))

  const outer = [...kept.points, ...notches.flat()]
  const shapeOf = (edge: number) => mesh.shapeSegments.find(({ firstEdgeIndex, lastEdgeIndex }) => edge >= firstEdgeIndex && edge <= lastEdgeIndex)?.shapeId
  const segments = new Map<string, PieceShapeSegment>()
  for (let index = 0; index < kept.source.length;) {
    const shapeId = shapeOf(kept.source[index])
    let last = index
    while (last + 1 < kept.source.length && shapeOf(kept.source[last + 1]) === shapeId) last += 1
    const before = shapeId ? segments.get(shapeId) : undefined
    if (shapeId && (!before || before.lastEdgeIndex - before.firstEdgeIndex < last - index)) segments.set(shapeId, { shapeId, firstEdgeIndex: index, lastEdgeIndex: last })
    index = last + 1
  }
  const bounds = boundsFromPolygon(outer)!
  const edge: TurnedEdge = {
    foldId: fold.id, start, end, depthMm, way: { x: -along.y * side, y: along.x * side },
    under: fold.direction === 'valley' ? 'front' : 'back', radiusMm: fold.radiusMm ?? 0,
  }
  return {
    ...mesh, outer, holes, bounds, shapeSegments: [...segments.values()], edges: buildEdges(outer),
    center: { x: bounds.minX + bounds.width / 2, y: bounds.minY + bounds.height / 2 },
    turned: { outer: mesh.turned?.outer ?? mesh.outer, holes: mesh.turned?.holes ?? mesh.holes, edges: [...(mesh.turned?.edges ?? []), edge] },
  }
}

/** The finished piece, its edges turned. A fold that cannot be turned leaves it as it is. */
export function turnEdges(mesh: PieceMeshData, foldLines: readonly FoldLine[]): PieceMeshData {
  const isOn = ({ pieceId, start, end }: FoldLine) => (pieceId ? pieceId === mesh.pieceId
    : [0.1, 0.3, 0.5, 0.7, 0.9].filter((at) => pointInPolygon({ x: start.x + (end.x - start.x) * at, y: start.y + (end.y - start.y) * at }, mesh.outer)).length >= 3)
  return foldLines.filter((fold) => fold.turnsUnder && isOn(fold)).reduce((now, fold) => turnOne(now, fold) ?? now, mesh)
}

/** Where a point of the flat piece ends up on the finished one: mirrored at the fold where it is turned under. */
export function onFinished({ turned }: Pick<PieceMeshData, 'turned'>, point: Point): Point {
  return (turned?.edges ?? []).reduce((at, { start, way }) => {
    const off = (at.x - start.x) * way.x + (at.y - start.y) * way.y
    return off < 0 ? { x: at.x - 2 * off * way.x, y: at.y - 2 * off * way.y } : at
  }, point)
}

export const isTurnedUnder = ({ turned }: Pick<PieceMeshData, 'turned'>, point: Point) =>
  (turned?.edges ?? []).some(({ start, way }) => (point.x - start.x) * way.x + (point.y - start.y) * way.y < -0.01)

/** What joining pieces has to know of them: their outlines, and where drawn lines are once edges are turned. */
export const joinedShapes = (meshes: readonly PieceMeshData[]) => ({
  outlines: new Map(meshes.map((mesh) => [mesh.pieceId, mesh.outer])),
  finished: new Map(meshes.flatMap((mesh) => (mesh.turned ? [[mesh.pieceId, (point: Point) => onFinished(mesh, point)] as const] : []))),
})

/** Every piece as it is when made. */
export function buildFinishedMeshes(pieces: PatternPiece[], chainsByShapeId: Map<string, OutlineChain>, foldLines: readonly FoldLine[]) {
  return buildPieceMeshes(pieces, chainsByShapeId).map((mesh) => turnEdges(mesh, foldLines))
}
