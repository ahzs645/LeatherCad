import { describe, expect, it } from 'vitest'
import type { SeamClosure } from './close-seams'
import { describeSeamClosure } from './seam-closure-text'

const point = { x: 0, y: 0 }
const closure = (changes: Partial<SeamClosure>): SeamClosure =>
  ({ angleDeg: 90, placements: [], gaps: [], by: 'placing', strain: null, tangled: false, turnedFolds: [], ...changes })
const strain = (stretch: number, gather: number) => ({
  stretched: { pieceId: 'front', point, ratio: 1 + stretch }, gathered: { pieceId: 'back', point, ratio: 1 - gather },
})
const said = (changes: Partial<SeamClosure>) => describeSeamClosure(closure(changes), (id) => (id === 'front' ? 'Front' : 'Back'))

describe('describeSeamClosure', () => {
  it('says when it turned creases that were drawn', () => {
    const fold = { id: 'f', name: 'Fold', start: point, end: { x: 10, y: 0 }, angleDeg: 90, maxAngleDeg: 180 }
    expect(said({ by: 'creasing', turnedFolds: [fold] })).toBe('Folded the pieces to 90°. Turned your crease to 90°.')
    expect(said({ by: 'creasing', turnedFolds: [fold, fold] })).toContain('Turned your 2 creases to 90°.')
  })

  it('says how far the pieces were folded', () => {
    expect(said({})).toBe('Folded the pieces to 90°.')
  })

  it('names the piece that has to give most, and by how much', () => {
    expect(said({ by: 'shaping', strain: strain(0.05, 0.02) })).toBe('Curved the leather both ways. Front has to stretch by up to 5%.')
    expect(said({ by: 'shaping', strain: strain(0.01, 0.08) })).toContain('Back has to gather by up to 8%.')
    expect(said({ by: 'shaping', strain: strain(0.01, 0.01) })).toContain('hardly has to stretch')
  })

  it('does not pass off what leather cannot do', () => {
    expect(said({ by: 'shaping', strain: strain(0.2, 0) })).toContain('more than leather gives')
    expect(said({ by: 'shaping', strain: strain(0, 0), tangled: true })).toContain('cannot be made like this')
  })

  it('names a seam it could not close, with its gap', () => {
    const gap = { seamId: 's', name: 'Left side', gapMm: 12.34, swappedGapMm: 12, closed: false } as SeamClosure['gaps'][number]
    expect(said({ gaps: [gap] })).toMatch(/^Could not close Left side \(12\.3 mm\)\./)
  })
})
