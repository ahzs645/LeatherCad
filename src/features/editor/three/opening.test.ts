import { describe, expect, it } from 'vitest'
import type { DocFile, FoldLine, Point } from '../cad/cad-types'
import { resolveFaceJoins } from '../assembly/face-join-spots'
import { resolvePatternPieceChains } from '../ops/pattern-piece-ops'
import { foldLinesForPiece } from './assembled-fold-regions'
import { buildPieceMeshes } from './piece-mesh'
import { posedPiece, poseFromPlacement } from './piece-pose'
import { unplaced } from './shaped-placement'
import { findOpening } from './opening'
import { billfold, fixing, flapWallet, pouchWithFlap, pouchWithTab, toteWithHandles, trifoldWallet } from './face-join-fixtures'

function openingOf(doc: DocFile) {
  const pieceMeshes = buildPieceMeshes(doc.patternPieces!, resolvePatternPieceChains(doc.objects, doc.lineTypes).byShapeId)
  const foldsAt = (foldLines: FoldLine[]) => new Map(pieceMeshes.map((mesh) =>
    [mesh.pieceId, foldLinesForPiece(doc.patternPieces!.find(({ id }) => id === mesh.pieceId)!, foldLines, mesh)]))
  const opening = findOpening({
    pieceMeshes, foldLines: doc.foldLines, drawnFolds: foldsAt(doc.foldLines), placements: doc.piecePlacements3d ?? [],
    seamConnections: doc.seamConnections!, timeline: doc.threePreviewSettings?.foldTimeline,
    faceJoins: resolveFaceJoins(doc.faceJoins ?? [], {
      patternPieces: doc.patternPieces!, shapes: doc.objects, hardwareMarkers: doc.hardwareMarkers!,
      outlines: new Map(pieceMeshes.map((mesh) => [mesh.pieceId, mesh.outer])),
    }),
  })
  const place = (closed: number, pieceId: string, point: Point) => {
    const { foldLines, placements } = opening!.at(closed)
    const mesh = pieceMeshes.find((entry) => entry.pieceId === pieceId)!
    const placement = placements.find((entry) => entry.pieceId === pieceId) ?? unplaced(pieceId)
    return posedPiece(poseFromPlacement(mesh, placement, foldsAt(foldLines).get(pieceId))).point(point)
  }
  return { opening, place }
}

describe('a billfold with a lining over its spine', () => {
  it('rolls as one strip and lies on one of its halves, not on its spine', () => {
    const { roll } = openingOf(billfold()).opening!
    expect(roll).toMatchObject({ pieceId: 'body', stepCount: 1 })
    expect(roll!.folds.map(({ turn }) => Math.sign(turn))).toEqual([1, 1])
    expect(Math.abs(roll!.still - (roll!.folds[0].at + roll!.folds[1].at) / 2)).toBeGreaterThan(40)
  })
})

describe('a snap on a lining that crosses every fold', () => {
  it.each([[20, 202], [202, 20]])('is undone and opens, at %i on the lining and %i on the leather behind it', (at, on) => {
    const doc = billfold()
    const { join, markers } = fixing({ id: 'snap', kind: 'snap', piece: 'lining', at: [188, at], onto: 'body', on: [48, on] })
    const { opening } = openingOf({ ...doc, faceJoins: [...doc.faceJoins!, join], hardwareMarkers: [...doc.hardwareMarkers!, ...markers] })
    expect(opening!.releasedJoinIds).toEqual(['snap'])
  })
})

describe('a wallet that folds round what is in it', () => {
  const { opening, place } = openingOf(trifoldWallet(90))

  it('closes the panel on its narrow spine first and the flap last', () => {
    expect(opening!.steps.map(({ foldLineIds }) => [...foldLineIds].sort())).toEqual([['spine-3', 'spine-4'], ['spine-1', 'spine-2']])
    expect(opening!.releasedJoinIds).toEqual(['snap'])
  })

  it('lies flat when open and is as drawn when shut', () => {
    expect(opening!.at(0).foldLines.map(({ angleDeg }) => angleDeg)).toEqual([0, 0, 0, 0])
    expect(opening!.at(1).foldLines).toEqual(trifoldWallet(90).foldLines)
    expect(place(0, 'body', { x: 51, y: 5 }).y).toBeCloseTo(place(0, 'body', { x: 51, y: 200 }).y, 6)
  })

  it('rolls along one strip, every fold turning to the front', () => {
    const { roll } = opening!
    expect(roll).toMatchObject({ pieceId: 'body', stepCount: 2, joinIds: ['snap'] })
    expect(roll!.folds).toHaveLength(4)
    expect(new Set(roll!.folds.map(({ turn }) => Number(turn.toFixed(4))))).toEqual(new Set([Number((Math.sign(roll!.folds[0].turn) * Math.PI / 2).toFixed(4))]))
    // The back is what the others close onto.
    expect(roll!.still).toBeGreaterThan(roll!.folds[1].at)
    expect(roll!.still).toBeLessThan(roll!.folds[2].at)
  })

  it('has the panel shut and the flap still out half way', () => {
    const angles = Object.fromEntries(opening!.at(0.5).foldLines.map(({ id, angleDeg }) => [id, angleDeg]))
    expect(angles).toEqual({ 'spine-1': 0, 'spine-2': 0, 'spine-3': 90, 'spine-4': 90 })
  })
})

describe('a flap sewn on inside a wallet', () => {
  const { opening } = openingOf(flapWallet())
  const at = (closed: number) => {
    const { foldLines, releasedJoinIds } = opening!.at(closed)
    return { angles: foldLines.map(({ angleDeg }) => angleDeg), releasedJoinIds }
  }

  it('shuts before the wallet does, and its snap stays shut while the wallet moves', () => {
    expect(opening!.steps.map(({ foldLineIds }) => foldLineIds)).toEqual([['over'], ['middle']])
    expect(opening!.releasedJoinIds).toEqual(['snap'])
    expect(at(0.25)).toEqual({ angles: [0, 90], releasedJoinIds: ['snap'] })
    expect(at(0.75)).toEqual({ angles: [90, 180], releasedJoinIds: [] })
  })

  it('stands a little off the card panel when open', () => {
    const [, over] = at(0).angles
    expect(over).toBeGreaterThan(5)
    expect(over).toBeLessThan(30)
  })

  it('is no strip of its own: the body bends once the flap is shut', () => {
    expect(opening!.roll).toMatchObject({ pieceId: 'body', stepCount: 1, flapSteps: 1, joinIds: [] })
  })

  it('goes last where it folds round the outside', () => {
    const doc = flapWallet()
    doc.foldLines[0] = { ...doc.foldLines[0], direction: 'valley' }
    const outside = openingOf(doc).opening!
    expect(outside.steps.map(({ foldLineIds }) => foldLineIds)).toEqual([['middle'], ['over']])
    expect(outside.roll).toBeNull()
  })

  it('stays as drawn where both sides of its fold are sewn down', () => {
    const doc = flapWallet()
    const { join, markers } = fixing({ id: 'rivet', piece: 'flap', at: [190, 105], onto: 'body', on: [50, 15] })
    const { steps } = openingOf({ ...doc, faceJoins: [...doc.faceJoins!, join], hardwareMarkers: [...doc.hardwareMarkers!, ...markers] }).opening!
    expect(steps.map(({ foldLineIds }) => foldLineIds)).toEqual([['middle']])
  })
})

describe('what sewing holds shut', () => {
  it('opens the flap of a pouch and carries along what is sewn to its end', () => {
    const { opening, place } = openingOf(pouchWithFlap())
    expect(opening!.steps).toMatchObject([{ pieceId: 'back', foldLineIds: ['flap'] }])
    const reach = (closed: number) => place(closed, 'tongue', { x: 140, y: 20 }).distanceTo(place(closed, 'back', { x: 0, y: 0 }))
    for (const closed of [0, 0.3, 0.8]) expect(reach(closed)).toBeCloseTo(reach(1), 6)
    expect(place(0, 'tongue', { x: 200, y: 5 }).distanceTo(place(1, 'tongue', { x: 200, y: 5 }))).toBeGreaterThan(50)
    expect(place(0, 'front', { x: 200, y: 100 })).toEqual(place(1, 'front', { x: 200, y: 100 }))
  })

  it('leaves the creases of a bag alone whose sides are sewn', () => {
    const doc = toteWithHandles()
    doc.foldLines = doc.foldLines.map((fold) => ({ ...fold, angleDeg: 90 }))
    expect(openingOf(doc).opening).toBeNull()
  })

  it('undoes the snap of a tab but not its rivets', () => {
    expect(openingOf(pouchWithTab()).opening).toMatchObject({ steps: [{ foldLineIds: ['bottom'] }], releasedJoinIds: ['snap'] })
  })

  it('has nothing to open where nothing is folded', () => {
    expect(openingOf(trifoldWallet(0)).opening).toBeNull()
  })

  it('closes in the order written down, where there is one', () => {
    const doc = trifoldWallet(90)
    doc.threePreviewSettings!.foldTimeline = ['spine-1', 'spine-3'].map((id) => ({ id, commands: [{ foldLineId: id, targetAngleDeg: 90 }] }))
    expect(openingOf(doc).opening!.steps.map(({ foldLineIds }) => foldLineIds.includes('spine-1'))).toEqual([true, false])
  })
})
