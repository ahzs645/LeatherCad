import { describe, expect, it } from 'vitest'
import type { LineShape, PatternPiece, Point } from '../cad/cad-types'
import { buildOutlineDiagnostics } from '../assembly/outline-diagnostics'
import { bridgeOpenOutlines } from './outline-bridging'
import { detectOutlines } from './outline-detection'
import { createDefaultPatternPiece } from './pattern-piece-ops'

const line = (id: string, start: Point, end: Point): LineShape => ({ id, type: 'line', layerId: 'l', lineTypeId: 'cut', start, end })

/** A 100 by 60 panel drawn as four lines, its right side moved out by `nudge`. */
function panel(nudge: number) {
  return [
    line('top', { x: 0, y: 0 }, { x: 100, y: 0 }),
    line('right', { x: 100 + nudge, y: 0 }, { x: 100 + nudge, y: 60 }),
    line('bottom', { x: 100, y: 60 }, { x: 0, y: 60 }),
    line('left', { x: 0, y: 60 }, { x: 0, y: 0 }),
  ]
}
const piece = (boundary: string): PatternPiece => ({ ...createDefaultPatternPiece(boundary, 'l', 'Back'), id: 'back' })
const inspect = (shapes: LineShape[], pieces: PatternPiece[] = []) => {
  const bridged = bridgeOpenOutlines(detectOutlines(shapes, []))
  return { ...bridged, diagnostics: buildOutlineDiagnostics({ patternPieces: pieces, ...bridged }) }
}

describe('bridgeOpenOutlines', () => {
  it('leaves a closed outline alone', () => {
    const { chains, openings, diagnostics } = inspect(panel(0), [piece('top')])
    expect(chains).toEqual(detectOutlines(panel(0), []))
    expect(openings).toEqual([])
    expect(diagnostics).toEqual([])
  })

  it('closes a panel whose side was nudged, and says where it opened', () => {
    const { chains, diagnostics } = inspect(panel(1), [piece('right')])
    expect(chains).toHaveLength(1)
    expect(chains[0].isClosed).toBe(true)
    expect(chains[0].area).toBeCloseTo(6060, 6)
    expect(chains[0].polygon[0]).toEqual(chains[0].polygon.at(-1))
    expect(diagnostics).toHaveLength(1)
    expect(diagnostics[0]).toMatchObject({ severity: 'warning', blocking: false })
    expect(diagnostics[0].message).toContain('"Back" is open at 2 corners, the widest 1.0 mm')
    expect(diagnostics[0].locations).toEqual(expect.arrayContaining([{ x: 100.5, y: 0 }, { x: 100.5, y: 60 }]))
  })

  it('keeps every side knowing which stretch of the outline is its own', () => {
    const shapes = panel(1)
    const [{ polygon, segments }] = inspect(shapes).chains
    for (const { shapeId, startIndex, endIndex, reversed } of segments) {
      const { start, end } = shapes.find((shape) => shape.id === shapeId)!
      expect([polygon[startIndex], polygon[endIndex]]).toEqual(reversed ? [end, start] : [start, end])
    }
    expect(segments.map((segment) => segment.shapeId).sort()).toEqual(['bottom', 'left', 'right', 'top'])
  })

  it('will not invent a side for a wide opening, but still names piece and place', () => {
    for (const boundary of ['top', 'right']) {
      const { chains, diagnostics } = inspect(panel(8), [piece(boundary)])
      expect(chains.some((chain) => chain.isClosed)).toBe(false)
      expect(diagnostics).toHaveLength(1)
      expect(diagnostics[0]).toMatchObject({ severity: 'error', blocking: true, metrics: { gapMm: 8 } })
    }
  })

  it('does not take a pair of slits, or a lone cut line, for a piece', () => {
    const slits = [line('a', { x: 0, y: 0 }, { x: 40, y: 0 }), line('b', { x: 0, y: 2 }, { x: 40, y: 2 })]
    expect(inspect(slits)).toMatchObject({ openings: [], diagnostics: [] })
    expect(inspect(slits).chains.some((chain) => chain.isClosed)).toBe(false)
    expect(inspect(slits.slice(0, 1)).diagnostics).toEqual([])
  })
})
