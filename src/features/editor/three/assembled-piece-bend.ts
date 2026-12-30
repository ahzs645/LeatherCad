/**
 * The leather of a piece its seams have bent: rolled round a base, creased round
 * the corners of a panel, arched between two tabs.
 *
 * Shaped like a settled fold drape, because that is what it is, the pose being
 * known rather than solved for. The shell, the stitching, the picking and the
 * seam overlays then need not care which of the two put the leather there.
 */

import { bentSheet, meshBentSheet, meshSheet, SurfaceMap } from '@atelier/geometry'
import { Matrix4, Vector2, Vector3 } from 'three'
import type { FoldLine, PieceBend, Point } from '../cad/cad-types'
import { minimumBendRadiusMm } from './assembled-fold-bend'
import type { FoldDrapeResult } from './assembled-fold-drape'
import type { PieceMeshData } from './piece-mesh-data'
import { EASY_STRAIN } from './leather-limits'
import { splitPieceByFolds } from './assembled-fold-regions'
import { posedPiece, sheetBendFor, turningFolds } from './piece-pose'
import { BEND_STEP_RAD } from './seam-driven-placement'

export function bendPiece(params: {
  pieceMesh: Pick<PieceMeshData, 'outer' | 'holes'>
  bend: PieceBend
  thicknessMm: number
}): FoldDrapeResult {
  const { pieceMesh, thicknessMm } = params
  const bend = sheetBendFor(params.bend)
  const mesh = meshBentSheet({
    outer: pieceMesh.outer,
    holes: pieceMesh.holes,
    bend,
    maxTurn: BEND_STEP_RAD,
    creaseMargin: thicknessMm,
  })
  const { distance, place } = bentSheet(bend)
  const count = mesh.offsetScale.length
  const tightestMm = minimumBendRadiusMm(thicknessMm / 2, 0)
  const stressAt = (s: number) => {
    let from = bend.start
    let stress = 0
    for (const { length, turn } of bend.spans) {
      if (s >= from - 1e-6 && s <= from + length + 1e-6 && turn !== 0) {
        stress = Math.max(stress, length === 0 ? 1 : Math.min(1, (tightestMm * Math.abs(turn)) / length))
      }
      from += length
    }
    return stress
  }

  const stress = new Float32Array(count)
  for (let index = 0; index < count; index += 1) {
    stress[index] = stressAt(distance({ x: mesh.rest[index * 2], y: mesh.rest[index * 2 + 1] }))
  }

  const triangles = facingUp(mesh.rest, mesh.triangles)
  return {
    positions: new Float32Array(mesh.positions),
    restPositions: new Float32Array(mesh.rest),
    triangles,
    normals: new Float32Array(mesh.normals),
    boundaryLoops: mesh.boundaryLoops,
    thicknessScale: new Float32Array(mesh.offsetScale),
    stress,
    clash: new Float32Array(count),
    settled: true,
    creases: [],
    surface: new SurfaceMap({ rest: mesh.rest, triangles, positions: mesh.positions, normals: mesh.normals }),
    mapPoint: (point: Point) => {
      const [x, y, z] = place(point).position
      return { x, y, z }
    },
    mapNormal: (point: Point) => {
      const [x, y, z] = place(point).normal
      return { x, y, z }
    },
  }
}

/** Leather curved both ways, as it was solved. */
export function shapedPiece(surface: SurfaceMap): FoldDrapeResult {
  const { rest, triangles, positions, normals } = surface
  const count = rest.length / 2
  // Moving a vertex along the mean of its faces' normals thins the leather at a
  // crease, so there it moves further.
  const leastFacing = new Float32Array(count).fill(1)
  const stress = new Float32Array(count)
  for (let at = 0; at < triangles.length; at += 3) {
    const corners = [triangles[at], triangles[at + 1], triangles[at + 2]]
    const [a, b, c] = corners.map((vertex) => new Vector3().fromArray(positions, vertex * 3))
    const face = b.clone().sub(a).cross(c.clone().sub(a)).normalize()
    const strain = Math.max(...corners.map((from, index) => {
      const to = corners[(index + 1) % 3]
      const cut = Math.hypot(rest[to * 2] - rest[from * 2], rest[to * 2 + 1] - rest[from * 2 + 1])
      const [p, q] = [[a, b, c][index], [a, b, c][(index + 1) % 3]]
      return cut > 0 ? Math.abs(p.distanceTo(q) / cut - 1) : 0
    }))
    for (const vertex of corners) {
      leastFacing[vertex] = Math.min(leastFacing[vertex], face.dot(new Vector3().fromArray(normals, vertex * 3)))
      stress[vertex] = Math.max(stress[vertex], Math.min(1, strain / EASY_STRAIN))
    }
  }
  const at = (point: Point) => surface.frame((surface.locate(point) ?? surface.locateNearest(point))!)
  return {
    positions: Float32Array.from(positions),
    restPositions: Float32Array.from(rest),
    triangles: Array.from(triangles),
    normals: Float32Array.from(normals),
    boundaryLoops: rimsOf(triangles),
    thicknessScale: leastFacing.map((facing) => 1 / Math.max(0.5, facing)),
    stress,
    clash: new Float32Array(count),
    settled: true,
    creases: [],
    surface,
    mapPoint: (point: Point) => {
      const [x, y, z] = at(point).position
      return { x, y, z }
    },
    mapNormal: (point: Point) => {
      const [x, y, z] = at(point).normal
      return { x, y, z }
    },
  }
}

/** Folds this close at their ends meet at a corner, such as the four round a box's base. */
const MEETING_MM = 2
/** Past this a fold lays leather on leather, and its bend has to have a size. */
const OPEN_FOLD_DEG = 135

/**
 * Leather folded along creases that meet: flat plates, sharp where they join.
 *
 * The drape gives every crease a bend of its own to roll through, and where creases
 * meet those overlap and pull the corner apart. Null when none do, unless `always`:
 * what lies on the leather has to be laid on the same form that Close seams worked out.
 */
export function creasedPlates(
  pieceMesh: Pick<PieceMeshData, 'outer' | 'holes'>,
  folds: readonly FoldLine[],
  thicknessMm: number,
  always = false,
): SurfaceMap | null {
  const turning = turningFolds(folds)
  const near = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y) < MEETING_MM
  const meet = turning.some((a, index) => turning.slice(index + 1).some((b) =>
    [a.start, a.end].some((end) => near(end, b.start) || near(end, b.end))))
  if (turning.length === 0 || !(meet || always) || turning.some((fold) => Math.abs(fold.angleDeg) > OPEN_FOLD_DEG)) return null

  const regions = splitPieceByFolds(pieceMesh.outer, turning)
  const lines = creaseLines(regions, thicknessMm)
  const size = sizeOf(pieceMesh.outer)
  const { rest, triangles } = meshSheet({ ...pieceMesh, lines, spacing: size / 16, tolerance: 0.05 })
  const sheet = posedPiece({ matrix: new Matrix4(), bend: null, regions })
  const positions: number[] = []
  for (let at = 0; at < rest.length; at += 2) positions.push(...sheet.point({ x: rest[at], y: rest[at + 1] }).toArray())
  return new SurfaceMap({ rest, triangles: facingUp(rest, Array.from(triangles)), positions })
}

function sizeOf(outer: readonly Point[]) {
  const [xs, ys] = [outer.map(({ x }) => x), outer.map(({ y }) => y)]
  return Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys))
}

/** Rows of mesh along each crease, so that the turn stays where it is. */
function creaseLines(regions: ReturnType<typeof splitPieceByFolds>, thicknessMm: number) {
  return regions.flatMap(({ polygon, hinges }) => {
    const hinge = hinges.at(-1)
    if (!hinge) return []
    // The crease runs as far as the plate does, however far it was drawn.
    const along = new Vector2(hinge.end.x - hinge.start.x, hinge.end.y - hinge.start.y).normalize()
    const shares = polygon.flatMap(({ x, y }) => {
      const from = new Vector2(x - hinge.start.x, y - hinge.start.y)
      return Math.abs(from.cross(along)) < 1e-3 ? [from.dot(along)] : []
    })
    if (shares.length < 2) return []
    const at = (share: number) => ({ x: hinge.start.x + along.x * share, y: hinge.start.y + along.y * share })
    const [start, end] = [at(Math.min(...shares)), at(Math.max(...shares))]
    // A narrow row of mesh each side keeps the turn, and its shading, at the crease.
    return [0, thicknessMm, -thicknessMm].map((aside) => [
      { x: start.x - along.y * aside, y: start.y + along.x * aside },
      { x: end.x - along.y * aside, y: end.y + along.x * aside },
    ] as const)
  })
}

/** Leather that has its form already, meshed again round openings cut in it since. */
export function withOpenings(surface: SurfaceMap, pieceMesh: Pick<PieceMeshData, 'outer' | 'holes'>, folds: readonly FoldLine[], thicknessMm: number): SurfaceMap {
  const lines = creaseLines(splitPieceByFolds(pieceMesh.outer, turningFolds(folds)), thicknessMm)
  const { rest, triangles } = meshSheet({ ...pieceMesh, lines, spacing: sizeOf(pieceMesh.outer) / 40, tolerance: 0.05 })
  const positions: number[] = []
  for (let at = 0; at < rest.length; at += 2) positions.push(...surface.frame(surface.locateNearest({ x: rest[at], y: rest[at + 1] })!).position)
  return new SurfaceMap({ rest, triangles: facingUp(rest, Array.from(triangles)), positions })
}

/** The edges only one triangle has, end to end. */
export function rimsOf(triangles: ArrayLike<number>) {
  const next = new Map<number, number>()
  const inner = new Set<string>()
  for (let at = 0; at < triangles.length; at += 3) {
    for (let corner = 0; corner < 3; corner += 1) {
      inner.add(`${triangles[at + ((corner + 1) % 3)]}:${triangles[at + corner]}`)
    }
  }
  for (let at = 0; at < triangles.length; at += 3) {
    for (let corner = 0; corner < 3; corner += 1) {
      const [from, to] = [triangles[at + corner], triangles[at + ((corner + 1) % 3)]]
      if (!inner.has(`${from}:${to}`)) next.set(from, to)
    }
  }
  const loops: number[][] = []
  for (const start of [...next.keys()]) {
    const loop: number[] = []
    for (let vertex: number | undefined = start; vertex !== undefined && next.has(vertex); ) {
      loop.push(vertex)
      const following: number = next.get(vertex)!
      next.delete(vertex)
      vertex = following
    }
    if (loop.length > 2) loops.push(loop)
  }
  return loops
}

/** Wind every triangle so that, lying flat, it faces up. Document y runs down the page. */
export function facingUp(rest: ArrayLike<number>, triangles: readonly number[]) {
  const wound = [...triangles]
  for (let at = 0; at < wound.length; at += 3) {
    const [a, b, c] = wound.slice(at, at + 3)
    const area =
      (rest[b * 2] - rest[a * 2]) * (rest[c * 2 + 1] - rest[a * 2 + 1]) -
      (rest[c * 2] - rest[a * 2]) * (rest[b * 2 + 1] - rest[a * 2 + 1])
    if (area > 0) {
      wound[at + 1] = c
      wound[at + 2] = b
    }
  }
  return wound
}
