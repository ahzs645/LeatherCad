/**
 * Fold an assembly until its seams meet.
 *
 * A net closes at the angle its pieces were cut for: a boxed gusset at 90
 * degrees, a pocket on its panel at 180. Rather than ask the maker which, try
 * the whole range and keep the angle that leaves the least open.
 */

import type { SeamConnection } from '../cad/cad-types'
import { measureSeamGaps, widestSeamGap, type SeamGap } from '../assembly/seam-gaps'
import type { PieceMeshData } from './piece-mesh-data'
import { poseFromPlacement, posedPiece } from './piece-pose'
import {
  solveSeamDrivenPlacements,
  type SeamDrivenPlacementOptions,
  type SeamDrivenPlacementResult,
} from './seam-driven-placement'

export const ASSEMBLY_ANGLE_STEP_DEG = 5

/** Seam gaps of pieces standing where these placements put them. */
export function gapsForPlacements(params: {
  pieceMeshes: PieceMeshData[]
  seamConnections: SeamConnection[]
  thicknessMm: number
  placements: SeamDrivenPlacementResult['placements']
}): SeamGap[] {
  const meshById = new Map(params.pieceMeshes.map((mesh) => [mesh.pieceId, mesh]))
  const poses = new Map(params.placements.flatMap((placement) => {
    const mesh = meshById.get(placement.pieceId)
    return mesh ? [[placement.pieceId, posedPiece(poseFromPlacement(mesh, placement))] as const] : []
  }))
  return measureSeamGaps({ ...params, place: (pieceId, point) => poses.get(pieceId)?.point(point) ?? null })
}

/** The angle that leaves the least open, and the seams it still cannot shut. */
export function findClosingAngle(params: {
  pieceMeshes: PieceMeshData[]
  seamConnections: SeamConnection[]
  options: Omit<SeamDrivenPlacementOptions, 'assemblyAngleDeg'>
}): { angleDeg: number; stillOpen: SeamGap[] } {
  const { pieceMeshes, seamConnections, options } = params
  const thicknessMm = options.materialThicknessMm ?? 0
  // Pieces with creases of their own close by those, which only the drape knows.
  const rigid = seamConnections.filter((connection) =>
    ![connection.from.pieceId, connection.to.pieceId].some((pieceId) => options.foldedPieceIds?.has(pieceId)))
  const measured = rigid.length > 0 ? rigid : seamConnections

  let best = { angleDeg: 0, stillOpen: [] as SeamGap[], widestMm: Infinity }
  for (let angleDeg = 0; angleDeg <= 180; angleDeg += ASSEMBLY_ANGLE_STEP_DEG) {
    const { placements } = solveSeamDrivenPlacements({
      pieceMeshes,
      seamConnections,
      options: { ...options, assemblyAngleDeg: angleDeg },
    })
    const gaps = gapsForPlacements({ pieceMeshes, seamConnections: measured, thicknessMm, placements })
    const stillOpen = gaps.filter((gap) => !gap.closed)
    const widestMm = widestSeamGap(gaps)?.gapMm ?? 0
    const fewer = stillOpen.length - best.stillOpen.length
    if (best.widestMm === Infinity || fewer < 0 || (fewer === 0 && widestMm < best.widestMm - 0.01)) {
      best = { angleDeg, stillOpen, widestMm }
    }
  }
  return { angleDeg: best.angleDeg, stillOpen: best.stillOpen }
}
