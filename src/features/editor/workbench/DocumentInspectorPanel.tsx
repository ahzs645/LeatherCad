import { GridStepSelect } from '../components/GridStepSelect'
import type { ChangeEvent } from 'react'
import type { Layer, LeatherImageFill } from '../cad/cad-types'
import type { DisplayUnit } from '../ops/unit-ops'
import type { SketchWorkspaceMode, ThemeMode } from '../editor-types'
import { GridOptions } from '../components/GridOptions'
import { LayerColorSettingsSection } from '../components/LayerColorSettingsSection'
import { LeatherImageFillSection } from '../components/LeatherImageFillSection'
import { LinePaletteSection } from '../components/LinePaletteSection'
import { WorkbenchIcon } from './workbench-icons'
import type { WorkbenchIconName } from './workbench-types'
import { useTranslate } from '../hooks/useTranslate'

const CAD_COMMANDS: Array<{ command: string; label: string; icon: WorkbenchIconName; hint: string }> = [
  { command: 'offset', label: 'Offset', icon: 'offset', hint: 'Repeat copies at an active distance' },
  { command: 'trim', label: 'Trim', icon: 'trim', hint: 'Hover preview before commit' },
  { command: 'extend', label: 'Extend', icon: 'trim', hint: 'Nearest boundary extension' },
  { command: 'mirror', label: 'Mirror', icon: 'mirror', hint: 'Reflect selected geometry' },
]

const CAD_SNAP_AIDS: Array<{ icon: WorkbenchIconName; label: string; value: string }> = [
  { icon: 'snap', label: 'Snap priority', value: 'Geometry before grid' },
  { icon: 'grid', label: 'Grid', value: 'Drafting interval only' },
  { icon: 'ruler', label: 'Typed input', value: 'Distance works while angle-locked' },
]

export type DocumentInspectorPanelProps = {
  displayUnit: DisplayUnit
  onSetDisplayUnit: (unit: DisplayUnit) => void
  showCanvasRuler: boolean
  onToggleCanvasRuler: () => void
  showDimensions: boolean
  onToggleDimensions: () => void
  showAnnotations: boolean
  onToggleAnnotations: () => void
  sketchWorkspaceMode: SketchWorkspaceMode
  onSetSketchWorkspaceMode: (mode: SketchWorkspaceMode) => void
  themeMode: ThemeMode
  onSetThemeMode: (mode: ThemeMode) => void
  projectMemo: string
  onProjectMemoChange: (value: string) => void
  selectedShapeCount: number
  leatherImageFills: LeatherImageFill[]
  activeLeatherImageFill: LeatherImageFill | null
  onSetActiveLeatherImageFillId: (fillId: string | null) => void
  onImportLeatherImageFill: (event: ChangeEvent<HTMLInputElement>) => void
  onUpdateLeatherImageFill: (fillId: string, patch: Partial<LeatherImageFill>) => void
  onDeleteActiveLeatherImageFill: () => void
  onAssignSelectedToActiveLeatherImageFill: () => void
  onClearSelectedFromActiveLeatherImageFill: () => void
  layers: Layer[]
  layerColorsById: Record<string, string>
  layerColorOverrides: Record<string, string>
  frontLayerColor: string
  backLayerColor: string
  onFrontLayerColorChange: (color: string) => void
  onBackLayerColorChange: (color: string) => void
  onSetLayerColorOverride: (layerId: string, color: string) => void
  onClearLayerColorOverride: (layerId: string) => void
  onResetLayerColors: () => void
  onRunCadCommand: (command: string) => string
}

export function DocumentInspectorPanel({
  displayUnit,
  onSetDisplayUnit,
  showCanvasRuler,
  onToggleCanvasRuler,
  showDimensions,
  onToggleDimensions,
  showAnnotations,
  onToggleAnnotations,
  sketchWorkspaceMode,
  onSetSketchWorkspaceMode,
  themeMode,
  onSetThemeMode,
  projectMemo,
  onProjectMemoChange,
  selectedShapeCount,
  leatherImageFills,
  activeLeatherImageFill,
  onSetActiveLeatherImageFillId,
  onImportLeatherImageFill,
  onUpdateLeatherImageFill,
  onDeleteActiveLeatherImageFill,
  onAssignSelectedToActiveLeatherImageFill,
  onClearSelectedFromActiveLeatherImageFill,
  layers,
  layerColorsById,
  layerColorOverrides,
  frontLayerColor,
  backLayerColor,
  onFrontLayerColorChange,
  onBackLayerColorChange,
  onSetLayerColorOverride,
  onClearLayerColorOverride,
  onResetLayerColors,
  onRunCadCommand,
}: DocumentInspectorPanelProps) {
  const t = useTranslate()
  return (
    <>
      <div className="control-block">
        <h3>{t('Line types')}</h3>
        <LinePaletteSection />
      </div>

      <div className="control-block">
        <h3>{t('View + grid')}</h3>
        <div className="workbench-field-grid">
          <label className="field-row">
            <span>{t('Units')}</span>
            <select value={displayUnit} onChange={(event) => onSetDisplayUnit(event.target.value as DisplayUnit)}>
              <option value="mm">{t('Millimeters')}</option>
              <option value="in">{t('Inches')}</option>
            </select>
          </label>
          <GridStepSelect className="field-row" />
          <label className="field-row">
            <span>{t('Workspace')}</span>
            <select
              value={sketchWorkspaceMode}
              onChange={(event) => onSetSketchWorkspaceMode(event.target.value as SketchWorkspaceMode)}
            >
              <option value="assembly">{t('Assembly')}</option>
              <option value="sketch">{t('Sketch')}</option>
            </select>
          </label>
          <label className="field-row">
            <span>{t('Theme')}</span>
            <select value={themeMode} onChange={(event) => onSetThemeMode(event.target.value as ThemeMode)}>
              <option value="dark">{t('Dark')}</option>
              <option value="light">{t('Light')}</option>
              <option value="system">{t('System')}</option>
            </select>
          </label>
        </div>
        <div className="pattern-toggle-grid">
          <label className="layer-toggle-item">
            <input type="checkbox" checked={showCanvasRuler} onChange={onToggleCanvasRuler} />
            <span>{t('Show ruler')}</span>
          </label>
          <label className="layer-toggle-item">
            <input type="checkbox" checked={showDimensions} onChange={onToggleDimensions} />
            <span>{t('Show dimensions')}</span>
          </label>
          <label className="layer-toggle-item">
            <input type="checkbox" checked={showAnnotations} onChange={onToggleAnnotations} />
            <span>{t('Show annotations')}</span>
          </label>
        </div>
      </div>

      <div className="control-block">
        <h3>{t('Grid and snapping')}</h3>
        <GridOptions />
      </div>

      <div className="control-block">
        <h3>{t('CAD aids')}</h3>
        <div className="cad-command-grid" aria-label={t('CAD command shortcuts')}>
          {CAD_COMMANDS.map((item) => (
            <button
              key={item.command}
              type="button"
              className="cad-command-button"
              title={`${t(item.label)}: ${t(item.hint)}`}
              onClick={() => onRunCadCommand(item.command)}
            >
              <WorkbenchIcon name={item.icon} />
              <span>{t(item.label)}</span>
            </button>
          ))}
        </div>
        <div className="cad-aid-list">
          {CAD_SNAP_AIDS.map((item) => (
            <div key={item.label} className="cad-aid-item">
              <WorkbenchIcon name={item.icon} />
              <span>{t(item.label)}</span>
              <strong>{t(item.value)}</strong>
            </div>
          ))}
        </div>
      </div>

      <div className="control-block">
        <h3>{t('Project memo')}</h3>
        <textarea
          className="project-memo-input workbench-project-memo"
          value={projectMemo}
          onChange={(event) => onProjectMemoChange(event.target.value.slice(0, 8000))}
          placeholder={t('Global project notes for this pattern...')}
        />
      </div>

      <div className="control-block">
        <h3>{t('Leather')}</h3>
        <LeatherImageFillSection
          leatherImageFills={leatherImageFills}
          activeLeatherImageFill={activeLeatherImageFill}
          selectedShapeCount={selectedShapeCount}
          onSetActiveLeatherImageFillId={onSetActiveLeatherImageFillId}
          onImportLeatherImageFill={onImportLeatherImageFill}
          onUpdateLeatherImageFill={onUpdateLeatherImageFill}
          onDeleteActiveLeatherImageFill={onDeleteActiveLeatherImageFill}
          onAssignSelectedToActiveLeatherImageFill={onAssignSelectedToActiveLeatherImageFill}
          onClearSelectedFromActiveLeatherImageFill={onClearSelectedFromActiveLeatherImageFill}
        />
      </div>

      <div className="control-block">
        <h3>{t('Layer colors')}</h3>
        <LayerColorSettingsSection
          layers={layers}
          layerColorsById={layerColorsById}
          layerColorOverrides={layerColorOverrides}
          frontLayerColor={frontLayerColor}
          backLayerColor={backLayerColor}
          onFrontLayerColorChange={onFrontLayerColorChange}
          onBackLayerColorChange={onBackLayerColorChange}
          onSetLayerColorOverride={onSetLayerColorOverride}
          onClearLayerColorOverride={onClearLayerColorOverride}
          onResetLayerColors={onResetLayerColors}
        />
      </div>
    </>
  )
}
