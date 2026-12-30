import { describe, expect, it } from 'vitest'
import { resolvePatternPieceChains } from '../ops/pattern-piece-ops'
import { SEAMED_PATTERN_PRESETS } from '../data/seamed-sample-patterns'
import { closingAngleDeg } from './close-seams'
import { buildPieceMeshes } from './piece-mesh'

describe('closingAngleDeg', () => {
  it('finds the angle each sample was cut to close at', () => {
    const angles = SEAMED_PATTERN_PRESETS.map(({ id, doc }) => {
      const { byShapeId } = resolvePatternPieceChains(doc.objects, doc.lineTypes)
      return [id, closingAngleDeg({
        pieceMeshes: buildPieceMeshes(doc.patternPieces ?? [], byShapeId),
        seamConnections: doc.seamConnections ?? [],
        options: { materialThicknessMm: 1.8 },
      })]
    })
    expect(Object.fromEntries(angles)).toEqual({ 'card-case': 180, 'boxed-pouch': 90, 'dice-cup': 90, 'tote-bag': 180 })
  })

  it('stays flat when there is nothing to close', () => {
    expect(closingAngleDeg({ pieceMeshes: [], seamConnections: [], options: {} })).toBe(0)
  })
})
