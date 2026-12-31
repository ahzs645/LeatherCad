import { useState } from 'react'
import type { FoldLine } from '../cad/cad-types'
import { finishedFoldAngleDeg } from '../three/fold-timeline'
import { DEFAULT_FOLD_DIRECTION } from '../ops/fold-line-ops'
import type { WorkbenchThreePreviewController } from './useWorkbenchThreePreviewController'
import { useTranslate } from '../hooks/useTranslate'
import { fillText } from '../ops/fill-text'

type WorkbenchFinalFoldDrawerProps = {
  controller: WorkbenchThreePreviewController
}

export function WorkbenchFinalFoldModeTab({ controller }: WorkbenchFinalFoldDrawerProps) {
  const t = useTranslate()
  const { onSetThreePreviewSettings } = controller

  return (
    <div className="workbench-final-fold-drawer collapsed">
      <button
        type="button"
        className="workbench-final-fold-tab"
        aria-label={t('Switch to final product fold controls')}
        onClick={() =>
          onSetThreePreviewSettings((previous) => ({
            ...previous,
            mode: 'final',
          }))
        }
      >
        {t('Final folds')}
      </button>
    </div>
  )
}

export function WorkbenchFinalFoldDrawer({ controller }: WorkbenchFinalFoldDrawerProps) {
  const t = useTranslate()
  const { foldLines, finalProductSolveResult, onUpdateFoldLine, threePreviewSettings, beginSliderGesture } = controller
  const finishedAngle = (foldLine: FoldLine) => finishedFoldAngleDeg(foldLine, threePreviewSettings.foldTimeline)
  const progress = Math.round((threePreviewSettings.finalFoldProgress ?? 1) * 100)
  const [open, setOpen] = useState(false)

  const setAllAngles = (angleDeg: number) => {
    foldLines.forEach((foldLine) => {
      const maxAngle = foldLine.maxAngleDeg || 180
      onUpdateFoldLine(foldLine.id, {
        angleDeg: Math.max(-maxAngle, Math.min(maxAngle, angleDeg)),
      })
    })
  }

  const flipDirections = () => {
    foldLines.forEach((foldLine) => {
      onUpdateFoldLine(foldLine.id, {
        direction: (foldLine.direction ?? DEFAULT_FOLD_DIRECTION) === 'mountain' ? 'valley' : 'mountain',
      })
    })
  }

  return (
    <div className={`workbench-final-fold-drawer ${open ? 'open' : 'collapsed'}`}>
      <button
        type="button"
        className="workbench-final-fold-tab"
        aria-expanded={open}
        onClick={() => setOpen((previous) => !previous)}
      >
        {t(open ? 'Hide final folds' : 'Final folds')}
      </button>
      {open && (
        <div className="workbench-final-fold-panel" aria-label={t('Final product fold controls')}>
          <div className="workbench-final-fold-summary">
            <strong>{t('Final folds')}</strong>
            <span>
              {finalProductSolveResult
                ? fillText(t('{state} | pairs {pairs} | RMS {error}mm'), { state: t(finalProductSolveResult.converged ? 'Converged' : 'Partial'), pairs: finalProductSolveResult.stitchPairs.length, error: finalProductSolveResult.rmsStitchErrorMm.toFixed(2) })
                : fillText(t(foldLines.length === 1 ? '{count} crease' : '{count} creases'), { count: foldLines.length })}
            </span>
          </div>
          <div className="button-row workbench-final-fold-actions">
            <button type="button" onClick={() => setAllAngles(90)}>
              {t('Fold all 90')}
            </button>
            <button type="button" onClick={() => setAllAngles(180)}>
              {t('Fold all 180')}
            </button>
            <button type="button" onClick={flipDirections}>
              {t('Flip directions')}
            </button>
          </div>
          {progress < 100 && foldLines.length > 0 && (
            <p className="hint">{fillText(t('These are the finished angles. Fold progress is at {percent}%, so the model is still on its way there.'), { percent: progress })}</p>
          )}
          {foldLines.length === 0 ? (
            <p className="hint">{t('Use the Fold tool in 2D canvas to assign bend lines.')}</p>
          ) : (
            <div className="workbench-final-fold-table">
              {foldLines.map((foldLine) => (
                <div key={foldLine.id} className="workbench-final-fold-row">
                  <span className="workbench-final-fold-name">{foldLine.name}</span>
                  <input
                    aria-label={fillText(t('{fold} angle'), { fold: foldLine.name })}
                    type="range"
                    min={-foldLine.maxAngleDeg}
                    max={foldLine.maxAngleDeg}
                    step={1}
                    value={finishedAngle(foldLine)}
                    onPointerDown={beginSliderGesture}
                    onChange={(event) => onUpdateFoldLine(foldLine.id, { angleDeg: Number(event.target.value) })}
                  />
                  <output>{fillText(t('{angle} deg'), { angle: Math.round(finishedAngle(foldLine)) })}</output>
                  <select
                    aria-label={fillText(t('{fold} direction'), { fold: foldLine.name })}
                    value={foldLine.direction ?? DEFAULT_FOLD_DIRECTION}
                    onChange={(event) =>
                      onUpdateFoldLine(foldLine.id, {
                        direction: event.target.value === 'valley' ? 'valley' : 'mountain',
                      })
                    }
                  >
                    <option value="mountain">{t('Mountain')}</option>
                    <option value="valley">{t('Valley')}</option>
                  </select>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
