import type { ChangeEvent, RefObject } from 'react'
import { useTranslate } from '../hooks/useTranslate'
import { fillText } from '../ops/fill-text'
import type { Backdrop } from '../cad/cad-types'
import { getBackdropRedoDepth, getBackdropUndoDepth } from '../ops/backdrop-ops'
import { ModalWindow } from './ModalWindow'

type BackdropModalProps = {
  open: boolean
  onClose: () => void
  backdrops: Backdrop[]
  activeBackdrop: Backdrop | null
  onSelectBackdrop: (id: string | null) => void
  onImportBackdrop: () => void
  onDeleteActiveBackdrop: () => void
  onUpdateBackdrop: (id: string, patch: Partial<Backdrop>) => void
  onBackdropUndo: (id: string) => void
  onBackdropRedo: (id: string) => void
  fileInputRef: RefObject<HTMLInputElement | null>
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void
}

export function BackdropModal({
  open,
  onClose,
  backdrops,
  activeBackdrop,
  onSelectBackdrop,
  onImportBackdrop,
  onDeleteActiveBackdrop,
  onUpdateBackdrop,
  onBackdropUndo,
  onBackdropRedo,
  fileInputRef,
  onFileChange,
}: BackdropModalProps) {
  const t = useTranslate()
  if (!open) return null

  return (
    <ModalWindow
      title={t('Backdrops')} subtitle={t('Reference pictures that are saved in the drawing.')} onClose={onClose}
      footerStart={<button type="button" className="button-danger" onClick={onDeleteActiveBackdrop} disabled={!activeBackdrop}>{t('Delete backdrop')}</button>}
    >
      <div className="window-section">
        <div className="button-row">
          <button type="button" onClick={onImportBackdrop}>{t('Import image…')}</button>
        </div>
        <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={onFileChange} />
        {backdrops.length === 0
          ? <p className="hint">{t('No backdrops. Import an image to embed a permanent reference layer.')}</p>
          : (
            <div className="window-list">
              {backdrops.map((backdrop) => (
                <label key={backdrop.id}>
                  <input type="radio" name="backdrop" checked={activeBackdrop?.id === backdrop.id} onChange={() => onSelectBackdrop(backdrop.id)} />
                  <span className="window-list-name">{backdrop.name}</span>
                  <small>{backdrop.bitmapWidth} × {backdrop.bitmapHeight} px</small>
                </label>
              ))}
            </div>
          )}
      </div>

      {activeBackdrop && (
        <div className="window-section">
          <h3>{fillText(t('Selected: {name}'), { name: activeBackdrop.name })}</h3>
          <label className="check-row">
            <input
              type="checkbox"
              checked={activeBackdrop.visible}
              onChange={(e) => onUpdateBackdrop(activeBackdrop.id, { visible: e.target.checked })}
            />
            <span>{t('Visible')}</span>
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={activeBackdrop.locked}
              onChange={(e) => onUpdateBackdrop(activeBackdrop.id, { locked: e.target.checked })}
            />
            <span>{t('Locked (prevent drag)')}</span>
          </label>
          <label className="field-row">
            <span>{t('X (mm)')}</span>
            <input
              type="number"
              step={0.5}
              value={activeBackdrop.leftTop.x}
              onChange={(e) =>
                onUpdateBackdrop(activeBackdrop.id, {
                  leftTop: { x: Number(e.target.value), y: activeBackdrop.leftTop.y },
                })
              }
            />
          </label>
          <label className="field-row">
            <span>{t('Y (mm)')}</span>
            <input
              type="number"
              step={0.5}
              value={activeBackdrop.leftTop.y}
              onChange={(e) =>
                onUpdateBackdrop(activeBackdrop.id, {
                  leftTop: { x: activeBackdrop.leftTop.x, y: Number(e.target.value) },
                })
              }
            />
          </label>
          <label className="field-row">
            <span>{t('Width (mm)')}</span>
            <input
              type="number"
              step={1}
              min={1}
              value={activeBackdrop.width}
              onChange={(e) => onUpdateBackdrop(activeBackdrop.id, { width: Number(e.target.value) })}
            />
          </label>
          <label className="field-row">
            <span>{t('Height (mm)')}</span>
            <input
              type="number"
              step={1}
              min={1}
              value={activeBackdrop.height}
              onChange={(e) => onUpdateBackdrop(activeBackdrop.id, { height: Number(e.target.value) })}
            />
          </label>
          <label className="field-row">
            <span>{t('Angle (deg)')}</span>
            <input
              type="number"
              step={1}
              value={activeBackdrop.angleDeg}
              onChange={(e) => onUpdateBackdrop(activeBackdrop.id, { angleDeg: Number(e.target.value) })}
            />
          </label>
          <label className="field-row">
            <span>{t('Opacity')}</span>
            <input
              type="number"
              step={0.05}
              min={0.05}
              max={1}
              value={activeBackdrop.opacity}
              onChange={(e) => onUpdateBackdrop(activeBackdrop.id, { opacity: Number(e.target.value) })}
            />
          </label>
          <label className="field-row">
            <span>{t('DPI (optional, sets the size in mm)')}</span>
            <input
              type="number"
              step={1}
              min={0}
              value={activeBackdrop.dpi ?? 0}
              onChange={(e) => {
                const dpi = Number(e.target.value)
                onUpdateBackdrop(activeBackdrop.id, { dpi: dpi > 0 ? dpi : undefined })
              }}
            />
          </label>
          <div className="button-row">
            <button type="button" onClick={() => onBackdropUndo(activeBackdrop.id)} disabled={getBackdropUndoDepth(activeBackdrop.id) === 0}>
              {t('Undo')} ({getBackdropUndoDepth(activeBackdrop.id)})
            </button>
            <button type="button" onClick={() => onBackdropRedo(activeBackdrop.id)} disabled={getBackdropRedoDepth(activeBackdrop.id) === 0}>
              {t('Redo')} ({getBackdropRedoDepth(activeBackdrop.id)})
            </button>
          </div>
        </div>
      )}
    </ModalWindow>
  )
}
