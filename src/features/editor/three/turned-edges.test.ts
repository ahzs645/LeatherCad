import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import type { Point } from '../cad/cad-types'
import { buildEdges, type PieceMeshData } from './piece-mesh-data'
import { poseFromPlacement } from './piece-pose'
import { riseOver, turnedPlacement } from './turned-edges'
import { turnEdges } from './turned-mesh'

const outer = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 80 }, { x: 0, y: 80 }]
const slot = [{ x: 40, y: 50 }, { x: 60, y: 50 }, { x: 60, y: 70 }, { x: 40, y: 70 }]
const flat: PieceMeshData = {
  pieceId: 'pocket', name: 'Pocket', outer, holes: [slot], shapeSegments: [], edges: buildEdges(outer), center: { x: 50, y: 40 },
  bounds: { minX: 0, minY: 0, maxX: 100, maxY: 80, width: 100, height: 80 },
}
const mesh = turnEdges(flat, [{ id: 'fold', name: 'Fold', start: { x: 0, y: 60 }, end: { x: 100, y: 60 }, angleDeg: 0, maxAngleDeg: 180, turnsUnder: true, radiusMm: 1.8 }])
const level = ({ x, y }: Point, heightMm: number) => new Vector3(x, heightMm, y)

function shapeOf(liesOn: boolean, liftedMm?: (point: Point) => number) {
  const placement = turnedPlacement(mesh, { thicknessMm: 1.2, leather: (point, height) => level(point, height + (liftedMm?.(point) ?? 0)), liesOn: () => liesOn, liftedMm })!
  const { matrix, shape } = poseFromPlacement(mesh, placement)
  return ({ x, y }: Point) => new Vector3(...shape!.frame(shape!.locate({ x, y })!).position).applyMatrix4(matrix)
}

describe('an edge folded under, in 3D', () => {
  it('lies under the piece and pushes it up where it lies on something', () => {
    const at = shapeOf(true)
    // The turned part lies where the piece would, mirrored at the fold.
    const under = at({ x: 20, y: 72 })
    expect(under.distanceTo(new Vector3(20, 0, 48))).toBeLessThan(0.02)
    // Over it lies the front, one thickness and the round of the fold higher.
    expect(at({ x: 20, y: 46 }).y).toBeCloseTo(1.2, 1)
    expect(at({ x: 20, y: 57 }).y).toBeGreaterThan(2)
    // Past the turned part it is down again.
    expect(at({ x: 20, y: 20 }).y).toBeCloseTo(0, 2)
  })

  it('goes round the fold in a half circle and is not stretched', () => {
    const at = shapeOf(true)
    const round = Array.from({ length: 21 }, (_, step) => at({ x: 20, y: 57 + step * 0.3 }))
    const length = round.slice(1).reduce((sum, point, index) => sum + point.distanceTo(round[index]), 0)
    expect(length).toBeGreaterThan(5.4)
    expect(length).toBeLessThan(6.5)
    expect(Math.max(...round.map(({ z }) => z))).toBeLessThan(60)
    expect(Math.max(...round.map(({ z }) => z))).toBeGreaterThan(58)
  })

  it('leaves the front alone on a piece that hangs free', () => {
    const at = shapeOf(false)
    expect(at({ x: 20, y: 50 }).y).toBeCloseTo(0, 2)
    expect(at({ x: 20, y: 75 }).y).toBeCloseTo(-1.2, 1)
  })

  it('stays down when what is in the pocket lifts the front', () => {
    const at = shapeOf(true, ({ y }) => (y > 10 ? 4 : 0))
    expect(at({ x: 20, y: 72 }).y).toBeCloseTo(0, 2)
    expect(at({ x: 20, y: 46 }).y).toBeCloseTo(4, 1)
  })

  it('rises by less and less further in', () => {
    const edge = { depthMm: 20, radiusMm: 1.8 }
    expect(riseOver(edge, 1.2, 0)).toBeCloseTo(3.6)
    expect(riseOver(edge, 1.2, 16)).toBeCloseTo(1.2)
    expect(riseOver(edge, 1.2, 30)).toBe(0)
  })
})
