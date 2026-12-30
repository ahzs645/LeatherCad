import { useCallback } from 'react'
import { useEditorHistoryRefs } from '../state/providers/EditorHistoryStateProvider'

/**
 * Makes one drag of a slider one undo step.
 *
 * History is captured on every document change, and a drag is dozens of them.
 * Capture waits while the pointer is down; `flush` then has to touch the state
 * the drag changed, so that the whole of it is recorded as a single edit.
 */
export function useUndoGesture(flush: () => void) {
  const { suspendHistoryCaptureRef } = useEditorHistoryRefs()
  return useCallback(() => {
    if (suspendHistoryCaptureRef.current) {
      return
    }
    suspendHistoryCaptureRef.current = true
    const end = () => {
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      // After the slider has reported where it was let go.
      setTimeout(() => {
        suspendHistoryCaptureRef.current = false
        flush()
      })
    }
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
  }, [flush, suspendHistoryCaptureRef])
}
