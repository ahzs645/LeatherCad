import { useEffect, useState } from 'react'
import type { PocketContent } from '../cad/cad-types'
import { capacityOf, type Capacity } from '../fit/capacity'
import type { WhatFits } from '../fit/what-fits'

/** Long enough that a run of clicks on + is counted for once. */
const REST_MS = 150
/** Counting makes way for the pointer this often. */
const SLICE_MS = 30

export const capacityKey = (pocketId: string, itemId: string) => `${pocketId}|${itemId}`

/**
 * How many of each thing go into each pocket beside what is in there now. Counted a
 * few at a time, so that the page stays quick meanwhile.
 */
export function useCapacities(fits: WhatFits | null, contents: readonly PocketContent[], itemIds: readonly string[]) {
  const [counted, setCounted] = useState<{ fits: WhatFits; found: ReadonlyMap<string, Capacity> } | null>(null)
  const wanted = itemIds.join('|')
  useEffect(() => {
    if (!fits) return
    const queue = fits.pockets.flatMap((pocket) => wanted.split('|').map((itemId) => ({ pocketId: pocket.id, itemId })))
    const found = new Map<string, Capacity>()
    let timer = window.setTimeout(function count() {
      const until = performance.now() + SLICE_MS
      while (queue.length > 0 && performance.now() < until) {
        const { pocketId, itemId } = queue.shift()!
        found.set(capacityKey(pocketId, itemId), capacityOf(fits, contents, pocketId, itemId))
      }
      setCounted({ fits, found: new Map(found) })
      if (queue.length > 0) timer = window.setTimeout(count, 0)
    }, REST_MS)
    return () => window.clearTimeout(timer)
  }, [contents, fits, wanted])
  return { capacities: counted?.found ?? null, isCounting: fits !== null && counted?.fits !== fits }
}
