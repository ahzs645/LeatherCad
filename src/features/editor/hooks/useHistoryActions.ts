import { useCallback } from 'react'
import { createOperationHistory, undoOperation, redoOperation } from '../ops/operation-history'
import type { EditorSnapshot } from '../editor-types'
import {
  useEditorHistoryActions,
  useEditorHistoryRefs,
  useEditorHistorySelector,
} from '../state/providers/EditorHistoryStateProvider'
import { useEditorUIActions } from '../state/providers/EditorUIStateProvider'

type UseHistoryActionsParams = {
  currentSnapshot: EditorSnapshot
  applyEditorSnapshot: (snapshot: EditorSnapshot) => void
}

export function useHistoryActions(params: UseHistoryActionsParams) {
  const {
    currentSnapshot,
    applyEditorSnapshot,
  } = params
  const opHistory = useEditorHistorySelector((state) => state.opHistory)
  const { setOpHistory } = useEditorHistoryActions()
  const { applyingHistoryRef } = useEditorHistoryRefs()
  const { setStatus } = useEditorUIActions()

  const handleUndo = useCallback(() => {
    const result = undoOperation(opHistory, currentSnapshot, 'captured')
    if (!result.snapshot) {
      setStatus('Nothing to undo')
      return
    }
    applyingHistoryRef.current = true
    setOpHistory(result.history)
    applyEditorSnapshot(result.snapshot)
    const label = opHistory.past.at(-1)?.label
    setStatus(label ? `Undo: ${label}` : 'Undo applied')
  }, [opHistory, currentSnapshot, applyEditorSnapshot, applyingHistoryRef, setOpHistory, setStatus])

  const handleRedo = useCallback(() => {
    const result = redoOperation(opHistory, currentSnapshot, 'captured')
    if (!result.snapshot) {
      setStatus('Nothing to redo')
      return
    }
    applyingHistoryRef.current = true
    setOpHistory(result.history)
    applyEditorSnapshot(result.snapshot)
    setStatus('Redo applied')
  }, [opHistory, currentSnapshot, applyEditorSnapshot, applyingHistoryRef, setOpHistory, setStatus])

  /** The drawing the app starts with is where the work begins: undo does not go back to the empty page before it. */
  const handleStartHistoryHere = useCallback(() => setOpHistory(createOperationHistory()), [setOpHistory])

  return {
    handleStartHistoryHere,
    handleUndo,
    handleRedo,
  }
}
