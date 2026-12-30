import { useTranslate } from '../hooks/useTranslate'
import { LinePaletteSection } from './LinePaletteSection'
import { ModalWindow } from './ModalWindow'
import './LineTypePalette.css'

type LineTypePaletteProps = {
  open: boolean
  onClose: () => void
}

export function LineTypePalette({ open, onClose }: LineTypePaletteProps) {
  const t = useTranslate()
  if (!open) return null
  return (
    <ModalWindow title={t('Line types')} className="line-types-window" onClose={onClose}>
      <LinePaletteSection />
    </ModalWindow>
  )
}
