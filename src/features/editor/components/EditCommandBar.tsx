import { useTranslate } from '../hooks/useTranslate'
import { updateInterfacePreferences, useInterfacePreferences } from '../ops/interface-preferences'
import { COMMAND_HINTS } from '../ops/tool-shortcuts'
import { fromDisplayValue, toDisplayValue, type DisplayUnit } from '../ops/unit-ops'
import { useEditorToolActions } from '../state/providers/EditorToolStateProvider'
import { useEditorUIActions } from '../state/providers/EditorUIStateProvider'
import { ExpressionField } from './ExpressionField'

type EditCommandBarProps = {
  mode: 'offset' | 'corner'
  displayUnit: DisplayUnit
  selectionCount: number
  /** Runs a command-line command; returns the status text. */
  onRunCommand: (command: string) => string
}

/** Size and style for the offset and corner commands, above the drawing while they are on. */
export function EditCommandBar({ mode, displayUnit, selectionCount, onRunCommand }: EditCommandBarProps) {
  const t = useTranslate()
  const preferences = useInterfacePreferences()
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
    <div className="tool-options-bar" role="toolbar" aria-label={t('Tool options')} data-testid="edit-command-bar">
      <span className="tool-options-name">{t(mode === 'offset' ? 'Offset' : 'Corner')}</span>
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
          label={mode === 'offset' ? 'Distance' : preferences.cornerStyle === 'round' ? 'Radius' : 'Cut'}
          value={toDisplayValue(size, displayUnit)}
          unit={unit}
          lengthUnit={displayUnit}
          min={0.01}
          testId={`${mode}-size`}
          onLiveChange={setSize}
          onCommit={setSize}
        />
      </div>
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
      <span className="tool-option-note">{t(COMMAND_HINTS[mode])}</span>
      <div className="tool-option-group">
        <button type="button" data-testid="edit-command-done" onClick={() => { clearDraft(); setStatus(t(mode === 'offset' ? 'Offset finished' : 'Corner finished')) }}>
          {t('Done')}
        </button>
      </div>
    </div>
  )
}
