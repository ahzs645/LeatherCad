/** What the fixture wallet holds, for tests. */

import type { DocFile, PocketContent } from '../cad/cad-types'
import { resolveFaceJoins } from '../assembly/face-join-spots'
import { resolvePatternPieceChains } from '../ops/pattern-piece-ops'
import { trifoldWallet } from '../three/face-join-fixtures'
import { buildPieceMeshes } from '../three/piece-mesh'
import { whatFits } from './what-fits'

export function filledWallet(contents: PocketContent[]) {
  const doc = trifoldWallet(90)
  return { fits: filled(doc, contents), meshes: new Map(meshesOf(doc).map((mesh) => [mesh.pieceId, mesh])) }
}

const meshesOf = (doc: DocFile) => buildPieceMeshes(doc.patternPieces!, resolvePatternPieceChains(doc.objects, doc.lineTypes).byShapeId)

export function filled(doc: DocFile, contents: PocketContent[]) {
  const pieceMeshes = meshesOf(doc)
  return whatFits({
    patternPieces: doc.patternPieces!, pieceMeshes, shapes: doc.objects, stitchHoles: doc.stitchHoles ?? [], foldLines: doc.foldLines, piecePlacements3d: [],
    seamConnections: doc.seamConnections!, faceJoins: doc.faceJoins!, thicknessMm: 1.2, contents,
    resolvedJoins: resolveFaceJoins(doc.faceJoins!, {
      patternPieces: doc.patternPieces!, shapes: doc.objects, hardwareMarkers: doc.hardwareMarkers!, outlines: new Map(pieceMeshes.map((mesh) => [mesh.pieceId, mesh.outer])),
    }),
  })
}
