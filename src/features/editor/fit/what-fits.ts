/** The pockets of a project, what has been put in them, and whether it still closes. */

import type { FaceJoin, FoldLine, PatternPiece, PiecePlacement3D, PocketContent, Point, SeamConnection, Shape, StitchHole } from '../cad/cad-types'
import type { ResolvedFaceJoin } from '../assembly/face-join-spots'
import { foldLinesForPiece } from '../three/assembled-fold-regions'
import { layOnFaces } from '../three/face-join-placement'
import type { PieceMeshData } from '../three/piece-mesh-data'
import { stacksIn, type Stack } from './contents'
import { findPockets, piecesLyingOn, type Lying, type Pocket } from './pockets'
import { backOnto, closingRoom, pocketHeight, type ClosedLeather, type ClosingReport } from './room'

export type WhatFits = {
  pockets: Pocket[]
  /** Every piece sewn down flat on another, pocket or not. */
  lying: Lying[]
  stacks: Stack[]
  closing: ClosingReport
  /** How high the leather of each pocket lies above its carrier when empty. */
  heightsMm: Map<string, number>
  /** Where the leather of a piece is once all is folded and shut. */
  leatherOf: (pieceId: string) => ClosedLeather | null
}

export type WhatFitsParams = {
  patternPieces: readonly PatternPiece[]
  pieceMeshes: PieceMeshData[]
  shapes: readonly Shape[]
  stitchHoles: readonly StitchHole[]
  foldLines: FoldLine[]
  piecePlacements3d: PiecePlacement3D[]
  seamConnections: SeamConnection[]
  faceJoins: readonly FaceJoin[]
  resolvedJoins: ResolvedFaceJoin[]
  thicknessMm: number
  contents: readonly PocketContent[]
}

export function whatFits(params: WhatFitsParams): WhatFits {
  const { patternPieces, pieceMeshes, foldLines, seamConnections, resolvedJoins, thicknessMm } = params
  const folds = new Map(pieceMeshes.flatMap((mesh) => {
    const piece = patternPieces.find(({ id }) => id === mesh.pieceId)
    return piece ? [[mesh.pieceId, foldLinesForPiece(piece, foldLines, mesh)] as const] : []
  }))
  const foldLinesOf = (pieceId: string) => folds.get(pieceId) ?? []
  const { leatherOf } = layOnFaces({
    pieceMeshes, seamConnections, thicknessMm, faceJoins: resolvedJoins.filter(({ opens }) => !opens), drawnFolds: folds, placements: params.piecePlacements3d,
    rigidOnly: true,
  })
  const meshById = new Map(pieceMeshes.map((mesh) => [mesh.pieceId, mesh]))
  const lying = piecesLyingOn({
    pieceMeshes, shapes: params.shapes, stitchHoles: params.stitchHoles, foldLinesOf, seamConnections, faceJoins: params.faceJoins, resolvedJoins,
    sideOf: (pieceId, ontoPieceId, onto) => {
      const [own, carrier, mesh] = [leatherOf(pieceId), leatherOf(ontoPieceId), meshById.get(pieceId)!]
      if (!own || !carrier) return null
      const on: Point = onto(mesh.center)
      const above = own.point(backOnto(onto, on)).sub(carrier.point(on)).dot(carrier.normal(on))
      // Sewn up in 3D the two lie face to face. Until then nobody knows which face it is.
      return Math.abs(above) < thicknessMm * 0.3 || Math.abs(above) > thicknessMm * 12 ? 'front' : above > 0 ? 'front' : 'back'
    },
  })
  const pockets = findPockets(lying, { pieceMeshes, foldLinesOf })
  const stacks = stacksIn(pockets, params.contents)
  return {
    pockets, lying, stacks, leatherOf,
    closing: closingRoom({
      pieceMeshes, leatherOf, foldLinesOf, seamConnections, pockets, stacks, thicknessMm,
      laid: new Set(pockets.map(({ pieceId }) => pieceId).concat(resolvedJoins.filter(({ opens }) => !opens).map(({ pieceId }) => pieceId))),
    }),
    heightsMm: new Map(pockets.map((pocket) => [pocket.id, pocketHeight(pocket, leatherOf, thicknessMm)])),
  }
}
