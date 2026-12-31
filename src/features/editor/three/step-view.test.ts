import { describe, expect, it } from 'vitest'
import { buildCuttingList } from '../ops/cutting-list'
import { trifoldWallet } from './face-join-fixtures'
import { viewAtStep } from './step-view'
import type { ThreeBridgeDocument } from './three-bridge-types'

const flat = trifoldWallet()
const doc = { ...flat, foldLines: flat.foldLines.map((fold) => ({ ...fold, angleDeg: 90 })) }
const list = buildCuttingList({
  objects: doc.objects, lineTypes: doc.lineTypes, foldLines: doc.foldLines, patternPieces: doc.patternPieces!, stitchHoles: doc.stitchHoles ?? [],
  hardwareMarkers: doc.hardwareMarkers ?? [], seamConnections: doc.seamConnections ?? [], faceJoins: doc.faceJoins ?? [],
}, 1.2)
const document = {
  shapes: doc.objects, patternPieces: doc.patternPieces, foldLines: doc.foldLines, stitchHoles: doc.stitchHoles ?? [], seamConnections: [], stitchPairs: [], faceJoins: doc.faceJoins!.map((join) => ({ ...join, opens: join.kind === 'fixing' })),
  piecePlacements3d: [], hardware: doc.hardwareMarkers!.map((marker) => ({ marker, pieceId: '' })),
} as unknown as ThreeBridgeDocument
const at = (index: number) => viewAtStep({ document, steps: list.steps, index, study: list.study, openedAt: (closed) => ({ foldLines: doc.foldLines.map((fold) => ({ ...fold, angleDeg: fold.angleDeg * closed })), placements: [], releasedJoinIds: [] }) })
const indexOf = (id: string) => list.steps.findIndex((step) => step.id.startsWith(id))

describe('the model at a step', () => {
  it('lies flat and in pieces while they are cut', () => {
    const { document: shown, opened, view } = at(0)
    expect(view!.pieceIds.size).toBe(doc.patternPieces!.length)
    expect(shown.faceJoins).toEqual([])
    expect(shown.hardware).toEqual([])
    expect(opened!.foldLines.every(({ angleDeg }) => angleDeg === 0)).toBe(true)
  })

  it('hangs a piece over its place while it is glued on, and joins it after', () => {
    const index = indexOf('glue:')
    const { glue } = list.steps[index]
    const { view, document: shown } = at(index)
    expect(view!.raised).toMatchObject({ pieceId: glue!.pieceId, ontoPieceId: glue!.ontoPieceId })
    expect([...view!.pieceIds].sort()).toEqual([glue!.pieceId, glue!.ontoPieceId].sort())
    expect(view!.lines.length).toBeGreaterThan(0)
    expect(view!.lines.every(({ as, pieceId }) => as === 'glue' && pieceId === glue!.ontoPieceId)).toBe(true)
    expect(shown.faceJoins!.length).toBeGreaterThan(0)
    expect(view!.up).toEqual({ pieceId: glue!.ontoPieceId, side: view!.raised!.side })
  })

  it('has its fittings only once they are set', () => {
    const index = indexOf('set:')
    expect(at(index - 1).document.hardware!.length).toBeLessThan(at(index).document.hardware!.length)
  })

  it('is skived and stamped only once that is done', () => {
    const [piece, plain] = doc.patternPieces!
    const outline = doc.objects.find(({ id }) => id === piece.boundaryShapeId)!
    const letters = { id: 'letters', type: 'text', layerId: outline.layerId, lineTypeId: outline.lineTypeId, start: { x: 0, y: 0 }, end: { x: 9, y: 0 }, text: 'AB' }
    const made = { ...document, shapes: [...document.shapes, letters], patternPieces: [{ ...piece, skive: { toMm: 0.6, widthMm: 8 } }, ...doc.patternPieces!.slice(1)] } as unknown as ThreeBridgeDocument
    const step = (id: string) => ({ ...list.steps[0], id })
    const steps = [step('first'), step(`skive:${piece.id}`), step('stamp:letters'), step('last')]
    const shown = steps.map((_, index) => {
      const seen = viewAtStep({ document: made, steps, index, study: list.study, openedAt: () => ({ foldLines: [], placements: [], releasedJoinIds: [] }) }).document
      return [seen.patternPieces.find(({ id }) => id === piece.id)?.skive !== undefined, seen.shapes.some(({ id }) => id === 'letters')]
    })
    expect(shown).toEqual([[false, false], [true, false], [true, true], [true, true]])
    expect(plain.skive).toBeUndefined()
  })

  it('is whole and shut at the end, with nothing over its place', () => {
    const { opened, view } = at(list.steps.length - 1)
    expect(view).toMatchObject({ raised: null, lines: [] })
    expect(opened!.foldLines.some(({ angleDeg }) => angleDeg !== 0)).toBe(true)
  })
})
