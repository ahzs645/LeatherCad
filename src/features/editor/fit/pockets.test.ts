import { describe, expect, it } from 'vitest'
import type { DocFile } from '../cad/cad-types'
import { resolveFaceJoins } from '../assembly/face-join-spots'
import { resolvePatternPieceChains } from '../ops/pattern-piece-ops'
import { foldLinesForPiece } from '../three/assembled-fold-regions'
import { patchPocket, pouchWithFlap, trifoldWallet } from '../three/face-join-fixtures'
import { buildPieceMeshes } from '../three/piece-mesh'
import { pocketItem } from './pocket-items'
import { findPockets, fitItem, piecesLyingOn, type LyingParams } from './pockets'

export function pocketsOf(doc: DocFile) {
  const pieceMeshes = buildPieceMeshes(doc.patternPieces!, resolvePatternPieceChains(doc.objects, doc.lineTypes).byShapeId)
  const foldsOf = new Map(pieceMeshes.map((mesh) => [mesh.pieceId, foldLinesForPiece(doc.patternPieces!.find(({ id }) => id === mesh.pieceId)!, doc.foldLines, mesh)]))
  const params: LyingParams = {
    pieceMeshes, shapes: doc.objects, stitchHoles: doc.stitchHoles ?? [], foldLinesOf: (id) => foldsOf.get(id) ?? [],
    seamConnections: doc.seamConnections!, faceJoins: doc.faceJoins ?? [], sideOf: () => 'front',
    resolvedJoins: resolveFaceJoins(doc.faceJoins ?? [], {
      patternPieces: doc.patternPieces!, shapes: doc.objects, hardwareMarkers: doc.hardwareMarkers!, outlines: new Map(pieceMeshes.map((mesh) => [mesh.pieceId, mesh.outer])),
    }),
  }
  return findPockets(piecesLyingOn(params), { ...params, thicknessMm: 1.2 })
}

describe('the pockets of a wallet', () => {
  const pockets = pocketsOf(trifoldWallet(90))
  const bills = pockets.find(({ pieceId }) => pieceId === 'divider')!
  const cards = pockets.find(({ pieceId }) => pieceId === 'card-pocket')!

  it('finds the pockets and leaves out the facing, which holds nothing', () => {
    expect(pockets.map(({ pieceId }) => pieceId).sort()).toEqual(['card-pocket', 'coin-front', 'divider'])
  })

  it('measures inside the stitches, 3 mm in from an edge that has no holes', () => {
    expect(bills.widthMm).toBeCloseTo(102 - 6 - 1.2, 1)
    expect(bills.mouthMm[1]).toBeCloseTo(56 - 3 - 0.6, 1)
    expect(bills.slidesThrough).toBe(false)
    expect(bills.creasesMm.map(Math.round)).toEqual([62, 76])
  })

  it('knows a pocket sewn on its sides alone lets things through', () => {
    expect(cards.slidesThrough).toBe(true)
    expect(cards.widthMm).toBeCloseTo(94.8, 1)
  })

  it('folds a bill once and bends it over the spine', () => {
    const fit = fitItem(bills, pocketItem('usd')!)
    expect(fit).toMatchObject({ fits: true, layers: 2, acrossMm: 78, alongMm: 66.3, overCreases: 1 })
    expect(fit.sideRoomMm).toBeCloseTo(16.8, 1)
  })

  it('takes a card the long way across, and no phone', () => {
    const card = fitItem(cards, pocketItem('card')!)
    expect(card).toMatchObject({ fits: true, acrossMm: 85.6, pastLeatherMm: 0 })
    // It slides back out of the open end until it no longer sticks out.
    expect(card.fromFloorMm).toBeCloseTo(cards.leatherMm - 53.98, 6)
    expect(fitItem(bills, pocketItem('phone')!)).toMatchObject({ fits: false, blockedBy: 'width' })
    expect(fitItem(cards, pocketItem('phone')!)).toMatchObject({ fits: false, blockedBy: 'depth' })
  })
})

it('reads a patch pocket and a pouch sewn along its edges', () => {
  expect(pocketsOf(patchPocket())).toMatchObject([{ slidesThrough: false }])
  const [pouch] = pocketsOf(pouchWithFlap())
  expect(pouch).toMatchObject({ pieceId: 'front', ontoPieceId: 'back', slidesThrough: false })
  expect(pouch.widthMm).toBeCloseTo(120 - 6 - 1.2, 1)
  expect(pouch.creasesMm.map(Math.round)).toEqual([86])
})
