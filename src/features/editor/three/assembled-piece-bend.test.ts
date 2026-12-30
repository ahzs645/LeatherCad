import { describe, expect, it } from 'vitest'
import { bendPiece } from './assembled-piece-bend'

const width = 40 * Math.PI
const wall = {
  outer: [{ x: 0, y: 0 }, { x: width, y: 0 }, { x: width, y: 30 }, { x: 0, y: 30 }],
  holes: [],
}
const tube = {
  origin: { x: 0, y: 0 },
  directionDeg: 0,
  startMm: 0,
  spans: [{ lengthMm: width, turnDeg: 360 }],
}

describe('bendPiece', () => {
  const result = bendPiece({ pieceMesh: wall, bend: tube, thicknessMm: 2 })

  it('rolls a wall into a tube whose two ends meet', () => {
    const start = result.mapPoint({ x: 0, y: 12 })
    const end = result.mapPoint({ x: width, y: 12 })
    expect(Math.hypot(start.x - end.x, start.y - end.y, start.z - end.z)).toBeLessThan(1e-6)
    const opposite = result.mapPoint({ x: width / 2, y: 12 })
    expect(Math.hypot(start.x - opposite.x, start.y - opposite.y)).toBeCloseTo(40, 4)
  })

  it('draws the leather where it says each point is', () => {
    for (let index = 0; index < result.positions.length / 3; index += 1) {
      const at = result.mapPoint({ x: result.restPositions[index * 2], y: result.restPositions[index * 2 + 1] })
      expect(Math.hypot(
        at.x - result.positions[index * 3],
        at.y - result.positions[index * 3 + 1],
        at.z - result.positions[index * 3 + 2],
      )).toBeLessThan(1e-3)
    }
  })

  it('strains a tight roll more than a wide one', () => {
    const tight = bendPiece({
      pieceMesh: wall,
      bend: { ...tube, spans: [{ lengthMm: width, turnDeg: 1440 }] },
      thicknessMm: 2,
    })
    expect(Math.max(...tight.stress)).toBeGreaterThan(Math.max(...result.stress))
  })
})
