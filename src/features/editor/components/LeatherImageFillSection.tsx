import { useState, type ChangeEvent } from 'react'
import type { LeatherImageFill } from '../cad/cad-types'
import { useTranslate } from '../hooks/useTranslate'
import { updateInterfacePreferences, useInterfacePreferences } from '../ops/interface-preferences'
import { createColorLeather, reorderLeather, scaleLeather } from '../ops/leather-image-fill-ops'
import { COMMAND_HINTS } from '../ops/tool-shortcuts'
import { useOptionalEditorDocumentApi } from '../state/providers/EditorDocumentStateProvider'
import { useOptionalEditorToolActions, useOptionalEditorToolState } from '../state/providers/EditorToolStateProvider'

type LeatherImageFillSectionProps = {
  leatherImageFills: LeatherImageFill[]
  activeLeatherImageFill: LeatherImageFill | null
  selectedShapeCount: number
  onSetActiveLeatherImageFillId: (fillId: string | null) => void
  onImportLeatherImageFill: (event: ChangeEvent<HTMLInputElement>) => void
  onUpdateLeatherImageFill: (fillId: string, patch: Partial<LeatherImageFill>) => void
  onDeleteActiveLeatherImageFill: () => void
  onAssignSelectedToActiveLeatherImageFill: () => void
  onClearSelectedFromActiveLeatherImageFill: () => void
  /** The panel is only there while areas are being covered, so it need not offer to start or stop. */
  alwaysFilling?: boolean
}

const round = (value: number) => Math.round(value * 10) / 10
const turned = (degrees: number) => ((degrees % 360) + 360) % 360

export function LeatherImageFillSection({
  leatherImageFills,
  activeLeatherImageFill: leather,
  selectedShapeCount,
  onSetActiveLeatherImageFillId,
  onImportLeatherImageFill,
  onUpdateLeatherImageFill,
  onDeleteActiveLeatherImageFill,
  onAssignSelectedToActiveLeatherImageFill,
  onClearSelectedFromActiveLeatherImageFill,
  alwaysFilling = false,
}: LeatherImageFillSectionProps) {
  const t = useTranslate()
  const documentApi = useOptionalEditorDocumentApi()
  const tool = useOptionalEditorToolState()
  const toolActions = useOptionalEditorToolActions()
  const { leatherHidesLines } = useInterfacePreferences()
  const [newColor, setNewColor] = useState('#9c6b3f')
  const [calibrationPixels, setCalibrationPixels] = useState(100)
  const [calibrationMm, setCalibrationMm] = useState(100)
  const filling = tool?.cadCommandMode === 'leather'

  const patch = (change: Partial<LeatherImageFill>) => leather && onUpdateLeatherImageFill(leather.id, change)
  const number = (label: string, value: number, onChange: (value: number) => void, min?: number) => (
    <label key={label} className="field-row">
      <span>{t(label)}</span>
      <input type="number" step={1} min={min} value={round(value)} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  )
  const startFilling = () => {
    if (!toolActions) return
    if (filling) {
      toolActions.setCadCommandMode(null)
      return
    }
    toolActions.setActiveTool('pan')
    toolActions.setCadCommandMode('leather')
  }
  const addColor = () => {
    if (!documentApi) return
    const fill = createColorLeather(`${t('Colour')} ${newColor}`, newColor)
    documentApi.actions.setLeatherImageFills((previous) => [...previous, fill])
    documentApi.actions.setActiveLeatherImageFillId(fill.id)
  }
  const reorder = (to: 'front' | 'back') => leather && documentApi?.actions.setLeatherImageFills((previous) => reorderLeather(previous, leather.id, to))

  return (
    <div className="leather-panel" data-testid="leather-panel">
      <div className="line-type-modal-actions">
        <label className="button-like-file-input">
          <span>{t('Add an image')}</span>
          <input type="file" accept="image/*" className="hidden-input" data-testid="leather-import" onChange={onImportLeatherImageFill} />
        </label>
        <span className="leather-color">
          <input type="color" aria-label={t('Leather colour')} value={newColor} onChange={(event) => setNewColor(event.target.value)} />
          <button type="button" data-testid="leather-add-color" onClick={addColor}>{t('Add this colour')}</button>
        </span>
      </div>

      {leatherImageFills.length > 0 && (
        <div className="leather-list" role="listbox" aria-label={t('Leathers')}>
          {leatherImageFills.map((fill) => (
            <button key={fill.id} type="button" role="option" aria-selected={fill.id === leather?.id} className={fill.id === leather?.id ? 'active' : ''} title={fill.name} onClick={() => onSetActiveLeatherImageFillId(fill.id)}>
              <img src={fill.imageDataUrl} alt="" />
              <span>{fill.name}</span>
            </button>
          ))}
        </div>
      )}

      {leather && (
        <>
          {!alwaysFilling && (
            <button type="button" data-testid="leather-fill-areas" aria-pressed={filling} className={filling ? 'primary active' : 'primary'} onClick={startFilling}>
              {t(filling ? 'Done covering areas' : 'Cover areas by clicking')}
            </button>
          )}
          {filling && !alwaysFilling && <p className="hint">{t(COMMAND_HINTS.leather)}</p>}

          {!leather.color && (
            <>
              <div className="leather-tools" role="toolbar" aria-label={t('Leather placement')}>
                <button type="button" data-testid="leather-rotate" onClick={() => patch({ rotationDeg: turned(leather.rotationDeg + 90) })}>{t('Rotate 90°')}</button>
                <button type="button" data-testid="leather-flip-x" aria-pressed={leather.flipX === true} onClick={() => patch({ flipX: !leather.flipX })}>{t('Flip sideways')}</button>
                <button type="button" data-testid="leather-flip-y" aria-pressed={leather.flipY === true} onClick={() => patch({ flipY: !leather.flipY })}>{t('Flip upside down')}</button>
                <button type="button" data-testid="leather-smaller" onClick={() => patch(scaleLeather(leather, 1 / 1.1))}>{t('Smaller')}</button>
                <button type="button" data-testid="leather-larger" onClick={() => patch(scaleLeather(leather, 1.1))}>{t('Larger')}</button>
              </div>
              <div className="line-type-edit-grid">
                {number('Image width (mm)', leather.widthMm, (widthMm) => widthMm > 0 && patch(scaleLeather(leather, widthMm / leather.widthMm)), 1)}
                {number('Rotation (°)', leather.rotationDeg, (rotationDeg) => patch({ rotationDeg }))}
              </div>
            </>
          )}
          <label className="field-row">
            <span>{t('Opacity')}</span>
            <input type="range" min={0.05} max={1} step={0.05} value={leather.opacity} disabled={leatherHidesLines} onChange={(event) => patch({ opacity: Number(event.target.value) })} />
          </label>
          <label className="layer-toggle-item">
            <input type="checkbox" checked={leather.visible} onChange={(event) => patch({ visible: event.target.checked })} />
            <span>{t('Show this leather')}</span>
          </label>
          <label className="layer-toggle-item">
            <input type="checkbox" data-testid="leather-hides-lines" checked={leatherHidesLines} onChange={(event) => updateInterfacePreferences({ leatherHidesLines: event.target.checked })} />
            <span>{t('Hide the lines under leather')}</span>
          </label>
          <div className="leather-tools">
            <button type="button" disabled={leatherImageFills.length < 2} onClick={() => reorder('front')}>{t('Bring to front')}</button>
            <button type="button" disabled={leatherImageFills.length < 2} onClick={() => reorder('back')}>{t('Send to back')}</button>
            <button type="button" onClick={onDeleteActiveLeatherImageFill}>{t('Remove')}</button>
          </div>

          <details>
            <summary>{t('Fine tuning')}</summary>
            <div className="leather-tools">
              <button type="button" onClick={onAssignSelectedToActiveLeatherImageFill} disabled={selectedShapeCount === 0}>{t('Cover the selection')}</button>
              <button type="button" onClick={onClearSelectedFromActiveLeatherImageFill} disabled={selectedShapeCount === 0}>{t('Bare the selection')}</button>
            </div>
            {!leather.color && (
              <>
                <div className="line-type-edit-grid">
                  {number('X (mm)', leather.x, (x) => patch({ x }))}
                  {number('Y (mm)', leather.y, (y) => patch({ y }))}
                  {number('Stretch width', leather.widthMm, (widthMm) => patch({ widthMm }), 1)}
                  {number('Stretch height', leather.heightMm, (heightMm) => patch({ heightMm }), 1)}
                  {number('Crop X', leather.crop.x, (x) => patch({ crop: { ...leather.crop, x } }), 0)}
                  {number('Crop Y', leather.crop.y, (y) => patch({ crop: { ...leather.crop, y } }), 0)}
                  {number('Crop W', leather.crop.width, (width) => patch({ crop: { ...leather.crop, width } }), 1)}
                  {number('Crop H', leather.crop.height, (height) => patch({ crop: { ...leather.crop, height } }), 1)}
                  {number('DPI', leather.dpi ?? 0, (dpi) => patch({ dpi: dpi > 0 ? dpi : undefined }), 0)}
                </div>
                <p className="hint">{t('To show the leather at its real size, enter how many pixels of the photo cover a length you measured.')}</p>
                <div className="line-type-edit-grid">
                  {number('Pixels', calibrationPixels, setCalibrationPixels, 1)}
                  {number('Length mm', calibrationMm, setCalibrationMm, 1)}
                </div>
                <button
                  type="button"
                  disabled={!(calibrationPixels > 0 && calibrationMm > 0)}
                  onClick={() => patch({ dpi: Math.round((calibrationPixels / calibrationMm) * 25.4 * 10) / 10 })}
                >
                  {t('Calibrate')}
                </button>
              </>
            )}
          </details>
        </>
      )}
    </div>
  )
}
