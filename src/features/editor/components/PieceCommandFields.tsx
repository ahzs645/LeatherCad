import { useTranslate } from '../hooks/useTranslate'
import { getInterfacePreferences, updateInterfacePreferences, useInterfacePreferences } from '../ops/interface-preferences'
import type { DartSettings, SpreadSettings } from '../ops/piece-command-settings'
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
        <ExpressionField label={t('Length')} value={toDisplayValue(spread.lengthMm, displayUnit)} unit={unit} lengthUnit={displayUnit} testId="spread-length" onLiveChange={setLength} onCommit={setLength} />
      )}
      {spread.by === 'angle' && (
        <ExpressionField label={t('Angle')} value={spread.angleDeg} unit="°" testId="spread-angle" onLiveChange={setAngle} onCommit={setAngle} />
      )}
      {spread.by !== 'pointer' && <span className="tool-option-field tool-option-aside">{t('Below 0 closes')}</span>}
      <ExpressionField label={t('Cuts')} value={spread.cuts} min={1} testId="spread-cuts" onLiveChange={setCuts} onCommit={setCuts} />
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

const setDart = (patch: Partial<DartSettings>) => updateInterfacePreferences({ dart: { ...getInterfacePreferences().dart, ...patch } })

export function DartFields({ displayUnit }: { displayUnit: DisplayUnit }) {
  const t = useTranslate()
  const { dart } = useInterfacePreferences()
  const unit = displayUnit === 'in' ? 'in' : 'mm'
  const size = (label: string, key: 'widthMm' | 'depthMm' | 'tipRadiusMm' | 'pitchMm' | 'marginMm', testId: string) => {
    const set = (value: number | null) => { if (value !== null && value > 0) setDart({ [key]: fromDisplayValue(value, displayUnit) }) }
    return <ExpressionField label={label} value={toDisplayValue(dart[key], displayUnit)} unit={unit} lengthUnit={displayUnit} min={0.01} testId={testId} onLiveChange={set} onCommit={set} />
  }
  const setCount = (value: number | null) => { if (value !== null) setDart({ count: value }) }
  const check = (label: string, key: 'holes' | 'keepLength' | 'partner', testId: string) => (
    <label className="tool-option-check">
      <input type="checkbox" checked={dart[key]} data-testid={testId} onChange={(event) => setDart({ [key]: event.target.checked })} />
      <span>{t(label)}</span>
    </label>
  )
  return (
    <>
      <ExpressionField label={t('Darts')} value={dart.count} min={0} testId="dart-count" onLiveChange={setCount} onCommit={setCount} />
      {size('Width', 'widthMm', 'dart-width')}
      {size('Depth', 'depthMm', 'dart-depth')}
      <label className="tool-option-field">
        <span>{t('Tip')}</span>
        <select value={dart.tip} data-testid="dart-tip" onChange={(event) => setDart({ tip: event.target.value as DartSettings['tip'] })}>
          <option value="round">{t('Rounded')}</option>
          <option value="drilled">{t('Drilled hole')}</option>
          <option value="point">{t('Point')}</option>
        </select>
      </label>
      {dart.tip !== 'point' && size('Radius', 'tipRadiusMm', 'dart-tip-radius')}
      {check('Stitch holes', 'holes', 'dart-holes')}
      {dart.holes && size('Spacing', 'pitchMm', 'dart-pitch')}
      {dart.holes && size('From the cut', 'marginMm', 'dart-margin')}
      {check('Keep the edge its length', 'keepLength', 'dart-keep')}
      {!dart.keepLength && check('Shorten the piece sewn to it', 'partner', 'dart-partner')}
    </>
  )
}
