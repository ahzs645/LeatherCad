import { useMemo } from 'react'
import type { StitchHoleRenderShape } from '../cad/cad-types'
import { useTranslate } from '../hooks/useTranslate'
import { updateInterfacePreferences, useInterfacePreferences } from '../ops/interface-preferences'
import { createBuiltinPrickingIronCatalog, loadCustomPrickingIronCatalog, prickingIronPresetToDefaults } from '../ops/pricking-iron-ops'
import { STITCH_PITCHES_MM, type StitchSpacing } from '../ops/stitch-run'
import { formatDisplayDistance, fromDisplayValue, toDisplayValue, type DisplayUnit } from '../ops/unit-ops'
import { useEditorToolActions, useEditorToolSelector } from '../state/providers/EditorToolStateProvider'
import { ExpressionField } from './ExpressionField'

export const HOLE_SHAPES: Array<{ value: StitchHoleRenderShape; label: string }> = [
  { value: 'round', label: 'Round' },
  { value: 'diamond', label: 'Diamond' },
  { value: 'french', label: 'European' },
  { value: 'flat', label: 'Flat' },
  { value: 'slit', label: 'Slit' },
]

/** Pick an iron: it sets the hole, its slant, the pitch and how many teeth strike at once. */
export function StitchIronSelect() {
  const t = useTranslate()
  const { presetId } = useEditorToolSelector((state) => state.stitchHoleDefaults)
  const { setStitchHoleDefaults, setStitchPitchMm, setStitchVariablePitchStartMm, setStitchVariablePitchEndMm } = useEditorToolActions()
  const groups = useMemo(() => {
    const catalogs = [createBuiltinPrickingIronCatalog(), loadCustomPrickingIronCatalog()]
    const presets = catalogs.flatMap((catalog) => catalog.presets)
    return catalogs.flatMap((catalog) => catalog.groups).map((group) => ({ ...group, presets: presets.filter((preset) => preset.groupId === group.id) }))
  }, [])
  const presets = groups.flatMap((group) => group.presets)
  return (
    <label className="tool-option-field">
      <span>{t('Iron')}</span>
      <select
        data-testid="stitch-iron"
        value={presets.some((preset) => preset.id === presetId) ? presetId : ''}
        onChange={(event) => {
          const preset = presets.find((entry) => entry.id === event.target.value)
          if (!preset) return
          setStitchHoleDefaults((previous) => ({ ...previous, ...prickingIronPresetToDefaults(preset) }))
          setStitchPitchMm(preset.pitchMm)
          setStitchVariablePitchStartMm(preset.pitchMm)
          setStitchVariablePitchEndMm(preset.pitchMm)
        }}
      >
        <option value="">{t('No iron')}</option>
        {groups.filter((group) => group.presets.length > 0).map((group) => (
          <optgroup key={group.id} label={group.name}>
            {group.presets.map((preset) => <option key={preset.id} value={preset.id}>{preset.name}</option>)}
          </optgroup>
        ))}
      </select>
    </label>
  )
}

export function StitchRunFields({ displayUnit }: { displayUnit: DisplayUnit }) {
  const t = useTranslate()
  const preferences = useInterfacePreferences()
  const { pitchMm, defaults } = useEditorToolSelector((state) => ({ pitchMm: state.stitchPitchMm, defaults: state.stitchHoleDefaults }))
  const { setStitchPitchMm, setStitchHoleDefaults } = useEditorToolActions()
  const setPitch = (value: number | null) => {
    if (value !== null && fromDisplayValue(value, displayUnit) >= 0.2) setStitchPitchMm(Math.min(100, fromDisplayValue(value, displayUnit)))
  }
  const preset = STITCH_PITCHES_MM.find((entry) => Math.abs(entry - pitchMm) < 1e-3)
  return (
    <>
      <StitchIronSelect />
      <label className="tool-option-field">
        <span>{t('Hole')}</span>
        <select
          value={defaults.renderShape ?? (defaults.holeType === 'slit' ? 'slit' : 'round')}
          onChange={(event) => {
            const renderShape = event.target.value as StitchHoleRenderShape
            setStitchHoleDefaults((previous) => ({ ...previous, renderShape, holeType: renderShape === 'round' ? 'round' : 'slit' }))
          }}
        >
          {HOLE_SHAPES.map((shape) => <option key={shape.value} value={shape.value}>{t(shape.label)}</option>)}
        </select>
      </label>
      <label className="tool-option-field">
        <span>{t('Spacing')}</span>
        <select
          data-testid="stitch-spacing"
          value={preferences.stitchSpacing}
          onChange={(event) => updateInterfacePreferences({ stitchSpacing: event.target.value as StitchSpacing })}
        >
          <option value="fit">{t('Fit to the line')}</option>
          <option value="exact">{t('Exact pitch')}</option>
          <option value="count">{t('Number of holes')}</option>
        </select>
      </label>
      {preferences.stitchSpacing === 'count' ? (
        <ExpressionField
          label="Holes"
          value={preferences.stitchCount}
          min={2}
          testId="stitch-count"
          onLiveChange={(value) => value !== null && updateInterfacePreferences({ stitchCount: value })}
          onCommit={(value) => value !== null && updateInterfacePreferences({ stitchCount: value })}
        />
      ) : (
        <>
          <ExpressionField label="Pitch" value={toDisplayValue(pitchMm, displayUnit)} unit={displayUnit} lengthUnit={displayUnit} testId="stitch-pitch" onLiveChange={setPitch} onCommit={setPitch} />
          <select
            className="stitch-pitch-presets"
            aria-label={t('Common pitches')}
            data-testid="stitch-pitch-preset"
            value={preset ?? ''}
            onChange={(event) => setStitchPitchMm(Number(event.target.value))}
          >
            <option value="" disabled>{t('Common')}</option>
            {STITCH_PITCHES_MM.map((pitch) => <option key={pitch} value={pitch}>{formatDisplayDistance(pitch, displayUnit, displayUnit === 'in' ? 3 : 2)}</option>)}
          </select>
          <label className="tool-option-check">
            <input type="checkbox" data-testid="stitch-corners" checked={preferences.stitchCorners} onChange={(event) => updateInterfacePreferences({ stitchCorners: event.target.checked })} />
            <span>{t('Hole on corners')}</span>
          </label>
        </>
      )}
    </>
  )
}
