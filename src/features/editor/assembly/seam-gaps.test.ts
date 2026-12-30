import { describe, expect, it } from 'vitest'
import { Vector3 } from 'three'
import { resolvePatternPieceChains } from '../ops/pattern-piece-ops'
import { SEAMED_PATTERN_PRESETS } from '../data/seamed-sample-patterns'
import { buildPieceMeshes } from '../three/piece-mesh'
import { measureSeamGaps, widestSeamGap } from './seam-gaps'
import { resolveConnectionSide, seamSidePolyline } from './seam-geometry'

function preset(id: string) {
  const { doc } = SEAMED_PATTERN_PRESETS.find((entry) => entry.id === id)!
  const { byShapeId } = resolvePatternPieceChains(doc.objects, doc.lineTypes)
  return { pieceMeshes: buildPieceMeshes(doc.patternPieces ?? [], byShapeId), seamConnections: doc.seamConnections ?? [] }
}

describe('measureSeamGaps', () => {
  const card = preset('card-case')
  /** The pocket slid onto the back, then off it by the given amount. */
  const slidBy = (x: number, height = 0) =>
    measureSeamGaps({
      ...card,
      thicknessMm: 2,
      place: (pieceId, point) =>
        pieceId === 'card-case-pocket' ? new Vector3(point.x - 130 + x, height, point.y) : new Vector3(point.x, 0, point.y),
    })

  it('calls a seam closed when its edges meet, one thickness apart', () => {
    expect(slidBy(0, 2).map(({ gapMm, closed }) => [gapMm, closed])).toEqual([[0, true], [0, true], [0, true]])
  })

  it('measures the opening and names the widest', () => {
    const gaps = slidBy(12)
    expect(gaps.every((gap) => !gap.closed)).toBe(true)
    expect(widestSeamGap(gaps)!.gapMm).toBeCloseTo(10)
    expect(gaps.map((gap) => gap.name)).toEqual(['Left edge', 'Bottom edge', 'Right edge'])
  })

  it('shows when the other direction would close the seam', () => {
    const [left] = measureSeamGaps({
      ...card,
      seamConnections: card.seamConnections.map((connection) => ({ ...connection, reversed: true })),
      thicknessMm: 2,
      place: (pieceId, point) => new Vector3(pieceId === 'card-case-pocket' ? point.x - 130 : point.x, 0, point.y),
    })
    expect(left.gapMm).toBeCloseTo(45)
    expect(left.swappedGapMm).toBe(0)
  })

  it('leaves out seams whose pieces are not in the scene', () => {
    expect(measureSeamGaps({ ...card, thicknessMm: 2, place: () => null })).toEqual([])
    expect(widestSeamGap([])).toBeNull()
  })
})

describe('a side listed against the boundary walk', () => {
  it('runs without a jump from one edge to the next', () => {
    const { pieceMeshes, seamConnections } = preset('boxed-pouch')
    const side = resolveConnectionSide(new Map(pieceMeshes.map((mesh) => [mesh.pieceId, mesh])), seamConnections[0], 'from')!
    const line = seamSidePolyline(side)
    const steps = line.slice(1).map((point, index) => Math.hypot(point.x - line[index].x, point.y - line[index].y))
    expect(steps).toEqual([110, 160, 110])
  })
})
