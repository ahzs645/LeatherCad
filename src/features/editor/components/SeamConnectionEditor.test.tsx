import { createElement } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { changeValue, cleanupRender, renderForTest } from '../../../test/render'
import type { PatternPiece, PieceEdgeSpan, SeamConnection } from '../cad/cad-types'
import { SeamConnectionEditor } from './SeamConnectionEditor'

const span = (pieceId: string, shape: string): PieceEdgeSpan => ({ pieceId, edgeIndex: 0, boundaryShapeId: shape, t0: 0, t1: 1, reversed: false })
const piece = { id: 'p', name: 'Body' } as PatternPiece

describe('SeamConnectionEditor', () => {
  let rendered: ReturnType<typeof renderForTest> | null = null
  afterEach(() => { cleanupRender(rendered); rendered = null })

  const show = (connection: SeamConnection, lengths: { from: number[]; to: number[] }, againstOutline = false) => {
    const update = vi.fn()
    rendered = renderForTest(createElement(SeamConnectionEditor, {
      piece, connection, counterpartPieceName: 'Other', index: 0, sides: { from: { lengthsMm: lengths.from, againstOutline }, to: { lengthsMm: lengths.to, againstOutline: false } },
      onUpdateSeamConnection: update, onDeleteSeamConnection: () => {},
    }))
    return { update, inputs: [...rendered.container.querySelectorAll<HTMLInputElement>('.pattern-toggle-grid input')] }
  }

  it('sets where a seam stops in mm and keeps the drawn edge it names', () => {
    const connection: SeamConnection = { id: 's', kind: 'sewn', reversed: false, from: span('p', 'side'), to: span('q', 'end'), fromSpan: span('p', 'side'), toSpan: span('q', 'end') }
    const { update, inputs } = show(connection, { from: [220], to: [172.8] })
    expect(inputs).toHaveLength(2)
    changeValue(inputs[1], '172.8')
    const patch = update.mock.calls.at(-1)![1] as SeamConnection
    expect(patch.fromSpan).toMatchObject({ boundaryShapeId: 'side', t0: 0 })
    expect(patch.fromSpan!.t1).toBeCloseTo(172.8 / 220)
  })

  it('moves the last edge of a many-edge side, and offers both sides of a piece sewn to itself', () => {
    const connection: SeamConnection = {
      id: 's', kind: 'sewn', reversed: false, from: span('p', 'a'), to: span('p', 'c'),
      fromSpan: span('p', 'a'), toSpan: span('p', 'c'), fromSpans: [span('p', 'a'), span('p', 'b')],
    }
    const { update, inputs } = show(connection, { from: [40, 40], to: [80] })
    expect(inputs).toHaveLength(4)
    changeValue(inputs[1], '30')
    const patch = update.mock.calls.at(-1)![1] as SeamConnection
    expect(patch.fromSpans!.map((entry) => entry.t1)).toEqual([1, 0.75])
  })

  it('counts from the corner that was clicked, on an edge picked against the outline', () => {
    const picked = { ...span('p', 'left'), reversed: true }
    const connection: SeamConnection = { id: 's', kind: 'sewn', reversed: false, from: picked, to: span('q', 'side'), fromSpan: picked, toSpan: span('q', 'side') }
    const { update, inputs } = show(connection, { from: [70], to: [41] }, true)
    changeValue(inputs[0], '28')
    const patch = update.mock.calls.at(-1)![1] as SeamConnection
    expect(patch.fromSpan).toMatchObject({ t0: 0 })
    expect(patch.fromSpan!.t1).toBeCloseTo(0.6)
  })
})
