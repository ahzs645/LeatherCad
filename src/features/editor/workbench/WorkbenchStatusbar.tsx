import { useMemo } from 'react'
import { GridOptionsButton } from '../components/GridOptionsButton'
import { GridStepSelect } from '../components/GridStepSelect'
import { useLinePalette } from '../hooks/useLinePalette'
import { useStatusText } from '../hooks/useStatusText'
import { useTranslate } from '../hooks/useTranslate'
import { lineTypeName, lineTypesOf } from '../ops/line-type-ops'
import { updateDrawingCheck, useDrawingCheck } from '../ops/drawing-check-store'
import { requestCanvasView } from '../ops/editor-events'
import { useOptionalEditorDocumentApi } from '../state/providers/EditorDocumentStateProvider'
import { useOptionalSelectedShapeIds } from '../state/providers/EditorSelectionStateProvider'
import { useOptionalEditorUIApi } from '../state/providers/EditorUIStateProvider'
import { useOptionalEditorPanelActions } from '../state/providers/EditorPanelStateProvider'
import { useOptionalEditorToolState } from '../state/providers/EditorToolStateProvider'
import { useInterfacePreferences } from '../ops/interface-preferences'
import { toDisplayValue } from '../ops/unit-ops'

type WorkbenchStatusbarProps = {
  toolLabel: string
  selectionText: string
  zoomPercent: number
  displayUnit: 'mm' | 'in'
  activeLayerName: string
  activeLineTypeName: string
  statusText?: string
  onTogglePrecision: () => void
}

/**
 * Status bar. Inside the editor, zoom, unit, snap and grid are clickable as in
 * the reference editor: zoom returns to 100%, the unit toggles mm/inch (N),
 * snap and grid toggle (G).
 */
export function WorkbenchStatusbar({
  toolLabel,
  selectionText,
  zoomPercent,
  displayUnit,
  activeLayerName,
  activeLineTypeName,
  statusText,
  onTogglePrecision,
}: WorkbenchStatusbarProps) {
  const t = useTranslate()
  const say = useStatusText()
  const ui = useOptionalEditorUIApi()
  const documentApi = useOptionalEditorDocumentApi()
  const toolState = useOptionalEditorToolState()
  const { faults } = useDrawingCheck()
  const { invertYAxis } = useInterfacePreferences()
  const palette = useLinePalette()
  const panel = useOptionalEditorPanelActions()
  const selectedIds = useOptionalSelectedShapeIds()
  const { shapes, lineTypes } = documentApi?.state ?? {}
  const selected = useMemo(() => {
    const ids = new Set(selectedIds)
    return lineTypesOf(shapes?.filter((shape) => ids.has(shape.id)) ?? [], lineTypes ?? [])
  }, [shapes, lineTypes, selectedIds])
  const snapEnabled = documentApi?.state.snapSettings.enabled
  const showGrid = ui?.state.showGrid
  const cursor = toolState?.cursorPoint ?? null
  const shapeCount = documentApi?.state.shapes.length
  const coordinate = (mm: number) => toDisplayValue(mm, displayUnit).toFixed(displayUnit === 'in' ? 3 : 2)
  return (
    <footer className="workbench-statusbar">
      <span>{`${t('Tool')} ${t(toolLabel)}`}</span>
      {toolState && (
        <span className="statusbar-cursor" data-testid="statusbar-cursor" title={t('Cursor position')}>
          {cursor ? `X ${coordinate(cursor.x)}  Y ${coordinate(invertYAxis ? -cursor.y : cursor.y)}` : 'X —  Y —'}
        </span>
      )}
      <span>{selectionText}</span>
      {ui ? (
        <button type="button" className="statusbar-toggle" title={t('Click to go back to 100%')} onClick={() => requestCanvasView('reset')}>
          {`${zoomPercent}%`}
        </button>
      ) : <span>{`${zoomPercent}%`}</span>}
      {ui ? (
        <button
          type="button"
          className="statusbar-toggle"
          data-testid="statusbar-unit"
          title={t('Click to toggle unit (N)')}
          onClick={() => ui.actions.setDisplayUnit(displayUnit === 'mm' ? 'in' : 'mm')}
        >
          {displayUnit}
        </button>
      ) : <span>{displayUnit}</span>}
      {documentApi && typeof snapEnabled === 'boolean' && (
        <button
          type="button"
          className={`statusbar-toggle ${snapEnabled ? 'is-on' : 'is-off'}`}
          data-testid="statusbar-snap"
          aria-pressed={snapEnabled}
          title={t('Click to toggle snapping')}
          onClick={() => documentApi.actions.setSnapSettings((previous) => ({ ...previous, enabled: !previous.enabled }))}
        >
          {snapEnabled ? t('Snap on') : t('Snap off')}
        </button>
      )}
      {ui && typeof showGrid === 'boolean' && (
        <button
          type="button"
          className={`statusbar-toggle ${showGrid ? 'is-on' : 'is-off'}`}
          data-testid="statusbar-grid"
          aria-pressed={showGrid}
          title={t('Click to toggle the grid (G)')}
          onClick={() => ui.actions.setShowGrid((previous) => !previous)}
        >
          {showGrid ? t('Grid on') : t('Grid off')}
        </button>
      )}
      <GridStepSelect className="statusbar-grid-step" label={t('Step')} />
      <GridOptionsButton />
      {typeof shapeCount === 'number' && <span>{`${t('Shapes')} ${shapeCount}`}</span>}
      {faults.length > 0 && (
        <button
          type="button"
          className="statusbar-toggle"
          data-testid="statusbar-check"
          title={t('Small drawing mistakes found. Click to look at them')}
          onClick={() => updateDrawingCheck({ open: true })}
        >
          {`${t('Check')} ${faults.length}`}
        </button>
      )}
      <span>{`${t('Layer')} ${activeLayerName}`}</span>
      {palette && panel ? (
        <button
          type="button" className="statusbar-toggle" data-testid="statusbar-line-type"
          title={t(selectedIds.length > 0 ? 'Line type of the selected shapes, and how long their lines are together' : 'Line type to draw with. Click to choose another (1–9, 0)')}
          onClick={() => panel.setShowLineTypePalette(true)}
        >
          {selected.numbers.length > 0
            ? `${t('Line type')} ${selected.numbers.join(', ')} · ${coordinate(selected.lengthMm)} ${displayUnit}`
            : `${t('Line type')} ${palette.lineTypes.findIndex((lineType) => lineType.id === palette.active?.id) + 1}${palette.active && lineTypeName(palette.active) ? ` · ${lineTypeName(palette.active)}` : ''}`}
        </button>
      ) : <span>{`${t('Type')} ${activeLineTypeName}`}</span>}
      {statusText && (
        <span
          className="workbench-status-message"
          role="status"
          aria-live="polite"
          title={say(statusText)}
          style={{ minWidth: 0, maxWidth: '45vw', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
        >
          {say(statusText)}
        </span>
      )}
      <button type="button" data-testid="statusbar-precision" onClick={onTogglePrecision}>
        {t('Precision')}
      </button>
    </footer>
  )
}
