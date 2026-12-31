import { useRef, useState } from 'react'
import { useTranslate } from '../hooks/useTranslate'
import { ModalWindow } from './ModalWindow'

type SpecifyRotationModalProps = {
  open: boolean
  onClose: () => void
  onApply: (angleDeg: number) => void
}

export function SpecifyRotationModal({ open, onClose, onApply }: SpecifyRotationModalProps) {
  const t = useTranslate()
  const [angleDeg, setAngleDeg] = useState('0')
  const angleRef = useRef<HTMLInputElement>(null)

  if (!open) {
    return null
  }

  const apply = () => {
    const parsed = Number(angleDeg)
    if (Number.isFinite(parsed)) {
      onApply(parsed)
    }
  }

  return (
    <ModalWindow
      title={t('Specify rotation angle')}
      size="s"
      onClose={onClose}
      initialFocusRef={angleRef}
      footer={<>
        <button type="button" onClick={onClose}>{t('Cancel')}</button>
        <button type="button" className="button-primary" onClick={apply}>{t('Rotate')}</button>
      </>}
    >
      <label className="field-row">
        <span>{t('Angle (degrees, CCW positive)')}</span>
        <input
          type="number"
          step={0.1}
          value={angleDeg}
          ref={angleRef}
          onChange={(e) => setAngleDeg(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              apply()
            }
          }}
        />
      </label>
    </ModalWindow>
  )
}
