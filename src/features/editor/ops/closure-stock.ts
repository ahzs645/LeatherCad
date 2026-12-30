import { useSyncExternalStore } from 'react'
import { safeLocalStorageGet, safeLocalStorageSet } from './safe-storage'

/** Magnets and closures in somebody's own drawer, and those they marked. Kept in this browser for every pattern. */
export type ClosureStock = { have: Readonly<Record<string, number>>; marked: readonly string[] }

const KEY = 'leathercad-closure-stock'
const NOTHING: ClosureStock = { have: {}, marked: [] }

function kept(): ClosureStock {
  try {
    const read = JSON.parse(safeLocalStorageGet(KEY) ?? 'null') as { have?: unknown; marked?: unknown } | null
    const have = read && typeof read.have === 'object' && read.have !== null ? Object.entries(read.have) : []
    return {
      have: Object.fromEntries(have.filter((entry): entry is [string, number] => Number.isInteger(entry[1]) && (entry[1] as number) > 0)),
      marked: Array.isArray(read?.marked) ? read.marked.filter((id): id is string => typeof id === 'string') : [],
    }
  } catch {
    return NOTHING
  }
}

let current: ClosureStock | null = null
const listeners = new Set<() => void>()
export const closureStock = () => (current ??= kept())

function keep(next: ClosureStock) {
  current = next
  safeLocalStorageSet(KEY, JSON.stringify(next))
  for (const listener of listeners) listener()
}

export function setHave(id: string, count: number) {
  const rest = Object.entries(closureStock().have).filter(([known]) => known !== id)
  keep({ ...closureStock(), have: Object.fromEntries(count > 0 ? [...rest, [id, Math.min(9999, Math.round(count))]] : rest) })
}

export function setMarked(id: string, isMarked: boolean) {
  const rest = closureStock().marked.filter((known) => known !== id)
  keep({ ...closureStock(), marked: isMarked ? [...rest, id] : rest })
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useClosureStock = () => useSyncExternalStore(subscribe, closureStock)
