import { describe, expect, it } from 'vitest'
import type { FoldLine } from '../cad/cad-types'
import { splitPieceByFolds } from './assembled-fold-regions'
import { keptTurning, turnOf } from './fold-turn'

const outer = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 50 }, { x: 0, y: 50 }]
const at = (x: number) => ({ start: { x, y: 0 }, end: { x, y: 50 } })
const fold = (id: string, x: number): FoldLine => ({ id, name: id, ...at(x), angleDeg: 180, maxAngleDeg: 180, direction: 'mountain' })

describe('a fold that is moved', () => {
  it('still closes to the same face past the middle of its piece', () => {
    const middle = fold('a', 40)
    expect(keptTurning(middle, at(45), outer, [middle])).toEqual(at(45))
    expect(keptTurning(middle, at(60), outer, [middle])).toEqual({ start: at(60).end, end: at(60).start })
  })

  it('still closes to the same face when it is moved to the middle, from either side', () => {
    const bodies = [fold('a', 40), fold('a', 60)].map((from) => {
      const moved = { ...from, ...keptTurning(from, at(50), outer, [from]) }
      return [from, moved].map((entry) => splitPieceByFolds(outer, [entry]).filter(({ hinges }) => hinges.length > 0).map(({ hinges, polygon }) => turnOf(hinges[0], polygon)))
    })
    for (const [before, after] of bodies) expect(after).toEqual(before)
  })

  it('goes by the parts the other folds leave', () => {
    const folds = [fold('a', 30), fold('b', 60)]
    expect(keptTurning(folds[1], at(62), outer, folds)).toEqual(at(62))
    expect(keptTurning(folds[1], at(70), outer, folds)).toEqual({ start: at(70).end, end: at(70).start })
  })
})
