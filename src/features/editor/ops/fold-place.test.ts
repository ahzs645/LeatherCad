import { describe, expect, it } from 'vitest'

import type { FoldLine } from '../cad/cad-types'
import { acrossFold, movedFold, timelineWithout } from './fold-place'

const fold = (x1: number, y1: number, x2: number, y2: number): FoldLine =>
  ({ id: 'f', name: 'Fold', start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, angleDeg: 0, maxAngleDeg: 180 })

describe('moving a fold', () => {
  it('goes right or down, whichever way the fold was drawn', () => {
    expect(movedFold(fold(10, 0, 10, 50), 5)).toEqual({ start: { x: 15, y: 0 }, end: { x: 15, y: 50 } })
    expect(movedFold(fold(10, 50, 10, 0), 5)).toEqual({ start: { x: 15, y: 50 }, end: { x: 15, y: 0 } })
    expect(movedFold(fold(50, 8, 0, 8), -3).start.y).toBeCloseTo(5)
    expect(acrossFold(fold(0, 8, 50, 8)).way).toBe('down')
    expect(acrossFold(fold(0, 0, 50, 50)).way).toBe('across')
  })
})

it('leaves no step for a fold that is gone', () => {
  const step = (...ids: string[]) => ({ id: ids.join(), commands: ids.map((foldLineId) => ({ foldLineId, targetAngleDeg: 90 })) })
  expect(timelineWithout([step('f'), step('f', 'g'), step('h')], 'f')?.map(({ commands }) => commands?.length)).toEqual([1, 1])
  expect(timelineWithout([step('f')], 'f')).toBeUndefined()
})
