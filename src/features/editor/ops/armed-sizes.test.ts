import { afterEach, describe, expect, it } from 'vitest'
import { constrainToArmed, setArmedSizes } from './armed-sizes'

afterEach(() => setArmedSizes({}))
const origin = [{ x: 0, y: 0 }]

describe('constrainToArmed', () => {
  it('keeps the pointer free until a size is typed', () => {
    const point = { x: 3, y: 4 }
    expect(constrainToArmed('line', origin, point)).toBe(point)
    expect(constrainToArmed('rectangle', origin, point)).toEqual(point)
  })
  it('holds a length towards the pointer', () => {
    setArmedSizes({ length: 50 })
    expect(constrainToArmed('line', origin, { x: 3, y: -4 })).toEqual({ x: 30, y: -40 })
  })
  it('holds one side of a rectangle and leaves the other free', () => {
    setArmedSizes({ width: 80 })
    expect(constrainToArmed('rectangle', origin, { x: -3, y: 17 })).toEqual({ x: -80, y: 17 })
  })
  it('measures a typed angle upwards on screen', () => {
    setArmedSizes({ length: 10, angle: 90 })
    const point = constrainToArmed('line', origin, { x: 5, y: 5 })
    expect(point.x).toBeCloseTo(0)
    expect(point.y).toBeCloseTo(-10)
  })
})
