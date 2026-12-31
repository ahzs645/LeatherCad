import { useTranslate } from '../hooks/useTranslate'
import { updateInterfacePreferences, useInterfacePreferences } from '../ops/interface-preferences'
import { COMMAND_HINTS, COMMAND_LABELS } from '../ops/tool-shortcuts'
import { fromDisplayValue, toDisplayValue, type DisplayUnit } from '../ops/unit-ops'
import { useEditorToolActions, useEditorToolSelector } from '../state/providers/EditorToolStateProvider'
import { useEditorUIActions } from '../state/providers/EditorUIStateProvider'
import { ExpressionField } from './ExpressionField'
import { MirrorFields, TangentFields } from './PointingCommandFields'
import { DartFields, SpreadFields } from './PieceCommandFields'
import { StitchRunFields } from './StitchRunFields'

type EditCommandBarProps = {
  mode: keyof typeof COMMAND_HINTS
  displayUnit: DisplayUnit
  selectionCount: number
  /** Runs a command-line command; returns the status text. */
  onRunCommand: (command: string) => string
}

/** The running command above the drawing: its settings, if it has any, what to click, and Done. */
export function EditCommandBar({ mode, displayUnit, selectionCount, onRunCommand }: EditCommandBarProps) {
  const t = useTranslate()
  const preferences = useInterfacePreferences()
  const pitchMm = useEditorToolSelector((state) => state.stitchPitchMm)
  const liveNote = useEditorToolSelector((state) => state.commandPreviewNote)
  // These have more settings than fit one row, and say what comes out before the click.
  const onPiece = mode === 'spread' || mode === 'dart'
  const { clearDraft } = useEditorToolActions()
  const { setStatus } = useEditorUIActions()
  const unit = displayUnit === 'in' ? 'in' : 'mm'
  const sizeKey = mode === 'offset' ? 'offsetDistanceMm' : 'cornerAmountMm'
  const size = preferences[sizeKey]
  const setSize = (value: number | null) => {
    if (value !== null && value > 0) updateInterfacePreferences({ [sizeKey]: fromDisplayValue(value, displayUnit) })
  }
  const run = (command: string) => setStatus(onRunCommand(command))

  return (
    <div className={`tool-options-bar edit-command-bar${onPiece ? ' edit-command-piece' : ''}`} role="toolbar" aria-label={t('Tool options')} data-testid="edit-command-bar">
      <span className="tool-options-name">{t(COMMAND_LABELS[mode])}</span>
      {mode === 'stitch' && <div className="tool-option-group"><StitchRunFields displayUnit={displayUnit} /></div>}
      {mode === 'mirror' && <div className="tool-option-group"><MirrorFields /></div>}
      {mode === 'tangent' && <div className="tool-option-group"><TangentFields displayUnit={displayUnit} /></div>}
      {mode === 'spread' && <div className="tool-option-group"><SpreadFields displayUnit={displayUnit} /></div>}
      {mode === 'dart' && <div className="tool-option-group"><DartFields displayUnit={displayUnit} /></div>}
      {(mode === 'offset' || mode === 'corner') && (
        <div className="tool-option-group">
          {mode === 'corner' && (
            <label className="tool-option-field">
              <span>{t('Style')}</span>
              <select
                value={preferences.cornerStyle}
                data-testid="corner-style"
                onChange={(event) => updateInterfacePreferences({ cornerStyle: event.target.value === 'straight' ? 'straight' : 'round' })}
              >
                <option value="round">{t('Round')}</option>
                <option value="straight">{t('Straight cut')}</option>
              </select>
            </label>
          )}
          <ExpressionField
            label={t(mode === 'offset' ? 'Distance' : preferences.cornerStyle === 'round' ? 'Radius' : 'Cut')}
            value={toDisplayValue(size, displayUnit)}
            unit={unit}
            lengthUnit={displayUnit}
            min={0.01}
            testId={`${mode}-size`}
            onLiveChange={setSize}
            onCommit={setSize}
          />
        </div>
      )}
      {((mode === 'offset' && selectionCount === 0) || mode === 'leather') && (
        <div className="tool-option-group">
          <label className="tool-option-field">
            <span>{t('Area')}</span>
            <select
              value={preferences.areaMode}
              data-testid="area-mode"
              onChange={(event) => updateInterfacePreferences({ areaMode: event.target.value === 'between' ? 'between' : 'outline' })}
            >
              <option value="outline">{t('Whole outline')}</option>
              <option value="between">{t('Between lines')}</option>
            </select>
          </label>
        </div>
      )}
      {mode === 'corner' && selectionCount >= 2 && (
        <div className="tool-option-group">
          <button type="button" data-testid="corner-apply" onClick={() => run(`corner ${size} ${preferences.cornerStyle}`)}>
            {t(preferences.cornerStyle === 'round' ? 'Round selected corners' : 'Cut selected corners')}
          </button>
        </div>
      )}
      {mode === 'offset' && selectionCount > 0 && (
        <div className="tool-option-group">
          <button type="button" data-testid="offset-inside" onClick={() => run(`offset -${size}`)}>{t('Inside')}</button>
          <button type="button" data-testid="offset-outside" onClick={() => run(`offset ${size}`)}>{t('Outside')}</button>
        </div>
      )}
      {mode === 'stitch' && selectionCount > 0 && (
        <div className="tool-option-group">
          <button type="button" data-testid="stitch-apply" onClick={() => run(`stitch ${pitchMm}`)}>{t('Stitch selection')}</button>
        </div>
      )}
      <span className="tool-option-note">{t((onPiece && liveNote) || COMMAND_HINTS[mode])}</span>
      <div className="tool-option-group edit-command-end">
        <button type="button" data-testid="edit-command-done" onClick={() => { clearDraft(); setStatus(t('Command ended')) }}>
          {t('Done')}
        </button>
      </div>
    </div>
  )
}
