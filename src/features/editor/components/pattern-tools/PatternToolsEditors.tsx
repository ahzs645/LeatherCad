import { clamp } from '../../cad/cad-geometry'
import { useTranslate } from '../../hooks/useTranslate'
import type { HardwareKind, HardwareMarker, Shape, TextTransformMode } from '../../cad/cad-types'
import { isPart } from '../../ops/hardware-parts'
import { HardwarePartFields } from '../HardwareFields'

type ShapeNodeEditorBlockProps = {
  selectedEditableShape: Shape | null
  onUpdateSelectedShapePoint: (
    pointKey: 'start' | 'mid' | 'control' | 'end',
    axis: 'x' | 'y',
    value: number,
  ) => void
}

export function ShapeNodeEditorBlock({
  selectedEditableShape,
  onUpdateSelectedShapePoint,
}: ShapeNodeEditorBlockProps) {
  const t = useTranslate()
  return (
    <div className="window-section">
      <h3>{t('Shape node editor')}</h3>
      {selectedEditableShape && selectedEditableShape.type !== 'ellipse' ? (
        <div className="field-grid">
          <label className="field-stack">
            <span>{t('Start X')}</span>
            <input
              type="number"
              step={0.1}
              value={selectedEditableShape.start.x}
              onChange={(event) => onUpdateSelectedShapePoint('start', 'x', Number(event.target.value) || 0)}
            />
          </label>
          <label className="field-stack">
            <span>{t('Start Y')}</span>
            <input
              type="number"
              step={0.1}
              value={selectedEditableShape.start.y}
              onChange={(event) => onUpdateSelectedShapePoint('start', 'y', Number(event.target.value) || 0)}
            />
          </label>
          {selectedEditableShape.type === 'arc' && (
            <>
              <label className="field-stack">
                <span>{t('Mid X')}</span>
                <input
                  type="number"
                  step={0.1}
                  value={selectedEditableShape.mid.x}
                  onChange={(event) => onUpdateSelectedShapePoint('mid', 'x', Number(event.target.value) || 0)}
                />
              </label>
              <label className="field-stack">
                <span>{t('Mid Y')}</span>
                <input
                  type="number"
                  step={0.1}
                  value={selectedEditableShape.mid.y}
                  onChange={(event) => onUpdateSelectedShapePoint('mid', 'y', Number(event.target.value) || 0)}
                />
              </label>
            </>
          )}
          {selectedEditableShape.type === 'bezier' && (
            <>
              <label className="field-stack">
                <span>{t('Control X')}</span>
                <input
                  type="number"
                  step={0.1}
                  value={selectedEditableShape.control.x}
                  onChange={(event) => onUpdateSelectedShapePoint('control', 'x', Number(event.target.value) || 0)}
                />
              </label>
              <label className="field-stack">
                <span>{t('Control Y')}</span>
                <input
                  type="number"
                  step={0.1}
                  value={selectedEditableShape.control.y}
                  onChange={(event) => onUpdateSelectedShapePoint('control', 'y', Number(event.target.value) || 0)}
                />
              </label>
            </>
          )}
          <label className="field-stack">
            <span>{t('End X')}</span>
            <input
              type="number"
              step={0.1}
              value={selectedEditableShape.end.x}
              onChange={(event) => onUpdateSelectedShapePoint('end', 'x', Number(event.target.value) || 0)}
            />
          </label>
          <label className="field-stack">
            <span>{t('End Y')}</span>
            <input
              type="number"
              step={0.1}
              value={selectedEditableShape.end.y}
              onChange={(event) => onUpdateSelectedShapePoint('end', 'y', Number(event.target.value) || 0)}
            />
          </label>
        </div>
      ) : (
        <p className="hint">{t(selectedEditableShape?.type === 'ellipse' ? 'Ellipse endpoints are derived from its center, radii and angles. They cannot be edited as independent nodes.' : 'Select exactly one shape in Move tool to edit points.')}</p>
      )}
    </div>
  )
}

type TextDefaultsBlockProps = {
  selectedShapeCount: number
  textDraftValue: string
  onSetTextDraftValue: (value: string) => void
  textFontFamily: string
  onSetTextFontFamily: (value: string) => void
  textFontSizeMm: number
  onSetTextFontSizeMm: (value: number) => void
  textTransformMode: TextTransformMode
  onSetTextTransformMode: (value: TextTransformMode) => void
  textRadiusMm: number
  onSetTextRadiusMm: (value: number) => void
  textSweepDeg: number
  onSetTextSweepDeg: (value: number) => void
  onApplyTextDefaultsToSelection: () => void
  onSetActiveTool: (tool: 'hardware' | 'pan' | 'text') => void
}

export function TextDefaultsBlock({
  selectedShapeCount,
  textDraftValue,
  onSetTextDraftValue,
  textFontFamily,
  onSetTextFontFamily,
  textFontSizeMm,
  onSetTextFontSizeMm,
  textTransformMode,
  onSetTextTransformMode,
  textRadiusMm,
  onSetTextRadiusMm,
  textSweepDeg,
  onSetTextSweepDeg,
  onApplyTextDefaultsToSelection,
  onSetActiveTool,
}: TextDefaultsBlockProps) {
  const t = useTranslate()
  return (
    <div className="window-section">
      <h3>{t('Text and fonts')}</h3>
      <div className="field-grid">
        <label className="field-stack">
          <span>{t('Text')}</span>
          <input value={textDraftValue} onChange={(event) => onSetTextDraftValue(event.target.value)} />
        </label>
        <label className="field-stack">
          <span>{t('Font')}</span>
          <select value={textFontFamily} onChange={(event) => onSetTextFontFamily(event.target.value)}>
            <option value="Georgia, serif">Georgia</option>
            <option value="'Times New Roman', serif">Times New Roman</option>
            <option value="'Courier New', monospace">Courier New</option>
            <option value="Arial, sans-serif">Arial</option>
          </select>
        </label>
        <label className="field-stack">
          <span>{t('Size (mm)')}</span>
          <input
            type="number"
            min={2}
            max={120}
            step={0.5}
            value={textFontSizeMm}
            onChange={(event) => onSetTextFontSizeMm(clamp(Number(event.target.value) || 2, 2, 120))}
          />
        </label>
        <label className="field-stack">
          <span>{t('Transform')}</span>
          <select value={textTransformMode} onChange={(event) => onSetTextTransformMode(event.target.value as TextTransformMode)}>
            <option value="none">{t('None')}</option>
            <option value="arch">{t('Arch')}</option>
            <option value="ring">{t('Ring')}</option>
          </select>
        </label>
        <label className="field-stack">
          <span>{t('Radius (mm)')}</span>
          <input
            type="number"
            min={2}
            max={2000}
            step={1}
            value={textRadiusMm}
            onChange={(event) => onSetTextRadiusMm(clamp(Number(event.target.value) || 2, 2, 2000))}
          />
        </label>
        <label className="field-stack">
          <span>{t('Sweep (deg)')}</span>
          <input
            type="number"
            min={-1080}
            max={1080}
            step={1}
            value={textSweepDeg}
            onChange={(event) => onSetTextSweepDeg(clamp(Number(event.target.value) || 0, -1080, 1080))}
          />
        </label>
      </div>
      <div className="button-row">
        <button onClick={() => onSetActiveTool('text')}>{t('Use text tool')}</button>
        <button onClick={onApplyTextDefaultsToSelection} disabled={selectedShapeCount === 0}>
          {t('Apply to selected text')}
        </button>
        <button onClick={() => onSetActiveTool('pan')}>{t('Back to move tool')}</button>
      </div>
    </div>
  )
}

type HardwareMarkerBlockProps = {
  hardwarePreset: HardwareKind
  onSetHardwarePreset: (preset: HardwareKind) => void
  customHardwareDiameterMm: number
  onSetCustomHardwareDiameterMm: (value: number) => void
  customHardwareSpacingMm: number
  onSetCustomHardwareSpacingMm: (value: number) => void
  onSetActiveTool: (tool: 'hardware' | 'pan' | 'text') => void
  selectedHardwareMarker: HardwareMarker | null
  onUpdateSelectedHardwareMarker: (patch: Partial<HardwareMarker>) => void
  onDeleteSelectedHardwareMarker: () => void
}

export function HardwareMarkerBlock({
  hardwarePreset,
  onSetHardwarePreset,
  customHardwareDiameterMm,
  onSetCustomHardwareDiameterMm,
  customHardwareSpacingMm,
  onSetCustomHardwareSpacingMm,
  onSetActiveTool,
  selectedHardwareMarker,
  onUpdateSelectedHardwareMarker,
  onDeleteSelectedHardwareMarker,
}: HardwareMarkerBlockProps) {
  const t = useTranslate()
  return (
    <div className="window-section">
      <h3>{t('Hardware markers')}</h3>
      <div className="field-grid">
        <label className="field-stack">
          <span>{t('Preset')}</span>
          <select value={hardwarePreset} onChange={(event) => onSetHardwarePreset(event.target.value as HardwareKind)}>
            <option value="snap">{t('Snap')}</option>
            <option value="rivet">{t('Rivet')}</option>
            <option value="buckle">{t('Buckle')}</option>
            <option value="custom">{t('Custom')}</option>
            <option value="clasp">{t('Turn-lock clasp')}</option>
            <option value="magnet">{t('Hidden magnets')}</option>
            <option value="trim">{t('Metal trim')}</option>
            <option value="plate">{t('Hidden plate')}</option>
          </select>
        </label>
        <label className="field-stack">
          <span>{t('Custom hole (mm)')}</span>
          <input
            type="number"
            min={0.1}
            step={0.1}
            value={customHardwareDiameterMm}
            disabled={hardwarePreset !== 'custom'}
            onChange={(event) => onSetCustomHardwareDiameterMm(clamp(Number(event.target.value) || 0.1, 0.1, 120))}
          />
        </label>
        <label className="field-stack">
          <span>{t('Custom spacing (mm)')}</span>
          <input
            type="number"
            min={0}
            step={0.5}
            value={customHardwareSpacingMm}
            disabled={hardwarePreset !== 'custom'}
            onChange={(event) => onSetCustomHardwareSpacingMm(clamp(Number(event.target.value) || 0, 0, 300))}
          />
        </label>
      </div>
      <div className="button-row">
        <button onClick={() => onSetActiveTool('hardware')}>{t('Use hardware tool')}</button>
        <button onClick={() => onSetActiveTool('pan')}>{t('Back to move tool')}</button>
      </div>
      <p className="hint">{t('Pick the Hardware tool, then click on canvas to place markers with metadata for holes and spacing.')}</p>

      {selectedHardwareMarker ? (
        <div className="field-grid">
          <label className="field-stack">
            <span>{t('Label')}</span>
            <input value={selectedHardwareMarker.label} onChange={(event) => onUpdateSelectedHardwareMarker({ label: event.target.value })} />
          </label>
          {isPart(selectedHardwareMarker.kind) ? <HardwarePartFields key={selectedHardwareMarker.id} value={selectedHardwareMarker} onChange={onUpdateSelectedHardwareMarker} /> : <>
          <label className="field-stack">
            <span>{t('Hole diameter (mm)')}</span>
            <input
              type="number"
              min={0.1}
              step={0.1}
              value={selectedHardwareMarker.holeDiameterMm}
              onChange={(event) =>
                onUpdateSelectedHardwareMarker({
                  holeDiameterMm: clamp(Number(event.target.value) || 0.1, 0.1, 120),
                })
              }
            />
          </label>
          <label className="field-stack">
            <span>{t('Spacing (mm)')}</span>
            <input
              type="number"
              min={0}
              step={0.5}
              value={selectedHardwareMarker.spacingMm}
              onChange={(event) =>
                onUpdateSelectedHardwareMarker({
                  spacingMm: clamp(Number(event.target.value) || 0, 0, 300),
                })
              }
            />
          </label>
          </>}
          <label className="field-stack">
            <span>{t('Notes')}</span>
            <input
              value={selectedHardwareMarker.notes ?? ''}
              placeholder={t('e.g. set with #9 snap')}
              onChange={(event) => onUpdateSelectedHardwareMarker({ notes: event.target.value })}
            />
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={selectedHardwareMarker.visible}
              onChange={(event) => onUpdateSelectedHardwareMarker({ visible: event.target.checked })}
            />
            <span>{t('Visible')}</span>
          </label>
          <div className="button-row">
            <button className="button-danger" onClick={onDeleteSelectedHardwareMarker}>{t('Delete marker')}</button>
          </div>
        </div>
      ) : (
        <p className="hint">{t('Select a hardware marker in Move tool to edit metadata.')}</p>
      )}
    </div>
  )
}
