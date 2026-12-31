import { useState } from 'react'
import { useTranslate } from '../hooks/useTranslate'
import { fillText } from '../ops/fill-text'
import { ModalWindow } from './ModalWindow'

export type LengthAdjustMode = 'none' | 'length' | 'ratio'

type LengthAdjustModalProps = {
  open: boolean
  currentLengthMm: number
  onApply: (mode: LengthAdjustMode, value: number) => void
  onClose: () => void
}

export function LengthAdjustModal({
  open,
  currentLengthMm,
  onApply,
  onClose,
}: LengthAdjustModalProps) {
  const t = useTranslate()
  const [mode, setMode] = useState<LengthAdjustMode>('length')
  const [lengthMm, setLengthMm] = useState(String(currentLengthMm.toFixed(2)))
  const [ratioPercent, setRatioPercent] = useState('100')

  if (!open) {
    return null
  }

  const apply = () => {
    if (mode === 'none') {
      onApply('none', currentLengthMm)
      return
    }
    if (mode === 'length') {
      const parsed = Number(lengthMm)
      if (Number.isFinite(parsed) && parsed > 0) {
        onApply('length', parsed)
      }
      return
    }
    const parsed = Number(ratioPercent) / 100
    if (Number.isFinite(parsed) && parsed > 0) {
      onApply('ratio', parsed)
    }
  }

  return (
    <ModalWindow
      title={t('Adjust length')}
      subtitle={fillText(t('Current length: {length} mm'), { length: currentLengthMm.toFixed(2) })}
      size="s"
      onClose={onClose}
      footer={<>
        <button type="button" onClick={onClose}>{t('Cancel')}</button>
        <button type="button" className="button-primary" onClick={apply}>{t('Apply')}</button>
      </>}
    >
      <div className="window-section">
        <label className="check-row">
          <input
            type="radio"
            name="length-adjust-mode"
            checked={mode === 'none'}
            onChange={() => setMode('none')}
          />
          <span>{t('No adjustment')}</span>
        </label>
        <label className="check-row">
          <input
            type="radio"
            name="length-adjust-mode"
            checked={mode === 'length'}
            onChange={() => setMode('length')}
          />
          <span>{t('Use length')}</span>
        </label>
        <label className="check-row">
          <input
            type="radio"
            name="length-adjust-mode"
            checked={mode === 'ratio'}
            onChange={() => setMode('ratio')}
          />
          <span>{t('Use ratio')}</span>
        </label>
      </div>
      <div className="window-section">
        <label className="field-row">
          <span>{t('Target length (mm)')}</span>
          <input
            type="number"
            min={0.01}
            step={0.1}
            value={lengthMm}
            disabled={mode !== 'length'}
            onChange={(e) => setLengthMm(e.target.value)}
          />
        </label>
        <label className="field-row">
          <span>{t('Scale (%)')}</span>
          <input
            type="number"
            min={0.01}
            step={1}
            value={ratioPercent}
            disabled={mode !== 'ratio'}
            onChange={(e) => setRatioPercent(e.target.value)}
          />
        </label>
      </div>
    </ModalWindow>
  )
}
