import { useRef, useState } from 'react'
import { ModalWindow } from './ModalWindow'

type SpecifyRotationModalProps = {
  open: boolean
  onClose: () => void
  onApply: (angleDeg: number) => void
}

export function SpecifyRotationModal({ open, onClose, onApply }: SpecifyRotationModalProps) {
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
      title="Specify rotation angle"
      size="s"
      onClose={onClose}
      initialFocusRef={angleRef}
      footer={<>
        <button type="button" onClick={onClose}>Cancel</button>
        <button type="button" className="button-primary" onClick={apply}>Rotate</button>
      </>}
    >
      <label className="field-row">
        <span>Angle (degrees, CCW positive)</span>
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
