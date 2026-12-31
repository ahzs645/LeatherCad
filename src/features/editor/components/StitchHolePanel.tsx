import { useMemo, useRef, useState } from 'react'
import type { StitchHoleDefaults, StitchHoleRenderShape } from '../cad/cad-types'
import type { StitchAutoPitchSettings } from '../editor-types'
import {
  createBuiltinPrickingIronCatalog,
  createCustomPrickingIron,
  createCustomPrickingIronGroup,
  createDefaultCustomPrickingIronGroup,
  loadCustomPrickingIronCatalog,
  parsePrickingIronShape,
  parsePrickingIronLccp,
  prickingIronPresetToDefaults,
  serializePrickingIronLccp,
  saveCustomPrickingIronCatalog,
  SOURCE_APP_PRICKING_IRON_FILENAME,
  type PrickingIronCatalog,
  type PrickingIronGroup,
  type PrickingIronPreset,
} from '../ops/pricking-iron-ops'
import {
  formatDisplayDistance,
  fromDisplayValue,
  toDisplayValue,
  unitInputMin,
  unitInputStep,
  type DisplayUnit,
} from '../ops/unit-ops'
import { useTranslate } from '../hooks/useTranslate'
import { fillText } from '../ops/fill-text'

type StitchHolePanelProps = {
  holeDefaults: StitchHoleDefaults
  onUpdateHoleDefaults: (patch: Partial<StitchHoleDefaults>) => void
  displayUnit: DisplayUnit
  pitchMm: number
  onChangePitchMm: (pitchMm: number) => void
  variablePitchStartMm: number
  variablePitchEndMm: number
  onChangeVariablePitchStartMm: (pitchMm: number) => void
  onChangeVariablePitchEndMm: (pitchMm: number) => void
  autoPitchSettings: StitchAutoPitchSettings
  onUpdateAutoPitchSettings: (patch: Partial<StitchAutoPitchSettings>) => void
  onAutoPlacePreferredPitch: () => void
  onAutoPlaceFixedPitch: () => void
  onAutoPlaceVariablePitch: () => void
  onAutoPlaceEvenlySpaced: () => void
  onResequenceSelected: () => void
  onReverseSelected: () => void
  onSelectNextHole: () => void
  onFixOrderFromSelected: () => void
  onFixReverseOrderFromSelected: () => void
  showSequenceLabels: boolean
  onToggleSequenceLabels: () => void
  onCountSelected: () => void
  onDeleteOnSelected: () => void
  onChangeShapeOnSelected: (renderShape: StitchHoleRenderShape) => void
  onClearAll: () => void
  selectedShapeCount: number
  selectedHoleCount: number
  totalHoleCount: number
  hasSelectedHole: boolean
}

function normalizeCatalog(catalog: PrickingIronCatalog): PrickingIronCatalog {
  const groups = catalog.groups
    .slice()
    .sort((left, right) => left.order - right.order || left.name.localeCompare(right.name))
  const presets = catalog.presets
    .slice()
    .sort((left, right) => {
      if (left.groupId !== right.groupId) {
        return left.groupId.localeCompare(right.groupId)
      }
      return 0
    })
  return { groups, presets, showFiveMmGuide: catalog.showFiveMmGuide === true }
}

export function StitchHolePanel({
  holeDefaults,
  onUpdateHoleDefaults,
  displayUnit,
  pitchMm,
  onChangePitchMm,
  variablePitchStartMm,
  variablePitchEndMm,
  onChangeVariablePitchStartMm,
  onChangeVariablePitchEndMm,
  autoPitchSettings,
  onUpdateAutoPitchSettings,
  onAutoPlacePreferredPitch,
  onAutoPlaceFixedPitch,
  onAutoPlaceVariablePitch,
  onAutoPlaceEvenlySpaced,
  onResequenceSelected,
  onReverseSelected,
  onSelectNextHole,
  onFixOrderFromSelected,
  onFixReverseOrderFromSelected,
  showSequenceLabels,
  onToggleSequenceLabels,
  onCountSelected,
  onDeleteOnSelected,
  onChangeShapeOnSelected,
  onClearAll,
  selectedShapeCount,
  selectedHoleCount,
  totalHoleCount,
  hasSelectedHole,
}: StitchHolePanelProps) {
  const t = useTranslate()
  const builtinCatalog = useMemo(() => createBuiltinPrickingIronCatalog(), [])
  const [customCatalog, setCustomCatalog] = useState<PrickingIronCatalog>(() => loadCustomPrickingIronCatalog())
  const [pendingPrickingIronId, setPendingPrickingIronId] = useState<string | null>(null)
  const [draftBladeCount, setDraftBladeCount] = useState(2)
  const [editorOpen, setEditorOpen] = useState(false)
  const [draftGroupName, setDraftGroupName] = useState(`Custom Group ${customCatalog.groups.length + 1}`)
  const [draftPresetName, setDraftPresetName] = useState(holeDefaults.presetName ?? 'Custom Iron')
  const [draftPresetGroupId, setDraftPresetGroupId] = useState<string>('')
  const [draftPresetShape, setDraftPresetShape] = useState<StitchHoleRenderShape>(
    holeDefaults.renderShape ?? (holeDefaults.holeType === 'round' ? 'round' : 'diamond'),
  )
  const importInputRef = useRef<HTMLInputElement | null>(null)
  const selectedPrickingIronId = pendingPrickingIronId ?? holeDefaults.presetId ?? builtinCatalog.presets[0]?.id ?? ''

  const mergedCatalog = useMemo(
    () =>
      normalizeCatalog({
        groups: [...builtinCatalog.groups, ...customCatalog.groups],
        presets: [...builtinCatalog.presets, ...customCatalog.presets],
        showFiveMmGuide: customCatalog.showFiveMmGuide,
      }),
    [builtinCatalog, customCatalog],
  )

  const groupsById = useMemo(
    () => Object.fromEntries(mergedCatalog.groups.map((group) => [group.id, group] as const)),
    [mergedCatalog.groups],
  )
  const presetsByGroup = useMemo(() => {
    const grouped = new Map<string, PrickingIronPreset[]>()
    for (const preset of mergedCatalog.presets) {
      const entries = grouped.get(preset.groupId) ?? []
      entries.push(preset)
      grouped.set(preset.groupId, entries)
    }
    return grouped
  }, [mergedCatalog.presets])
  const selectedPrickingIron =
    mergedCatalog.presets.find((entry) => entry.id === selectedPrickingIronId) ?? mergedCatalog.presets[0] ?? null
  const selectedCustomGroup =
    selectedPrickingIron && !groupsById[selectedPrickingIron.groupId]?.system
      ? customCatalog.groups.find((group) => group.id === selectedPrickingIron.groupId) ?? null
      : null
  const orderedCustomGroupIds = customCatalog.groups
    .slice()
    .sort((left, right) => left.order - right.order || left.name.localeCompare(right.name))
    .map((group) => group.id)

  const saveCustomCatalog = (nextCatalog: PrickingIronCatalog) => {
    const normalized = normalizeCatalog(nextCatalog)
    setCustomCatalog(normalized)
    saveCustomPrickingIronCatalog(normalized)
  }

  const applyPrickingIron = () => {
    if (!selectedPrickingIron) {
      return
    }
    const nextDefaults = prickingIronPresetToDefaults(selectedPrickingIron)
    onUpdateHoleDefaults(nextDefaults)
    onChangePitchMm(selectedPrickingIron.pitchMm)
    onChangeVariablePitchStartMm(selectedPrickingIron.pitchMm)
    onChangeVariablePitchEndMm(selectedPrickingIron.pitchMm)
    setDraftBladeCount(selectedPrickingIron.numBlades)
    setPendingPrickingIronId(null)
  }

  const handleCreateGroup = () => {
    const name = draftGroupName.trim()
    if (!name) {
      return
    }

    const nextGroup = createCustomPrickingIronGroup(name, customCatalog.groups.length)
    saveCustomCatalog({
      groups: [...customCatalog.groups, nextGroup],
      presets: customCatalog.presets,
      showFiveMmGuide: customCatalog.showFiveMmGuide,
    })
    setDraftGroupName(`Custom Group ${customCatalog.groups.length + 2}`)
    setDraftPresetGroupId(nextGroup.id)
  }

  const handleSaveCurrentPreset = () => {
    const availableGroups = customCatalog.groups.length > 0 ? customCatalog.groups : [createDefaultCustomPrickingIronGroup(0)]
    const defaultGroup = availableGroups[0]
    const groupInput = (draftPresetGroupId || defaultGroup.id).trim()
    if (!groupInput) {
      return
    }

    let nextGroups = customCatalog.groups
    if (!customCatalog.groups.some((group) => group.id === groupInput)) {
      const created = createCustomPrickingIronGroup(groupInput, customCatalog.groups.length)
      nextGroups = [...customCatalog.groups, created]
    }

    const name = draftPresetName.trim()
    if (!name) {
      return
    }
    const shape = parsePrickingIronShape(draftPresetShape)

    const preset = createCustomPrickingIron({
      groupId: groupInput,
      name,
      shape,
      pitchMm,
      widthMm: holeDefaults.widthMm,
      heightMm: holeDefaults.heightMm,
      tiltDeg: holeDefaults.tiltDeg,
      inverted: holeDefaults.inverted,
      numBlades: draftBladeCount,
    })
    saveCustomCatalog({
      groups: nextGroups,
      presets: [preset, ...customCatalog.presets],
      showFiveMmGuide: customCatalog.showFiveMmGuide,
    })
    setPendingPrickingIronId(null)
    onUpdateHoleDefaults(prickingIronPresetToDefaults(preset))
    setDraftPresetName(`${name} Copy`)
  }

  const handleRenameCustomGroup = () => {
    if (!selectedCustomGroup) {
      return
    }
    const name = draftGroupName.trim()
    if (!name) {
      return
    }
    saveCustomCatalog({
      groups: customCatalog.groups.map((group) =>
        group.id === selectedCustomGroup.id ? { ...group, name } : group,
      ),
      presets: customCatalog.presets,
      showFiveMmGuide: customCatalog.showFiveMmGuide,
    })
    setDraftGroupName(name)
  }

  const handleDeleteCustomGroup = () => {
    if (!selectedCustomGroup) {
      return
    }
    if (!window.confirm(fillText(t('Delete "{group}" and its pricking iron presets?'), { group: selectedCustomGroup.name }))) {
      return
    }
    saveCustomCatalog({
      groups: customCatalog.groups.filter((group) => group.id !== selectedCustomGroup.id),
      presets: customCatalog.presets.filter((preset) => preset.groupId !== selectedCustomGroup.id),
      showFiveMmGuide: customCatalog.showFiveMmGuide,
    })
    setPendingPrickingIronId(builtinCatalog.presets[0]?.id ?? null)
  }

  const handleMoveCustomGroup = (direction: -1 | 1) => {
    if (!selectedCustomGroup) {
      return
    }
    const orderedGroups = customCatalog.groups
      .slice()
      .sort((left, right) => left.order - right.order || left.name.localeCompare(right.name))
    const index = orderedGroups.findIndex((group) => group.id === selectedCustomGroup.id)
    const targetIndex = index + direction
    if (index < 0 || targetIndex < 0 || targetIndex >= orderedGroups.length) {
      return
    }
    const nextGroups = orderedGroups.slice()
    const [moved] = nextGroups.splice(index, 1)
    nextGroups.splice(targetIndex, 0, moved)
    saveCustomCatalog({
      groups: nextGroups.map((group, groupIndex) => ({ ...group, order: groupIndex })),
      presets: customCatalog.presets,
      showFiveMmGuide: customCatalog.showFiveMmGuide,
    })
  }

  const handleDeleteCustomPreset = () => {
    if (!selectedPrickingIron || selectedPrickingIron.system) {
      return
    }

    const nextPresets = customCatalog.presets.filter((entry) => entry.id !== selectedPrickingIron.id)
    saveCustomCatalog({
      groups: customCatalog.groups.filter((group) => nextPresets.some((preset) => preset.groupId === group.id)),
      presets: nextPresets,
      showFiveMmGuide: customCatalog.showFiveMmGuide,
    })
    setPendingPrickingIronId(builtinCatalog.presets[0]?.id ?? null)
  }

  const handleDuplicatePreset = () => {
    if (!selectedPrickingIron) {
      return
    }
    const targetGroupId = selectedPrickingIron.system
      ? (customCatalog.groups[0] ?? createDefaultCustomPrickingIronGroup(0)).id
      : selectedPrickingIron.groupId
    const nextGroups = customCatalog.groups.some((group) => group.id === targetGroupId)
      ? customCatalog.groups
      : [...customCatalog.groups, createDefaultCustomPrickingIronGroup(0)]
    const duplicate = createCustomPrickingIron({
      groupId: targetGroupId,
      name: `${selectedPrickingIron.name} Copy`,
      shape: selectedPrickingIron.shape,
      pitchMm: selectedPrickingIron.pitchMm,
      widthMm: selectedPrickingIron.widthMm,
      heightMm: selectedPrickingIron.heightMm,
      tiltDeg: selectedPrickingIron.tiltDeg,
      inverted: selectedPrickingIron.inverted,
      numBlades: selectedPrickingIron.numBlades,
    })
    saveCustomCatalog({
      groups: nextGroups,
      presets: [duplicate, ...customCatalog.presets],
      showFiveMmGuide: customCatalog.showFiveMmGuide,
    })
    setPendingPrickingIronId(duplicate.id)
  }

  const handleMoveCustomPreset = (direction: -1 | 1) => {
    if (!selectedPrickingIron || selectedPrickingIron.system) {
      return
    }
    const groupPresets = customCatalog.presets.filter((preset) => preset.groupId === selectedPrickingIron.groupId)
    const index = groupPresets.findIndex((preset) => preset.id === selectedPrickingIron.id)
    const targetIndex = index + direction
    if (index < 0 || targetIndex < 0 || targetIndex >= groupPresets.length) {
      return
    }
    const reordered = groupPresets.slice()
    const [moved] = reordered.splice(index, 1)
    reordered.splice(targetIndex, 0, moved)
    const reorderedIds = new Set(reordered.map((preset) => preset.id))
    saveCustomCatalog({
      groups: customCatalog.groups,
      presets: [
        ...customCatalog.presets.filter((preset) => preset.groupId !== selectedPrickingIron.groupId),
        ...reordered,
      ].filter((preset, index, all) => !reorderedIds.has(preset.id) || all.findIndex((entry) => entry.id === preset.id) === index),
      showFiveMmGuide: customCatalog.showFiveMmGuide,
    })
  }

  const handleExportPrickingLibrary = () => {
    const blob = new Blob([serializePrickingIronLccp(customCatalog)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = SOURCE_APP_PRICKING_IRON_FILENAME
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleImportPrickingLibrary = async (file: File | null) => {
    if (!file) {
      return
    }
    try {
      const imported = parsePrickingIronLccp(await file.text())
      saveCustomCatalog(imported)
      setPendingPrickingIronId(imported.presets[0]?.id ?? builtinCatalog.presets[0]?.id ?? null)
    } catch {
      window.alert(t('Could not import prickingirons.lccp'))
    } finally {
      if (importInputRef.current) {
        importInputRef.current.value = ''
      }
    }
  }

  const renderShape = holeDefaults.renderShape ?? (holeDefaults.holeType === 'round' ? 'round' : 'slit')

  return (
    <div className="group stitch-controls">
      <span className="line-type-label">{t('Stitch Holes')}</span>

      <label className="stitch-pitch-inline">
        <span>{t('Pricking Iron')}</span>
        <select
          className="line-type-select"
          value={selectedPrickingIron?.id ?? ''}
          onChange={(event) => {
            const nextPresetId = event.target.value
            setPendingPrickingIronId(nextPresetId)
            const nextPreset = mergedCatalog.presets.find((entry) => entry.id === nextPresetId)
            setDraftBladeCount(nextPreset?.numBlades ?? draftBladeCount)
          }}
        >
          {mergedCatalog.groups.map((group: PrickingIronGroup) => {
            const presets = presetsByGroup.get(group.id) ?? []
            if (presets.length === 0) {
              return null
            }
            return (
              <optgroup key={group.id} label={group.system ? t(group.name) : group.name}>
                {presets.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.name} ({formatDisplayDistance(entry.pitchMm, displayUnit, displayUnit === 'in' ? 3 : 2)})
                  </option>
                ))}
              </optgroup>
            )
          })}
        </select>
      </label>
      <button onClick={applyPrickingIron} disabled={!selectedPrickingIron}>
        {t('Apply Iron')}
      </button>
      <button onClick={() => setEditorOpen((previous) => !previous)}>
        {t(editorOpen ? 'Hide Iron Editor' : 'Iron Editor')}
      </button>
      <button onClick={() => importInputRef.current?.click()}>{t('Import .lccp')}</button>
      <button onClick={handleExportPrickingLibrary}>{t('Export .lccp')}</button>
      <input
        ref={importInputRef}
        type="file"
        accept=".lccp,application/json"
        style={{ display: 'none' }}
        onChange={(event) => void handleImportPrickingLibrary(event.target.files?.[0] ?? null)}
      />

      {editorOpen && (
        <div className="pricking-editor-panel">
          <label className="stitch-pitch-inline">
            <span>{t('Group Name')}</span>
            <input
              type="text"
              value={draftGroupName}
              onChange={(event) => setDraftGroupName(event.target.value)}
            />
          </label>
          <button onClick={handleCreateGroup} disabled={draftGroupName.trim().length === 0}>
            {t('New Group')}
          </button>
          <button onClick={handleRenameCustomGroup} disabled={!selectedCustomGroup || draftGroupName.trim().length === 0}>
            {t('Rename Group')}
          </button>
          <button onClick={() => handleMoveCustomGroup(-1)} disabled={!selectedCustomGroup || orderedCustomGroupIds[0] === selectedCustomGroup.id}>
            {t('Group Up')}
          </button>
          <button
            onClick={() => handleMoveCustomGroup(1)}
            disabled={!selectedCustomGroup || orderedCustomGroupIds[orderedCustomGroupIds.length - 1] === selectedCustomGroup.id}
          >
            {t('Group Down')}
          </button>
          <button onClick={handleDeleteCustomGroup} disabled={!selectedCustomGroup}>
            {t('Delete Group')}
          </button>
          <label className="stitch-pitch-inline">
            <span>{t('Preset Group')}</span>
            <select
              className="line-type-select"
              value={draftPresetGroupId || customCatalog.groups[0]?.id || ''}
              onChange={(event) => setDraftPresetGroupId(event.target.value)}
            >
              {customCatalog.groups.length === 0 ? (
                <option value="">{t('Create a group first')}</option>
              ) : (
                customCatalog.groups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.name}
                  </option>
                ))
              )}
            </select>
          </label>
          <label className="stitch-pitch-inline">
            <span>{t('Preset Name')}</span>
            <input
              type="text"
              value={draftPresetName}
              onChange={(event) => setDraftPresetName(event.target.value)}
            />
          </label>
          <label className="stitch-pitch-inline">
            <span>{t('Preset Shape')}</span>
            <select
              className="line-type-select"
              value={draftPresetShape}
              onChange={(event) => setDraftPresetShape(event.target.value as StitchHoleRenderShape)}
            >
              <option value="round">{t('Round')}</option>
              <option value="slit">{t('Slit')}</option>
              <option value="diamond">{t('Diamond')}</option>
              <option value="french">{t('French')}</option>
              <option value="flat">{t('Flat')}</option>
            </select>
          </label>
          <button onClick={handleSaveCurrentPreset} disabled={draftPresetName.trim().length === 0}>
            {t('Save Preset')}
          </button>
          <button onClick={handleDeleteCustomPreset} disabled={!selectedPrickingIron || selectedPrickingIron.system}>
            {t('Delete Preset')}
          </button>
          <button onClick={handleDuplicatePreset} disabled={!selectedPrickingIron}>
            {t('Duplicate Preset')}
          </button>
          <button onClick={() => handleMoveCustomPreset(-1)} disabled={!selectedPrickingIron || selectedPrickingIron.system}>
            {t('Preset Up')}
          </button>
          <button onClick={() => handleMoveCustomPreset(1)} disabled={!selectedPrickingIron || selectedPrickingIron.system}>
            {t('Preset Down')}
          </button>
        </div>
      )}

      <label className="stitch-pitch-inline">
        <span>{t('Blades')}</span>
        <input
          type="number"
          min={1}
          max={64}
          step={1}
          value={draftBladeCount}
          onChange={(event) => setDraftBladeCount(Math.max(1, Math.min(64, Math.round(Number(event.target.value) || 1))))}
        />
      </label>

      <label className="stitch-pitch-inline">
        <span>{t('Shape')}</span>
        <select
          className="line-type-select"
          value={renderShape}
          onChange={(event) => {
            const nextShape = event.target.value as NonNullable<StitchHoleDefaults['renderShape']>
            onUpdateHoleDefaults({
              renderShape: nextShape,
              holeType: nextShape === 'round' ? 'round' : 'slit',
            })
          }}
        >
          <option value="round">{t('Round')}</option>
          <option value="slit">{t('Slit')}</option>
          <option value="diamond">{t('Diamond')}</option>
          <option value="french">{t('French')}</option>
          <option value="flat">{t('Flat')}</option>
        </select>
      </label>

      <label className="stitch-pitch-inline">
        <span>{t('Width')}</span>
        <input
          type="number"
          min={0}
          step={unitInputStep(displayUnit)}
          value={toDisplayValue(holeDefaults.widthMm ?? holeDefaults.diameterMm ?? 1.2, displayUnit)}
          onChange={(event) => {
            const value = fromDisplayValue(Number(event.target.value), displayUnit)
            onUpdateHoleDefaults({
              widthMm: value,
              diameterMm: renderShape === 'round' ? value : holeDefaults.diameterMm,
            })
          }}
        />
      </label>

      <label className="stitch-pitch-inline">
        <span>{t('Height')}</span>
        <input
          type="number"
          min={unitInputMin(displayUnit)}
          step={unitInputStep(displayUnit)}
          value={toDisplayValue(holeDefaults.heightMm ?? holeDefaults.diameterMm ?? 1.2, displayUnit)}
          onChange={(event) =>
            onUpdateHoleDefaults({
              heightMm: fromDisplayValue(Number(event.target.value), displayUnit),
            })
          }
        />
      </label>

      <label className="stitch-pitch-inline">
        <span>{t('Tilt')}</span>
        <input
          type="number"
          min={-89}
          max={89}
          step={1}
          value={holeDefaults.tiltDeg ?? 0}
          onChange={(event) => onUpdateHoleDefaults({ tiltDeg: Number(event.target.value) || 0 })}
        />
      </label>

      <label className="layer-toggle-item">
        <input
          type="checkbox"
          checked={holeDefaults.inverted === true}
          onChange={(event) => onUpdateHoleDefaults({ inverted: event.target.checked })}
        />
        <span>{t('Inverted')}</span>
      </label>

      {customCatalog.showFiveMmGuide && (
        <div className="pricking-guide-preview" aria-label={t('5 mm pricking iron guide')}>
          <svg viewBox="0 0 64 16" width="96" height="24" role="img">
            <line x1="4" y1="8" x2="60" y2="8" stroke="currentColor" strokeWidth="1" />
            {[4, 18, 32, 46, 60].map((x, index) => (
              <g key={x}>
                <line x1={x} y1="3" x2={x} y2="13" stroke="currentColor" strokeWidth={index % 2 === 0 ? 1.4 : 1} />
                <circle cx={x} cy="8" r="1.5" fill="currentColor" />
              </g>
            ))}
          </svg>
          <span className="hint">{t('5 mm reference pitch')}</span>
        </div>
      )}

      <label className="layer-toggle-item">
        <input
          type="checkbox"
          checked={customCatalog.showFiveMmGuide === true}
          onChange={(event) =>
            saveCustomCatalog({
              groups: customCatalog.groups,
              presets: customCatalog.presets,
              showFiveMmGuide: event.target.checked,
            })
          }
        />
        <span>{t('Show 5 mm guide')}</span>
      </label>

      <button onClick={onCountSelected} disabled={selectedShapeCount === 0}>
        {t('Count Selected')}
      </button>
      <button onClick={onDeleteOnSelected} disabled={selectedHoleCount === 0}>
        {t('Delete Selected')}
      </button>
      <label className="stitch-pitch-inline">
        <span>{t('Change Shape')}</span>
        <select
          className="line-type-select"
          value=""
          disabled={selectedHoleCount === 0}
          onChange={(event) => {
            const value = event.target.value as StitchHoleRenderShape | ''
            if (value === '') return
            onChangeShapeOnSelected(value)
            event.currentTarget.value = ''
          }}
        >
          <option value="" disabled>
            {t('Apply to selected…')}
          </option>
          <option value="round">{t('Round')}</option>
          <option value="slit">{t('Slit')}</option>
          <option value="diamond">{t('Diamond')}</option>
          <option value="french">{t('French')}</option>
          <option value="flat">{t('Flat')}</option>
        </select>
      </label>

      <fieldset className="stitch-pitch-mode-radio">
        <legend>{t('Default Auto-Pitch Mode')}</legend>
        {(['fixed', 'variable', 'set-num'] as const).map((mode) => (
          <label key={mode} className="layer-toggle-item">
            <input
              type="radio"
              name="auto-pitch-default-mode"
              checked={autoPitchSettings.defaultMode === mode}
              onChange={() => onUpdateAutoPitchSettings({ defaultMode: mode })}
            />
            <span>
              {t(mode === 'fixed' ? 'Fixed pitch' : mode === 'variable' ? 'Variable pitch' : 'Set number of holes')}
            </span>
          </label>
        ))}
      </fieldset>
      <label className="stitch-pitch-inline">
        <span>{t('Pitch')}</span>
        <input
          type="number"
          min={unitInputMin(displayUnit)}
          step={unitInputStep(displayUnit)}
          value={toDisplayValue(pitchMm, displayUnit)}
          onChange={(event) => onChangePitchMm(fromDisplayValue(Number(event.target.value), displayUnit))}
        />
      </label>
      <label className="stitch-pitch-inline">
        <span>{t('Var From')}</span>
        <input
          type="number"
          min={unitInputMin(displayUnit)}
          step={unitInputStep(displayUnit)}
          value={toDisplayValue(variablePitchStartMm, displayUnit)}
          onChange={(event) => onChangeVariablePitchStartMm(fromDisplayValue(Number(event.target.value), displayUnit))}
        />
      </label>
      <label className="stitch-pitch-inline">
        <span>{t('Var To')}</span>
        <input
          type="number"
          min={unitInputMin(displayUnit)}
          step={unitInputStep(displayUnit)}
          value={toDisplayValue(variablePitchEndMm, displayUnit)}
          onChange={(event) => onChangeVariablePitchEndMm(fromDisplayValue(Number(event.target.value), displayUnit))}
        />
      </label>
      <label className="layer-toggle-item">
        <input
          type="checkbox"
          checked={autoPitchSettings.forceFitLastHole}
          onChange={(event) => onUpdateAutoPitchSettings({ forceFitLastHole: event.target.checked })}
        />
        <span>{t('Force Fit Last')}</span>
      </label>
      <label className="layer-toggle-item">
        <input
          type="checkbox"
          checked={autoPitchSettings.continueFromSelectedHole}
          onChange={(event) => onUpdateAutoPitchSettings({ continueFromSelectedHole: event.target.checked })}
        />
        <span>{t('Continue From Selected')}</span>
      </label>
      <label className="stitch-pitch-inline">
        <span>{t('Solver Steps')}</span>
        <input
          type="number"
          min={2}
          max={24}
          step={1}
          value={autoPitchSettings.solverSteps}
          onChange={(event) => onUpdateAutoPitchSettings({ solverSteps: Math.max(2, Math.min(24, Math.round(Number(event.target.value) || 2))) })}
        />
      </label>
      <label className="stitch-pitch-inline">
        <span>{t('Precision')}</span>
        <input
          type="number"
          min={0.01}
          max={5}
          step={0.01}
          value={autoPitchSettings.precisionMm}
          onChange={(event) => onUpdateAutoPitchSettings({ precisionMm: Math.max(0.01, Math.min(5, Number(event.target.value) || 0.01)) })}
        />
      </label>
      <label className="stitch-pitch-inline">
        <span>{t('Stop Gap')}</span>
        <input
          type="number"
          min={0.1}
          max={25}
          step={0.1}
          value={autoPitchSettings.stopGapMm}
          onChange={(event) => onUpdateAutoPitchSettings({ stopGapMm: Math.max(0.1, Math.min(25, Number(event.target.value) || 0.1)) })}
        />
      </label>

      {selectedPrickingIron && (
        <div className="pricking-selected-preview">
          <svg viewBox="0 0 120 34" width="150" height="42" role="img" aria-label={t('Selected pricking iron preview')}>
            {Array.from({ length: Math.min(selectedPrickingIron.numBlades, 12) }, (_, index) => {
              const x = 12 + index * 12
              const shape = selectedPrickingIron.shape
              return shape === 'round' ? (
                <circle key={index} cx={x} cy="17" r="3.5" fill="currentColor" />
              ) : (
                <rect
                  key={index}
                  x={x - 1.5}
                  y="9"
                  width="3"
                  height="16"
                  rx={shape === 'flat' ? 0 : 1}
                  fill="currentColor"
                  transform={`rotate(${selectedPrickingIron.tiltDeg} ${x} 17)`}
                />
              )
            })}
          </svg>
          <span className="hint">
            {fillText(t(customCatalog.showFiveMmGuide ? '{group}: {blades} blades, {pitch} pitch, 5 mm guide on' : '{group}: {blades} blades, {pitch} pitch'), {
              group: groupsById[selectedPrickingIron.groupId]?.name ?? t('Group'), blades: selectedPrickingIron.numBlades, pitch: formatDisplayDistance(selectedPrickingIron.pitchMm, displayUnit, displayUnit === 'in' ? 3 : 2),
            })}
          </span>
        </div>
      )}

      <button onClick={onAutoPlacePreferredPitch} disabled={selectedShapeCount === 0}>
        {t(autoPitchSettings.defaultMode === 'variable' ? 'Auto Variable' : autoPitchSettings.defaultMode === 'set-num' ? 'Auto Set Num' : 'Auto Fixed')}
      </button>
      <button onClick={onAutoPlaceFixedPitch} disabled={selectedShapeCount === 0}>
        {t('Auto Fixed')}
      </button>
      <button onClick={onAutoPlaceVariablePitch} disabled={selectedShapeCount === 0}>
        {t('Auto Variable')}
      </button>
      <button onClick={onAutoPlaceEvenlySpaced} disabled={selectedShapeCount === 0}>
        {t('Auto Even N…')}
      </button>
      <button onClick={onResequenceSelected} disabled={selectedHoleCount === 0}>
        {t('Re-sequence')}
      </button>
      <button onClick={onReverseSelected} disabled={selectedHoleCount === 0}>
        {t('Reverse Order')}
      </button>
      <button onClick={onSelectNextHole} disabled={totalHoleCount === 0}>
        {t('Select Next')}
      </button>
      <button onClick={onFixOrderFromSelected} disabled={!hasSelectedHole}>
        {t('Fix From Selected')}
      </button>
      <button onClick={onFixReverseOrderFromSelected} disabled={!hasSelectedHole}>
        {t('Fix Reverse')}
      </button>
      <button onClick={onToggleSequenceLabels}>
        {t(showSequenceLabels ? 'Hide Labels' : 'Show Labels')}
      </button>
      <button onClick={onClearAll} disabled={totalHoleCount === 0}>
        {t('Clear All')}
      </button>
    </div>
  )
}
