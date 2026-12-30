import { describe, expect, it } from 'vitest'
import { HARD_SEAM_PATTERNS } from '../data/hard-seam-patterns'
import { SEAMED_PATTERN_PRESETS } from '../data/seamed-sample-patterns'
import { resolvePatternPieceChains } from '../ops/pattern-piece-ops'
import { inferCreases, type CreaseLine } from './crease-inference'
import { buildPieceMeshes } from './piece-mesh'

function firstPlan(id: string, folded: string[] = []): Record<string, string[]> {
  const { doc } = [...HARD_SEAM_PATTERNS, ...SEAMED_PATTERN_PRESETS].find((entry) => entry.id === id)!
  const { byShapeId } = resolvePatternPieceChains(doc.objects, doc.lineTypes)
  const [plan] = inferCreases({
    pieceMeshes: buildPieceMeshes(doc.patternPieces ?? [], byShapeId), seamConnections: doc.seamConnections ?? [],
    foldedPieceIds: new Set(folded),
  })
  const ends = ({ start, end }: CreaseLine) =>
    [start, end].map(({ x, y }) => `${Math.round(x)},${Math.round(y)}`).sort().join(' to ')
  return Object.fromEntries([...(plan ?? [])].map(([pieceId, lines]) => [pieceId, lines.map(ends).sort()]))
}

describe('inferCreases', () => {
  it('finds the four sides of the base of a box', () => {
    expect(Object.values(firstPlan('box-net'))).toEqual([
      ['0,0 to 0,60', '0,0 to 80,0', '0,60 to 80,60', '80,0 to 80,60'],
    ])
  })

  it('finds the one crease that lays a sheath on itself', () => {
    const [lines] = Object.values(firstPlan('folded-sheath'))
    expect(lines).toHaveLength(1)
  })

  it('leaves a piece with creases of its own alone', () => {
    expect(firstPlan('box-net', ['box'])).toEqual({})
  })
})
