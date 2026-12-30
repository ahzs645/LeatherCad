/**
 * Bend leather both ways until its seams meet.
 *
 * Where no roll, wrap or crease shuts an assembly, every piece becomes a mesh and
 * the engine bends them all at once, stretching them as little as the seams allow.
 * It starts from wherever the pieces were placed, on a coarse mesh, and finishes on
 * a finer one. The leather that comes back is measured, not assumed: how far each
 * seam is still open, and how far the leather had to stretch or gather to get there.
 */

import { meshSheet, SurfaceMap, type SheetMesh } from '@atelier/geometry'
import { joinSheets, type JoinPoint, type JoinSeam, type JoinSheetsResult } from '@atelier/sim'
import { Matrix4, Quaternion, Vector3 } from 'three'
import type { Point, SeamConnection } from '../cad/cad-types'
import { resolveConnectionSide, sampleSide, stretchPoint, type ResolvedSeamSide } from '../assembly/seam-geometry'
import { dartTip, signedArea, type CreaseLine } from './crease-inference'
import type { PieceMeshData } from './piece-mesh-data'
import { posedPiece, type PiecePose } from './piece-pose'

/** Vertices to aim for over the whole assembly, and the finest mesh worth having. */
const COARSE_VERTICES = 400
const FINE_VERTICES = 1300
const FINEST_MM = 3
/** A crease that ends up flatter than this was not needed. */
const FLAT_CREASE_DEG = 15

/** A line leather may fold along. One drawn by hand is there whatever comes of it. */
export type SheetCrease = CreaseLine & { drawn?: boolean }

export type JoinedPiece = {
  pieceId: string
  rest: Float64Array
  triangles: Uint32Array
  positions: Float64Array
  creases: Array<SheetCrease & { turnDeg: number }>
}

export type LeatherStrain = {
  pieceId: string
  point: Point
  /** Length on the form over length as cut. */
  ratio: number
}

export type SeamJoin = {
  pieces: JoinedPiece[]
  stretched: LeatherStrain
  gathered: LeatherStrain
  /** Places where leather passes through leather. */
  crossings: number
  widestMm: number
}

/**
 * Whether each piece shows its front or its back on the outside, from the way its
 * seams run: edges sewn against each other keep both fronts on one side.
 */
export function outsideFaces(pieceMeshes: PieceMeshData[], seamConnections: SeamConnection[]): Map<string, 1 | -1> {
  const meshById = new Map(pieceMeshes.map((mesh) => [mesh.pieceId, mesh]))
  const links = seamConnections.flatMap((seam) => {
    const [from, to] = (['from', 'to'] as const).map((side) => resolveConnectionSide(meshById, seam, side)?.pieceIds ?? [])
    return from.length > 0 && to.length > 0 && seam.kind !== 'aligned' ? [{ from, to, opposed: seam.reversed !== false }] : []
  })
  const faces = new Map<string, 1 | -1>()
  const area = (mesh: PieceMeshData) => signedArea(mesh.outer)
  for (const start of [...pieceMeshes].sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)))) {
    if (faces.has(start.pieceId)) continue
    faces.set(start.pieceId, 1)
    for (let grew = true; grew; ) {
      grew = false
      for (const { from, to, opposed } of links) {
        for (const a of from) {
          for (const b of to) {
            const [known, unknown] = faces.has(a) ? [a, b] : [b, a]
            if (!faces.has(known) || faces.has(unknown)) continue
            const sameWinding = Math.sign(area(meshById.get(a)!)) === Math.sign(area(meshById.get(b)!))
            faces.set(unknown, (opposed === sameWinding ? 1 : -1) * faces.get(known)! as 1 | -1)
            grew = true
          }
        }
      }
    }
  }
  return faces
}

export function joinLeather(params: {
  pieceMeshes: PieceMeshData[]
  seamConnections: SeamConnection[]
  poses: ReadonlyMap<string, PiecePose>
  creases: ReadonlyMap<string, SheetCrease[]>
  thicknessMm: number
}): { coarse: () => SeamJoin; refine: (coarse: SeamJoin) => SeamJoin } {
  const { seamConnections, poses, creases, thicknessMm } = params
  const pieceMeshes = params.pieceMeshes.filter((mesh) => poses.has(mesh.pieceId))
  const areaMm2 = pieceMeshes.reduce((sum, mesh) => sum + Math.abs(signedArea(mesh.outer)), 0)
  const spacingFor = (vertices: number) => Math.max(FINEST_MM, Math.sqrt(areaMm2 / vertices / 0.866))
  const faces = outsideFaces(pieceMeshes, seamConnections)

  const solve = (
    spacing: number,
    creasesOf: (pieceId: string) => SheetCrease[],
    place: (mesh: PieceMeshData, index: number) => (point: Point) => readonly number[],
    refine: boolean,
  ): SeamJoin => {
    const sheets = pieceMeshes.map((mesh, index) => {
      const lines = creasesOf(mesh.pieceId)
      const flat = meshSheet({
        outer: mesh.outer, holes: mesh.holes, spacing, lines: lines.map(({ start, end }) => [start, end] as const),
      })
      const at = place(mesh, index)
      const positions = Float64Array.from(verticesOf(flat).flatMap((point) => [...at(point)]))
      // The page's y runs down it, so anticlockwise on the page faces the bench.
      return { mesh, flat, lines, triangles: turnedOver(flat.triangles), positions, creases: flat.lines.flat() }
    })
    const sign = openSide(sheets.map(({ mesh, triangles, positions }) => ({
      face: faces.get(mesh.pieceId) ?? 1, triangles, positions,
    })))
    const result = joinSheets({
      sheets: sheets.map(({ mesh, flat, triangles, positions, creases: folds }) => ({
        rest: flat.rest, triangles, positions, creases: folds, outward: (faces.get(mesh.pieceId) ?? 1) * sign,
      })),
      seams: seamConnections.flatMap((seam) => seamPairs(pieceMeshes, seam, spacing / 2)),
      thickness: thicknessMm,
      refine,
    })
    const pieces = sheets.map(({ mesh, flat, lines, triangles }, index): JoinedPiece => ({
      pieceId: mesh.pieceId,
      rest: flat.rest,
      triangles,
      positions: result.positions[index],
      creases: lines.map((line, at) => ({ ...line, turnDeg: creaseTurnDeg(flat.lines[at], triangles, result.positions[index]) })),
    }))
    return { pieces, ...strainOf(result, sheets, puckersOf(pieceMeshes, seamConnections)), crossings: result.crossings, widestMm: Math.max(0, ...result.seamGaps) }
  }

  return {
    coarse: () => solve(
      spacingFor(COARSE_VERTICES),
      (pieceId) => creases.get(pieceId) ?? [],
      (mesh) => {
        const pose = posedPiece(poses.get(mesh.pieceId)!)
        return (point) => pose.point(point).toArray()
      },
      false,
    ),
    refine: (coarse) => solve(
      spacingFor(FINE_VERTICES),
      (pieceId) => coarse.pieces.find((piece) => piece.pieceId === pieceId)!.creases
        .filter(({ drawn, turnDeg }) => drawn || Math.abs(turnDeg) >= FLAT_CREASE_DEG),
      (_, index) => {
        const surface = new SurfaceMap(coarse.pieces[index])
        return (point) => surface.frame((surface.locate(point) ?? surface.locateNearest(point))!).position
      },
      true,
    ),
  }
}

function verticesOf({ rest }: Pick<SheetMesh, 'rest'>): Point[] {
  return Array.from({ length: rest.length / 2 }, (_, index) => ({ x: rest[index * 2], y: rest[index * 2 + 1] }))
}

function turnedOver(triangles: Uint32Array) {
  return triangles.map((_, index, all) => all[index - (index % 3) + (2 - (index % 3))])
}

/** 1 when the faces that belong outside already are, on the form as placed, else -1. */
function openSide(sheets: Array<{ face: number; triangles: Uint32Array; positions: Float64Array }>) {
  const middle = [0, 0, 0]
  let count = 0
  for (const { positions } of sheets) {
    positions.forEach((value, index) => { middle[index % 3] += value })
    count += positions.length / 3
  }
  const at = new Vector3(...middle).divideScalar(Math.max(1, count))
  let volume = 0
  let reach = 0
  for (const { face, triangles, positions } of sheets) {
    for (let t = 0; t < triangles.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map((corner) =>
        new Vector3().fromArray(positions, triangles[t + corner] * 3).sub(at))
      volume += face * a.dot(b.clone().cross(c))
      reach += b.clone().sub(a).cross(c.clone().sub(a)).length()
    }
  }
  // Flat on the bench there is no inside yet, and the fronts go outside.
  return volume < -1e-3 * reach ? -1 : 1
}

function seamPairs(pieceMeshes: PieceMeshData[], seam: SeamConnection, stepMm: number): JoinSeam[] {
  if (seam.kind === 'aligned') return []
  const meshById = new Map(pieceMeshes.map((mesh) => [mesh.pieceId, mesh]))
  const [from, to] = [resolveConnectionSide(meshById, seam, 'from'), resolveConnectionSide(meshById, seam, 'to')]
  if (!from || !to) return []
  const steps = Math.max(2, Math.ceil(Math.max(from.lengthMm, to.lengthMm) / stepMm))
  const at = (side: ResolvedSeamSide, share: number): JoinPoint => {
    const { stretch, t } = sampleSide(side.stretches, side.lengthMm * share)
    return {
      sheet: pieceMeshes.findIndex((mesh) => mesh.pieceId === stretch.pieceId),
      point: stretchPoint(stretch, t),
    }
  }
  return [Array.from({ length: steps + 1 }, (_, index) => {
    const share = index / steps
    return [at(from, share), at(to, seam.reversed === false ? share : 1 - share)] as const
  })]
}

/**
 * Leather this many openings from an open tip puckers into it. Measured on darts of
 * many sizes: past that the leather lies as calm as round a sharp tip.
 */
const PUCKER_OPENINGS = 2

type Pucker = { pieceId: string; point: Point; reachMm: number }

/** Where darts with a rounded or drilled tip pucker: what the opening there is cut for, and no strain on the piece. */
function puckersOf(pieceMeshes: PieceMeshData[], seamConnections: SeamConnection[]): Pucker[] {
  const meshById = new Map(pieceMeshes.map((mesh) => [mesh.pieceId, mesh]))
  return seamConnections.flatMap((seam) => {
    const tip = dartTip(meshById, seam)
    return tip && tip.openMm > 0.01 ? [{ pieceId: seam.from.pieceId, point: tip.point, reachMm: tip.openMm * PUCKER_OPENINGS }] : []
  })
}

/** The most the leather stretches and gathers anywhere but in the pucker at the tip of a dart. */
function strainOf(
  { stretch }: JoinSheetsResult,
  sheets: Array<{ mesh: PieceMeshData; flat: SheetMesh; triangles: Uint32Array }>,
  puckers: Pucker[],
) {
  const calm = (): LeatherStrain => ({ pieceId: sheets[0]?.mesh.pieceId ?? '', point: { x: 0, y: 0 }, ratio: 1 })
  let [stretched, gathered] = [calm(), calm()]
  sheets.forEach(({ mesh: { pieceId }, flat, triangles }, index) => {
    const own = puckers.filter((pucker) => pucker.pieceId === pieceId)
    for (let t = 0; t < triangles.length; t += 3) {
      const mean = (axis: number) => [0, 1, 2].reduce((sum, corner) => sum + flat.rest[triangles[t + corner] * 2 + axis], 0) / 3
      const point = { x: mean(0), y: mean(1) }
      if (own.some((pucker) => Math.hypot(point.x - pucker.point.x, point.y - pucker.point.y) < pucker.reachMm)) continue
      const [large, small] = [stretch[index][(t / 3) * 2], stretch[index][(t / 3) * 2 + 1]]
      if (large > stretched.ratio) stretched = { pieceId, point, ratio: large }
      if (small < gathered.ratio) gathered = { pieceId, point, ratio: small }
    }
  })
  return { stretched, gathered }
}

/** Mean turn of the leather over a run of edges, away from the front below 0. */
function creaseTurnDeg(edges: Array<[number, number]>, triangles: Uint32Array, positions: Float64Array) {
  const at = (vertex: number) => new Vector3().fromArray(positions, vertex * 3)
  const across = new Map<string, number[]>()
  for (let t = 0; t < triangles.length; t += 3) {
    for (let corner = 0; corner < 3; corner += 1) {
      const [a, b, c] = [0, 1, 2].map((step) => triangles[t + ((corner + step) % 3)])
      across.set(`${a}:${b}`, [c])
    }
  }
  let turn = 0
  let length = 0
  for (const [a, b] of edges) {
    const [left, right] = [across.get(`${a}:${b}`)?.[0], across.get(`${b}:${a}`)?.[0]]
    if (left === undefined || right === undefined) continue
    const along = at(b).sub(at(a))
    const first = along.clone().cross(at(left).sub(at(a))).normalize()
    const second = at(right).sub(at(a)).cross(along).normalize()
    const angle = Math.atan2(first.clone().cross(second).dot(along.clone().normalize()), first.dot(second))
    turn += angle * along.length()
    length += along.length()
  }
  return length > 0 ? (turn / length) * (180 / Math.PI) : 0
}

/**
 * The turn and move that carry a flat piece closest to where its leather went, so
 * that what is left over is only its shape.
 */
export function closestPlacement(piece: Pick<JoinedPiece, 'rest' | 'positions'>) {
  const count = piece.rest.length / 2
  const [flatMiddle, posedMiddle] = [new Vector3(), new Vector3()]
  const flatAt = (index: number) => new Vector3(piece.rest[index * 2], 0, piece.rest[index * 2 + 1])
  const posedAt = (index: number) => new Vector3().fromArray(piece.positions, index * 3)
  for (let index = 0; index < count; index += 1) {
    flatMiddle.addScaledVector(flatAt(index), 1 / count)
    posedMiddle.addScaledVector(posedAt(index), 1 / count)
  }
  // Horn: the best rotation is the leading eigenvector of this 4x4, found by
  // powering its shifted form.
  const s = Array.from({ length: 3 }, () => [0, 0, 0])
  let size = 0
  for (let index = 0; index < count; index += 1) {
    const [p, q] = [flatAt(index).sub(flatMiddle).toArray(), posedAt(index).sub(posedMiddle).toArray()]
    for (let row = 0; row < 3; row += 1) for (let column = 0; column < 3; column += 1) s[row][column] += p[row] * q[column]
    size += Math.hypot(...p) * Math.hypot(...q)
  }
  const [[xx, xy, xz], [yx, yy, yz], [zx, zy, zz]] = s
  const matrix = [
    [xx + yy + zz, yz - zy, zx - xz, xy - yx],
    [yz - zy, xx - yy - zz, xy + yx, zx + xz],
    [zx - xz, xy + yx, yy - xx - zz, yz + zy],
    [xy - yx, zx + xz, yz + zy, zz - xx - yy],
  ]
  let vector = [1, 0.1, 0.2, 0.3]
  for (let step = 0; step < 400; step += 1) {
    const next = matrix.map((row, i) => row.reduce((sum, value, j) => sum + value * vector[j], 0) + size * vector[i])
    const length = Math.hypot(...next) || 1
    vector = next.map((value) => value / length)
  }
  const [w, x, y, z] = vector
  const turn = new Matrix4().makeRotationFromQuaternion(new Quaternion(x, y, z, w))
  return new Matrix4()
    .makeTranslation(posedMiddle)
    .multiply(turn)
    .multiply(new Matrix4().makeTranslation(-flatMiddle.x, 0, -flatMiddle.z))
}
