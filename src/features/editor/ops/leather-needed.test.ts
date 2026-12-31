import { expect, it } from 'vitest'
import { CUT_GAP_MM, layOutPieces } from './leather-needed'

const box = (id: string, width: number, height: number, quantity = 1) => ({ id, quantity, polygon: [{ x: 0, y: 0 }, { x: width, y: 0 }, { x: width, y: height }, { x: 0, y: height }] })
const area = (layout: ReturnType<typeof layOutPieces>) => layout!.widthMm * layout!.heightMm

it('takes one piece and the room round it', () => {
  const layout = layOutPieces([box('a', 100, 60)])!
  expect([layout.widthMm, layout.heightMm].sort((a, b) => a - b)).toEqual([60 + 2 * CUT_GAP_MM, 100 + 2 * CUT_GAP_MM])
})

it('puts pieces beside each other with a gap between them', () => {
  const layout = layOutPieces([box('a', 100, 60, 4)])
  // Four of 100 × 60 are 240 cm². With the gaps the best is a little over that, and never less.
  expect(area(layout)).toBeGreaterThan(4 * 6000)
  expect(area(layout)).toBeLessThan(4 * 6000 * 1.35)
})

it('fits every piece, whatever its shape', () => {
  const layout = layOutPieces([box('belt', 900, 40), box('loop', 60, 12, 2)])!
  expect(Math.max(layout.widthMm, layout.heightMm)).toBeGreaterThanOrEqual(900 + 2 * CUT_GAP_MM)
  expect(Math.min(layout.widthMm, layout.heightMm)).toBeLessThan(80)
})

it('gives up on more than anyone would wait for, and on none', () => {
  expect(layOutPieces([box('a', 10, 10, 500)])).toBeNull()
  expect(layOutPieces([])).toBeNull()
})

it('checks the total before expanding a large cutting list into individual copies', () => {
  expect(layOutPieces([box('a', 10, 10, Number.MAX_SAFE_INTEGER)])).toBeNull()
  expect(layOutPieces([box('a', 10, 10, 20), box('b', 10, 10, 21)])).toBeNull()
})
