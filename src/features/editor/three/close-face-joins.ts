/**
 * The last part of closing an assembly: laying pieces on the faces they are
 * riveted, snapped or sewn to, and folding what nobody has folded yet so that
 * a snap between two parts of one body meets.
 */

import type { ResolvedFaceJoin } from '../assembly/face-join-spots'
import type { FoldLine, PiecePlacement3D } from '../cad/cad-types'
import type { Assembly, DrawnFolds, SeamClosure } from './close-seams'
import { turnRestingFolds } from './crease-inference'
import { layOnFaces, measureFaceJoinGaps, type FaceJoinGap } from './face-join-placement'

const ANGLE_STEP_DEG = 5
/** Single folds may go this far from the angle they share, and no further. */
const MOST_ASIDE_DEG = 20
/** A crease is let off this many millimetres of gap for each degree it is turned aside. */
const MM_PER_DEGREE = 0.02

type Standing = { folds: DrawnFolds; gaps: FaceJoinGap[] }

export type FaceClosure = {
  placements: PiecePlacement3D[]
  gaps: FaceJoinGap[]
  /** Resting creases as they are turned now. */
  turnedFolds: FoldLine[]
}

export function closeFaceJoins(assembly: Assembly, seams: Pick<SeamClosure, 'placements' | 'turnedFolds'>): FaceClosure {
  const { pieceMeshes, seamConnections, thicknessMm, drawnFolds, restingFolds, standing = [], faceJoins = [] } = assembly
  const placed = new Set(seams.placements.map(({ pieceId }) => pieceId))
  const placements = [...standing.filter(({ pieceId }) => !placed.has(pieceId)), ...seams.placements]
  const turnedById = new Map(seams.turnedFolds.map((fold) => [fold.id, fold]))

  const lay = (folds: DrawnFolds, rigidOnly: boolean) => {
    const layout = layOnFaces({ pieceMeshes, seamConnections, faceJoins, thicknessMm, placements, drawnFolds: folds, rigidOnly })
    return { layout, gaps: measureFaceJoinGaps({ faceJoins, layers: layout.layers, thicknessMm, leatherOf: layout.leatherOf, creasesOf: layout.creasesOf }) }
  }
  const resting = new Map([...(restingFolds ?? [])].map(([pieceId, folds]) => [pieceId, folds.map((fold) => turnedById.get(fold.id) ?? fold)]))
  const start = new Map([...(drawnFolds ?? []), ...(turnedById.size > 0 ? resting : [])])
  let now: Standing = { folds: start, gaps: lay(start, true).gaps }

  // Seams have had their say over the creases of what they join. The rest are free.
  const sewn = new Set(seamConnections.flatMap(({ from, to }) => [from.pieceId, to.pieceId]))
  const free = pieceMeshes.filter(({ pieceId }) => resting.has(pieceId) && !sewn.has(pieceId))
  if (free.length > 0 && isOpenThroughFolds(now.gaps, faceJoins, new Set(free.map(({ pieceId }) => pieceId)))) {
    now = foldTogether()
  }

  const { layout, gaps } = lay(now.folds, false)
  const turnedFolds = [...resting].flatMap(([pieceId, folds]) => {
    const turned = now.folds.get(pieceId)
    return turned && turned.some((fold, index) => fold.angleDeg !== restingAngle(pieceId, index)) ? turned : turnedById.size > 0 ? folds : []
  })
  return { placements: layout.placements, gaps, turnedFolds }

  function restingAngle(pieceId: string, index: number) {
    return restingFolds?.get(pieceId)?.[index]?.angleDeg
  }

  /** One angle for every free crease, to whichever side works, then each a little on its own. */
  function foldTogether(): Standing {
    const total = (gaps: FaceJoinGap[]) => gaps.reduce((sum, gap) => sum + gap.gapMm, 0)
    let best: Standing = now
    let shared = 0
    for (const outside of [1, -1] as const) {
      for (let angleDeg = ANGLE_STEP_DEG; angleDeg <= 180; angleDeg += ANGLE_STEP_DEG) {
        const folds = new Map([...now.folds, ...free.map((mesh) =>
          [mesh.pieceId, turnRestingFolds({ mesh, folds: resting.get(mesh.pieceId)!, angleDeg, outside })] as const)])
        const gaps = lay(folds, true).gaps
        if (total(gaps) < total(best.gaps) - 0.01) [best, shared] = [{ folds, gaps }, angleDeg]
      }
    }
    // Turning one crease aside tilts the leather, which takes room from what goes in. Only do it to close something.
    if (shared === 0 || best.gaps.every(({ closed }) => closed)) return best

    const aside = (folds: DrawnFolds) => free.reduce((sum, { pieceId }) =>
      sum + folds.get(pieceId)!.reduce((most, fold) => most + Math.abs(fold.angleDeg - shared), 0), 0)
    const cost = ({ folds, gaps }: Standing) => total(gaps) + aside(folds) * MM_PER_DEGREE
    for (let step = 4; step >= 0.5; step /= 2) {
      for (let better = true; better; ) {
        better = false
        for (const { pieceId } of free) {
          for (let index = 0; index < best.folds.get(pieceId)!.length; index += 1) {
            for (const turn of [step, -step]) {
              const turned = best.folds.get(pieceId)!.map((fold, at) => (at === index ? { ...fold, angleDeg: fold.angleDeg + turn } : fold))
              const { angleDeg } = turned[index]
              if (angleDeg < 0 || angleDeg > 180 || Math.abs(angleDeg - shared) > MOST_ASIDE_DEG) continue
              const folds = new Map([...best.folds, [pieceId, turned]])
              const next = { folds, gaps: lay(folds, true).gaps }
              if (cost(next) < cost(best) - 1e-3) [best, better] = [next, true]
            }
          }
        }
      }
    }
    return best
  }
}

/** Whether a join stands open that only a crease could shut: one inside what the joins hold together already. */
function isOpenThroughFolds(gaps: FaceJoinGap[], faceJoins: readonly ResolvedFaceJoin[], folding: ReadonlySet<string>) {
  const open = new Set(gaps.flatMap((gap) => (gap.closed ? [] : [gap.joinId])))
  const groups = new Map<string, string>()
  const groupOf = (id: string): string => (groups.has(id) ? groupOf(groups.get(id)!) : id)
  for (const { pieceId, ontoPieceId } of faceJoins) {
    const [a, b] = [groupOf(pieceId), groupOf(ontoPieceId)]
    if (a !== b) groups.set(a, b)
  }
  const reached = new Set([...folding].map(groupOf))
  return faceJoins.some((join) => open.has(join.id) && reached.has(groupOf(join.pieceId)))
}
