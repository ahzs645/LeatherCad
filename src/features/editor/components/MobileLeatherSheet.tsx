import { useEffect, useRef, useState } from 'react'
import { useLeatherImageFillActions } from '../hooks/useLeatherImageFillActions'
import { useTranslate } from '../hooks/useTranslate'
import { useEditorDocumentStateApi } from '../state/providers/EditorDocumentStateProvider'
import { useEditorUIActions } from '../state/providers/EditorUIStateProvider'
import { LeatherImageFillSection } from './LeatherImageFillSection'

/** The leather panel on a phone: under the drawing while areas are being covered, and foldable to a strip. */
export function MobileLeatherSheet({ selectedShapeIdSet, onFitView }: { selectedShapeIdSet: Set<string>; onFitView: () => void }) {
  const t = useTranslate()
  const [open, setOpen] = useState(true)
  const { leatherImageFills, activeLeatherImageFillId, shapes, lineTypes, setLeatherImageFills, setActiveLeatherImageFillId } = useEditorDocumentStateApi()
  const { setStatus } = useEditorUIActions()
  const fitRef = useRef(onFitView)
  useEffect(() => {
    fitRef.current = onFitView
  }, [onFitView])
  // The open sheet takes half the drawing's room, so the drawing is fitted to what is left.
  useEffect(() => {
    if (!open) return undefined
    const frame = requestAnimationFrame(() => fitRef.current())
    return () => cancelAnimationFrame(frame)
  }, [open])
  const active = leatherImageFills.find((fill) => fill.id === activeLeatherImageFillId) ?? null
  const leather = useLeatherImageFillActions({
    leatherImageFills,
    activeLeatherImageFill: active,
    shapes,
    lineTypes,
    selectedShapeIdSet,
    setLeatherImageFills,
    setActiveLeatherImageFillId,
    setStatus,
  })
  return (
    <section className="mobile-leather-sheet" data-testid="mobile-leather-sheet" aria-label={t('Leather')}>
      <button type="button" className="mobile-leather-toggle" aria-expanded={open} data-testid="mobile-leather-toggle" onClick={() => setOpen(!open)}>
        <strong>{t('Leather')}</strong>
        <span>{active?.name ?? t('Add an image or a colour')}</span>
        <span aria-hidden="true">{open ? '▾' : '▴'}</span>
      </button>
      {open && (
        <div className="mobile-leather-body">
          <LeatherImageFillSection
            alwaysFilling
            leatherImageFills={leatherImageFills}
            activeLeatherImageFill={active}
            selectedShapeCount={selectedShapeIdSet.size}
            onSetActiveLeatherImageFillId={setActiveLeatherImageFillId}
            onImportLeatherImageFill={(event) => void leather.handleImportLeatherImageFill(event)}
            onUpdateLeatherImageFill={leather.handleUpdateLeatherImageFill}
            onDeleteActiveLeatherImageFill={leather.handleDeleteActiveLeatherImageFill}
            onAssignSelectedToActiveLeatherImageFill={leather.handleAssignSelectedToActiveLeatherImageFill}
            onClearSelectedFromActiveLeatherImageFill={leather.handleClearSelectedFromActiveLeatherImageFill}
          />
        </div>
      )}
    </section>
  )
}
