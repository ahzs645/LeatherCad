/** Leather that has been bent out of flat, written down as a placement and what shape it took. */

import { Matrix4, Quaternion, Vector3 } from 'three'
import { movePoint, rigidFit, type Vec3 } from '@atelier/geometry'
import type { PieceFit, PiecePlacement3D } from '../cad/cad-types'
import type { PieceMeshData } from './piece-mesh-data'
import { outlineKey, placementPivot, poseFromPlacement } from './piece-pose'
import { toPlacement } from './seam-driven-placement'

const round = (value: number) => Math.round(value * 100) / 100

export function matrixOf({ rotation, translation }: Pick<ReturnType<typeof rigidFit>, 'rotation' | 'translation'>) {
  const [[a, b, c], [d, e, f], [g, h, i]] = rotation
  const [x, y, z] = translation
  return new Matrix4().set(a, b, c, x, d, e, f, y, g, h, i, z, 0, 0, 0, 1)
}

export function shapedPlacement(
  mesh: PieceMeshData,
  leather: { rest: Float64Array; triangles: Uint32Array; positions: Float64Array },
): PiecePlacement3D {
  const { rest, triangles, positions } = leather
  const pivot = placementPivot(mesh)
  const pairs = Array.from({ length: rest.length / 2 }, (_, index): [Vec3, Vec3] => [
    [rest[index * 2], 0, rest[index * 2 + 1]],
    [positions[index * 3], positions[index * 3 + 1], positions[index * 3 + 2]],
  ])
  const motion = rigidFit(pairs)
  const placement = toPlacement(mesh.pieceId, { matrix: matrixOf(motion), bend: null }, pivot)
  // Back through the placement as it is written, so its rounding is taken up too.
  const local = poseFromPlacement(mesh, placement).matrix.clone().invert()
  const { rotation, translation } = rigidMotionOf(local)
  const fit: PieceFit = {
    outlineKey: outlineKey(mesh),
    drawnFolds: {},
    suggestedFolds: [],
    shape: {
      restMm: Array.from(rest, (value, at) => round(value - (at % 2 === 0 ? pivot.x : pivot.z))),
      positionsMm: pairs.flatMap(([, at]) =>
        movePoint({ rotation, translation }, at).map((value, axis) => round(value - [pivot.x, 0, pivot.z][axis]))),
      triangles: Array.from(triangles),
    },
  }
  return { ...placement, fit }
}

function rigidMotionOf(matrix: Matrix4): { rotation: [Vec3, Vec3, Vec3]; translation: Vec3 } {
  const e = matrix.elements
  return {
    rotation: [[e[0], e[4], e[8]], [e[1], e[5], e[9]], [e[2], e[6], e[10]]],
    translation: [e[12], e[13], e[14]],
  }
}

export const unplaced = (pieceId: string): PiecePlacement3D => ({
  pieceId,
  translationMm: { x: 0, y: 0, z: 0 },
  rotationDeg: { x: 0, y: 0, z: 0 },
  flipped: false,
})

/** The same placement, leather and all, turned and moved with the rest of what it is sewn to. */
export function movePlacement(mesh: PieceMeshData, placement: PiecePlacement3D, motion: Matrix4): PiecePlacement3D {
  const pivot = placementPivot(mesh)
  // A mirrored placement turns after it is mirrored, so the two parts are told apart.
  const turned = poseFromPlacement(mesh, { ...placement, flipped: false, fit: undefined, bend: undefined }).matrix
  const { translationMm, rotationDeg } = toPlacement(placement.pieceId, { matrix: motion.clone().multiply(turned), bend: null }, pivot)
  return { ...placement, translationMm, rotationDeg }
}

export function turnBetween(from: Vector3, to: Vector3) {
  return new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(from, to))
}
