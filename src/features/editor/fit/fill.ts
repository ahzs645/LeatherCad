/** What each pocket is good for, and a sensible load for all of them. */

import type { PocketContent } from '../cad/cad-types'
import { capacityOf } from './capacity'
import { moneyOf, pocketItem, type MoneyId, type PocketItem } from './pocket-items'
import { fitItem, type Pocket } from './pockets'
import type { WhatFits } from './what-fits'

export type Use = 'notes' | 'cards' | 'coins'
/** What people carry about, not what can just be forced in. */
const USUAL = { notes: 6, cards: 3, coins: 4 }

type Fits = Pick<WhatFits, 'pockets' | 'closingWith' | 'hasHoles'>

const isClear = ({ closingWith }: Fits, pocket: Pocket, item: PocketItem) =>
  fitItem(pocket, item).fits && closingWith([{ pocketId: pocket.id, itemId: item.id, count: 1 }]).closing.inTheWay.length === 0

const byId = (id: string) => pocketItem(id)!
/** The note that is hardest to place, and the coin people have most of. A list has no coins, so those are taken as any. */
const noteOf = (money: MoneyId) => moneyOf(money)!.notes.reduce((best, item) => (item.longMm * item.shortMm > best.longMm * best.shortMm ? item : best))
const coinOf = (money: MoneyId) => moneyOf(money)!.coins[0] ?? byId('eur-coin-1')

/** What a pocket is good for: nothing sticks out where it folds, and nothing drops out of it. */
export function usesOf(fits: Fits, pocket: Pocket, money: MoneyId): Use[] {
  const [note, card, coin] = [noteOf(money), byId('card'), coinOf(money)]
  return [
    ...(isClear(fits, pocket, note) ? ['notes' as const] : []),
    ...(isClear(fits, pocket, card) ? ['cards' as const] : []),
    // Coins need it shut on three sides, and no hole to drop out of.
    ...(!pocket.slidesThrough && !pocket.passesUnder && !fits.hasHoles(pocket.pieceId) && isClear(fits, pocket, coin) ? ['coins' as const] : []),
  ]
}

/** An ID, a few cards, some notes and coins, each where it goes best, and no more than it closes flat with. */
export function fillFor(fits: Fits, money: MoneyId): PocketContent[] {
  const [note, card, coin] = [noteOf(money), byId('card'), coinOf(money)]
  const uses = new Map(fits.pockets.map((pocket) => [pocket, usesOf(fits, pocket, money)]))
  const free = new Set(fits.pockets)
  /** The pocket that is good for this and for the least else. */
  const take = (use: Use, item: PocketItem) => {
    const [best] = [...free].filter((pocket) => uses.get(pocket)!.includes(use)).sort((a, b) =>
      Number(a.isGap ?? false) - Number(b.isGap ?? false) ||
      // Notes slip through a pocket that is open at both ends.
      (use === 'notes' ? Number(a.slidesThrough) - Number(b.slidesThrough) : 0) || uses.get(a)!.length - uses.get(b)!.length ||
      fitItem(a, item).layers - fitItem(b, item).layers || fitItem(a, item).showsMm - fitItem(b, item).showsMm || a.widthMm - b.widthMm)
    if (best) free.delete(best)
    return best
  }
  const notePocket = take('notes', note)
  const cardPocket = take('cards', card)
  const coinPocket = take('coins', coin)
  const load: PocketContent[] = []
  const put = (pocket: Pocket | undefined, item: PocketItem, most: number) => {
    if (!pocket) return
    const count = Math.min(most, capacityOf(fits, load, pocket.id, item.id).flat)
    if (count > 0) load.push({ pocketId: pocket.id, itemId: item.id, count })
  }
  put(cardPocket, byId('id-card'), 1)
  put(cardPocket, card, USUAL.cards)
  put(notePocket, note, USUAL.notes)
  if (moneyOf(money)!.coins.length > 0) put(coinPocket, coin, USUAL.coins)
  return load
}
