import { useStatusText } from '../hooks/useStatusText'
import { useTranslate } from '../hooks/useTranslate'
import { fillText } from '../ops/fill-text'
import { lazy, Suspense, useState, type ComponentProps } from 'react'
import { DocumentTransferReviewModal, type DocumentTransferReview } from './DocumentTransferReviewModal'
import { ModalWindow } from './ModalWindow'
const PatternPdfReviewModal = lazy(() => import('./PatternPdfReviewModal').then(module => ({ default: module.PatternPdfReviewModal })))

export type SvgImportMode = 'grouped' | 'exploded'

type SvgImportOptionsModalProps = {
  open: boolean
  fileName: string
  shapeCount: number
  warningCount: number
  warnings?: string[]
  sourceWidthMm: number
  sourceHeightMm: number
  onClose: () => void
  onApply: (targetWidthMm: number, mode: SvgImportMode) => void
  transferReview?: DocumentTransferReview
  patternPdfReview?: ComponentProps<typeof PatternPdfReviewModal>
}

export function SvgImportOptionsModal({
  open,
  fileName,
  shapeCount,
  warningCount,
  warnings,
  sourceWidthMm,
  sourceHeightMm,
  onClose,
  onApply,
  transferReview,
  patternPdfReview,
}: SvgImportOptionsModalProps) {
  const t = useTranslate()
  const say = useStatusText()
  const [targetWidthMm, setTargetWidthMm] = useState(Math.max(0.01, sourceWidthMm))
  const [mode, setMode] = useState<SvgImportMode>('grouped')

  if (!open) {
    return null
  }
  if (transferReview) return <DocumentTransferReviewModal review={transferReview} />
  if (patternPdfReview) return <Suspense fallback={<p>{t('Loading PDF review…')}</p>}><PatternPdfReviewModal {...patternPdfReview} /></Suspense>

  const scalePercent = sourceWidthMm > 0 ? (targetWidthMm / sourceWidthMm) * 100 : 100
  const targetHeightMm = sourceWidthMm > 0 ? sourceHeightMm * (targetWidthMm / sourceWidthMm) : sourceHeightMm
  const canApply = Number.isFinite(targetWidthMm) && targetWidthMm > 0

  return (
    <ModalWindow
      title={t('SVG import options')} subtitle={fileName} onClose={onClose}
      footer={<>
        <button type="button" onClick={onClose}>{t('Cancel')}</button>
        <button type="button" className="button-primary" onClick={() => onApply(targetWidthMm, mode)} disabled={!canApply}>{t('Import')}</button>
      </>}
    >
      <p>
        {fillText(t(shapeCount === 1 ? '{count} shape' : '{count} shapes'), { count: shapeCount })}
        {warningCount > 0 ? `, ${fillText(t(warningCount === 1 ? '{count} warning' : '{count} warnings'), { count: warningCount })}` : ''}
      </p>
      {warnings && warnings.length > 0 && <div className="window-notice"><ul role="status">{warnings.map(warning => <li key={warning}>{say(warning)}</li>)}</ul></div>}
      <div className="window-section">
        <label className="field-row">
          <span>{t('Import width (mm)')}</span>
          <input
            type="number"
            min={0.01}
            step={0.1}
            value={targetWidthMm}
            onChange={(event) => setTargetWidthMm(Number(event.target.value))}
          />
        </label>
        <p className="hint">
          {t('Height:')} {targetHeightMm.toFixed(2)} {t('mm | Scale:')} {scalePercent.toFixed(1)}%
        </p>
        <div className="field-row">
          <span>{t('Bring the shapes in')}</span>
          <div className="segmented" role="group" aria-label={t('SVG import mode')}>
            <button type="button" className={mode === 'grouped' ? 'active' : ''} aria-pressed={mode === 'grouped'} onClick={() => setMode('grouped')}>
              {t('Grouped')}
            </button>
            <button type="button" className={mode === 'exploded' ? 'active' : ''} aria-pressed={mode === 'exploded'} onClick={() => setMode('exploded')}>
              {t('Exploded')}
            </button>
          </div>
        </div>
      </div>
    </ModalWindow>
  )
}
