import { useState } from 'react'
import type { PieceEdgeFinish } from '../cad/cad-types'
import { EdgeFinishFields } from '../components/EdgeFinishFields'
import { sharedEdge } from '../ops/edge-finish'
import { useOptionalEditorDocumentApi } from '../state/providers/EditorDocumentStateProvider'
import { useTranslate } from '../hooks/useTranslate'

/** The colour and sealing of the cut edges, of every piece at once or of one, seen on the model beside it. */
export function EdgePanel() {
  const t = useTranslate()
  const editor = useOptionalEditorDocumentApi()
  const [chosenId, setChosenId] = useState('')
  const pieces = editor?.state.patternPieces ?? []
  if (!editor || pieces.length === 0) return null
  const chosen = pieces.filter(({ id }) => id === chosenId)
  const shown = chosen.length > 0 ? chosen : pieces
  const change = (update: (finish: PieceEdgeFinish | undefined) => PieceEdgeFinish) => {
    const ids = new Set(shown.map(({ id }) => id))
    editor.actions.setPatternPieces((previous) => previous.map((piece) => (ids.has(piece.id) ? { ...piece, edgeFinish: update(piece.edgeFinish) } : piece)))
  }
  return (
    <details className="control-block inspector-disclosure edge-panel">
      <summary><h3>{t('Edges')}</h3></summary>
      <label className="field-row">
        <span>{t('Edges of')}</span>
        <select aria-label={t('Edges of')} value={chosen.length > 0 ? chosenId : ''} onChange={(event) => setChosenId(event.target.value)}>
          <option value="">{t('All pieces')}</option>
          {pieces.map(({ id, name }) => <option key={id} value={id}>{name || t('Piece')}</option>)}
        </select>
      </label>
      <EdgeFinishFields finish={sharedEdge(shown)} onChange={change} />
    </details>
  )
}
