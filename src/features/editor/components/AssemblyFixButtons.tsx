import type { AssemblyDiagnostic } from '../assembly/assembly-diagnostics'
import { assemblyFixEdit, type AssemblyFixEdit } from '../assembly/assembly-fixes'
import { useEditorDocumentActions } from '../state/providers/EditorDocumentStateProvider'
import { useEditorLayerActions } from '../state/providers/EditorLayerStateProvider'

/** What the app can put right about a problem by itself, each a button. */
export function AssemblyFixButtons({ issue, onApplied }: { issue: AssemblyDiagnostic; onApplied?: () => void }) {
  const { setFaceJoins, setFoldLines, setHardwareMarkers, setPatternPieces, setSeamConnections } = useEditorDocumentActions()
  const { setLayers } = useEditorLayerActions()
  const apply = (edit: AssemblyFixEdit) => {
    if (edit.target === 'seams') setSeamConnections(edit.update)
    else if (edit.target === 'faceJoins') setFaceJoins(edit.update)
    else if (edit.target === 'folds') setFoldLines(edit.update)
    else if (edit.target === 'pieces') setPatternPieces(edit.update)
    else if (edit.target === 'hardware') setHardwareMarkers(edit.update)
    else setLayers(edit.update)
    onApplied?.()
  }
  return issue.suggestedFixes?.map((fix) => {
    const edit = assemblyFixEdit(issue, fix.action)
    return edit && <button key={fix.action} type="button" onClick={() => apply(edit)}>{fix.label}</button>
  })
}
