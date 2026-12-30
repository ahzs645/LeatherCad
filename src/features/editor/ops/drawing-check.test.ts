import { describe, expect, it } from 'vitest'
import type { LineShape, Point, Shape } from '../cad/cad-types'
import { checkDrawing, fixAllFaults, fixFault } from './drawing-check'

const p = (x: number, y: number): Point => ({ x, y })
const line = (id: string, start: Point, end: Point, layerId = 'l'): LineShape => ({ id, type: 'line', layerId, lineTypeId: 'c', start, end })
const kinds = (shapes: Shape[]) => checkDrawing(shapes).map((fault) => fault.kind).sort()
const none = new Set<string>()

/** One corner open by 0.1 mm and the right side 0.2 degrees off. */
const lean = 40 * Math.tan((0.2 * Math.PI) / 180)
const untidy = [
  line('top', p(0, 0), p(80, 0)),
  line('right', p(80, 0), p(80 + lean, 40)),
  line('bottom', p(80 + lean, 40), p(0, 40)),
  line('left', p(0, 40), p(0, 0.1)),
]

describe('checkDrawing', () => {
  it('reports the open corner and the leaning side, and fixing all clears both', () => {
    expect(kinds(untidy)).toEqual(['gap', 'off-axis'])
    const fixed = fixAllFaults(untidy, none)
    expect([fixed.before, fixed.after]).toEqual([2, 0])
    const left = fixed.shapes.find((shape) => shape.id === 'left') as LineShape
    expect(left.end).toEqual(p(0, 0))
  })

  it('leaves joined and clearly separate ends alone', () => {
    expect(kinds([line('a', p(0, 0), p(50, 0)), line('b', p(50.04, 0), p(50.04, 30))])).toEqual([])
    expect(kinds([line('a', p(0, 0), p(50, 0)), line('b', p(50.25, 0), p(50.25, 30))])).toEqual([])
    expect(kinds([line('a', p(0, 0), p(50, 0)), line('b', p(50.1, 0), p(50.1, 30), 'other')])).toEqual([])
  })

  it('finds an end just short of a line, and runs it on to meet it', () => {
    const shapes = [line('a', p(0, 0), p(50, 0)), line('b', p(20, 0.1), p(20, 30))]
    expect(kinds(shapes)).toEqual(['t-gap'])
    const fixed = fixAllFaults(shapes, none)
    expect(fixed.after).toBe(0)
    expect((fixed.shapes[1] as LineShape).start.y).toBeCloseTo(0)
  })

  it('finds ends that cross a little past each other', () => {
    const shapes = [line('a', p(0, 0), p(50.03, 0)), line('b', p(50, -0.03), p(50, 30))]
    expect(kinds(shapes)).toEqual(['overshoot'])
    expect(fixAllFaults(shapes, none).after).toBe(0)
  })

  it('removes shapes without size', () => {
    expect(fixAllFaults([line('a', p(5, 5), p(5.004, 5)), line('b', p(0, 0), p(9, 0))], none).shapes.map((shape) => shape.id)).toEqual(['b'])
  })

  it('never touches a locked shape', () => {
    const locked = new Set(untidy.map((shape) => shape.id))
    expect(fixAllFaults(untidy, locked)).toEqual({ shapes: untidy, before: 2, after: 2 })
    expect(fixFault(untidy, checkDrawing(untidy)[0], locked)).toBeNull()
  })

  it('leaves a rounded rectangle alone', () => {
    const r = 5
    const d = r * (1 - Math.SQRT1_2)
    const arc = (id: string, start: Point, mid: Point, end: Point): Shape => ({ id, type: 'arc', layerId: 'l', lineTypeId: 'c', start, mid, end })
    expect(kinds([
      line('t', p(r, 0), p(40 - r, 0)), arc('tr', p(40 - r, 0), p(40 - d, d), p(40, r)),
      line('r', p(40, r), p(40, 20)), arc('tl', p(0, r), p(d, d), p(r, 0)), line('l', p(0, 20), p(0, r)), line('b', p(40, 20), p(0, 20)),
    ])).toEqual([])
  })

  it('checks a large drawing quickly', () => {
    const many = Array.from({ length: 3000 }, (_, i) => line(`l${i}`, p((i % 60) * 9, Math.floor(i / 60) * 9), p((i % 60) * 9 + 6, Math.floor(i / 60) * 9 + 5)))
    const start = performance.now()
    checkDrawing(many)
    expect(performance.now() - start).toBeLessThan(400)
  })
})
