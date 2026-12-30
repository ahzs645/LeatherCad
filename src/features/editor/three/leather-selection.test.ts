import { Matrix4, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { SEAMED_PATTERN_PRESETS } from '../data/seamed-sample-patterns'
import { resolvePatternPieceChains } from '../ops/pattern-piece-ops'
import type { SolvedFoldPanel } from './final-product-types'
import {
  finalPanelAt,
  finalPanelPoint,
  outlineAt,
  pathSegments,
  selectionAt,
  selectionPaths,
  type SurfacePlacer,
} from './leather-selection'
import { buildPieceMeshes } from './piece-mesh'
import type { OutlinePolygon } from './three-bridge-types'

const { doc } = SEAMED_PATTERN_PRESETS.find((entry) => entry.id === 'card-case')!
const patternPieces = doc.patternPieces ?? []
const { chains, byShapeId } = resolvePatternPieceChains(doc.objects, doc.lineTypes)
const outlines: OutlinePolygon[] = chains.filter((chain) => chain.isClosed).map((chain) => ({
  ...chain,
  layerId: doc.objects.find((shape) => shape.id === chain.shapeIds[0])!.layerId,
}))
const context = { outlines, patternPieces, seamConnections: doc.seamConnections ?? [] }
const [back] = patternPieces

describe('selectionAt', () => {
  it('takes a click in the middle of a piece for the piece', () => {
    expect(selectionAt(context, { x: -65, y: 0 }, 4)).toEqual({ shapeIds: [back.boundaryShapeId], seamId: null })
  })

  it('takes a click by an edge for that edge and the seam it is sewn by', () => {
    const picked = selectionAt(context, { x: -113, y: 0 }, 4)!
    expect(picked.shapeIds).toEqual(['card-case-back-left'])
    expect(context.seamConnections.find((seam) => seam.id === picked.seamId)?.name).toBe('Left edge')
    expect(selectionAt(context, { x: -65, y: -34 }, 4)).toEqual({ shapeIds: ['card-case-back-top'], seamId: null })
  })

  it('selects a whole outline that belongs to no piece, and nothing off the leather', () => {
    expect(selectionAt({ ...context, patternPieces: [] }, { x: -65, y: 0 }, 4)?.shapeIds.sort()).toEqual(
      outlineAt(outlines, { x: -65, y: 0 })!.shapeIds.sort(),
    )
    expect(selectionAt(context, { x: 0, y: 500 }, 4)).toBeNull()
  })
})

describe('selectionPaths', () => {
  const paths = (selectedShapeIds: string[], selectedSeamId: string | null = null) => selectionPaths({
    ...context,
    shapes: doc.objects,
    pieceMeshes: buildPieceMeshes(patternPieces, byShapeId),
    selectedShapeIds,
    selectedSeamId,
  })
  const seam = context.seamConnections.find((entry) => entry.name === 'Left edge')!

  it('outlines a piece by its boundary shape, and draws any other shape as itself', () => {
    expect(paths([back.boundaryShapeId]).shapes[0].points.length).toBeGreaterThan(4)
    const other = outlines[0].shapeIds.find((shapeId) => shapeId !== back.boundaryShapeId)!
    expect(paths([other]).shapes).toEqual([expect.objectContaining({ pieceId: back.id })])
    expect(paths([other]).shapes[0].points).toHaveLength(2)
  })

  it('runs a seam along both pieces, but not once the selection has moved elsewhere', () => {
    expect(new Set(paths([back.boundaryShapeId], seam.id).seam.map((path) => path.pieceId)).size).toBe(2)
    expect(paths([], seam.id).seam).toEqual([])
  })
})

describe('pathSegments', () => {
  it('follows the surface in short steps and lifts the pen where the leather parts', () => {
    const place: SurfacePlacer = ({ x, y }) => ({ at: new Vector3(x, y, 0), part: x < 10 ? 'left' : 'right' })
    const segments = pathSegments([{ points: [{ x: 0, y: 0 }, { x: 20, y: 0 }] }], place)
    const drawn = []
    for (let at = 0; at < segments.length; at += 6) drawn.push([segments[at], segments[at + 3]])
    expect(drawn).toHaveLength(9)
    expect(drawn.some(([from, to]) => from < 10 && to >= 10)).toBe(false)
  })
})

describe('folded panels', () => {
  const panel = (id: string, layerId: string, stackLevel: number, turn = 0): SolvedFoldPanel => ({
    id,
    layerId,
    stackLevel,
    polygon: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }],
    areaMm2: 100,
    transform: new Matrix4().makeRotationX(turn),
    offset: new Vector3(),
  })

  it('finds the panel of the layer asked for, else the one on top', () => {
    const panels = [panel('shell', 'a', 0), panel('pocket', 'b', 1)]
    expect(finalPanelAt(panels, { x: 5, y: 5 }, 'a')?.id).toBe('shell')
    expect(finalPanelAt(panels, { x: 5, y: 5 })?.id).toBe('pocket')
    expect(finalPanelAt(panels, { x: 10, y: 5 })).not.toBeNull()
    expect(finalPanelAt(panels, { x: 40, y: 5 })).toBeNull()
  })

  it('raises a point off either face of a flat panel', () => {
    const transform = { scale: 1, centerX: 0, centerY: 0 }
    const lift = (height: number) => finalPanelPoint(panel('p', 'a', 0), { x: 5, y: 5 }, transform, height)
    expect(Math.abs(lift(2).y - lift(-2).y)).toBeCloseTo(4, 6)
    expect(lift(2).x).toBeCloseTo(5, 6)
  })
})
