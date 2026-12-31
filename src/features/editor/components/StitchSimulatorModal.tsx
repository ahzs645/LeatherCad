import { useStatusText } from '../hooks/useStatusText'
import { useTranslate } from '../hooks/useTranslate'
import { useState } from 'react'
import type { StitchType, StitchSimulatorSettings } from '../ops/stitch-simulator-ops'
import { ModalWindow } from './ModalWindow'
import './StitchSimulatorModal.css'

type StitchSimulatorModalProps = {
  open: boolean
  onClose: () => void
  settings: StitchSimulatorSettings
  onApply: (settings: StitchSimulatorSettings) => void
  stitchHoleCount: number
  threadLength: number | null
  selectedHoleLabel: string | null
  terminalHoleLabel: string | null
}

const STITCH_TYPES: { value: StitchType; label: string }[] = [
  { value: 'saddle', label: 'Saddle stitch' },
  { value: 'running', label: 'Running stitch' },
  { value: 'cross', label: 'Cross stitch' },
  { value: 'backstitch', label: 'Backstitch' },
]

export function StitchSimulatorModal({
  open,
  onClose,
  settings,
  onApply,
  stitchHoleCount,
  threadLength,
  selectedHoleLabel,
  terminalHoleLabel,
}: StitchSimulatorModalProps) {
  const t = useTranslate()
  const say = useStatusText()
  const [draftSettings, setDraftSettings] = useState<StitchSimulatorSettings>(settings)

  if (!open) {
    return null
  }

  const change = (patch: Partial<StitchSimulatorSettings>) => setDraftSettings((previous) => ({ ...previous, ...patch }))

  function handleApply() {
    onApply(draftSettings)
  }

  return (
    <ModalWindow
      title={t('Stitch simulator')}
      onClose={onClose}
      footer={<>
        <button type="button" onClick={onClose}>{t('Cancel')}</button>
        <button type="button" className="button-primary" onClick={handleApply}>{t('Apply')}</button>
      </>}
    >
      <div className="window-section">
        <p className="field-row"><span>{t('Stitch holes')}</span> <strong>{stitchHoleCount}</strong></p>
        {threadLength !== null && (
          <p className="field-row"><span>{t('Estimated thread length')}</span> <strong>{threadLength.toFixed(1)} mm</strong></p>
        )}
        <p className="field-row"><span>{t('Selected hole')}</span> <strong>{selectedHoleLabel ? say(selectedHoleLabel) : t('None')}</strong></p>
        <p className="field-row"><span>{t('Active stitch end')}</span> <strong>{terminalHoleLabel ? say(terminalHoleLabel) : t('Path end')}</strong></p>
        <p className="hint">{t('Use the stitch-hole inspector to set or clear the terminal stitch hole.')}</p>
      </div>

      <div className="window-section">
        <label className="field-row">
          <span>{t('Stitch type')}</span>
          <select
            value={draftSettings.stitchType}
            onChange={(e) => change({ stitchType: e.target.value as StitchType })}
          >
            {STITCH_TYPES.map((st) => (
              <option key={st.value} value={st.value}>{t(st.label)}</option>
            ))}
          </select>
        </label>
        <label className="field-row">
          <span>{t('Thread color')}</span>
          <span className="thread-color">
            <input
              type="color"
              value={draftSettings.threadColor}
              onChange={(e) => change({ threadColor: e.target.value })}
            />
            <input
              type="text"
              value={draftSettings.threadColor}
              onChange={(e) => change({ threadColor: e.target.value })}
              placeholder="#000000"
              aria-label={t('Thread color (hex)')}
            />
          </span>
        </label>
        {draftSettings.stitchType === 'saddle' && (
          <label className="field-row">
            <span>{t('Second thread color')}</span>
            <span className="thread-color">
              <input
                type="color"
                value={draftSettings.secondThreadColor}
                onChange={(e) => change({ secondThreadColor: e.target.value })}
              />
              <input
                type="text"
                value={draftSettings.secondThreadColor}
                onChange={(e) => change({ secondThreadColor: e.target.value })}
                placeholder="#000000"
                aria-label={t('Second thread color (hex)')}
              />
            </span>
          </label>
        )}
        <label className="field-row">
          <span>{t('Thread width (mm)')}</span>
          <input
            type="number"
            min={0.3}
            max={2.0}
            step={0.1}
            value={draftSettings.threadWidthMm}
            onChange={(e) => change({ threadWidthMm: Number(e.target.value) })}
          />
        </label>
      </div>

      <div className="window-section">
        <label className="check-row">
          <input
            type="checkbox"
            checked={draftSettings.showSimulatorPattern}
            onChange={(e) => change({ showSimulatorPattern: e.target.checked })}
          />
          <span>{t('Show stitch pattern')}</span>
        </label>
        <label className="check-row">
          <input
            type="checkbox"
            checked={draftSettings.showBackStitches}
            onChange={(e) => change({ showBackStitches: e.target.checked })}
          />
          <span>{t('Show back stitches')}</span>
        </label>
        <label className="check-row">
          <input
            type="checkbox"
            checked={draftSettings.showEvenStitches}
            onChange={(e) => change({ showEvenStitches: e.target.checked })}
          />
          <span>{t('Show even stitches')}</span>
        </label>
        <label className="check-row">
          <input
            type="checkbox"
            checked={draftSettings.showOddStitches}
            onChange={(e) => change({ showOddStitches: e.target.checked })}
          />
          <span>{t('Show odd stitches')}</span>
        </label>
        <label className="check-row">
          <input
            type="checkbox"
            checked={draftSettings.showDirectionArrows}
            onChange={(e) => change({ showDirectionArrows: e.target.checked })}
          />
          <span>{t('Show direction arrows')}</span>
        </label>
      </div>
    </ModalWindow>
  )
}
