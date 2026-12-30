import { describe, expect, it } from 'vitest'
import type { ItemFit, Pocket } from '../fit/pockets'
import type { ClosingReport } from '../fit/room'
import { describeCapacity, describeClosing, describeFit, describePocket, describeStop } from './what-fits-text'

const fit = (over: Partial<ItemFit>): ItemFit => ({
  itemId: 'usd', fits: true, layers: 1, acrossMm: 78, alongMm: 66, fromFloorMm: 0, asideMm: 0, sideRoomMm: 10, showsMm: 0, pastLeatherMm: 0, overCreases: 0, ...over,
})
const closing = (verdict: ClosingReport['verdict'], overMm: number, airMm = 6): ClosingReport => ({
  verdict, overMm, inTheWay: [], rooms: [{ airMm, filledMm: airMm + overMm, between: ['Body'], spine: { pieceId: 'body', foldNames: ['Fold 1', 'Fold 2'], foldLineIds: ['a', 'b'], widthMm: 14 } }],
})

describe('what fits, in words', () => {
  it('says how a thing goes in, or why it does not', () => {
    expect(describeFit(fit({}), 'mm')).toBe('Fits')
    expect(describeFit(fit({ layers: 2, overCreases: 1, sideRoomMm: 1 }), 'mm')).toBe('Fits, folded once · bends over the fold · snug')
    expect(describeFit(fit({ pastLeatherMm: 6 }), 'mm')).toBe('Fits · 6.0 mm past the edge')
    expect(describeFit(fit({ fits: false, blockedBy: 'width', overMm: 34.2 }), 'mm')).toBe('Too wide by 34 mm')
    expect(describeFit(fit({ fits: false, blockedBy: 'width', overMm: 25.4 }), 'in')).toBe('Too wide by 1.00 in')
    expect(describeFit(fit({ fits: false, blockedBy: 'fold', overMm: 3 }), 'mm')).toContain('cross the fold')
    expect(describeFit(fit({ fits: false, blockedBy: 'depth', overMm: 20 }), 'mm')).toBe('Sticks out too far to stay in')
    expect(describePocket({ widthMm: 94.8, mouthMm: [35, 47], slidesThrough: true } as Pocket, 'mm')).toBe('95 mm wide between the stitches, 35 mm deep, open at both ends')
  })

  it('says whether it closes and how much wider the strip must be', () => {
    expect(describeClosing(closing('flat', -6), true, 'mm')).toEqual(['Room for 6.0 mm of contents.'])
    expect(describeClosing(closing('flat', -1.5), false, 'mm')).toEqual(['Closes flat, with 1.5 mm to spare.'])
    expect(describeClosing(closing('bulges', 0.2), false, 'mm')[1]).toBe('It would lie flat with 0.5 mm more between Fold 1 and Fold 2 (now 14.0 mm).')
    expect(describeClosing(closing('open', 4), false, 'mm')[0]).toBe('Does not close: 4.0 mm too thick.')
    expect(describeClosing({ verdict: 'flat', overMm: 0, rooms: [], inTheWay: [] }, true, 'mm')).toHaveLength(1)
  })

  it('says what sticks out where it folds, and does not talk of strips then', () => {
    const blocked = { ...closing('open', -1), inTheWay: [{ pocketId: 'p', pocketName: 'Card pocket', itemId: 'card', itemLabel: 'Bank card', count: 4, outMm: 31.4, foldLineIds: ['a'] }] }
    const lines = describeClosing(blocked, false, 'mm')
    expect(lines.slice(0, 2)).toEqual(['Does not close.', 'Bank card (4) in Card pocket stick out 31 mm, right where it folds.'])
    expect(lines.join(' ')).not.toContain('between')
    expect(describeStop(blocked, 'mm')).toBe(lines[1])
    expect(describeStop(closing('open', 4), 'mm')).toBe('What is in it is 4.0 mm too thick.')
  })
})

describe('how many go in', () => {
  const capacity = (flat: number, bulging: number) => describeCapacity({ itemId: 'usd', flat, bulging, limit: 'closing' })
  it('says what still closes flat and what makes it bulge', () => {
    expect(capacity(26, 34)).toBe('Up to 26 flat, 34 bulging')
    expect(capacity(8, 8)).toBe('Up to 8')
    expect(capacity(48, 60)).toBe('Up to 48 flat, 60 or more bulging')
    expect(capacity(0, 3)).toBe('Up to 3, and it bulges')
    expect(capacity(0, 0)).toBe('No room left for one')
    expect(describeCapacity({ itemId: 'card', flat: 0, bulging: 0, limit: 'way' })).toBe('Would stop it closing')
  })
})
