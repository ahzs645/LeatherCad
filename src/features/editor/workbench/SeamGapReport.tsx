import type { SeamGap } from '../assembly/seam-gaps'
import type { DisplayUnit } from '../ops/unit-ops'
import { describeSeamGaps, gapLabel } from './seam-gap-text'
import { useTranslate } from '../hooks/useTranslate'

/** Every seam with the opening measured on the model, widest first. */
export function SeamGapReport({
  gaps,
  unit,
  onSelectSeam,
}: {
  gaps: readonly SeamGap[]
  unit: DisplayUnit
  onSelectSeam?: (seamId: string) => void
}) {
  const t = useTranslate()
  if (gaps.length === 0) {
    return null
  }
  const open = gaps.filter((gap) => !gap.closed).sort((left, right) => right.gapMm - left.gapMm)
  return (
    <div className="seam-gap-report" aria-label={t('Seam gaps')}>
      <p className={open.length === 0 ? 'seam-gap-closed' : 'seam-gap-open'} role="status">{describeSeamGaps(gaps, unit, t)}</p>
      {open.length > 0 && (
        <ul>
          {open.map((gap) => (
            <li key={gap.seamId}>
              <button type="button" disabled={!onSelectSeam} onClick={() => onSelectSeam?.(gap.seamId)}>
                <span>{gap.name}</span>
                <span>{gapLabel(gap, unit)}</span>
              </button>
              {!gap.onFace && gap.swappedGapMm < gap.gapMm / 2 && (
                <p className="hint">{t('Its two sides run opposite ways here. Try “Reverse edge direction” on this seam.')}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
