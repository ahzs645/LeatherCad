import { useSyncExternalStore } from 'react'

/** Shared by everything that opens the photo dialog, and the dialog. */
type PhotoTraceState = {
  open: boolean
  /** The tracing overlay to start from, or null to choose a photo. */
  overlayId: string | null
}

let state: PhotoTraceState = { open: false, overlayId: null }
const listeners = new Set<() => void>()

function update(next: PhotoTraceState) {
  state = next
  for (const listener of listeners) listener()
}

export function openPhotoTrace(overlayId: string | null = null) {
  update({ open: true, overlayId })
}

export function closePhotoTrace() {
  update({ open: false, overlayId: null })
}

export function usePhotoTraceState() {
  return useSyncExternalStore((listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }, () => state)
}
