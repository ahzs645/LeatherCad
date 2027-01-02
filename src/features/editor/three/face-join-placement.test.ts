import { describe, expect, it } from 'vitest'
import type { DocFile, FoldLine, Point } from '../cad/cad-types'
import { resolveFaceJoins } from '../assembly/face-join-spots'
import { resolvePatternPieceChains } from '../ops/pattern-piece-ops'
import { foldLinesForPiece } from './assembled-fold-regions'
import { closeSeams, type Assembly } from './close-seams'
import {
  fixing, joinedPencilCase, linedPatch, patchPocket, pouchWithSewnTab, pouchWithTab, toteWithHandles, toteWithShoulderStrap, trifoldWallet,
} from './face-join-fixtures'
import { layOnFaces, measureFaceJoinGaps } from './face-join-placement'
import { buildPieceMeshes } from './piece-mesh'
import { posedPiece, poseFromPlacement } from './piece-pose'
import { unplaced } from './shaped-placement'

function assemblyOf(doc: DocFile): Assembly {
  const pieceMeshes = buildPieceMeshes(doc.patternPieces!, resolvePatternPieceChains(doc.objects, doc.lineTypes).byShapeId)
  const [drawnFolds, restingFolds] = [new Map<string, FoldLine[]>(), new Map<string, FoldLine[]>()]
  for (const mesh of pieceMeshes) {
    const folds = foldLinesForPiece(doc.patternPieces!.find((piece) => piece.id === mesh.pieceId)!, doc.foldLines, mesh)
    if (folds.length > 0) (folds.some(({ angleDeg }) => angleDeg > 0.5) ? drawnFolds : restingFolds).set(mesh.pieceId, folds)
  }
  return {
    pieceMeshes, drawnFolds, restingFolds,
    seamConnections: doc.seamConnections!,
    thicknessMm: doc.threePreviewSettings!.thicknessMm,
    faceJoins: resolveFaceJoins(doc.faceJoins!, {
      patternPieces: doc.patternPieces!, shapes: doc.objects, hardwareMarkers: doc.hardwareMarkers!,
      outlines: new Map(pieceMeshes.map((mesh) => [mesh.pieceId, mesh.outer])),
    }),
  }
}

/** Close a document and stand its leather where that puts it. */
function closed(doc: DocFile) {
  const assembly = assemblyOf(doc)
  const closure = closeSeams(assembly)
  const folds = new Map([...assembly.drawnFolds!, ...assembly.restingFolds!].map(([pieceId, list]) =>
    [pieceId, list.map((fold) => closure.turnedFolds.find(({ id }) => id === fold.id) ?? fold)]))
  const leather = (pieceId: string) => {
    const mesh = assembly.pieceMeshes.find((entry) => entry.pieceId === pieceId)!
    const placement = closure.placements.find((entry) => entry.pieceId === pieceId) ?? unplaced(pieceId)
    return posedPiece(poseFromPlacement(mesh, placement, folds.get(pieceId)))
  }
  const place = (pieceId: string, x: number, y: number, height = 0) => leather(pieceId).point({ x, y }, height)
  const gapOf = (id: string) => closure.faces!.gaps.find((gap) => gap.joinId === id)!.gapMm
  return { assembly, closure, leather, place, gapOf, widest: Math.max(...closure.faces!.gaps.map(({ gapMm }) => gapMm)) }
}
const withoutJoins = (doc: DocFile): DocFile => ({ ...doc, faceJoins: [] })
/** The seams of a pattern are to come out as they would with nothing laid on. */
function expectSeamsUntouched(doc: DocFile) {
  const [joined, plain] = [closed(doc).closure, closeSeams(assemblyOf(withoutJoins(doc)))]
  expect(joined.gaps).toEqual(plain.gaps)
  expect(joined.turnedFolds).toEqual(plain.turnedFolds)
  const sewn = new Set(doc.seamConnections!.flatMap(({ from, to }) => [from.pieceId, to.pieceId]))
  for (const placement of plain.placements.filter(({ pieceId }) => sewn.has(pieceId))) expect(joined.placements).toContainEqual(placement)
  return joined
}
const round = (value: number) => Math.round(value * 10) / 10 + 0

describe('a lining over a patch', () => {
  it('rises over the patch, is down at its stitches and comes down beside the patch', () => {
    const { place, widest } = closed(linedPatch())
    expect(widest).toBeLessThan(0.05)
    // Over the middle of the patch, well beside it, and at the sewn edge.
    const over = (x: number, y: number) => place('lining', 300 + x - 4, y - 10).distanceTo(place('panel', x, y))
    expect(over(95, 60)).toBeCloseTo(4, 1)
    expect(over(40, 60)).toBeCloseTo(2, 1)
    expect(over(95, 10)).toBeCloseTo(2, 1)
  })

  it('stays flat next to a patch it does not cover', () => {
    const { closure, place } = closed(linedPatch(true))
    for (const x of [300, 380, 460]) expect(place('lining', x, 50).distanceTo(place('panel', x - 296, 60))).toBeCloseTo(2, 2)
    expect(closure.placements.find(({ pieceId }) => pieceId === 'lining')!.fit?.shape).toBeUndefined()
  })
})

describe('a tote with riveted handles', () => {
  const tote = closed(toteWithHandles())

  it('meets every rivet and stands both handles up', () => {
    expect(tote.closure.angleDeg).toBe(90)
    expect(tote.closure.faces!.gaps).toHaveLength(8)
    expect(tote.widest).toBeLessThan(0.1)
    for (const [id, x] of [['front-handle', 248], ['back-handle', 278]] as const) {
      const [end, top] = [tote.place(id, x, 8), tote.place(id, x, 150)]
      // Up is away from the base, which lies in the plane of the front at y 160.
      const up = tote.place('bag', 105, 0).sub(tote.place('bag', 105, 160)).normalize()
      expect(top.clone().sub(end).dot(up)).toBeGreaterThan(90)
    }
  })

  it('keeps each handle on the outside, clear of the bag', () => {
    const inside = tote.place('bag', 105, 80).add(tote.place('bag', 105, 320)).multiplyScalar(0.5)
    for (const [id, x, down] of [['front-handle', 248, 34], ['back-handle', 278, 366]] as const) {
      const [rivet, wall] = [tote.place(id, x, 8), tote.place('bag', 75, down)]
      expect(rivet.distanceTo(wall)).toBeCloseTo(1.8, 1)
      const out = wall.clone().sub(rivet)
      expect(out.dot(inside.clone().sub(rivet))).toBeGreaterThan(0)
    }
  })

  it('does not stretch a handle', () => {
    let length = 0
    for (let y = 0; y < 300; y += 2) length += tote.place('front-handle', 248, y).distanceTo(tote.place('front-handle', 248, y + 2))
    expect(length).toBeGreaterThan(298)
    expect(length).toBeLessThan(301)
  })

  it('changes nothing about the seams and folds of the bag', () => {
    expectSeamsUntouched(toteWithHandles())
  })
})

it('arches a shoulder strap from one side of the bag to the other', () => {
  const tote = closed(toteWithShoulderStrap())
  expect(tote.widest).toBeLessThan(0.1)
  const [left, middle, right] = [8, 350, 692].map((y) => tote.place('strap', 250, y))
  expect(left.distanceTo(right)).toBeGreaterThan(120)
  const up = tote.place('bag', 105, 0).sub(tote.place('bag', 105, 160)).normalize()
  expect(middle.clone().sub(left).dot(up)).toBeGreaterThan(250)
  expect(Math.abs(middle.distanceTo(left) - middle.distanceTo(right))).toBeLessThan(1)
  expectSeamsUntouched(toteWithShoulderStrap())
})

describe('a patch pocket', () => {
  it('lies flat on its panel, on its three lines', () => {
    const { closure, place, widest } = closed(patchPocket())
    expect(widest).toBeLessThan(0.01)
    expect(closure.placements.map(({ pieceId }) => pieceId)).toEqual(['pocket'])
    expect(place('pocket', 240, 0).toArray().map(round)).toEqual([60, 1.5, 50])
    expect(place('pocket', 320, 70).toArray().map(round)).toEqual([140, 1.5, 120])
  })

  it('goes on the other face, or face down, when asked', () => {
    const doc = patchPocket()
    const [join] = doc.faceJoins!
    const back = closed({ ...doc, faceJoins: [{ ...join, side: 'back' }] })
    expect(back.widest).toBeLessThan(0.01)
    expect(round(back.place('pocket', 280, 35).y)).toBe(-1.5)
    expect(back.leather('pocket').normal({ x: 280, y: 35 }).y).toBeCloseTo(-1, 6)
    const down = closed({ ...doc, faceJoins: [{ ...join, faceDown: true }] })
    expect(down.widest).toBeLessThan(0.01)
    expect(round(down.place('pocket', 280, 35).y)).toBe(1.5)
    expect(down.leather('pocket').normal({ x: 280, y: 35 }).y).toBeCloseTo(-1, 6)
  })

  it('stacks a second pocket a thickness further out', () => {
    const doc = patchPocket()
    const [join] = doc.faceJoins!
    const second = { ...doc.patternPieces![1], id: 'second', boundaryShapeId: 'second-0' }
    const twin = doc.objects.filter(({ id }) => id.startsWith('pocket')).map((shape) => ({ ...shape, id: shape.id.replace('pocket', 'second') }))
    const { place, widest } = closed({
      ...doc,
      objects: [...doc.objects, ...twin],
      patternPieces: [...doc.patternPieces!, second],
      faceJoins: [join, { ...join, id: 'over', pieceId: 'second', lines: ['second-1', 'second-2', 'second-3'].map((shapeId) => ({ shapeId })) } as typeof join],
    })
    expect(widest).toBeLessThan(0.01)
    expect(round(place('second', 280, 35).y)).toBe(3)
  })
})

describe('one fixing', () => {
  const pinned = (turnDeg?: number) => {
    const doc = patchPocket()
    const { join, markers } = fixing({ id: 'pin', piece: 'pocket', at: [280, 10], onto: 'panel', on: [100, 60], turnDeg })
    return closed({ ...doc, hardwareMarkers: markers, faceJoins: [join] })
  }

  it('leaves the piece turned as it was', () => {
    const { place, widest } = pinned()
    expect(widest).toBeLessThan(0.01)
    expect(place('pocket', 280, 60).toArray().map(round)).toEqual([100, 1.5, 110])
  })

  it('turns it clockwise by a typed angle', () => {
    // What hung below the rivet swings to its left.
    expect(pinned(90).place('pocket', 280, 60).toArray().map(round)).toEqual([50, 1.5, 60])
  })
})

describe('a tab that snaps over the front of a folded pouch', () => {
  it.each([['riveted', pouchWithTab], ['sewn on by its end', pouchWithSewnTab]])('%s, goes round the top and not through it', (_, make) => {
    const { closure, place, leather, widest, assembly } = closed(make())
    expect(widest).toBeLessThan(0.5)
    expect(closure.gaps.every((gap) => gap.closed)).toBe(true)
    expect(closure.placements.some(({ pieceId, fit }) => pieceId === 'tab' && fit?.shape)).toBe(true)
    // Front and back lie in one plane, so the side of it says where the tab is.
    const front = leather('pouch').normal({ x: 60, y: 28 })
    const [top, tab] = [place('pouch', 60, 200), assembly.pieceMeshes.find(({ pieceId }) => pieceId === 'tab')!]
    const down = place('pouch', 60, 100).sub(top).normalize()
    let crossings = 0
    let was = 0
    for (let y = tab.bounds.minY; y <= tab.bounds.maxY; y += 1) {
      const from = place('tab', 162, y).sub(top)
      const side = Math.sign(from.dot(front))
      if (was !== 0 && side !== was) {
        crossings += 1
        expect(from.dot(down)).toBeLessThan(0.5)
      }
      was = side || was
    }
    expect(crossings).toBeLessThanOrEqual(1)
    expect(was).toBe(1)
  })

  it('says how far a tab too short to reach stays off', () => {
    const short = closed(pouchWithTab(60))
    expect(short.widest).toBeGreaterThan(3)
  })
})

it('straps the pencil case and lays its stiffeners inside, leaving its seams alone', () => {
  const doc = joinedPencilCase()
  const closure = expectSeamsUntouched(doc)
  expect(closure.gaps.every((gap) => gap.closed)).toBe(true)
  expect(closure.faces!.gaps).toHaveLength(10)
  expect(Math.max(...closure.faces!.gaps.map(({ gapMm }) => gapMm))).toBeLessThan(1)
})

describe('a wallet folded from one strip', () => {
  const wallet = closed(trifoldWallet())

  it('folds itself so that the snap meets, near 90 degrees at every crease', () => {
    expect(wallet.gapOf('snap')).toBeLessThan(0.5)
    expect(wallet.closure.turnedFolds).toHaveLength(4)
    for (const { angleDeg } of wallet.closure.turnedFolds) expect(Math.abs(angleDeg - 90)).toBeLessThan(6)
  })

  it('leaves every crease square when that already closes it', () => {
    // Leather thick enough to fill the difference between the two spines.
    const doc = trifoldWallet()
    const { closure, gapOf } = closed({ ...doc, threePreviewSettings: { ...doc.threePreviewSettings!, thicknessMm: 1.6 } })
    expect(gapOf('snap')).toBeLessThan(1)
    expect(closure.turnedFolds.map(({ angleDeg }) => angleDeg)).toEqual([90, 90, 90, 90])
  })

  it('only measures the snap when the folds were set by hand', () => {
    const { closure, gapOf } = closed(trifoldWallet(90))
    expect(closure.turnedFolds).toEqual([])
    // The top spine is 4 wider than the bottom one, and two thicknesses lie between.
    expect(gapOf('snap')).toBeCloseTo(1.6, 1)
    expect(closure.placements.some(({ fit }) => fit?.shape)).toBe(false)
  })

  it('stacks the inside and keeps edges flush', () => {
    const { place, leather, widest } = closed(trifoldWallet(90))
    expect(widest).toBeLessThan(2)
    const inward = leather('body').normal({ x: 51, y: 100 }).negate()
    const off = (id: string, at: Point, y: number) => place(id, at.x, at.y).sub(place('body', 51, y)).dot(inward)
    expect(off('divider', { x: 191, y: 120 }, 126)).toBeCloseTo(1.2, 6)
    expect(off('coin-front', { x: 191, y: 180 }, 124)).toBeCloseTo(2.4, 6)
    // The pocket's side edge runs along the body's, a thickness out from its front.
    const flush = place('card-pocket', 140, 25).distanceTo(place('body', 102, 179, 1.2))
    expect(flush).toBeLessThan(0.01)
  })
})

it('holds a piece in place that nothing else reaches, whatever is asked for', () => {
  const doc = trifoldWallet(90)
  const assembly = assemblyOf(doc)
  const layout = layOnFaces({ ...assembly, faceJoins: [], placements: [] })
  expect(layout.placements).toEqual([])
  expect(measureFaceJoinGaps({ faceJoins: [], layers: layout.layers, thicknessMm: 1.2, leatherOf: layout.leatherOf })).toEqual([])
})

describe('a snap on a piece that is sewn down', () => {
  /** The wallet with its snap set in the flap facing instead of through the body. */
  const snappedByFacing = (foldDeg: number, direction: FoldLine['direction']): DocFile => {
    const doc = trifoldWallet(foldDeg)
    const { markers, join } = fixing({ id: 'snap', kind: 'snap', piece: 'facing', at: [191, 214], onto: 'card-pocket', on: [191, 25] })
    return {
      ...doc,
      foldLines: doc.foldLines.map((fold) => ({ ...fold, direction })),
      hardwareMarkers: markers,
      faceJoins: [...doc.faceJoins!.filter(({ id }) => id !== 'snap'), join],
    }
  }

  it.each(['valley', 'mountain'] as const)('never bends it, folded %s, and says how far off it is', (direction) => {
    const wallet = closed(snappedByFacing(90, direction))
    for (const placement of wallet.closure.placements) expect(placement.fit).toBeUndefined()
    expect(wallet.gapOf('facing seam')).toBeLessThan(0.5)
    expect(wallet.gapOf('snap') > 10).toBe(direction === 'mountain')
  })
})
