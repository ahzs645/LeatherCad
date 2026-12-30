import { describe, expect, it } from 'vitest'
import { billfold } from '../three/face-join-fixtures'
import { capacityOf } from './capacity'
import { fitItem } from './pockets'
import { pocketItem } from './pocket-items'
import { filled } from './what-fits-fixture'

type Put = [pieceId: string, itemId: string, count: number]
const pocketsOf = filled(billfold(), []).pockets
const idOf = (pieceId: string) => pocketsOf.find((pocket) => pocket.pieceId === pieceId)!.id
const closing = (...puts: Put[]) => filled(billfold(), puts.map(([pieceId, itemId, count]) => ({ pocketId: idOf(pieceId), itemId, count }))).closing

describe('a billfold, with bills round the spine and cards beside it', () => {
  it('finds the full-length pocket behind the lining and a slot on either side', () => {
    expect(pocketsOf.map(({ pieceId }) => pieceId).sort()).toEqual(['left-slot', 'lining', 'right-slot'])
    const lining = pocketsOf.find(({ pieceId }) => pieceId === 'lining')!
    expect(fitItem(lining, pocketItem('usd')!)).toMatchObject({ fits: true, layers: 1 })
  })

  it('puts stiff things beside the spine and never over it', () => {
    const lining = pocketsOf.find(({ pieceId }) => pieceId === 'lining')!
    expect(lining.flat.toMm - lining.flat.fromMm).toBeLessThan(105)
    for (const itemId of ['card', 'passport']) {
      const fit = fitItem(lining, pocketItem(itemId)!)
      expect(Math.abs(fit.asideMm) - fit.acrossMm / 2, itemId).toBeGreaterThan(7)
    }
    // Lying off to one side it still counts for how thick the wallet gets.
    expect(closing(['lining', 'card', 4]).rooms[0].filledMm).toBeCloseTo(4 * 0.76, 3)
  })

  it('has the room its spine leaves over the leather in between', () => {
    // 14 mm of spine, less one outside and four layers inside.
    expect(closing().rooms[0].airMm).toBeCloseTo(14 - 1.2 - 4 * 1.2, 1)
  })

  it('counts bills twice, once on each half, and a card once', () => {
    expect(closing(['lining', 'usd', 5]).rooms[0].filledMm).toBeCloseTo(2 * 5 * 0.15, 3)
    expect(closing(['left-slot', 'card', 3]).rooms[0].filledMm).toBeCloseTo(3 * 0.76, 3)
    expect(closing(['lining', 'usd', 10], ['left-slot', 'card', 2], ['right-slot', 'card', 2]).rooms[0].filledMm).toBeCloseTo(3 + 4 * 0.76, 3)
  })

  it('says how many go in, and what stops the next one', () => {
    const fits = filled(billfold(), [])
    const bills = capacityOf(fits, [], idOf('lining'), 'usd')
    expect(bills).toMatchObject({ flat: 26, bulging: 34, limit: 'closing' })
    expect(closing(['lining', 'usd', 26]).verdict).toBe('flat')
    expect(closing(['lining', 'usd', 27]).verdict).toBe('bulges')
    expect(closing(['lining', 'usd', 35]).verdict).toBe('open')
    // Cards already in there leave less for the bills.
    const cards = [{ pocketId: idOf('left-slot'), itemId: 'card', count: 4 }]
    expect(capacityOf(fits, cards, idOf('lining'), 'usd').flat).toBe(16)
    // Its own count is what is asked for, and no part of what is in the way.
    expect(capacityOf(fits, [...cards, { pocketId: idOf('lining'), itemId: 'usd', count: 60 }], idOf('lining'), 'usd').flat).toBe(16)
  })

  it('closes flat with a few, bulges with many and stands open when overstuffed', () => {
    expect(closing(['lining', 'usd', 10], ['left-slot', 'card', 2], ['right-slot', 'card', 2]).verdict).toBe('flat')
    expect(closing(['lining', 'usd', 30]).verdict).toBe('bulges')
    expect(closing(['lining', 'usd', 50], ['left-slot', 'card', 8], ['right-slot', 'card', 8]).verdict).toBe('open')
  })
})
