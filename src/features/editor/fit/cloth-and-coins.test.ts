import { describe, expect, it } from 'vitest'
import type { DocFile, PieceCloth } from '../cad/cad-types'
import { parsePatternPiece } from '../editor-parsers'
import { buildCuttingList, type CuttingListDocument } from '../ops/cutting-list'
import { costsOf, NO_PRICES } from '../ops/material-prices'
import { clothOf, withClothKind } from '../ops/piece-cloth'
import { trifoldWallet } from '../three/face-join-fixtures'
import { filled } from './what-fits-fixture'

const wallet = trifoldWallet(90)

const twill: PieceCloth = { kind: 'twill', color: '#1b1917', thicknessMm: 0.4, side: 'back' }
const lined = (doc: DocFile, cloth: (name: string) => PieceCloth | undefined): DocFile =>
  ({ ...doc, patternPieces: doc.patternPieces!.map((piece) => ({ ...piece, cloth: cloth(piece.name) })) })

describe('cloth inside the leather', () => {
  it('takes room off what a strip leaves: all of it between, and on the face that looks in', () => {
    const airWith = (side: PieceCloth['side']) => filled(lined(wallet, () => ({ ...twill, side })), []).closing.rooms.find(({ spine }) => spine?.foldNames.includes('spine-3'))!.airMm
    // The divider and the coin pocket lie between; the body looks in with its back.
    expect(airWith('back')).toBeCloseTo(10 - 3 * 1.2 - 4 * 0.4, 1)
    expect(airWith('front')).toBeCloseTo(10 - 3 * 1.2 - 2 * 0.4, 1)
  })

  it('lies between a pocket and what it is sewn on', () => {
    const heights = (doc: DocFile) => [...filled(doc, []).heightsMm.values()].sort()
    expect(heights(lined(wallet, () => twill))[0]).toBeCloseTo(heights(wallet)[0] + 0.4, 2)
  })

  it('is read back as it was, and nonsense is no cloth', () => {
    const piece = { ...wallet.patternPieces![0], cloth: { ...twill, side: 'front' as const } }
    expect(parsePatternPiece(JSON.parse(JSON.stringify(piece)))?.cloth).toEqual(piece.cloth)
    expect(parsePatternPiece({ ...piece, cloth: { kind: 'tin' } })?.cloth).toBeUndefined()
  })

  it('takes the usual thickness of another cloth, unless one was typed', () => {
    expect(withClothKind(clothOf('twill'), 'satin')).toMatchObject({ kind: 'satin', thicknessMm: 0.15 })
    expect(withClothKind(twill, 'satin')).toMatchObject({ kind: 'satin', thicknessMm: 0.4 })
    expect(withClothKind(twill, '')).toBeUndefined()
  })

  it('is on the cutting list by kind, with its area and its price', () => {
    const [first, second] = wallet.patternPieces!
    const doc = lined(wallet, (name) => (name === first.name || name === second.name ? twill : undefined))
    const list = buildCuttingList(doc as unknown as CuttingListDocument, 1)
    const area = list.pieces.filter(({ cloth }) => cloth).reduce((sum, { areaMm2, count }) => sum + areaMm2 * count, 0)
    expect(list.cloths).toEqual([{ label: 'Cotton twill', areaMm2: area, colors: ['Black'], thicknessMm: 0.4 }])
    expect(list.steps[0].said).toEqual({ text: 'Glue to the leather for {pieces}: {cloth}', values: { cloth: 'Cotton twill', pieces: [first.name, second.name] } })
    const line = costsOf(list, { ...NO_PRICES, wastePercent: 0, leather: { 'Cotton twill': 2 } }).lines.find(({ cloth }) => cloth)!
    expect(line.cost).toBeCloseTo((area / 1e4) * 2)
  })
})

describe('loose coins', () => {
  const coinsIn = (count: number) => filled(wallet, [{ pocketId: filled(wallet, []).pockets.at(-1)!.id, itemId: 'us-quarter', count }]).stacks[0]

  it('settle where the least lies under them, and never into each other', () => {
    for (const count of [1, 3, 6, 14, 30]) {
      const { places, item, thickMm, from, to, pocket } = coinsIn(count)
      expect(places).toHaveLength(count)
      const layers = 1 + Math.max(...places!.map(({ layer }) => layer))
      expect(thickMm).toBeCloseTo(layers * item.thicknessMm)
      places!.forEach((a, index) => places!.slice(index + 1).forEach((b) => {
        if (a.layer === b.layer) expect(Math.hypot(a.at.x - b.at.x, a.at.y - b.at.y)).toBeGreaterThan(item.longMm - 0.05)
      }))
      expect(to.y - from.y).toBeLessThanOrEqual(pocket.flat.toMm - pocket.flat.fromMm + 0.01)
    }
  })
})
