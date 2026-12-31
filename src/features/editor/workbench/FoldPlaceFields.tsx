import { useState } from 'react'
import type { FoldLine, Point } from '../cad/cad-types'
import { acrossFold, movedFold, timelineWithout } from '../ops/fold-place'
import { useOptionalEditorDocumentApi } from '../state/providers/EditorDocumentStateProvider'
import { keptTurning } from '../three/fold-turn'
import { useTranslate } from '../hooks/useTranslate'

const WAYS = { right: 'Move right (mm)', down: 'Move down (mm)', across: 'Move across (mm)' }

/** Moves one fold line across itself, or takes it out. A fold found in an imported pattern is a guess. */
export function FoldPlaceFields({ fold, piece }: { fold: FoldLine; piece: { outer: Point[]; folds: FoldLine[] } | null }) {
  const t = useTranslate()
  const actions = useOptionalEditorDocumentApi()?.actions
  const [byMm, setByMm] = useState('')
  if (!actions) return null
  const move = () => {
    const by = Number(byMm)
    if (Number.isFinite(by) && by !== 0) {
      const moved = movedFold(fold, by)
      const line = piece ? keptTurning(fold, moved, piece.outer, piece.folds) : moved
      actions.setFoldLines((previous) => previous.map((entry) => (entry.id === fold.id ? { ...entry, ...line } : entry)))
    }
    setByMm('')
  }
  const remove = () => {
    actions.setFoldLines((previous) => previous.filter(({ id }) => id !== fold.id))
    actions.setThreePreviewSettings((previous) => (previous.foldTimeline ? { ...previous, foldTimeline: timelineWithout(previous.foldTimeline, fold.id) } : previous))
  }
  return (
    <>
      <label className="field-row">
        <span>{t(WAYS[acrossFold(fold).way])}</span>
        <input
          type="number" step="any" placeholder="0" value={byMm} data-testid="fold-move"
          onChange={(event) => setByMm(event.target.value)} onBlur={move}
          onKeyDown={(event) => { if (event.key === 'Enter') move() }}
        />
      </label>
      <div className="button-row"><button type="button" data-testid="fold-delete" onClick={remove}>{t('Delete fold')}</button></div>
    </>
  )
}
