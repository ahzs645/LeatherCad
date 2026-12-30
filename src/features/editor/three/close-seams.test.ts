import { describe, expect, it } from 'vitest'
import { resolvePatternPieceChains } from '../ops/pattern-piece-ops'
import { SEAMED_PATTERN_PRESETS } from '../data/seamed-sample-patterns'
import { findClosingAngle } from './close-seams'
import { buildPieceMeshes } from './piece-mesh'

describe('findClosingAngle', () => {
  it('finds the angle each sample was cut to close at', () => {
    const angles = SEAMED_PATTERN_PRESETS.map(({ id, doc }) => {
      const { byShapeId } = resolvePatternPieceChains(doc.objects, doc.lineTypes)
      const { angleDeg, stillOpen } = findClosingAngle({
        pieceMeshes: buildPieceMeshes(doc.patternPieces ?? [], byShapeId),
        seamConnections: doc.seamConnections ?? [],
        options: { materialThicknessMm: 1.8 },
      })
      expect(stillOpen).toEqual([])
      return [id, angleDeg]
    })
    expect(Object.fromEntries(angles)).toEqual({ 'card-case': 180, 'boxed-pouch': 90, 'dice-cup': 90, 'tote-bag': 180 })
  })

  it('stays flat when there is nothing to close', () => {
    expect(findClosingAngle({ pieceMeshes: [], seamConnections: [], options: {} })).toEqual({ angleDeg: 0, stillOpen: [] })
  })

  it('names the seam that no fold or roll can shut', () => {
    const { doc } = SEAMED_PATTERN_PRESETS.find((entry) => entry.id === 'card-case')!
    const { byShapeId } = resolvePatternPieceChains(doc.objects, doc.lineTypes)
    // Sewn end for end, so the two edges cannot both lie on their partners.
    const seamConnections = (doc.seamConnections ?? []).map((seam) =>
      seam.name === 'Bottom edge' ? { ...seam, reversed: true } : seam)
    const { stillOpen } = findClosingAngle({
      pieceMeshes: buildPieceMeshes(doc.patternPieces ?? [], byShapeId),
      seamConnections,
      options: { materialThicknessMm: 1.8 },
    })
    expect(stillOpen.length).toBeGreaterThan(0)
  })
})
