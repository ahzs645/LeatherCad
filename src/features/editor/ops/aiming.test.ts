import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Shape, SnapSettings } from '../cad/cad-types'
import { aimAt, aimScale, isMagnified, keepLevel, snapDotsNear, stopAiming } from './aiming'
import { magnifiedGridStep } from './reference-grid'

const settings: SnapSettings = { enabled: true, grid: true, gridStep: 0, endpoints: true, midpoints: true, quarterPoints: false, guides: false, hardware: false }
const line = (id: string, x1: number, y1: number, x2: number, y2: number): Shape =>
  ({ id, type: 'line', layerId: 'l', lineTypeId: 't', start: { x: x1, y: y1 }, end: { x: x2, y: y2 } })
const shapes = [line('a', 0, 0, 100, 0), line('b', 50, -40, 50, 60)]

describe('aiming', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    stopAiming()
    vi.useRealTimers()
  })
  const at = (x: number, y: number, now: number, mayMagnify = true) =>
    aimAt({ screen: { x: x * 2, y: y * 2 }, world: { x, y }, scale: 2, shapes, settings, mayMagnify, now })

  it('shows the points of the nearest shape and the crossings close by', () => {
    const points = snapDotsNear(shapes, { x: 40, y: 3 }, 2, settings).map((dot) => dot.point)
    expect(points).toEqual([{ x: 50, y: 0 }, { x: 0, y: 0 }, { x: 100, y: 0 }])
    expect(snapDotsNear(shapes, { x: 40, y: 3 }, 2, { ...settings, enabled: false })).toEqual([])
    expect(snapDotsNear(shapes, { x: 400, y: 300 }, 2, settings)).toEqual([])
  })

  it('leaves room between the dots of a curve made of short lines', () => {
    const steps = Array.from({ length: 20 }, (_, index) => line(`s${index}`, index, 0, index + 1, 0))
    const dots = snapDotsNear(steps, { x: 10, y: 1 }, 2, settings)
    expect(dots.length).toBeGreaterThan(0)
    for (const a of dots) for (const b of dots) if (a !== b) expect(Math.hypot(a.point.x - b.point.x, a.point.y - b.point.y) * 2).toBeGreaterThanOrEqual(8)
  })

  it('magnifies after a rest near a point, and closes on a fast move', () => {
    at(48, 4, 0)
    vi.advanceTimersByTime(399)
    expect(isMagnified()).toBe(false)
    vi.advanceTimersByTime(1)
    expect(isMagnified()).toBe(true)
    expect(aimScale(2)).toBe(8)
    at(48.5, 4, 1000)
    at(49, 4, 1040)
    expect(isMagnified()).toBe(true)
    at(60, 4, 1080)
    expect(isMagnified()).toBe(false)
  })

  it('stays shut while the pointer keeps moving, far from points, or before drawing starts', () => {
    for (let step = 0; step < 6; step += 1) {
      at(40 + step * 2, 4, step * 200)
      vi.advanceTimersByTime(200)
    }
    expect(isMagnified()).toBe(false)
    at(400, 300, 5000)
    vi.advanceTimersByTime(1000)
    expect(isMagnified()).toBe(false)
    at(48, 4, 9000, false)
    vi.advanceTimersByTime(1000)
    expect(isMagnified()).toBe(false)
  })

  it('keeps an almost level line level without hiding the next grid line', () => {
    const start = { x: 0.3, y: 0.7 }
    expect(keepLevel('line', start, { x: 99, y: 2 }, { x: 100, y: 0 }, 2)).toEqual({ x: 100, y: 0.7 })
    expect(keepLevel('line', start, { x: 1, y: 60 }, { x: 0, y: 60 }, 2)).toEqual({ x: 0.3, y: 60 })
    expect(keepLevel('line', { x: 0, y: 0 }, { x: 100, y: 5 }, { x: 100, y: 5 }, 2)).toEqual({ x: 100, y: 5 })
    expect(keepLevel('rectangle', start, { x: 99, y: 2 }, { x: 100, y: 0 }, 2)).toEqual({ x: 100, y: 0 })
  })

  it('has a finer grid inside', () => {
    expect(magnifiedGridStep(0, 10.5, 'mm')).toBe(1)
    expect(magnifiedGridStep(10, 40, 'mm')).toBe(1)
    expect(magnifiedGridStep(5, 10, 'mm')).toBe(1)
  })
})
