import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { DocFile, PocketContent, Shape, StitchHole } from '../cad/cad-types'
import { evaluateShapeAt } from '../ops/geometry/path-core'
import { documentOutlines } from '../ops/piece-outline'
import type { StretchDocument } from '../ops/piece-stretch'
import { stretchPiece } from '../ops/piece-stretch'
import { toteWithHandles, pouchWithFlap, trifoldWallet } from '../three/face-join-fixtures'
import { fitItem } from './pockets'
import { MONEY_GROUPS } from './pocket-items'
import { largestNote, sizeForMoney, whatFitsIn, widenToClose, type ResizeSettings } from './resize'

const open = (doc: DocFile): StretchDocument => ({
  ...doc, shapes: doc.objects, stitchHoles: doc.stitchHoles ?? [], patternPieces: doc.patternPieces ?? [], seamConnections: doc.seamConnections ?? [],
  pieceInterfaces: [], pieceNotches: [], piecePlacementLabels: [], seamAllowances: [], hardwareMarkers: doc.hardwareMarkers ?? [], dimensionLines: [],
  faceJoins: doc.faceJoins ?? [],
})
const holding = (...contents: Array<[string, string, number]>): ResizeSettings =>
  ({ thicknessMm: 1.2, placements: [], contents: contents.map(([pocketId, itemId, count]): PocketContent => ({ pocketId, itemId, count })) })
const FULL = holding(['divider seam', 'usd', 25], ['pocket sides', 'card', 8])

/** Round holes every 3.5 mm along the middle of a line, the way the stitch tool puts them. */
function row(shape: Shape, from: number, to: number, pitch = 3.5): StitchHole[] {
  const [a, b] = [evaluateShapeAt(shape, 0), evaluateShapeAt(shape, 1)]
  const length = Math.hypot(b.x - a.x, b.y - a.y)
  return Array.from({ length: Math.floor((to - from) / pitch) + 1 }, (_, index) => ({
    id: `${shape.id}-hole-${index}`, shapeId: shape.id, point: evaluateShapeAt(shape, (from + index * pitch) / length), angleDeg: 0, holeType: 'round', sequence: index,
    endHole: index === 0,
  }))
}
const steps = (holes: StitchHole[]) => holes.slice(1).map(({ point }, index) => Math.hypot(point.x - holes[index].point.x, point.y - holes[index].point.y))
const drawn = (document: StretchDocument, pieceId: string) => documentOutlines(document).closed.find(({ piece }) => piece?.id === pieceId)!.chain.polygon
const heightOf = (document: StretchDocument, pieceId: string) => { const y = drawn(document, pieceId).map((point) => point.y); return Math.max(...y) - Math.min(...y) }
const widthOf = (document: StretchDocument, pieceId: string) => { const x = drawn(document, pieceId).map((point) => point.x); return Math.max(...x) - Math.min(...x) }

describe('a piece with its end folded under, lying up to the band', () => {
  it('stays as it is when only the leather under it gets longer past the fold', () => {
    // The divider ends 14 mm short of its cut edge once that is folded under, and the band is out there.
    const doc = open(trifoldWallet(90))
    const cut = drawn(doc, 'divider')
    const finished = cut.map(({ x, y }) => ({ x, y: Math.max(y, 84) }))
    const onto = ({ x, y }: { x: number; y: number }) => ({ x: x - 140, y: y + 6 })
    const band = { pieceId: 'body', along: { x: 0, y: 1 }, bands: [{ from: 78, to: 88, byMm: 4 }] }
    const change = (lies: { finished?: typeof cut }) => {
      const result = stretchPiece(doc, band, [{ pieceId: 'divider', ontoPieceId: 'body', onto, ...lies }])
      if (!result.ok) throw new Error(result.reason)
      return result
    }
    expect(change({}).pieces).toEqual(['body', 'divider'])
    expect(heightOf(change({}).document, 'divider')).toBeCloseTo(60, 6)
    expect(change({ finished }).pieces).toEqual(['body'])
    expect(drawn(change({ finished }).document, 'divider')).toEqual(cut)
  })
})

describe('widening strips for what is inside', () => {
  const wallet = open(trifoldWallet(90))

  it('widens both spines of an overfull wallet by no more than it takes', () => {
    expect(whatFitsIn(wallet, FULL).closing.verdict).toBe('open')
    const widened = widenToClose(wallet, FULL)
    if (!widened.ok) throw new Error(widened.reason)
    const { closing } = whatFitsIn(widened.document, FULL)
    expect(closing.verdict).toBe('flat')
    expect(closing.overMm).toBeGreaterThan(-0.55)
    expect(widened.strips.map(({ foldNames }) => [...foldNames].sort().join(' '))).toEqual(['spine-1 spine-2', 'spine-3 spine-4'])
    const gained = widened.strips.reduce((sum, { fromMm, toMm }) => sum + toMm - fromMm, 0)
    expect(heightOf(widened.document, 'body')).toBeCloseTo(heightOf(wallet, 'body') + gained, 6)
    // Nothing is sewn over a spine, so no other piece changes.
    expect(heightOf(widened.document, 'divider')).toBeCloseTo(56, 6)
    expect(widened.unmatched).toEqual([])
  })

  it('widens the strip round it as much as the one inside, so the snap still meets', () => {
    const bills = holding(['divider seam', 'usd', 40])
    const widened = widenToClose(wallet, bills)
    if (!widened.ok) throw new Error(widened.reason)
    const [outer, inner] = widened.strips.map(({ fromMm, toMm }) => toMm - fromMm).sort((a, b) => b - a)
    expect(outer).toBe(inner)
    expect(whatFitsIn(widened.document, bills).closing.verdict).toBe('flat')
  })

  it('leaves the original alone, and says so when there is nothing to do', () => {
    const before = JSON.stringify(wallet)
    widenToClose(wallet, FULL)
    expect(JSON.stringify(wallet)).toBe(before)
    expect(widenToClose(wallet, holding(['divider seam', 'usd', 1]))).toEqual({ ok: false, reason: 'It closes flat as it is' })
  })
})

describe('the same wallet for the money of another country', () => {
  const wallet = open(trifoldWallet(90))
  const five = holding(['divider seam', 'usd', 5], ['pocket sides', 'card', 2], ['coin seam', 'us-quarter', 2])

  it.each(MONEY_GROUPS.map(({ id }) => id).filter((id) => id !== 'us'))('%s: as much room round the note, and it still snaps shut', (to) => {
    const sized = sizeForMoney(wallet, 'us', to, five)
    if (!sized.ok) throw new Error(sized.reason)
    const taller = Math.ceil((largestNote(to).shortMm - largestNote('us').shortMm) * 2) / 2
    expect(sized.tallerMm).toBe(taller)
    // Cards are wider than a folded note, so they set the width before and after.
    expect(sized.widerMm).toBe(0)
    expect(sized.warnings).toEqual([])
    // The back and the front panel over it; the flap keeps its length.
    expect(heightOf(sized.document, 'body')).toBeCloseTo(heightOf(wallet, 'body') + 2 * taller, 6)
    expect(heightOf(sized.document, 'divider')).toBeCloseTo(56 + taller, 6)
    expect(widthOf(sized.document, 'body')).toBeCloseTo(widthOf(wallet, 'body'), 6)
    const fits = whatFitsIn(sized.document, { ...five, contents: sized.contents })
    expect(fits.closing.verdict).toBe('flat')
    expect(fitItem(fits.pockets.find(({ pieceId }) => pieceId === 'divider')!, largestNote(to)).fits).toBe(true)
    expect(sized.contents.map(({ count }) => count)).toEqual([5, 2, 2])
    expect(sized.contents[1].itemId).toBe('card')
  })

  it('comes back to the same size', () => {
    const there = sizeForMoney(wallet, 'us', 'euro', five)
    if (!there.ok) throw new Error(there.reason)
    const back = sizeForMoney(there.document, 'euro', 'us', { ...five, contents: there.contents })
    if (!back.ok) throw new Error(back.reason)
    expect(Math.abs(heightOf(back.document, 'body') - heightOf(wallet, 'body'))).toBeLessThanOrEqual(1)
    expect(back.contents[0].itemId).toBe('usd')
  })

  it('says which money a pocket has to take when it takes none', () => {
    expect(sizeForMoney(open(toteWithHandles()), 'us', 'euro', holding())).toMatchObject({ ok: false })
  })
})

describe('stretching a piece', () => {
  const wallet = open(trifoldWallet(90))
  const lines = new Map(wallet.shapes.map((shape) => [shape.id, shape]))
  const holed: StretchDocument = {
    ...wallet, stitchHoles: ['divider-line-right', 'divider-3'].flatMap((id) => row(lines.get(id)!, 3, 52)),
  }
  const { lying } = whatFitsIn(holed, holding())

  it('spaces the stitches out alike on both pieces', () => {
    const stretched = stretchPiece(holed, { pieceId: 'body', along: { x: 0, y: 1 }, bands: [{ from: 90, to: 120, byMm: 11 }] }, lying)
    if (!stretched.ok) throw new Error(stretched.reason)
    const [on, own] = ['divider-line-right', 'divider-3'].map((id) => stretched.document.stitchHoles.filter(({ shapeId }) => shapeId === id))
    expect(on.length).toBe(18)
    expect(own.length).toBe(on.length)
    for (const step of [...steps(on), ...steps(own)]) expect(step).toBeCloseTo(60 / 17, 3)
    expect(new Set(on.map(({ id }) => id)).size).toBe(on.length)
    expect(on.map(({ sequence }) => sequence)).toEqual(on.map((_, index) => index))
    expect(on.filter(({ endHole }) => endHole)).toHaveLength(1)
  })

  it('takes leather out too, and refuses to take out more than there is', () => {
    const shorter = stretchPiece(holed, { pieceId: 'body', along: { x: 0, y: 1 }, bands: [{ from: 90, to: 120, byMm: -10 }] }, lying)
    expect(shorter.ok && heightOf(shorter.document, 'divider')).toBeCloseTo(46, 6)
    expect(stretchPiece(holed, { pieceId: 'body', along: { x: 0, y: 1 }, bands: [{ from: 90, to: 100, byMm: -10 }] }, lying))
      .toEqual({ ok: false, reason: 'There is not that much leather to take out there' })
  })

  it('gets wider with everything that lies on it, the snap still in the middle', () => {
    const wider = stretchPiece(holed, { pieceId: 'body', along: { x: 1, y: 0 }, bands: [{ from: 5, to: 97, byMm: 10 }] }, lying)
    if (!wider.ok) throw new Error(wider.reason)
    expect([...wider.pieces].sort()).toEqual(['body', 'card-pocket', 'coin-front', 'divider', 'facing'])
    for (const id of wider.pieces) expect(widthOf(wider.document, id)).toBeCloseTo(112, 6)
    const middleOf = (pieceId: string) => { const x = drawn(wider.document, pieceId).map((point) => point.x); return (Math.max(...x) + Math.min(...x)) / 2 }
    const markers = wider.document.hardwareMarkers
    for (const { point } of markers) expect(['body', 'card-pocket', 'facing'].some((id) => Math.abs(middleOf(id) - point.x) < 1e-6)).toBe(true)
  })

  it('moves over what is drawn beyond it, and nothing lands on anything', () => {
    const wider = stretchPiece(holed, { pieceId: 'body', along: { x: 1, y: 0 }, bands: [{ from: 5, to: 97, byMm: 60 }] }, lying)
    if (!wider.ok) throw new Error(wider.reason)
    const body = Math.max(...drawn(wider.document, 'body').map(({ x }) => x))
    for (const id of ['divider', 'coin-front', 'facing', 'card-pocket']) expect(Math.min(...drawn(wider.document, id).map(({ x }) => x))).toBeGreaterThan(body + 37)
  })

  it('follows seams sewn edge to edge', () => {
    const pouch = open(pouchWithFlap(90))
    const { lying: on } = whatFitsIn(pouch, holding())
    const deeper = stretchPiece(pouch, { pieceId: 'back', along: { x: 0, y: 1 }, bands: [{ from: 80, to: 130, byMm: 15 }] }, on)
    if (!deeper.ok) throw new Error(deeper.reason)
    expect(heightOf(deeper.document, 'front')).toBeCloseTo(105, 6)
    expect(heightOf(deeper.document, 'tongue')).toBeCloseTo(20, 6)
    expect(deeper.document.seamConnections.map(({ fromSpans, toSpans }) => [fromSpans, toSpans])).toEqual(pouch.seamConnections.map(({ fromSpans, toSpans }) => [fromSpans, toSpans]))
    expect(deeper.unmatched).toEqual([])
  })

  it('keeps a join on part of a line where it was', () => {
    const doc = trifoldWallet(90)
    const partly = open({ ...doc, faceJoins: doc.faceJoins!.map((join) => (join.kind === 'sewn' && join.pieceId === 'divider'
      ? { ...join, ontoLines: join.ontoLines.map((line, index) => (index === 0 ? { ...line, from: 0.125 } : line)) } : join)) })
    const stretched = stretchPiece(partly, { pieceId: 'body', along: { x: 0, y: 1 }, bands: [{ from: 100, to: 120, byMm: 14 }] }, whatFitsIn(partly, holding()).lying)
    if (!stretched.ok) throw new Error(stretched.reason)
    const join = stretched.document.faceJoins.find((entry) => entry.kind === 'sewn' && entry.pieceId === 'divider')!
    expect(join.kind === 'sewn' && join.ontoLines[0].from).toBeCloseTo(0.1, 6)
  })
})

it('has the fixture and the file alike', () => {
  const saved = JSON.parse(readFileSync('docs/fixtures/trifold-wallet.doc.json', 'utf8')) as { documentName: string }
  expect(saved.documentName).toBe(trifoldWallet(90).documentName)
})
