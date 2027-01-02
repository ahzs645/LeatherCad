import { describe, expect, it } from 'vitest'
import { isAllInView, fitViewportToBounds, fitViewportToShapes } from './viewport-fit'

describe('fitViewportToBounds', () => {
  it('centers bounds and scales them inside the viewport margin', () => {
    const viewport = fitViewportToBounds({ minX: 0, minY: 0, width: 100, height: 50 }, { width: 300, height: 200 })

    expect(viewport.scale).toBeCloseTo(2.2)
    expect(viewport.x).toBeCloseTo(40)
    expect(viewport.y).toBeCloseTo(45)
  })

  it('keeps the drawing above the zoom buttons, given a DOM rectangle', () => {
    // A DOMRect keeps its size in getters, so copying it with a spread loses it.
    const rect = Object.create({ width: 600, height: 400 }) as { width: number; height: number }
    const viewport = fitViewportToShapes([
      { id: 'a', type: 'line', layerId: 'l', lineTypeId: 't', start: { x: 0, y: 0 }, end: { x: 100, y: 100 } },
    ], rect)
    expect(viewport.y + 100 * viewport.scale).toBeCloseTo(400 - 32 - 40)
    const covered = fitViewportToShapes([
      { id: 'a', type: 'line', layerId: 'l', lineTypeId: 't', start: { x: 0, y: 0 }, end: { x: 100, y: 100 } },
    ], rect, 40, 60)
    expect(covered.y).toBeCloseTo(100)
    expect(covered.y + 100 * covered.scale).toBeCloseTo(400 - 32 - 40)
  })
})

it('tells whether the whole drawing is in view', () => {
  const bounds = { minX: 0, minY: 0, width: 100, height: 50 }
  expect(isAllInView(bounds, { x: 10, y: 10, scale: 2 }, { width: 220, height: 120 })).toBe(true)
  expect(isAllInView(bounds, { x: 10, y: 10, scale: 2 }, { width: 150, height: 120 })).toBe(false)
  expect(isAllInView(bounds, { x: -20, y: 10, scale: 2 }, { width: 220, height: 120 })).toBe(false)
})
