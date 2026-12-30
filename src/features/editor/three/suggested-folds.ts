/** Creases the assembly asked for, on their way to being fold lines of the drawing. */

import type { FoldLine, PatternPiece, PiecePlacement3D } from '../cad/cad-types'
import { foldLinesForPiece } from './assembled-fold-regions'
import type { CreasePlan } from './crease-inference'
import type { PieceMeshData } from './piece-mesh-data'
import { currentFit, suggestedFoldLines, turningFolds } from './piece-pose'

type Assembled = {
  patternPieces: PatternPiece[]
  pieceMeshes: PieceMeshData[]
  piecePlacements3d: PiecePlacement3D[]
  foldLines: FoldLine[]
}

function fittedPieces({ patternPieces, pieceMeshes, piecePlacements3d, foldLines }: Assembled) {
  return piecePlacements3d.flatMap((placement) => {
    const piece = patternPieces.find((entry) => entry.id === placement.pieceId)
    const mesh = pieceMeshes.find((entry) => entry.pieceId === placement.pieceId)
    if (!piece || !mesh || !placement.fit) return []
    const drawn = foldLinesForPiece(piece, foldLines, mesh)
    const fit = currentFit(placement.fit, mesh, drawn)
    const suggested = fit ? suggestedFoldLines(mesh, fit).filter((fold) => fold.angleDeg >= 0.5) : []
    return fit && suggested.length > 0 ? [{ piece, drawn, fit, suggested }] : []
  })
}

/** Creases the model is folded along that the drawing does not have. */
export function suggestedFolds(assembled: Assembled): FoldLine[] {
  return fittedPieces(assembled).flatMap(({ suggested }) => suggested)
}

/** The drawing with those creases drawn. The model does not move. */
export function drawSuggestedFolds(assembled: Assembled, newId: () => string) {
  const added: FoldLine[] = []
  const fits = new Map<string, PiecePlacement3D['fit']>()
  for (const { piece, drawn, fit, suggested } of fittedPieces(assembled)) {
    const folds = suggested.map((fold, index) => ({
      ...fold, id: newId(), name: `${piece.name} fold ${drawn.length + index + 1}`,
    }))
    added.push(...folds)
    fits.set(piece.id, fit.shape
      ? { ...fit, suggestedFolds: [], drawnFolds: Object.fromEntries(turningFolds([...drawn, ...folds]).map((fold) => [fold.id, fold.angleDeg])) }
      : undefined)
  }
  return {
    foldLines: [...assembled.foldLines, ...added],
    piecePlacements3d: assembled.piecePlacements3d.map((placement) => {
      if (!fits.has(placement.pieceId)) return placement
      const next = { ...placement, fit: fits.get(placement.pieceId) }
      if (!next.fit) delete next.fit
      return next
    }),
  }
}

/** The same creases as a plan, so that the pieces can be placed again at another angle. */
export function creasesOfPlacements(assembled: Assembled): CreasePlan {
  const { patternPieces, pieceMeshes, piecePlacements3d, foldLines } = assembled
  return new Map(piecePlacements3d.flatMap((placement) => {
    const piece = patternPieces.find((entry) => entry.id === placement.pieceId)
    const mesh = pieceMeshes.find((entry) => entry.pieceId === placement.pieceId)
    const fit = piece && mesh ? currentFit(placement.fit, mesh, foldLinesForPiece(piece, foldLines, mesh)) : null
    // Leather curved both ways is let go of: at another angle it is another shape.
    if (!mesh || !fit || fit.shape || fit.suggestedFolds.length === 0) return []
    return [[mesh.pieceId, suggestedFoldLines(mesh, fit).map(({ start, end }) => ({ start, end }))] as const]
  }))
}
