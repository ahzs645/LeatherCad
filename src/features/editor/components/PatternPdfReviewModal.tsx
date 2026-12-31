import { useMemo, useState } from 'react'
import { useStatusText } from '../hooks/useStatusText'
import { useTranslate } from '../hooks/useTranslate'
import { buildPatternPdfImportFromPage, type PatternPdfImport } from '../ops/pattern-pdf/pattern-pdf-import'
import { ALL_PAGES } from '../ops/pattern-pdf/pattern-pdf-pages'
import type { PatternPdfReview } from '../ops/pattern-pdf/pattern-pdf-review'
import { ModalWindow } from './ModalWindow'
import './PatternPdfReviewModal.css'

export type PatternPdfReviewModalProps = {
  review: PatternPdfReview
  onConfirm: (result: PatternPdfImport) => void
  onClose: () => void
}

export function PatternPdfReviewModal({ review, onConfirm, onClose }: PatternPdfReviewModalProps) {
  const t = useTranslate()
  const say = useStatusText()
  const [pageNumber, setPageNumber] = useState(review.suggestedPageNumber)
  const [stitching, setStitching] = useState(true)
  const [folds, setFolds] = useState(true)
  const [layered, setLayered] = useState<boolean | null>(null)
  const [acknowledged, setAcknowledged] = useState(false)
  const selected = review.pages.find((page) => page.pageNumber === pageNumber) ?? review.pages[0]
  const [seamed, laid] = useMemo(() => [false, true].map((onEachOther) => (selected?.page && (stitching || !onEachOther)
    ? buildPatternPdfImportFromPage(selected.page, { documentName: review.fileName.replace(/\.pdf$/i, ''), build: { inferFoldLines: folds } }, stitching, onEachOther) : null)), [selected, review.fileName, stitching, folds])
  // The way that joins more of the pieces, until the maker says otherwise.
  const joins = laid?.doc.faceJoins?.length ?? 0
  const lays = joins > 0 && (layered ?? joins >= (seamed?.doc.seamConnections?.length ?? 0))
  const result = lays ? laid : seamed
  const issues = [...(result?.warnings ?? []), ...(selected?.issues.filter((issue) => !selected.result?.warnings.includes(issue)) ?? [])]
  const analysis = result?.analysis
  const canImport = !!analysis?.pieces.length && acknowledged

  const next = (change: () => void) => { change(); setAcknowledged(false) }

  return (
    <ModalWindow
      title={t('Review pattern PDF')} subtitle={review.fileName} onClose={onClose}
      footer={<>
        <button type="button" onClick={onClose}>{t('Cancel')}</button>
        <button type="button" className="button-primary" disabled={!canImport} onClick={() => result && onConfirm(result)}>{t(pageNumber === ALL_PAGES ? 'Import reviewed pages' : 'Import reviewed page')}</button>
      </>}
    >
      <label className="field-stack"><span>{t('Pattern page')}</span>
        <select aria-label={t('Pattern page')} value={pageNumber} onChange={(event) => next(() => setPageNumber(Number(event.target.value)))}>
          {review.pages.map((page) => <option value={page.pageNumber} key={page.pageNumber}>{page.pageNumber === ALL_PAGES ? t('All pages with pieces') : `${t('Page')} ${page.pageNumber}`} — {page.result?.analysis.pieces.length ?? 0} {t('pieces')}{page.issues.length ? ` · ${t('review warnings')}` : ''}</option>)}
        </select>
      </label>
      {analysis ? <>
        <div className="window-section">
          <p role="status">{result?.summary}</p>
          <svg role="img" aria-label={t('Detected pattern pieces and stitch marks')} viewBox={`0 0 ${analysis.page.widthMm} ${analysis.page.heightMm}`} className="pattern-pdf-picture">
            {analysis.pieces.map((piece) => <g key={piece.id}><polygon points={piece.outline.polygon.map((point) => `${point.x},${point.y}`).join(' ')} fill="#d5b183" stroke="#352313" strokeWidth={0.5} /><title>{piece.name || piece.id}: {piece.widthMm.toFixed(1)} × {piece.heightMm.toFixed(1)} mm</title>{piece.cutouts.map((cutout) => <polygon key={cutout.id} points={cutout.polygon.map((point) => `${point.x},${point.y}`).join(' ')} fill="#fff" stroke="#352313" strokeWidth={0.5} />)}{piece.hardwareHoles.map((hole) => <circle key={hole.id} cx={hole.center.x} cy={hole.center.y} r={hole.diameterMm / 2} fill="#fff" stroke="#352313" strokeWidth={0.5} />)}{piece.stitchRuns.flatMap((run) => run.dots.map((dot) => <circle key={`${run.id}-${dot.id}`} cx={dot.center.x} cy={dot.center.y} r={Math.max(0.5, dot.diameterMm / 2)} fill="#154fa0" />))}</g>)}
          </svg>
          <p className="hint">{result?.doc.foldLines.length ?? 0} {t('inferred folds')}, {(result?.doc.seamConnections?.length ?? 0) + (lays ? joins : 0)} {t('inferred seams')}. {t('Dimensions use PDF millimetres; verify the printed scale before cutting.')}</p>
        </div>
        <div className="window-section">
          <label className="check-row"><input type="checkbox" checked={stitching} onChange={(event) => next(() => setStitching(event.target.checked))} />{t('Use inferred stitching and seam matches')}</label>
          {joins > 0 && <label className="check-row"><input type="checkbox" checked={lays} onChange={(event) => next(() => setLayered(event.target.checked))} />{t('Lay pieces on each other where their holes meet')} ({joins})</label>}
          <label className="check-row"><input type="checkbox" checked={folds} onChange={(event) => next(() => setFolds(event.target.checked))} />{t('Use inferred fold lines')}</label>
        </div>
      </> : null}
      {issues.length ? <div className="window-notice"><ul aria-label={t('Import warnings')}>{issues.map((issue, index) => <li key={index}>{say(issue)}</li>)}</ul></div> : null}
      <div className="window-section">
        <p className="hint">{t('Detection is a suggestion. Check outlines, stitch pitch, folds and seams before replacing the drawing.')}</p>
        <label className="check-row"><input type="checkbox" checked={acknowledged} onChange={(event) => setAcknowledged(event.target.checked)} />{t(pageNumber === ALL_PAGES ? 'I reviewed these pages and their inferred geometry' : 'I reviewed this page and its inferred geometry')}</label>
      </div>
    </ModalWindow>
  )
}
