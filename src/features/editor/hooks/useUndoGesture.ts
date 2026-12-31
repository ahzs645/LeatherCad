import { useCallback, useEffect, useRef } from 'react'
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
  const finishGesture = useRef<(() => void) | null>(null)
  // The preview can close or lose focus while the pointer is still down.
  useEffect(() => () => { finishGesture.current?.() }, [])

  return useCallback(({ pointerId }: Pick<PointerEvent, 'pointerId'>) => {
    if (suspendHistoryCaptureRef.current) {
      return
    }
    suspendHistoryCaptureRef.current = true
    const end = () => {
      finishGesture.current = null
      window.removeEventListener('pointerup', release, true)
      window.removeEventListener('pointercancel', release, true)
      window.removeEventListener('blur', end)
      // After the slider has reported where it was let go.
      setTimeout(() => {
        suspendHistoryCaptureRef.current = false
        flush()
      })
    }
    const release = (event: PointerEvent) => {
      if (event.pointerId === pointerId) end()
    }
    finishGesture.current = end
    window.addEventListener('pointerup', release, true)
    window.addEventListener('pointercancel', release, true)
    window.addEventListener('blur', end)
  }, [flush, suspendHistoryCaptureRef])
}
