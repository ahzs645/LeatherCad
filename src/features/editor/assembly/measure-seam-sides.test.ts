import { describe, expect, it } from 'vitest'
import type { LineShape, PieceEdgeSpan, SeamConnection } from '../cad/cad-types'
import { detectOutlines } from '../ops/outline-detection'
import { measureSeamSides } from './seam-spans'

const corners = [[0, 0], [100, 0], [100, 40], [0, 40]]
const sides = corners.map(([x, y], index): LineShape => {
  const [endX, endY] = corners[(index + 1) % 4]
  return { id: `s${index}`, type: 'line', layerId: 'l', lineTypeId: 'c', start: { x, y }, end: { x: endX, y: endY } }
})
const [chain] = detectOutlines(sides, [])
const span = (index: number, reversed = false): PieceEdgeSpan => ({ pieceId: 'p', edgeIndex: index, boundaryShapeId: `s${index}`, t0: 0, t1: 1, reversed })
const measure = (from: PieceEdgeSpan[]) => measureSeamSides(
  { id: 'x', kind: 'sewn', reversed: false, from: from[0], to: from[0], fromSpan: from[0], toSpan: from[0], fromSpans: from } as SeamConnection, () => chain).from

describe('measureSeamSides', () => {
  it('gives edge lengths and tells which way round the outline the seam was listed', () => {
    expect(measure([span(0), span(1), span(2)])).toEqual({ lengthsMm: [100, 40, 100], againstOutline: false })
    // Across the join of the outline: left side, then top.
    expect(measure([span(3), span(0)]).againstOutline).toBe(false)
    // Picked near its left end, but the seam goes left from there, not right.
    expect(measure([span(0), span(3)]).againstOutline).toBe(true)
    expect(measure([span(0, true)]).againstOutline).toBe(true)
  })
})
