import { useRef, useState } from 'react'
import { useTranslate } from '../hooks/useTranslate'
import { ModalWindow } from './ModalWindow'

type SpecifyScaleModalProps = {
  open: boolean
  axis: 'both' | 'vertical' | 'horizontal'
  onClose: () => void
  onApply: (factorX: number, factorY: number) => void
}

export function SpecifyScaleModal({ open, axis, onClose, onApply }: SpecifyScaleModalProps) {
  const t = useTranslate()
  const [percentX, setPercentX] = useState('100')
  const [percentY, setPercentY] = useState('100')
  const [uniform, setUniform] = useState(axis === 'both')
  const firstRef = useRef<HTMLInputElement>(null)

  if (!open) {
    return null
  }

  const apply = () => {
    if (axis === 'vertical') {
      const fy = Number(percentY) / 100
      if (Number.isFinite(fy) && fy > 0) {
        onApply(1, fy)
      }
      return
    }
    if (axis === 'horizontal') {
      const fx = Number(percentX) / 100
      if (Number.isFinite(fx) && fx > 0) {
        onApply(fx, 1)
      }
      return
    }
    const fx = Number(percentX) / 100
    const fy = uniform ? fx : Number(percentY) / 100
    if (Number.isFinite(fx) && Number.isFinite(fy) && fx > 0 && fy > 0) {
      onApply(fx, fy)
    }
  }

  const title =
    axis === 'vertical'
      ? 'Specify vertical scale'
      : axis === 'horizontal'
        ? 'Specify horizontal scale'
        : 'Specify scale'

  return (
    <ModalWindow
      title={t(title)}
      size="s"
      onClose={onClose}
      initialFocusRef={firstRef}
      footer={<>
        <button type="button" onClick={onClose}>{t('Cancel')}</button>
        <button type="button" className="button-primary" onClick={apply}>{t('Scale')}</button>
      </>}
    >
      <div className="window-section">
        {axis === 'both' ? (
          <>
            <label className="field-row">
              <span>{t('Horizontal scale (%)')}</span>
              <input
                type="number"
                min={0.01}
                step={1}
                value={percentX}
                ref={firstRef}
                onChange={(e) => {
                  setPercentX(e.target.value)
                  if (uniform) {
                    setPercentY(e.target.value)
                  }
                }}
              />
            </label>
            <label className="field-row">
              <span>{t('Vertical scale (%)')}</span>
              <input
                type="number"
                min={0.01}
                step={1}
                value={percentY}
                disabled={uniform}
                onChange={(e) => setPercentY(e.target.value)}
              />
            </label>
            <label className="check-row">
              <input
                type="checkbox"
                checked={uniform}
                onChange={(e) => {
                  setUniform(e.target.checked)
                  if (e.target.checked) {
                    setPercentY(percentX)
                  }
                }}
              />
              <span>{t('Uniform (same X and Y)')}</span>
            </label>
          </>
        ) : axis === 'vertical' ? (
          <label className="field-row">
            <span>{t('Vertical scale (%)')}</span>
            <input
              type="number"
              min={0.01}
              step={1}
              value={percentY}
              ref={firstRef}
              onChange={(e) => setPercentY(e.target.value)}
            />
          </label>
        ) : (
          <label className="field-row">
            <span>{t('Horizontal scale (%)')}</span>
            <input
              type="number"
              min={0.01}
              step={1}
              value={percentX}
              ref={firstRef}
              onChange={(e) => setPercentX(e.target.value)}
            />
          </label>
        )}
      </div>
    </ModalWindow>
  )
}
