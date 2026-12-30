import { useTranslate } from '../hooks/useTranslate'
import { getInterfacePreferences, updateInterfacePreferences, useInterfacePreferences } from '../ops/interface-preferences'
import type { SpreadSettings } from '../ops/piece-command-settings'
import { fromDisplayValue, toDisplayValue, type DisplayUnit } from '../ops/unit-ops'
import { useEditorToolActions } from '../state/providers/EditorToolStateProvider'
import { ExpressionField } from './ExpressionField'

const setSpread = (patch: Partial<SpreadSettings>) => updateInterfacePreferences({ spread: { ...getInterfacePreferences().spread, ...patch } })

export function SpreadFields({ displayUnit }: { displayUnit: DisplayUnit }) {
  const t = useTranslate()
  const { spread } = useInterfacePreferences()
  const { setCommandPicks } = useEditorToolActions()
  const unit = displayUnit === 'in' ? 'in' : 'mm'
  const setLength = (value: number | null) => { if (value !== null) setSpread({ lengthMm: fromDisplayValue(value, displayUnit) }) }
  const setAngle = (value: number | null) => { if (value !== null) setSpread({ angleDeg: value }) }
  const setCuts = (value: number | null) => { if (value !== null) setSpread({ cuts: value }) }
  return (
    <>
      <label className="tool-option-field">
        <span>{t('Open by')}</span>
        <select
          value={spread.by}
          data-testid="spread-by"
          onChange={(event) => {
            // Only the pointer needs a second pick; the turning point stays.
            setCommandPicks((picks) => picks.slice(0, 1))
            setSpread({ by: event.target.value as SpreadSettings['by'] })
          }}
        >
          <option value="length">{t('Length at the edge')}</option>
          <option value="angle">{t('Angle')}</option>
          <option value="pointer">{t('Follow the pointer')}</option>
        </select>
      </label>
      {spread.by === 'length' && (
        <ExpressionField label="Length" value={toDisplayValue(spread.lengthMm, displayUnit)} unit={unit} lengthUnit={displayUnit} testId="spread-length" onLiveChange={setLength} onCommit={setLength} />
      )}
      {spread.by === 'angle' && (
        <ExpressionField label="Angle" value={spread.angleDeg} unit="°" testId="spread-angle" onLiveChange={setAngle} onCommit={setAngle} />
      )}
      {spread.by !== 'pointer' && <span className="tool-option-field tool-option-aside">{t('Below 0 closes')}</span>}
      <ExpressionField label="Cuts" value={spread.cuts} min={1} testId="spread-cuts" onLiveChange={setCuts} onCommit={setCuts} />
      <label className="tool-option-field">
        <span>{t('Moves')}</span>
        <select value={spread.moves} data-testid="spread-moves" onChange={(event) => setSpread({ moves: event.target.value as SpreadSettings['moves'] })}>
          <option value="smaller">{t('Smaller side')}</option>
          <option value="larger">{t('Larger side')}</option>
          <option value="both">{t('Both sides')}</option>
        </select>
      </label>
      <label className="tool-option-check">
        <input type="checkbox" checked={spread.partner} data-testid="spread-partner" onChange={(event) => setSpread({ partner: event.target.checked })} />
        <span>{t('Also the piece sewn to it')}</span>
      </label>
    </>
  )
}
