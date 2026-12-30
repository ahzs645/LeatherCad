import { describe, expect, it } from 'vitest'
import type { FoldLine, Point } from '../cad/cad-types'
import { buildEdges, type PieceMeshData } from './piece-mesh-data'
import { turnEdges } from './turned-mesh'

const rect = (x: number, y: number, w: number, h: number): Point[] => [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }]

/** 100 wide and 80 high, its sides named after their place. */
function pocket(holes: Point[][] = []): PieceMeshData {
  const outer = rect(0, 0, 100, 80)
  return {
    pieceId: 'pocket', name: 'Pocket', outer, holes, edges: buildEdges(outer), center: { x: 50, y: 40 },
    bounds: { minX: 0, minY: 0, maxX: 100, maxY: 80, width: 100, height: 80 },
    shapeSegments: ['top', 'right', 'bottom', 'left'].map((shapeId, index) => ({ shapeId, firstEdgeIndex: index, lastEdgeIndex: index })),
  }
}
const fold = (y: number, patch: Partial<FoldLine> = {}): FoldLine =>
  ({ id: `fold-${y}`, name: 'Fold', start: { x: 0, y }, end: { x: 100, y }, angleDeg: 0, maxAngleDeg: 180, turnsUnder: true, radiusMm: 1.8, ...patch })
const spanOf = (loop: Point[]) => [Math.min(...loop.map(({ x }) => x)), Math.min(...loop.map(({ y }) => y)), Math.max(...loop.map(({ x }) => x)), Math.max(...loop.map(({ y }) => y))]
const sideOf = (mesh: PieceMeshData, shapeId: string) => {
  const segment = mesh.shapeSegments.find((entry) => entry.shapeId === shapeId)
  return segment && [mesh.outer[segment.firstEdgeIndex], mesh.outer[(segment.lastEdgeIndex + 1) % mesh.outer.length]]
}

describe('a piece with an edge folded under', () => {
  it('ends at the fold, and remembers how it is cut', () => {
    const mesh = turnEdges(pocket(), [fold(60)])
    expect(spanOf(mesh.outer)).toEqual([0, 0, 100, 60])
    expect(mesh.bounds).toMatchObject({ maxY: 60, height: 60 })
    expect(spanOf(mesh.turned!.outer)).toEqual([0, 0, 100, 80])
    expect(mesh.turned!.edges).toHaveLength(1)
    expect(mesh.turned!.edges[0]).toMatchObject({ foldId: 'fold-60', depthMm: 20, under: 'back', radiusMm: 1.8 })
    expect(mesh.turned!.edges[0].way.y).toBeCloseTo(-1)
  })

  it('keeps the smaller side under, whichever way the fold was drawn', () => {
    const flipped = fold(20, { start: { x: 100, y: 20 }, end: { x: 0, y: 20 }, direction: 'valley' })
    const mesh = turnEdges(pocket(), [flipped])
    expect(spanOf(mesh.outer)).toEqual([0, 20, 100, 80])
    expect(mesh.turned!.edges[0]).toMatchObject({ depthMm: 20, under: 'front' })
    expect(mesh.turned!.edges[0].way.y).toBeCloseTo(1)
  })

  it('knows its sides by name, as far as they go', () => {
    const mesh = turnEdges(pocket(), [fold(60)])
    expect(sideOf(mesh, 'top')).toEqual([{ x: 0, y: 0 }, { x: 100, y: 0 }])
    expect(sideOf(mesh, 'right')).toEqual([{ x: 100, y: 0 }, { x: 100, y: 60 }])
    expect(sideOf(mesh, 'left')).toEqual([{ x: 0, y: 60 }, { x: 0, y: 0 }])
    expect(sideOf(mesh, 'bottom')).toBeUndefined()
  })

  it('opens a cut-out over the fold into a notch, and leaves the others alone', () => {
    const [slot, window, under] = [rect(40, 50, 20, 20), rect(10, 10, 10, 10), rect(10, 66, 5, 5)]
    const mesh = turnEdges(pocket([slot, window, under]), [fold(60)])
    expect(mesh.holes).toEqual([window])
    const notch = mesh.outer.slice(-4)
    expect(spanOf(notch)).toEqual([40, 50, 60, 60])
    // One loop round the outside that never crosses itself: its area is what is left.
    const area = Math.abs(mesh.outer.reduce((sum, a, index) => { const b = mesh.outer[(index + 1) % mesh.outer.length]; return sum + a.x * b.y - b.x * a.y }, 0)) / 2
    expect(area).toBeCloseTo(100 * 60 - 20 * 10)
    expect(mesh.turned!.holes).toHaveLength(3)
  })

  it('takes an edge at either end', () => {
    const mesh = turnEdges(pocket(), [fold(70), fold(8)])
    expect(spanOf(mesh.outer)).toEqual([0, 8, 100, 70])
    expect(mesh.turned!.edges.map(({ depthMm }) => Math.round(depthMm))).toEqual([10, 8])
    expect(spanOf(mesh.turned!.outer)).toEqual([0, 0, 100, 80])
  })

  it('leaves the piece flat for a fold that is not one, is elsewhere, or stops short', () => {
    const mesh = pocket()
    expect(turnEdges(mesh, [fold(60, { turnsUnder: undefined })])).toBe(mesh)
    expect(turnEdges(mesh, [fold(60, { pieceId: 'other' })])).toBe(mesh)
    expect(turnEdges(mesh, [fold(60, { end: { x: 30, y: 60 } })])).toBe(mesh)
    expect(turnEdges(mesh, [fold(140)])).toBe(mesh)
  })
})
