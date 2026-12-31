import { useCallback, useEffect, useState } from 'react'
import { NOTE_KINDS, readNoteList, type ListedNote, type NoteList } from '../fit/note-list'
import { isNoteSize } from '../fit/pocket-items'
import { safeLocalStorageGet, safeLocalStorageRemove, safeLocalStorageSet } from '../ops/safe-storage'
import { sayNow, translateNow } from '../ops/fill-text'

const KEY = 'leathercad:note-list'

function kept(): NoteList | null {
  try {
    const list = JSON.parse(safeLocalStorageGet(KEY) ?? 'null') as NoteList | null
    if (!list || typeof list.name !== 'string' || !Array.isArray(list.notes)) return null
    const notes = list.notes.filter((note: ListedNote) => typeof note?.market === 'string' && typeof note.code === 'string' && Number.isFinite(note.value) &&
      isNoteSize(note.longMm, note.shortMm) && NOTE_KINDS.includes(note.kind))
    return notes.length > 0 ? { name: list.name, notes, skipped: 0 } : null
  } catch {
    return null
  }
}

/** The list that comes with the app, read once and only when it is looked at. */
let builtIn: Promise<NoteList | null> | null = null
const readBuiltIn = () => (builtIn ??= import('../data/bank-notes.csv?raw').then(({ default: text }) => {
  const read = readNoteList('Bank notes of the world', text)
  return read.ok ? read.list : null
}).catch(() => { builtIn = null; return null }))

/** Notes of the world, or somebody's own list in their place. That one stays in this browser until it is taken away. */
export function useNoteList(isWanted: boolean) {
  const [own, setList] = useState(kept)
  const [world, setWorld] = useState<NoteList | null>(null)
  const [said, setSaid] = useState('')
  const isMissing = isWanted && !own && !world
  useEffect(() => {
    if (!isMissing) return
    let isGone = false
    void readBuiltIn().then((list) => { if (!isGone) setWorld(list) })
    return () => { isGone = true }
  }, [isMissing])
  const load = useCallback(async (file: File) => {
    const read = readNoteList(file.name, await file.text())
    if (!read.ok) return setSaid(`${file.name}: ${sayNow('{text}.', { text: translateNow(read.reason) })}`)
    const isKept = safeLocalStorageSet(KEY, JSON.stringify(read.list))
    setList(read.list)
    setSaid([
      read.list.skipped > 0 ? sayNow('{count} rows without a size were left out.', { count: read.list.skipped }) : '',
      isKept ? '' : translateNow('This browser has no room to keep it, so load it again next time.'),
    ].filter(Boolean).join(' '))
  }, [])
  const remove = useCallback(() => {
    safeLocalStorageRemove(KEY)
    setList(null)
    setSaid('')
  }, [])
  return { list: own ?? world, isOwn: own !== null, said, load, remove }
}

export type NoteListState = ReturnType<typeof useNoteList>
