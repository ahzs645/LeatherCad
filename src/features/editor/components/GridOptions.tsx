import { useTranslate } from '../hooks/useTranslate'
import type { SnapSettings } from '../cad/cad-types'
import { updateInterfacePreferences, useInterfacePreferences } from '../ops/interface-preferences'
import type { DisplayUnit } from '../ops/unit-ops'
import { useOptionalEditorDocumentApi } from '../state/providers/EditorDocumentStateProvider'
import { useOptionalEditorUIApi } from '../state/providers/EditorUIStateProvider'
import { GridStepSelect } from './GridStepSelect'

const SNAPS: ReadonlyArray<{ key: Exclude<keyof SnapSettings, 'enabled' | 'gridStep'>; label: string }> = [
  { key: 'grid', label: 'Grid' },
  { key: 'endpoints', label: 'Ends and crossings' },
  { key: 'midpoints', label: 'Middles and centres' },
  { key: 'quarterPoints', label: 'Quarter points' },
  { key: 'guides', label: 'Fold lines' },
  { key: 'hardware', label: 'Hardware' },
]

/** Everything about the grid and snapping in one place. */
export function GridOptions() {
  const t = useTranslate()
  const documentApi = useOptionalEditorDocumentApi()
  const ui = useOptionalEditorUIApi()
  const preferences = useInterfacePreferences()
  if (!documentApi || !ui) return null
  const { snapSettings } = documentApi.state
  const patch = (change: Partial<SnapSettings>) => documentApi.actions.setSnapSettings((previous) => ({ ...previous, ...change }))
  const check = (label: string, checked: boolean, onChange: (checked: boolean) => void, testId: string, disabled = false) => (
    <label key={testId} className="layer-toggle-item">
      <input type="checkbox" data-testid={testId} checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
      <span>{t(label)}</span>
    </label>
  )
  return (
    <div className="grid-options" data-testid="grid-options">
      <div className="grid-options-row">
        {check('Show the grid', ui.state.showGrid, ui.actions.setShowGrid, 'grid-show')}
        {check('Rulers', preferences.edgeRulers, (edgeRulers) => updateInterfacePreferences({ edgeRulers }), 'grid-rulers')}
      </div>
      <div className="grid-options-row">
        <GridStepSelect className="grid-options-field" label={t('Spacing')} />
        <label className="grid-options-field">
          <span>{t('Unit')}</span>
          <select data-testid="grid-unit" value={ui.state.displayUnit} onChange={(event) => ui.actions.setDisplayUnit(event.target.value as DisplayUnit)}>
            <option value="mm">mm</option>
            <option value="in">in</option>
          </select>
        </label>
      </div>
      <p className="hint">{t('Points snap to the lines you see. Hold Ctrl to place one freely.')}</p>
      {check('Snap points to…', snapSettings.enabled, (enabled) => patch({ enabled }), 'grid-snap')}
      <div className="grid-options-list">
        {SNAPS.map(({ key, label }) => check(label, snapSettings[key] === true, (on) => patch({ [key]: on }), `grid-snap-${key}`, !snapSettings.enabled))}
      </div>
      {check('Show snap points near the pointer', preferences.snapDots, (snapDots) => updateInterfacePreferences({ snapDots }), 'grid-dots', !snapSettings.enabled)}
      {check('Magnify when the pointer rests', preferences.magnifier, (magnifier) => updateInterfacePreferences({ magnifier }), 'grid-magnifier', !snapSettings.enabled)}
    </div>
  )
}
