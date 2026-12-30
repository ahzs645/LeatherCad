import { expect, it } from 'vitest'
import type { PatternPiece, StitchHole } from '../cad/cad-types'
import type { PieceMeshData } from './piece-mesh-data'
import { stitchesByPiece } from './stitches-of-piece'

const square = (id: string, size: number, at = 0) =>
  ({ pieceId: id, outer: [{ x: at, y: at }, { x: at + size, y: at }, { x: at + size, y: at + size }, { x: at, y: at + size }] }) as PieceMeshData
const piece = (id: string, internalShapeIds: string[] = []) => ({ id, boundaryShapeId: `${id}-edge`, internalShapeIds }) as PatternPiece
const hole = (id: string, shapeId: string, x: number) => ({ id, shapeId, point: { x, y: x } }) as StitchHole

it('gives each hole to the piece that names its line, or else to the smallest one it lies on', () => {
  const stitches = stitchesByPiece([piece('large', ['listed']), piece('small')], [square('large', 100), square('small', 20, 40)], [
    hole('edge', 'large-edge', 0), hole('listed', 'listed', 50), hole('unlisted', 'line', 10), hole('unlisted on both', 'line', 50), hole('beside', 'line', 200),
  ])
  expect([...stitches].map(([id, holes]) => [id, holes.map((entry) => entry.id)])).toEqual([['large', ['edge', 'listed', 'unlisted']], ['small', ['unlisted on both']]])
})
