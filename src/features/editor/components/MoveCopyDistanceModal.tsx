import { useState } from 'react'
import { useTranslate } from '../hooks/useTranslate'
import { fillText } from '../ops/fill-text'
import { ModalWindow } from './ModalWindow'

export type MoveCopyDistanceMode = 'move' | 'copy'

type MoveCopyDistanceModalProps = {
  open: boolean
  mode: MoveCopyDistanceMode
  selectedShapeCount: number
  onClose: () => void
  onApply: (dx: number, dy: number, mode: MoveCopyDistanceMode) => void
}

export function MoveCopyDistanceModal({
  open,
  mode,
  selectedShapeCount,
  onClose,
  onApply,
}: MoveCopyDistanceModalProps) {
  const t = useTranslate()
  const [dx, setDx] = useState(10)
  const [dy, setDy] = useState(0)
  const [operation, setOperation] = useState<MoveCopyDistanceMode>(mode)

  if (!open) {
    return null
  }

  const canApply = selectedShapeCount > 0 && Number.isFinite(dx) && Number.isFinite(dy)

  function handleReset() {
    setDx(0)
    setDy(0)
  }

  function handleApply() {
    if (!canApply) {
      return
    }
    onApply(dx, dy, operation)
  }

  return (
    <ModalWindow
      title={t(operation === 'copy' ? 'Copy by distance' : 'Move by distance')}
      subtitle={fillText(t(selectedShapeCount === 1 ? '{count} selected shape' : '{count} selected shapes'), { count: selectedShapeCount })}
      size="s"
      onClose={onClose}
      footerStart={<button type="button" onClick={handleReset}>{t('Reset')}</button>}
      footer={<>
        <button type="button" onClick={onClose}>{t('Cancel')}</button>
        <button type="button" className="button-primary" onClick={handleApply} disabled={!canApply}>{t('Apply')}</button>
      </>}
    >
      <div className="segmented" role="group" aria-label={t('Move or copy operation')}>
        <button type="button" className={operation === 'move' ? 'active' : ''} aria-pressed={operation === 'move'} onClick={() => setOperation('move')}>
          {t('Move')}
        </button>
        <button type="button" className={operation === 'copy' ? 'active' : ''} aria-pressed={operation === 'copy'} onClick={() => setOperation('copy')}>
          {t('Copy')}
        </button>
      </div>
      <div className="window-section">
        <label className="field-row">
          <span>{t('X distance (mm)')}</span>
          <input
            type="number"
            step={0.1}
            value={dx}
            onChange={(event) => setDx(Number(event.target.value))}
          />
        </label>
        <label className="field-row">
          <span>{t('Y distance (mm)')}</span>
          <input
            type="number"
            step={0.1}
            value={dy}
            onChange={(event) => setDy(Number(event.target.value))}
          />
        </label>
      </div>
    </ModalWindow>
  )
}
