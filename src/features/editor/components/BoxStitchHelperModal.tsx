import { useState } from 'react'
import type { BoxStitchHelperSettings } from '../ops/box-stitch-settings'
import { ModalWindow } from './ModalWindow'

type BoxStitchHelperModalProps = {
  open: boolean
  onClose: () => void
  onApply: (settings: BoxStitchHelperSettings) => void
  settings: BoxStitchHelperSettings
  selectedShapeCount: number
}

export function BoxStitchHelperModal({
  open,
  onClose,
  onApply,
  settings,
  selectedShapeCount,
}: BoxStitchHelperModalProps) {
  const [draftSettings, setDraftSettings] = useState<BoxStitchHelperSettings>(settings)

  if (!open) {
    return null
  }

  return (
    <ModalWindow
      title="Box stitch helper"
      subtitle={`Selected shapes: ${selectedShapeCount}`}
      onClose={onClose}
      footer={<>
        <button type="button" onClick={onClose}>Cancel</button>
        <button type="button" className="button-primary" onClick={() => onApply(draftSettings)} disabled={selectedShapeCount === 0}>
          Create stitch path
        </button>
      </>}
    >
      <p className="hint">
        Project stitch guides and stitch holes from the current selection. If the selection includes extracted
        box stitch sources, the helper uses only those marked paths. Search distance controls edge pairing, and
        stretch compensation expands or contracts paired overlap ranges for rounded or stretched constructions.
      </p>
      <div className="window-section">
        <label className="field-row">
          <span>Search distance (mm)</span>
          <input
            type="number"
            min={0.1}
            max={200}
            step={0.1}
            value={draftSettings.distanceMm}
            onChange={(event) =>
              setDraftSettings((previous) => ({
                ...previous,
                distanceMm: Math.max(0.1, Math.min(200, Number(event.target.value) || 0.1)),
              }))
            }
          />
        </label>
        <label className="field-row">
          <span>Stretch compensation (%)</span>
          <input
            type="number"
            min={25}
            max={250}
            step={5}
            value={draftSettings.stretchCompensationPercent}
            onChange={(event) =>
              setDraftSettings((previous) => ({
                ...previous,
                stretchCompensationPercent: Math.max(25, Math.min(250, Number(event.target.value) || 25)),
              }))
            }
          />
        </label>
      </div>
    </ModalWindow>
  )
}
