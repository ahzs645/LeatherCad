import { useSyncExternalStore } from 'react'

/** The generated pattern the generator window works on, or null when it makes a new one. */
let editedGroupId: string | null = null
const listeners = new Set<() => void>()

export function editGeneratedGroup(groupId: string | null) {
  if (editedGroupId === groupId) return
  editedGroupId = groupId
  for (const listener of listeners) listener()
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useEditedGroupId = () => useSyncExternalStore(subscribe, () => editedGroupId, () => null)
