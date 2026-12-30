import { useTranslate } from '../hooks/useTranslate'
import { LinePaletteSection } from './LinePaletteSection'

type LineTypePaletteProps = {
  open: boolean
  onClose: () => void
}

export function LineTypePalette({ open, onClose }: LineTypePaletteProps) {
  const t = useTranslate()
  if (!open) return null
  return (
    <div
      className="modal-backdrop" role="presentation" onClick={onClose}
      onKeyDown={(event) => { if (event.key === 'Escape') onClose() }}
    >
      <div className="line-type-modal" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-label={t('Line Types')}>
        <div className="line-type-modal-header">
          <h2>{t('Line Types')}</h2>
          <button onClick={onClose}>{t('Done')}</button>
        </div>
        <LinePaletteSection />
      </div>
    </div>
  )
}
