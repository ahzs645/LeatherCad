import { useState } from 'react'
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
      title={operation === 'copy' ? 'Copy by distance' : 'Move by distance'}
      subtitle={`${selectedShapeCount} selected shape${selectedShapeCount === 1 ? '' : 's'}`}
      size="s"
      onClose={onClose}
      footerStart={<button type="button" onClick={handleReset}>Reset</button>}
      footer={<>
        <button type="button" onClick={onClose}>Cancel</button>
        <button type="button" className="button-primary" onClick={handleApply} disabled={!canApply}>Apply</button>
      </>}
    >
      <div className="segmented" role="group" aria-label="Move or copy operation">
        <button type="button" className={operation === 'move' ? 'active' : ''} aria-pressed={operation === 'move'} onClick={() => setOperation('move')}>
          Move
        </button>
        <button type="button" className={operation === 'copy' ? 'active' : ''} aria-pressed={operation === 'copy'} onClick={() => setOperation('copy')}>
          Copy
        </button>
      </div>
      <div className="window-section">
        <label className="field-row">
          <span>X distance (mm)</span>
          <input
            type="number"
            step={0.1}
            value={dx}
            onChange={(event) => setDx(Number(event.target.value))}
          />
        </label>
        <label className="field-row">
          <span>Y distance (mm)</span>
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
