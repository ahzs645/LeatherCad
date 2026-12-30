import { describe, expect, it } from 'vitest'
import type { PatternPiece, Point, Shape, StitchHole } from '../cad/cad-types'
import { createDefaultLineTypes } from '../cad/line-types'
import { createDefaultPatternPiece } from '../ops/pattern-piece-ops'
import { faceLinePoints } from './face-join-spots'
import { suggestFaceJoins } from './face-join-suggestions'

type Row = { id: string; from: [number, number]; to: [number, number] }
type Part = { id: string; box: [number, number, number, number]; rows: Row[] }

/** Holes every 4 mm along each row, both ends included. */
function drawn(parts: Part[]) {
  const shapes: Shape[] = []
  const stitchHoles: StitchHole[] = []
  const outlines = new Map<string, Point[]>()
  const patternPieces: PatternPiece[] = parts.map(({ id, box: [x, y, width, height], rows }) => {
    outlines.set(id, [{ x, y }, { x: x + width, y }, { x: x + width, y: y + height }, { x, y: y + height }])
    for (const row of rows) {
      const [start, end] = [row.from, row.to].map(([px, py]) => ({ x: px, y: py }))
      shapes.push({ id: row.id, type: 'line', layerId: 'layer-1', lineTypeId: 'type-stitch', start, end })
      const steps = Math.round(Math.hypot(end.x - start.x, end.y - start.y) / 4)
      for (let step = 0; step <= steps; step += 1) {
        stitchHoles.push({
          id: `${row.id}-${step}`, shapeId: row.id, angleDeg: 0, holeType: 'round', sequence: step,
          point: { x: start.x + ((end.x - start.x) * step) / steps, y: start.y + ((end.y - start.y) * step) / steps },
        })
      }
    }
    return { ...createDefaultPatternPiece(`${id}-edge`, 'layer-1', id), id }
  })
  return { patternPieces, shapes, stitchHoles, outlines, lineTypes: createDefaultLineTypes(), seamConnections: [], faceJoins: [] }
}

/** A U of stitches: down one side, across, and up the other. */
const pocketRows = (name: string, x: number, y: number, width: number, height: number): Row[] => [
  { id: `${name}-left`, from: [x, y], to: [x, y + height] },
  { id: `${name}-low`, from: [x, y + height], to: [x + width, y + height] },
  { id: `${name}-right`, from: [x + width, y + height], to: [x + width, y] },
]
const panel = (rows: Row[]): Part => ({ id: 'panel', box: [0, 0, 100, 120], rows })
const pocket = (rows: Row[]): Part => ({ id: 'pocket', box: [200, 0, 60, 50], rows })

describe('face joins the holes already show', () => {
  it('lays a pocket on the lines whose holes match its own', () => {
    const [found, ...rest] = suggestFaceJoins(drawn([panel(pocketRows('on', 22, 54, 56, 44)), pocket(pocketRows('own', 202, 4, 56, 44))]))
    expect(rest).toEqual([])
    expect(found).toMatchObject({ kind: 'sewn', pieceId: 'pocket', ontoPieceId: 'panel', side: 'front' })
    expect(found.faceDown).toBeUndefined()
    expect(found.lines).toHaveLength(3)
    expect(found.ontoLines.map(({ shapeId }) => shapeId).sort()).toEqual(['on-left', 'on-low', 'on-right'])
  })

  it('joins only the lines that have a partner', () => {
    const own = [...pocketRows('own', 202, 4, 56, 44), { id: 'trim', from: [206, 10], to: [254, 10] } satisfies Row]
    const [found] = suggestFaceJoins(drawn([panel(pocketRows('on', 22, 54, 56, 44)), pocket(own)]))
    expect(found.lines.map(({ shapeId }) => shapeId).sort()).toEqual(['own-left', 'own-low', 'own-right'])
  })

  it('takes the part of a longer line that the piece covers', () => {
    const document = drawn([panel(pocketRows('on', 22, 14, 56, 84)), pocket(pocketRows('own', 202, 4, 56, 44))])
    const [found] = suggestFaceJoins(document)
    const byId = new Map(document.shapes.map((shape) => [shape.id, shape]))
    const heights = found.ontoLines.filter(({ shapeId }) => shapeId !== 'on-low').map((line) => faceLinePoints(line, byId).map(({ y }) => y))
    expect(heights).toHaveLength(2)
    for (const ys of heights) {
      expect(Math.min(...ys)).toBeCloseTo(54, 1)
      expect(Math.max(...ys)).toBeCloseTo(98, 1)
    }
  })

  it('says nothing when the spacing differs, or when the two are joined already', () => {
    const near = drawn([panel(pocketRows('on', 22, 54, 56, 44)), pocket(pocketRows('own', 202, 4, 50, 40))])
    expect(suggestFaceJoins(near)).toEqual([])
    const same = drawn([panel(pocketRows('on', 22, 54, 56, 44)), pocket(pocketRows('own', 202, 4, 56, 44))])
    const [found] = suggestFaceJoins(same)
    expect(suggestFaceJoins({ ...same, faceJoins: [{ ...found, id: 'made' }] })).toEqual([])
  })
})
