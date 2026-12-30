import { useSyncExternalStore } from 'react'
import type { FaceLine, PieceFace, Point } from '../cad/cad-types'

/**
 * A face join being made: what has been picked so far, and which face it goes on.
 *
 * Nothing is written to the document until the join is whole, so making one is one
 * undo step. The canvas draws what is picked and the tool bar holds the settings.
 */
export type FaceJoinDraft =
  | { kind: 'fixing'; pieceId: string; at: Point; markerId?: string }
  | { kind: 'sewn'; pieceId: string; lines: FaceLine[]; ontoPieceId?: string; ontoLines: FaceLine[] }

export type FaceJoinSettings = { side: PieceFace; faceDown: boolean }

type Store = { draft: FaceJoinDraft | null; settings: FaceJoinSettings }

let current: Store = { draft: null, settings: { side: 'front', faceDown: false } }
const listeners = new Set<() => void>()

function set(next: Partial<Store>) {
  current = { ...current, ...next }
  for (const listener of listeners) listener()
}

export const getFaceJoinDraft = () => current.draft
export const getFaceJoinSettings = () => current.settings

export function setFaceJoinDraft(draft: FaceJoinDraft | null) {
  if (draft !== current.draft) set({ draft })
}

export function setFaceJoinSettings(settings: Partial<FaceJoinSettings>) {
  set({ settings: { ...current.settings, ...settings } })
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useFaceJoinDraft(): Store {
  return useSyncExternalStore(subscribe, () => current)
}
