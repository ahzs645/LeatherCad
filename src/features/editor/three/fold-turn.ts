import { Vector3 } from 'three'
import type { FoldLine, Point } from '../cad/cad-types'
import { splitPieceByFolds, type AssembledFoldRegion } from './assembled-fold-regions'
import { hingeMatrix } from './piece-pose'

/** Which way a fold lifts the part beyond it: 1 to the front, -1 to the back. */
export function turnOf({ start, end, angleDeg }: AssembledFoldRegion['hinges'][number], polygon: readonly Point[]) {
  const across = new Vector3(end.y - start.y, 0, -(end.x - start.x)).normalize()
  const beyond = polygon.reduce((sum, { x, y }) => sum + (x - start.x) * across.x + (y - start.y) * across.z, 0)
  const lifted = across.multiplyScalar(Math.sign(beyond))
    .transformDirection(hingeMatrix({ start: { x: 0, y: 0 }, end: { x: end.x - start.x, y: end.y - start.y }, angleDeg: Math.sign(angleDeg) * 10 }))
  return Math.sign(lifted.y)
}

/**
 * A fold in another place that still folds the same way. The smaller side is the one
 * that swings, so a fold taken past the middle of its piece would close to the other face.
 */
export function keptTurning(fold: FoldLine, moved: Pick<FoldLine, 'start' | 'end'>, outer: Point[], folds: readonly FoldLine[]): Partial<FoldLine> {
  const turn = (change: Partial<FoldLine>) => {
    const part = splitPieceByFolds(outer, folds.map((entry) => (entry.id === fold.id ? { ...entry, ...change, angleDeg: 90 } : entry)))
      .find(({ hinges }) => hinges.at(-1)?.foldLineId === fold.id)
    return part ? turnOf(part.hinges.at(-1)!, part.polygon) : 0
  }
  const was = turn(fold)
  // Right in the middle it does not matter which way the line is drawn, only what the fold is called.
  const other = fold.direction === 'mountain' ? 'valley' as const : 'mountain' as const
  return [moved, { start: moved.end, end: moved.start }, { ...moved, direction: other }].find((change) => was * turn(change) >= 0) ?? moved
}
