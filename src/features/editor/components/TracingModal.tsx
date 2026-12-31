import { useRef, useState } from 'react'
import { clamp } from '../cad/cad-geometry'
import type { TracingOverlay } from '../cad/cad-types'
import { useTranslate } from '../hooks/useTranslate'
import { fillText } from '../ops/fill-text'
import { openPhotoTrace } from '../ops/photo-trace/photo-trace-store'
import { ModalWindow } from './ModalWindow'
import './TracingModal.css'

type TracingModalProps = {
  open: boolean
  onClose: () => void
  tracingOverlays: TracingOverlay[]
  activeTracingOverlay: TracingOverlay | null
  onImportTracing: () => void
  onDeleteActiveTracing: () => void
  onSetActiveTracingOverlayId: (overlayId: string | null) => void
  onUpdateTracingOverlay: (overlayId: string, patch: Partial<TracingOverlay>) => void
  onSetPdfTracingPage: (overlay: TracingOverlay, pageNumber: number) => void
}

type DragState = {
  startClientX: number
  startClientY: number
  startOffsetX: number
  startOffsetY: number
}

export function TracingModal({
  open,
  onClose,
  tracingOverlays,
  activeTracingOverlay,
  onImportTracing,
  onDeleteActiveTracing,
  onSetActiveTracingOverlayId,
  onUpdateTracingOverlay,
  onSetPdfTracingPage,
}: TracingModalProps) {
  const t = useTranslate()
  const dragStateRef = useRef<DragState | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [livePreview, setLivePreview] = useState<{ overlayId: string; offsetX: number; offsetY: number } | null>(null)
  if (!open) {
    return null
  }
  const pdfPageCount = activeTracingOverlay?.kind === 'pdf' ? (activeTracingOverlay.pdfPageCount ?? 1) : 1
  const pdfPageNumber = activeTracingOverlay?.kind === 'pdf' ? (activeTracingOverlay.pdfPageNumber ?? 1) : 1

  const handlePreviewPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!activeTracingOverlay || activeTracingOverlay.locked) {
      return
    }
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    dragStateRef.current = {
      startClientX: event.clientX,
      startClientY: event.clientY,
      startOffsetX: activeTracingOverlay.offsetX,
      startOffsetY: activeTracingOverlay.offsetY,
    }
    setIsDragging(true)
  }

  const handlePreviewPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const dragState = dragStateRef.current
    if (!dragState || !activeTracingOverlay) {
      return
    }
    const dx = event.clientX - dragState.startClientX
    const dy = event.clientY - dragState.startClientY
    // Stage the move in local state during the drag so we generate one history
    // entry on pointer-up instead of one per frame (source v2.8.3 wraps the
    // whole move/scale gesture into a single undoable operation).
    setLivePreview({
      overlayId: activeTracingOverlay.id,
      offsetX: Math.round(dragState.startOffsetX + dx),
      offsetY: Math.round(dragState.startOffsetY + dy),
    })
  }

  const handlePreviewPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    if (livePreview && activeTracingOverlay && livePreview.overlayId === activeTracingOverlay.id) {
      onUpdateTracingOverlay(activeTracingOverlay.id, {
        offsetX: livePreview.offsetX,
        offsetY: livePreview.offsetY,
      })
    }
    setLivePreview(null)
    dragStateRef.current = null
    setIsDragging(false)
  }

  return (
    <ModalWindow
      title={t('Tracing overlays')} size="l" onClose={onClose}
      footerStart={<button type="button" className="button-danger" onClick={onDeleteActiveTracing} disabled={!activeTracingOverlay}>{t('Delete tracing')}</button>}
    >
      <div className="window-section">
        <div className="button-row">
          <button type="button" onClick={onImportTracing}>{t('Import image or PDF')}</button>
          <button type="button" onClick={() => { onClose(); openPhotoTrace(activeTracingOverlay?.id ?? null) }}>{t('Turn into lines…')}</button>
        </div>
        {tracingOverlays.length > 0 && (
          <label className="field-row">
            <span>{t('Active tracing')}</span>
            <select
              value={activeTracingOverlay?.id ?? ''}
              onChange={(event) => onSetActiveTracingOverlayId(event.target.value || null)}
            >
              {tracingOverlays.map((overlay) => (
                <option key={overlay.id} value={overlay.id}>
                  {overlay.name} [{overlay.kind}]
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {activeTracingOverlay ? (
        <div className="window-columns">
          <div className="window-column">
            <div className="window-section">
              <div
                className="tracing-picture"
                onPointerDown={handlePreviewPointerDown}
                onPointerMove={handlePreviewPointerMove}
                onPointerUp={handlePreviewPointerUp}
                onPointerCancel={handlePreviewPointerUp}
                data-drag={activeTracingOverlay.locked ? 'locked' : isDragging ? 'on' : 'off'}
                title={t(activeTracingOverlay.locked ? 'Tracing is locked' : 'Drag to reposition (updates offset X/Y)')}
              >
                <img src={activeTracingOverlay.sourceUrl} alt={activeTracingOverlay.name} draggable={false} />
              </div>
              <p className="hint">
                {activeTracingOverlay.kind === 'pdf' ? fillText(t('PDF page {page}/{pages}'), { page: pdfPageNumber, pages: pdfPageCount }) : t('Image')}
                {' · '}{Math.round(activeTracingOverlay.width)} × {Math.round(activeTracingOverlay.height)} px
                {' · '}{activeTracingOverlay.dpi ? `${activeTracingOverlay.dpi} dpi` : t('DPI unset')}
              </p>
              <p className="hint">{t('Drag the image to reposition')}</p>
            </div>
            {activeTracingOverlay.kind === 'pdf' && pdfPageCount > 1 && (
              <div className="window-section">
                <label className="field-row">
                  <span>{t('PDF page')}</span>
                  <select value={pdfPageNumber} onChange={(event) => onSetPdfTracingPage(activeTracingOverlay, Number(event.target.value))}>
                    {Array.from({ length: pdfPageCount }, (_, index) => index + 1).map((pageNumber) => (
                      <option key={pageNumber} value={pageNumber}>{fillText(t('Page {page}'), { page: pageNumber })}</option>
                    ))}
                  </select>
                </label>
                <div className="button-row">
                  <button type="button" onClick={() => onSetPdfTracingPage(activeTracingOverlay, pdfPageNumber - 1)} disabled={pdfPageNumber <= 1}>{t('Previous')}</button>
                  <button type="button" onClick={() => onSetPdfTracingPage(activeTracingOverlay, pdfPageNumber + 1)} disabled={pdfPageNumber >= pdfPageCount}>{t('Next')}</button>
                </div>
              </div>
            )}
            <div className="window-section">
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={activeTracingOverlay.visible}
                  onChange={(event) => onUpdateTracingOverlay(activeTracingOverlay.id, { visible: event.target.checked })}
                />
                <span>{t('Visible')}</span>
              </label>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={activeTracingOverlay.locked}
                  onChange={(event) => onUpdateTracingOverlay(activeTracingOverlay.id, { locked: event.target.checked })}
                />
                <span>{t('Lock editing')}</span>
              </label>
            </div>
          </div>
          <div className="window-column">
            <div className="window-section">
              <h3>{t('Place')}</h3>
              <label className="field-row">
                <span>{t('Offset X')}</span>
                <input
                  type="number"
                  step={1}
                  value={activeTracingOverlay.offsetX}
                  disabled={activeTracingOverlay.locked}
                  onChange={(event) =>
                    onUpdateTracingOverlay(activeTracingOverlay.id, {
                      offsetX: Number(event.target.value) || 0,
                    })
                  }
                />
              </label>
              <label className="field-row">
                <span>{t('Offset Y')}</span>
                <input
                  type="number"
                  step={1}
                  value={activeTracingOverlay.offsetY}
                  disabled={activeTracingOverlay.locked}
                  onChange={(event) =>
                    onUpdateTracingOverlay(activeTracingOverlay.id, {
                      offsetY: Number(event.target.value) || 0,
                    })
                  }
                />
              </label>
              <label className="field-row">
                <span>{t('Rotation (deg)')}</span>
                <input
                  type="number"
                  step={1}
                  value={activeTracingOverlay.rotationDeg}
                  onChange={(event) =>
                    onUpdateTracingOverlay(activeTracingOverlay.id, {
                      rotationDeg: Number(event.target.value) || 0,
                    })
                  }
                />
              </label>
              <label className="field-row">
                <span>{t('Opacity')}</span>
                <input
                  type="range"
                  min={0.05}
                  max={1}
                  step={0.05}
                  value={activeTracingOverlay.opacity}
                  onChange={(event) =>
                    onUpdateTracingOverlay(activeTracingOverlay.id, {
                      opacity: clamp(Number(event.target.value), 0.05, 1),
                    })
                  }
                />
              </label>
            </div>
            <div className="window-section">
              <h3>{t('Size')}</h3>
              <label className="field-row">
                <span>{t('Scale')}</span>
                <input
                  type="number"
                  min={0.001}
                  max={20}
                  step="any"
                  value={activeTracingOverlay.scale}
                  onChange={(event) =>
                    onUpdateTracingOverlay(activeTracingOverlay.id, {
                      scale: clamp(Number(event.target.value) || 1, 0.001, 20),
                    })
                  }
                />
              </label>
              <label className="field-row">
                <span>{t('DPI (physical scale)')}</span>
                <input
                  type="number"
                  min={1}
                  step={1}
                  placeholder={t('(unset)')}
                  value={activeTracingOverlay.dpi ?? ''}
                  onChange={(event) => {
                    const value = Number(event.target.value)
                    onUpdateTracingOverlay(activeTracingOverlay.id, {
                      dpi: Number.isFinite(value) && value > 0 ? value : undefined,
                    })
                  }}
                />
              </label>
              <div className="button-row">
                <button
                  type="button"
                  onClick={() => {
                    const dpi = activeTracingOverlay.dpi
                    if (!dpi || dpi <= 0) return
                    // Apply DPI: scale so 1 image-pixel = 25.4/dpi mm.
                    const mmPerPixel = 25.4 / dpi
                    onUpdateTracingOverlay(activeTracingOverlay.id, { scale: mmPerPixel })
                  }}
                  disabled={!activeTracingOverlay.dpi}
                  title={t('Set scale from DPI')}
                >
                  {t('Apply DPI')}
                </button>
              </div>
              <details>
                <summary>{t('Calibrate by ruler')}</summary>
                <div className="window-section">
                  <p className="hint">
                    {t('Pick two points on the image (in image pixels) whose real-world distance you know, then enter that distance below. Apply derives a DPI and rescales the overlay.')}
                  </p>
                  <div className="button-row">
                  <button
                    type="button"
                    onClick={() => {
                      const sx = Number(window.prompt(t('Start X (px)'), '0'))
                      if (!Number.isFinite(sx)) return
                      const sy = Number(window.prompt(t('Start Y (px)'), '0'))
                      if (!Number.isFinite(sy)) return
                      const ex = Number(window.prompt(t('End X (px)'), '100'))
                      if (!Number.isFinite(ex)) return
                      const ey = Number(window.prompt(t('End Y (px)'), '0'))
                      if (!Number.isFinite(ey)) return
                      const mm = Number(window.prompt(t('Measured length (mm)'), '100'))
                      if (!Number.isFinite(mm) || mm <= 0) return
                      const pixelDist = Math.hypot(ex - sx, ey - sy)
                      if (pixelDist < 1) return
                      const dpi = (pixelDist / mm) * 25.4
                      const mmPerPixel = 25.4 / dpi
                      onUpdateTracingOverlay(activeTracingOverlay.id, {
                        dpi: Math.round(dpi * 10) / 10,
                        scale: mmPerPixel,
                      })
                    }}
                  >
                    {t('Calibrate…')}
                  </button>
                  </div>
                </div>
              </details>
            </div>
          </div>
        </div>
      ) : (
        <p className="hint">{t('Import a tracing file to begin.')}</p>
      )}
    </ModalWindow>
  )
}
