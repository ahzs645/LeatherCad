import type { PatternPiece, StitchHole } from '../cad/cad-types'
import { pointInPolygon } from '../ops/outline-detection'
import { polygonArea } from '../ops/polygon-ops'
import type { PieceMeshData } from './piece-mesh-data'

/**
 * Which piece each stitch hole is punched in. A line drawn on a piece is not always
 * listed as one of its own; then the hole belongs to the smallest piece it lies on.
 */
export function stitchesByPiece(pieces: readonly PatternPiece[], meshes: readonly PieceMeshData[], stitchHoles: readonly StitchHole[]): Map<string, StitchHole[]> {
  const owner = new Map(pieces.flatMap((piece) => [piece.boundaryShapeId, ...piece.internalShapeIds].map((shapeId) => [shapeId, piece.id] as const)))
  const smallestFirst = [...meshes].sort((a, b) => Math.abs(polygonArea(a.outer)) - Math.abs(polygonArea(b.outer)))
  const stitches = new Map<string, StitchHole[]>(pieces.map(({ id }) => [id, []]))
  for (const hole of stitchHoles) {
    const pieceId = owner.get(hole.shapeId) ?? smallestFirst.find(({ outer }) => pointInPolygon(hole.point, outer))?.pieceId
    if (pieceId) stitches.get(pieceId)?.push(hole)
  }
  return stitches
}
