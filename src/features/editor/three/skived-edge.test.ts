import { describe, expect, it } from 'vitest'
import type { Point } from '../cad/cad-types'
import { faceMoved, finerAlong, inRow, sewnEdges, sinking, skivedEdge, withMade } from './skived-edge'

const outer = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 60 }, { x: 0, y: 60 }]
const row = (from: Point, to: Point) => Array.from({ length: 24 }, (_, index) => ({ x: from.x + ((to.x - from.x) * index) / 23, y: from.y + ((to.y - from.y) * index) / 23 }))
/** Stitched along three sides, open at the top. */
const pocket = [...row({ x: 3, y: 3 }, { x: 3, y: 57 }), ...row({ x: 3, y: 57 }, { x: 97, y: 57 }), ...row({ x: 97, y: 57 }, { x: 97, y: 3 })]
const skive = { toMm: 0.6, widthMm: 8 }

describe('an edge that is skived', () => {
  it('is only thinned where it is sewn', () => {
    const edge = skivedEdge({ skive }, 1.6, sewnEdges(outer, pocket))!
    expect(edge.takenAt({ x: 50, y: 60 })).toBeCloseTo(1)
    expect(edge.takenAt({ x: 0, y: 30 })).toBeCloseTo(1)
    expect(edge.takenAt({ x: 50, y: 56 })).toBeCloseTo(0.5)
    expect(edge.takenAt({ x: 50, y: 0 })).toBe(0)
    expect(edge.takenAt({ x: 50, y: 30 })).toBe(0)
  })

  it('is left alone without stitches, or where it is thinner already', () => {
    expect(sewnEdges(outer, [])).toEqual([])
    expect(sewnEdges(outer, [{ x: 50, y: 30 }])).toEqual([])
    expect(skivedEdge({ skive }, 0.5, [outer])).toBeNull()
    expect(skivedEdge({}, 1.6, [outer])).toBeNull()
  })

  it('goes all round when all of it is sewn, and takes few spots of a join for a row', () => {
    const held = skivedEdge({ skive }, 1.6, sewnEdges(outer, inRow([{ x: 20, y: 2 }, { x: 44, y: 2 }, { x: 68, y: 2 }])))!
    expect([5, 30, 55, 90].map((x) => held.takenAt({ x, y: 0 }) > 0.99)).toEqual([false, true, true, false])
    const round = [...row({ x: 3, y: 3 }, { x: 97, y: 3 }), ...pocket]
    expect(sewnEdges(outer, round)).toEqual([[...outer, outer[0]]])
  })

  it('has corners enough for its slope, and is the same sheet', () => {
    const edge = skivedEdge({ skive }, 1.6, sewnEdges(outer, pocket))!
    const flat = outer.flatMap(({ x, y }) => [x, y])
    const { triangles, loops, made } = finerAlong({ rest: flat, triangles: [0, 1, 2, 0, 2, 3], loops: [[0, 1, 2, 3]] }, edge)
    const rest = withMade(flat, 2, made)
    const at = (vertex: number) => ({ x: rest[vertex * 2], y: rest[vertex * 2 + 1] })
    let area = 0
    for (let face = 0; face < triangles.length; face += 3) {
      const [a, b, c] = [0, 1, 2].map((corner) => at(triangles[face + corner]))
      const own = ((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / 2
      expect(own).toBeGreaterThan(0)
      area += own
      const middle = { x: (a.x + b.x + c.x) / 3, y: (a.y + b.y + c.y) / 3 }
      expect(Math.abs((edge.takenAt(a) + edge.takenAt(b) + edge.takenAt(c)) / 3 - edge.takenAt(middle))).toBeLessThan(0.12)
    }
    expect(area).toBeCloseTo(6000, 1)
    // Every side of a triangle that is no other's is part of the rim: nothing comes apart.
    const sides = new Map<string, number>()
    for (let face = 0; face < triangles.length; face += 3) for (let corner = 0; corner < 3; corner += 1) {
      const key = [triangles[face + corner], triangles[face + ((corner + 1) % 3)]].sort((a, b) => a - b).join('|')
      sides.set(key, (sides.get(key) ?? 0) + 1)
    }
    expect([...sides.values()].filter((count) => count === 1)).toHaveLength(loops[0].length)
    expect(Math.max(...sides.values())).toBe(2)
  })
})

describe('leather on leather that was pared', () => {
  const spots = [{ at: { x: 0, y: 0 }, on: { x: 200, y: 0 } }, { at: { x: 0, y: 60 }, on: { x: 200, y: 60 } }, { at: { x: 100, y: 60 }, on: { x: 300, y: 60 } }]
  const join = (pieceId: string, ontoPieceId: string) => ({ kind: 'sewn' as const, pieceId, ontoPieceId, side: 'front' as const, faceDown: false, spots })
  const edge = (x: number, side: 1 | -1) => ({ ...skivedEdge({ skive }, 1.6, [[{ x, y: 0 }, { x, y: 60 }]])!, side })

  it('settles down as far as that came down, and so does what lies on it', () => {
    const paredOf = (id: string) => (id === 'under' ? edge(200, 1) : null)
    const middle = sinking([join('top', 'middle'), join('middle', 'under')], paredOf)
    // The page of each is 200 further on than the one that lies on it.
    const [sink, above] = [middle('middle')!, middle('top')]
    expect(sink.side).toBe(-1)
    expect(sink.takenAt({ x: 0, y: 30 })).toBeCloseTo(1)
    expect(sink.takenAt({ x: 20, y: 30 })).toBeCloseTo(0)
    expect(above?.takenAt({ x: -200, y: 30 })).toBeCloseTo(1)
    expect(faceMoved({ pared: null, sink }, 1, { x: 0, y: 30 })).toBeCloseTo(-1)
    expect(faceMoved({ pared: null, sink }, -1, { x: 0, y: 30 })).toBeCloseTo(1)
  })

  it('stays where it is on a face that did not move', () => {
    expect(sinking([join('top', 'under')], () => edge(200, -1))('top')).toBeNull()
    expect(sinking([join('a', 'b'), join('b', 'a')], () => null)('a')).toBeNull()
  })
})
