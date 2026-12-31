import { Fragment, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Shape } from '../cad/cad-types'
import { sampleShapePoints } from '../cad/cad-geometry'
import { useStatusText } from '../hooks/useStatusText'
import { useTranslate } from '../hooks/useTranslate'
import { ModalWindow } from './ModalWindow'
import './DocumentTransferReviewModal.css'

export type DocumentTransferReview = {
  fileName: string
  title: string
  actionLabel: string
  summary: Array<{ label: string; value: string }>
  warnings: string[]
  shapes: Shape[]
  layers?: Array<{ id: string; name: string; count: number }>
  onApply: (layerIds?: ReadonlySet<string>) => void
  onClose: () => void
}

export function DocumentTransferReviewModal({ review }: { review: DocumentTransferReview }) {
  const t = useTranslate()
  const say = useStatusText()
  const [layerIds, setLayerIds] = useState(() => new Set(review.layers?.map(layer => layer.id)))
  const preview = useMemo(() => {
    const shown = review.shapes.filter(shape => !review.layers || layerIds.has(shape.layerId)).slice(0, 500)
    const paths = shown.map(shape => sampleShapePoints(shape, 20))
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
    for (const path of paths) for (const point of path) { minX = Math.min(minX, point.x); minY = Math.min(minY, point.y); maxX = Math.max(maxX, point.x); maxY = Math.max(maxY, point.y) }
    return { paths, viewBox: paths.length ? `${minX - 1} ${minY - 1} ${Math.max(2, maxX - minX + 2)} ${Math.max(2, maxY - minY + 2)}` : '0 0 10 10' }
  }, [review, layerIds])
  // Into the shell and not the body: the theme's colours are set on the shell.
  return createPortal(<ModalWindow
    title={t(review.title)} subtitle={review.fileName} onClose={review.onClose}
    footerStart={t('Cancel keeps the current drawing unchanged.')}
    footer={<>
      <button type="button" onClick={review.onClose}>{t('Cancel')}</button>
      <button type="button" className="button-primary" disabled={Boolean(review.layers && !layerIds.size)} onClick={() => review.onApply(review.layers ? layerIds : undefined)}>{t(review.actionLabel)}</button>
    </>}
  >
    <div className="window-section">
      <svg className="transfer-picture" role="img" aria-label={t('Drawing preview')} viewBox={preview.viewBox}>
        {preview.paths.map((points, index) => <polyline key={index} points={points.map(point => `${point.x},${point.y}`).join(' ')} fill="none" stroke="currentColor" strokeWidth={1} vectorEffect="non-scaling-stroke" />)}
      </svg>
      {review.shapes.length > 500 && <p className="hint">{t('Preview shows the first 500 shapes. All selected geometry will be imported.')}</p>}
    </div>
    <dl className="fact-list">{review.summary.map(item => <Fragment key={item.label}><dt>{t(item.label)}</dt><dd>{item.label === 'Layers' ? item.value : say(item.value)}</dd></Fragment>)}</dl>
    {review.layers && <fieldset className="window-section"><legend>{t('Layers to append')}</legend>{review.layers.map(layer => <label className="check-row" key={layer.id}>
      <input type="checkbox" checked={layerIds.has(layer.id)} onChange={event => setLayerIds(previous => { const next = new Set(previous); if (event.target.checked) next.add(layer.id); else next.delete(layer.id); return next })} />{layer.name} ({layer.count})
    </label>)}</fieldset>}
    {review.warnings.length > 0 && <div className="window-notice window-section" role="status"><h3>{t('Transfer warnings')}</h3><ul>{review.warnings.map(warning => <li key={warning}>{say(warning)}</li>)}</ul></div>}
  </ModalWindow>, document.querySelector('.app-shell') ?? document.body)
}
