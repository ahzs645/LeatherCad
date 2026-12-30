import { useRef, useState } from 'react'
import { clamp } from '../cad/cad-geometry'
import type { TracingOverlay } from '../cad/cad-types'
import { useTranslate } from '../hooks/useTranslate'
import { openPhotoTrace } from '../ops/photo-trace/photo-trace-store'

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
    <div
      className="modal-backdrop"
      onClick={onClose}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          onClose()
        }
      }}
      role="presentation"
    >
      <div className="export-options-modal" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true">
        <div className="layer-color-modal-header">
          <h2>Tracing Overlays</h2>
          <button onClick={onClose}>Done</button>
        </div>
        <div className="line-type-modal-actions">
          <button onClick={onImportTracing}>Import Image/PDF</button>
          <button onClick={() => { onClose(); openPhotoTrace(activeTracingOverlay?.id ?? null) }}>{t('Turn into lines…')}</button>
          <button onClick={onDeleteActiveTracing} disabled={!activeTracingOverlay}>
            Delete Active
          </button>
        </div>

        <label className="field-row">
          <span>Active tracing</span>
          <select
            className="action-select"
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

        {activeTracingOverlay ? (
          <div className="control-block">
            <div className="tracing-preview-panel">
              <div
                className="tracing-preview-media"
                onPointerDown={handlePreviewPointerDown}
                onPointerMove={handlePreviewPointerMove}
                onPointerUp={handlePreviewPointerUp}
                onPointerCancel={handlePreviewPointerUp}
                style={{
                  cursor: activeTracingOverlay.locked ? 'not-allowed' : isDragging ? 'grabbing' : 'grab',
                  touchAction: 'none',
                }}
                title={activeTracingOverlay.locked ? 'Tracing is locked' : 'Drag to reposition (updates offset X/Y)'}
              >
                <img src={activeTracingOverlay.sourceUrl} alt={activeTracingOverlay.name} draggable={false} />
              </div>
              <div className="tracing-preview-meta">
                <span>{activeTracingOverlay.kind === 'pdf' ? `PDF page ${pdfPageNumber}/${pdfPageCount}` : 'Image'}</span>
                <span>
                  {Math.round(activeTracingOverlay.width)} x {Math.round(activeTracingOverlay.height)} px
                </span>
                <span>{activeTracingOverlay.dpi ? `${activeTracingOverlay.dpi} dpi` : 'DPI unset'}</span>
                <span className="hint">Drag the image to reposition</span>
              </div>
            </div>
            <label className="layer-toggle-item">
              <input
                type="checkbox"
                checked={activeTracingOverlay.visible}
                onChange={(event) => onUpdateTracingOverlay(activeTracingOverlay.id, { visible: event.target.checked })}
              />
              <span>Visible</span>
            </label>
            <label className="layer-toggle-item">
              <input
                type="checkbox"
                checked={activeTracingOverlay.locked}
                onChange={(event) => onUpdateTracingOverlay(activeTracingOverlay.id, { locked: event.target.checked })}
              />
              <span>Lock editing</span>
            </label>
            <label className="field-row">
              <span>Opacity</span>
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
            <label className="field-row">
              <span>Scale</span>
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
              <span>Rotation (deg)</span>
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
              <span>DPI (physical scale)</span>
              <input
                type="number"
                min={1}
                step={1}
                placeholder="(unset)"
                value={activeTracingOverlay.dpi ?? ''}
                onChange={(event) => {
                  const value = Number(event.target.value)
                  onUpdateTracingOverlay(activeTracingOverlay.id, {
                    dpi: Number.isFinite(value) && value > 0 ? value : undefined,
                  })
                }}
              />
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
                title="Set scale from DPI"
              >
                Apply DPI
              </button>
            </label>
            <details>
              <summary>Calibrate by ruler</summary>
              <p className="hint">
                Pick two points on the image (in image pixels) whose real-world distance you know,
                then enter that distance below. Apply derives a DPI and rescales the overlay.
              </p>
              <button
                type="button"
                onClick={() => {
                  const sx = Number(window.prompt('Start X (px)', '0'))
                  if (!Number.isFinite(sx)) return
                  const sy = Number(window.prompt('Start Y (px)', '0'))
                  if (!Number.isFinite(sy)) return
                  const ex = Number(window.prompt('End X (px)', '100'))
                  if (!Number.isFinite(ex)) return
                  const ey = Number(window.prompt('End Y (px)', '0'))
                  if (!Number.isFinite(ey)) return
                  const mm = Number(window.prompt('Measured length (mm)', '100'))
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
                Calibrate…
              </button>
            </details>
            {activeTracingOverlay.kind === 'pdf' && pdfPageCount > 1 && (
              <div className="field-row">
                <span>PDF Page Browser</span>
                <div className="line-type-modal-actions pdf-page-browser">
                  <button
                    type="button"
                    onClick={() => onSetPdfTracingPage(activeTracingOverlay, pdfPageNumber - 1)}
                    disabled={pdfPageNumber <= 1}
                  >
                    Previous
                  </button>
                  <select
                    className="action-select"
                    value={pdfPageNumber}
                    onChange={(event) => onSetPdfTracingPage(activeTracingOverlay, Number(event.target.value))}
                  >
                    {Array.from({ length: pdfPageCount }, (_, index) => index + 1).map((pageNumber) => (
                      <option key={pageNumber} value={pageNumber}>
                        Page {pageNumber}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => onSetPdfTracingPage(activeTracingOverlay, pdfPageNumber + 1)}
                    disabled={pdfPageNumber >= pdfPageCount}
                  >
                    Next
                  </button>
                  {Array.from({ length: pdfPageCount }, (_, index) => index + 1).map((pageNumber) => (
                    <button
                      key={pageNumber}
                      type="button"
                      className={pageNumber === pdfPageNumber ? 'active' : ''}
                      onClick={() => onSetPdfTracingPage(activeTracingOverlay, pageNumber)}
                    >
                      {pageNumber}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="line-type-edit-grid">
              <label className="field-row">
                <span>Offset X</span>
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
                <span>Offset Y</span>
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
            </div>
          </div>
        ) : (
          <p className="hint">Import a tracing file to begin.</p>
        )}
      </div>
    </div>
  )
}
