import { useState, type KeyboardEvent } from 'react'
import { useTranslate } from '../hooks/useTranslate'
import { useOptionalEditorDocumentApi } from '../state/providers/EditorDocumentStateProvider'

/** The name of the drawing. A click lets it be changed. */
export function DocumentName({ label }: { label: string }) {
  const t = useTranslate()
  const documentApi = useOptionalEditorDocumentApi()
  const [draft, setDraft] = useState<string | null>(null)
  if (!documentApi) return <strong>{label}</strong>
  if (draft === null) {
    return (
      <button type="button" className="workbench-doc-name" data-testid="document-name" title={t('Rename the drawing')} onClick={() => setDraft(label)}>
        <strong>{label}</strong>
      </button>
    )
  }
  const keep = () => {
    if (draft.trim() && draft.trim() !== label) documentApi.actions.setDocumentName(draft.trim())
    setDraft(null)
  }
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter') keep()
    if (event.key === 'Escape') setDraft(null)
  }
  return (
    <input
      className="workbench-doc-name-input" data-testid="document-name-input" aria-label={t('Name of the drawing')} autoFocus
      value={draft} onFocus={(event) => event.target.select()} onChange={(event) => setDraft(event.target.value)} onBlur={keep} onKeyDown={onKeyDown}
    />
  )
}
