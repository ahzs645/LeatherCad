import { useEffect, useState } from 'react'
import { readClosures, type LibraryItem } from '../ops/closure-library'

/** The list that comes with the app, read once and only when it is looked at. */
let known: LibraryItem[] | null = null
let reading: Promise<LibraryItem[]> | null = null
const read = () => (reading ??= import('../data/closures.csv?raw').then(({ default: text }) => (known = readClosures(text))).catch((error: unknown) => {
  reading = null
  throw error
}))

export function useClosureLibrary(): { items: readonly LibraryItem[] | null; hasFailed: boolean } {
  const [items, setItems] = useState(known)
  const [hasFailed, setHasFailed] = useState(false)
  useEffect(() => {
    if (items) return
    let isGone = false
    read().then((list) => { if (!isGone) setItems(list) }, () => { if (!isGone) setHasFailed(true) })
    return () => { isGone = true }
  }, [items])
  return { items, hasFailed }
}
