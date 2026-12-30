import { describe, expect, it } from 'vitest'
import type { DocFile, HardwareMarker } from '../cad/cad-types'
import { parseFaceJoin } from '../editor-face-join-parsers'
import { parseImportedJsonDocument } from '../editor-json-import'
import { editorDocumentReducer } from '../state/providers/EditorDocumentStateProvider'
import type { EditorDocumentState } from '../state/editor-domain-types'
import { insertTemplateDocIntoCurrent } from '../templates/template-repository'
import { patchPocket, pouchWithTab, trifoldWallet } from '../three/face-join-fixtures'
import { HARDWARE_PART_DEFAULTS } from './hardware-parts'
import { joinsOnPieces, renameFaceJoin, updateFaceJoin } from './face-join-ops'
import { copySelectionToClipboard, parseClipboardPayload, pasteClipboardPayload, serializeClipboardPayload, translateSelection } from './shape-selection-ops'

const stateOf = (doc: DocFile) => ({
  shapes: doc.objects, lineTypes: doc.lineTypes, sketchGroups: [], patternPieces: doc.patternPieces!, hardwareMarkers: doc.hardwareMarkers!,
  faceJoins: doc.faceJoins!, foldLines: doc.foldLines, dimensionLines: doc.dimensionLines ?? [],
}) as unknown as EditorDocumentState
const shapesOf = (doc: DocFile, piece: string) => new Set(doc.objects.filter(({ id }) => id.startsWith(`${piece}-`)).map(({ id }) => id))
const markerAt = (state: EditorDocumentState, id: string) => state.hardwareMarkers.find((marker) => marker.id === id)?.point

describe('markers of a face join', () => {
  const doc = pouchWithTab()
  const state = stateOf(doc)
  const tab = shapesOf(doc, 'tab')

  it('follow their piece when it is moved, in the same step', () => {
    const moved = editorDocumentReducer(state, { type: 'shapes', value: (shapes) => translateSelection(shapes, tab, 10, -5) })
    expect(markerAt(moved, 'tab-1-a')).toEqual({ x: 172, y: 3 })
    expect(markerAt(moved, 'tab-1-b')).toEqual(markerAt(state, 'tab-1-b'))
  })

  it('stay when only an edge is moved, and when undo puts shapes back', () => {
    const stretched = editorDocumentReducer(state, { type: 'shapes', value: (shapes) => translateSelection(shapes, new Set(['tab-1']), 10, 0) })
    expect(stretched.hardwareMarkers).toBe(state.hardwareMarkers)
    const undone = editorDocumentReducer(state, { type: 'shapes', value: translateSelection(state.shapes, tab, 10, 0) })
    expect(undone.hardwareMarkers).toBe(state.hardwareMarkers)
  })

  it('go with a deleted piece, and leave the holes in the other', () => {
    const next = editorDocumentReducer(state, { type: 'patternPieces', value: (pieces) => pieces.filter(({ id }) => id !== 'tab') })
    expect(next.faceJoins).toEqual([])
    expect(next.hardwareMarkers.map(({ id }) => id)).toEqual(['tab-1-b', 'tab-2-b', 'snap-b'])
  })

  it('end the join when one is deleted by itself', () => {
    const next = editorDocumentReducer(state, { type: 'hardwareMarkers', value: (markers) => markers.filter(({ id }) => id !== 'snap-a') })
    expect(next.faceJoins.map(({ id }) => id)).toEqual(['tab-1', 'tab-2'])
    expect(next.hardwareMarkers).toHaveLength(5)
  })
})

describe('a window or a trim that no join holds', () => {
  const doc = pouchWithTab()
  const bar: HardwareMarker = { id: 'bar', layerId: 'layer-1', point: { x: 162, y: 40 }, kind: 'trim', label: 'Trim', holeDiameterMm: 0, spacingMm: 0, visible: true, ...HARDWARE_PART_DEFAULTS.trim, rotationDeg: 30 }
  const loose: HardwareMarker = { ...doc.hardwareMarkers![0], id: 'loose' }
  const state = { ...stateOf(doc), faceJoins: [], hardwareMarkers: [bar, loose] }
  const tab = shapesOf(doc, 'tab')

  it('moves and turns with the piece it is on; a plain hole stays as it always did', () => {
    const moved = editorDocumentReducer(state, { type: 'shapes', value: (shapes) => translateSelection(shapes, tab, 10, -5) })
    expect(moved.hardwareMarkers).toEqual([{ ...bar, point: { x: 172, y: 35 } }, loose])
  })

  it('goes when that piece is deleted', () => {
    const next = editorDocumentReducer(state, { type: 'patternPieces', value: (pieces) => pieces.filter(({ id }) => id !== 'tab') })
    expect(next.hardwareMarkers).toEqual([loose])
    const other = editorDocumentReducer(state, { type: 'patternPieces', value: (pieces) => pieces.filter(({ id }) => id !== 'pouch') })
    expect(other.hardwareMarkers).toEqual([bar, loose])
  })

  it('is copied with it', () => {
    expect(joinsOnPieces(new Set(['tab']), [], state).hardwareMarkers).toEqual([bar])
    expect(joinsOnPieces(new Set(['pouch']), [], state).hardwareMarkers).toEqual([])
  })
})

it('drops a deleted line from a sewn join, and the join with its last one', () => {
  const state = stateOf(patchPocket())
  const without = (...ids: string[]) => editorDocumentReducer(state, { type: 'shapes', value: (shapes) => shapes.filter(({ id }) => !ids.includes(id)) })
  expect(without('sew-low').faceJoins[0]).toMatchObject({ ontoLines: [{ shapeId: 'sew-left' }, { shapeId: 'sew-right' }] })
  expect(without('sew-low', 'sew-left', 'sew-right').faceJoins).toEqual([])
})

describe('face joins on copies', () => {
  const doc = pouchWithTab()
  const copy = (...pieces: string[]) => {
    const selected = new Set(pieces.flatMap((piece) => [...shapesOf(doc, piece)]))
    const payload = {
      ...copySelectionToClipboard(doc.objects, [], doc.patternPieces!, [], [], [], [], [], selected),
      ...joinsOnPieces(new Set(pieces), doc.faceJoins!, { patternPieces: doc.patternPieces!, shapes: doc.objects, hardwareMarkers: doc.hardwareMarkers!, lineTypes: doc.lineTypes }),
    }
    return pasteClipboardPayload(parseClipboardPayload(serializeClipboardPayload(payload))!, { x: 300, y: 0 }, null)
  }

  it('join the copies when both pieces are copied', () => {
    const pasted = copy('pouch', 'tab')
    expect(pasted.faceJoins).toHaveLength(3)
    const [join] = pasted.faceJoins
    expect(join.id).not.toBe('tab-1')
    expect(pasted.patternPieces.map(({ id }) => id)).toEqual(expect.arrayContaining([join.pieceId, join.ontoPieceId]))
    const marker = pasted.hardwareMarkers.find(({ id }) => join.kind === 'fixing' && id === join.markerId)
    expect(marker?.point).toEqual({ x: 462, y: 8 })
  })

  it('leave the holes loose when only one is', () => {
    const pasted = copy('tab')
    expect(pasted.faceJoins).toEqual([])
    expect(pasted.hardwareMarkers).toHaveLength(3)
  })

  it('come along with a template', () => {
    const inserted = insertTemplateDocIntoCurrent(trifoldWallet(), [], [], [], [], [])
    expect(inserted.insertedFaceJoins).toHaveLength(5)
    const pieces = inserted.insertedPatternPieces.map(({ id }) => id)
    const shapes = new Set(inserted.insertedShapeIds)
    for (const join of inserted.insertedFaceJoins) {
      expect(pieces).toEqual(expect.arrayContaining([join.pieceId, join.ontoPieceId]))
      if (join.kind === 'sewn') expect([...join.lines, ...join.ontoLines].every(({ shapeId }) => shapes.has(shapeId))).toBe(true)
    }
  })
})

it('survives saving and opening, and drops what makes no sense', () => {
  const doc = trifoldWallet()
  const open = (faceJoins: unknown[]) => parseImportedJsonDocument(JSON.stringify({ ...doc, faceJoins })).doc
  // Opening gives every shape a new id. The joins are to go on naming the same shapes.
  const { objects, faceJoins } = open(doc.faceJoins!)
  const renamed = new Map(doc.objects.map(({ id }, index) => [id, objects[index].id]))
  expect(faceJoins).toEqual(doc.faceJoins!.map((join) => renameFaceJoin(join, renamed)))
  const [sewn, fixed] = [doc.faceJoins![0], doc.faceJoins![4]]
  expect(open([null, 7, { ...sewn, lines: [] }, { ...sewn, pieceId: 'gone' }, { ...fixed, markerId: 'gone' }, { ...fixed, kind: 'glued' }]).faceJoins).toEqual([])
  // A file from before there were any.
  expect(parseImportedJsonDocument(JSON.stringify({ ...doc, faceJoins: undefined })).doc.faceJoins).toEqual([])
})

describe('changing how a join lies', () => {
  const joins = pouchWithTab().faceJoins!
  const [first, second, snap] = joins

  it('turns every join between the same two pieces to the other side', () => {
    const opposite = { ...second, pieceId: second.ontoPieceId, ontoPieceId: second.pieceId, side: 'back' as const }
    expect(updateFaceJoin([first, opposite, snap], first.id, { side: 'back' }).map(({ side }) => side)).toEqual(['back', 'front', 'back'])
    expect(updateFaceJoin([first, opposite], first.id, { faceDown: true }).map(({ side, faceDown }) => [side, faceDown]))
      .toEqual([['front', true], ['front', true]])
  })

  it('sets and clears an angle on that join alone', () => {
    const turned = updateFaceJoin(joins, snap.id, { turnDeg: 30 })
    expect(turned.map((join) => join.kind === 'fixing' && join.turnDeg)).toEqual([undefined, undefined, 30])
    expect(updateFaceJoin(turned, snap.id, { turnDeg: null })).toEqual(joins)
  })
})

it('reads part of a line from either end', () => {
  const line = (span: object) => {
    const join = parseFaceJoin({ id: 'j', kind: 'sewn', pieceId: 'a', ontoPieceId: 'b', side: 'back', lines: [{ shapeId: 's', ...span }], ontoLines: [{ shapeId: 't' }] })
    return join?.kind === 'sewn' ? join.lines[0] : null
  }
  expect(line({ from: 0.2 })).toEqual({ shapeId: 's', from: 0.2, to: 1 })
  expect(line({ to: 0.8 })).toEqual({ shapeId: 's', from: 0, to: 0.8 })
  expect(line({ from: 0.8, to: 0.2 })).toEqual({ shapeId: 's' })
})
