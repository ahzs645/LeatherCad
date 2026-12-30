import { describe, expect, it } from 'vitest'
import { parsePiecePlacement3d } from './editor-preview-parsers'

const placement = {
  pieceId: 'wall',
  translationMm: { x: 1, y: 2, z: 3 },
  rotationDeg: { x: 90, y: 0, z: 0 },
  flipped: false,
  bend: { origin: { x: 5, y: 6 }, directionDeg: 90, startMm: 0, spans: [{ lengthMm: 120, turnDeg: 360 }] },
}

describe('parsePiecePlacement3d', () => {
  it('keeps the bend of a piece through save and open', () => {
    expect(parsePiecePlacement3d(JSON.parse(JSON.stringify(placement)))).toEqual(placement)
  })

  it('lays the piece flat when its bend cannot be read', () => {
    const parsed = parsePiecePlacement3d({ ...placement, bend: { origin: { x: 0, y: 0 }, spans: 'round' } })
    expect(parsed?.pieceId).toBe('wall')
    expect(parsed?.bend).toBeUndefined()
  })
})
