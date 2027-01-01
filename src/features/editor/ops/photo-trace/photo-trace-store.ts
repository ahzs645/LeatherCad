import { useSyncExternalStore } from 'react'
import type { PhotoTraceFrame } from './photo-trace-types'

/** Shared by everything that opens the photo dialog, and the dialog. */
type PhotoTraceState = {
  open: boolean
  /** The tracing overlay to start from, or null to choose a photo. */
  overlayId: string | null
  frame?: PhotoTraceFrame
  onCreated?: () => void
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

export function traceCalibratedFrame(frame: PhotoTraceFrame, onCreated: () => void) {
  update({ open: true, overlayId: null, frame, onCreated })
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
