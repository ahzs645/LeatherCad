import { useTranslate } from '../hooks/useTranslate'
import { updateInterfacePreferences, useInterfacePreferences, type InterfacePreferences } from '../ops/interface-preferences'
import { fromDisplayValue, toDisplayValue, type DisplayUnit } from '../ops/unit-ops'
import { useEditorToolActions } from '../state/providers/EditorToolStateProvider'
import { ExpressionField } from './ExpressionField'

export function MirrorFields() {
  const t = useTranslate()
  const { mirrorKeep } = useInterfacePreferences()
  return (
    <label className="tool-option-field">
      <span>{t('Original')}</span>
      <select value={mirrorKeep ? 'keep' : 'move'} data-testid="mirror-original" onChange={(event) => updateInterfacePreferences({ mirrorKeep: event.target.value === 'keep' })}>
        <option value="keep">{t('Stays, add a copy')}</option>
        <option value="move">{t('Turns over')}</option>
      </select>
    </label>
  )
}

export function TangentFields({ displayUnit }: { displayUnit: DisplayUnit }) {
  const t = useTranslate()
  const { tangentMode, tangentRadiusMm, tangentArcOnly } = useInterfacePreferences()
  const { setCommandPicks } = useEditorToolActions()
  const setRadius = (value: number | null) => {
    if (value !== null && value > 0) updateInterfacePreferences({ tangentRadiusMm: fromDisplayValue(value, displayUnit) })
  }
  return (
    <>
      <label className="tool-option-field">
        <span>{t('Make')}</span>
        <select
          value={tangentMode}
          data-testid="tangent-mode"
          onChange={(event) => {
            setCommandPicks([])
            updateInterfacePreferences({ tangentMode: event.target.value as InterfacePreferences['tangentMode'] })
          }}
        >
          <option value="line">{t('Straight line touching two')}</option>
          <option value="radius">{t('Circle of a set radius')}</option>
          <option value="three">{t('Circle touching three')}</option>
        </select>
      </label>
      {tangentMode === 'radius' && (
        <ExpressionField
          label={t('Radius')}
          value={toDisplayValue(tangentRadiusMm, displayUnit)}
          unit={displayUnit === 'in' ? 'in' : 'mm'}
          lengthUnit={displayUnit}
          min={0.01}
          testId="tangent-radius"
          onLiveChange={setRadius}
          onCommit={setRadius}
        />
      )}
      {tangentMode !== 'line' && (
        <label className="tool-option-check">
          <input type="checkbox" checked={tangentArcOnly} data-testid="tangent-arc" onChange={(event) => updateInterfacePreferences({ tangentArcOnly: event.target.checked })} />
          <span>{t('Only the arc between')}</span>
        </label>
      )}
    </>
  )
}
