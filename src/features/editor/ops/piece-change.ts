import type { Layer, Shape, SketchGroup, StitchHole } from '../cad/cad-types'
import type { PieceDocument } from './piece-outline'
import { buildGroupAccess, isShapeLocked } from './shape-access'

/** Lists of a document a command on a piece may change, all in one step. */
export const PIECE_LISTS = [
  'shapes', 'stitchHoles', 'foldLines', 'patternPieces', 'pieceInterfaces', 'pieceNotches', 'piecePlacementLabels',
  'seamAllowances', 'seamConnections', 'hardwareMarkers', 'dimensionLines',
] as const satisfies ReadonlyArray<keyof PieceDocument>

export type PieceList = (typeof PIECE_LISTS)[number]

/** The document a command works on, with the lines nobody may change. */
export type PieceWorkspace = { document: PieceDocument; lockedIds: ReadonlySet<string> }

export function lockedShapeIds(shapes: Shape[], layers: Layer[], groups: SketchGroup[]): Set<string> {
  const access = buildGroupAccess(groups)
  const locked = new Set(layers.filter((layer) => layer.locked).map((layer) => layer.id))
  return new Set(shapes.filter((shape) => isShapeLocked(shape, access) || locked.has(shape.layerId)).map((shape) => shape.id))
}

/** What is drawn differently afterwards: new and changed lines and holes. */
export function changedParts(before: PieceDocument, after: PieceDocument): { shapes: Shape[]; holes: StitchHole[] } {
  const shapes = new Set(before.shapes)
  const holes = new Map(before.stitchHoles.map((hole) => [hole.id, hole.point]))
  const folds = new Set(before.foldLines)
  const moved = after.foldLines.filter((fold) => !folds.has(fold))
    .map((fold): Shape => ({ id: `moved-${fold.id}`, type: 'line', layerId: '', lineTypeId: '', start: fold.start, end: fold.end }))
  return {
    shapes: [...after.shapes.filter((shape) => !shapes.has(shape)), ...moved],
    holes: after.stitchHoles.filter((hole) => holes.get(hole.id) !== hole.point),
  }
}

/** Whether a change would alter or take away a locked line. */
export function changesLocked({ document, lockedIds }: PieceWorkspace, after: PieceDocument): boolean {
  if (lockedIds.size === 0) return false
  const kept = new Set(after.shapes)
  return document.shapes.some((shape) => lockedIds.has(shape.id) && !kept.has(shape))
}
