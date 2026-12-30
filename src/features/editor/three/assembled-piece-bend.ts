/**
 * The leather of a piece its seams have bent: rolled round a base, creased round
 * the corners of a panel, arched between two tabs.
 *
 * Shaped like a settled fold drape, because that is what it is, the pose being
 * known rather than solved for. The shell, the stitching, the picking and the
 * seam overlays then need not care which of the two put the leather there.
 */

import { bentSheet, meshBentSheet, SurfaceMap } from '@atelier/geometry'
import type { PieceBend, Point } from '../cad/cad-types'
import { minimumBendRadiusMm } from './assembled-fold-bend'
import type { FoldDrapeResult } from './assembled-fold-drape'
import type { PieceMeshData } from './piece-mesh-data'
import { sheetBendFor } from './piece-pose'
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

/** Wind every triangle so that, lying flat, it faces up. Document y runs down the page. */
function facingUp(rest: ArrayLike<number>, triangles: readonly number[]) {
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
