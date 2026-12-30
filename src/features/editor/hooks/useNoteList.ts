import { useCallback, useState } from 'react'
import { NOTE_KINDS, readNoteList, type ListedNote, type NoteList } from '../fit/note-list'
import { isNoteSize } from '../fit/pocket-items'
import { safeLocalStorageGet, safeLocalStorageRemove, safeLocalStorageSet } from '../ops/safe-storage'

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

/** The list of bank notes brought along. It stays in this browser until it is taken away. */
export function useNoteList() {
  const [list, setList] = useState(kept)
  const [said, setSaid] = useState('')
  const load = useCallback(async (file: File) => {
    const read = readNoteList(file.name, await file.text())
    if (!read.ok) return setSaid(`${file.name}: ${read.reason}.`)
    const isKept = safeLocalStorageSet(KEY, JSON.stringify(read.list))
    setList(read.list)
    setSaid([
      read.list.skipped > 0 ? `${read.list.skipped} rows without a size were left out.` : '',
      isKept ? '' : 'This browser has no room to keep it, so load it again next time.',
    ].filter(Boolean).join(' '))
  }, [])
  const remove = useCallback(() => {
    safeLocalStorageRemove(KEY)
    setList(null)
    setSaid('')
  }, [])
  return { list, said, load, remove }
}

export type NoteListState = ReturnType<typeof useNoteList>
