/** How much of one thing goes into a pocket before the piece stops closing. */

import type { PocketContent } from '../cad/cad-types'
import { MOST_OF_ONE } from './contents'
import { verdictOf } from './room'
import type { WhatFits } from './what-fits'

export type Capacity = {
  itemId: string
  /** Most of them with which it still closes flat, and with which it closes and bulges. */
  flat: number
  bulging: number
  /** What stops the next one: the pocket itself, the closed piece having no more room, or that it sticks out where it folds. None where the counting stopped first. */
  limit: 'pocket' | 'closing' | 'way' | null
}

const RANK = { flat: 0, bulges: 1, open: 2 } as const

/** With everything else staying as it is. */
export function capacityOf(fits: Pick<WhatFits, 'closingWith'>, contents: readonly PocketContent[], pocketId: string, itemId: string): Capacity {
  const others = contents.filter((entry) => entry.pocketId !== pocketId || entry.itemId !== itemId)
  const known = new Map<number, { inPocket: boolean; isInTheWay: boolean; rank: number }>()
  const tryWith = (count: number) => {
    const before = known.get(count)
    if (before) return before
    const { stacks, closing } = fits.closingWith([...others, { pocketId, itemId, count }])
    const stack = stacks.find(({ pocket, item }) => pocket.id === pocketId && item.id === itemId)
    // What something else is in the way of says nothing about this one.
    const isInTheWay = closing.inTheWay.some((entry) => entry.pocketId === pocketId && entry.itemId === itemId)
    const found = { inPocket: stack?.fit.fits ?? false, isInTheWay, rank: isInTheWay ? RANK.open : RANK[verdictOf(closing.overMm)] }
    known.set(count, found)
    return found
  }
  /** More never fits better, so halving finds the last one that does. */
  const most = (rank: number) => {
    let [good, bad] = [0, MOST_OF_ONE + 1]
    while (bad - good > 1) {
      const middle = Math.floor((good + bad) / 2)
      const { inPocket, rank: now } = tryWith(middle)
      if (inPocket && now <= rank) good = middle
      else bad = middle
    }
    return good
  }
  const [flat, bulging] = [most(RANK.flat), most(RANK.bulges)]
  const next = bulging >= MOST_OF_ONE ? null : tryWith(bulging + 1)
  const limit = !next ? null : !next.inPocket ? 'pocket' : next.isInTheWay ? 'way' : 'closing'
  return { itemId, flat, bulging, limit }
}
