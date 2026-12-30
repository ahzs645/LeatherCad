import { useTranslate } from '../hooks/useTranslate'
import { setDimensionTool, useDimensionTool, type DimensionDirection } from '../ops/dimension-tool'
import { fromDisplayValue, toDisplayValue, type DisplayUnit } from '../ops/unit-ops'
import { useEditorUIActions } from '../state/providers/EditorUIStateProvider'
import { ExpressionField } from './ExpressionField'

/** Settings of the dimension tool, in the option bar and above the drawing on a phone. */
export function DimensionToolOptions({ displayUnit }: { displayUnit: DisplayUnit }) {
  const t = useTranslate()
  const { direction, gapMm } = useDimensionTool()
  const { setShowDimensionInspectorModal } = useEditorUIActions()
  const setGap = (value: number | null) => setDimensionTool({ gapMm: value === null ? null : fromDisplayValue(value, displayUnit) })
  return (
    <div className="tool-option-group">
      <label className="tool-option-field">
        <span>{t('Direction')}</span>
        <select value={direction} data-testid="dimension-direction" onChange={(event) => setDimensionTool({ direction: event.target.value as DimensionDirection, hover: null })}>
          <option value="points">{t('Between the points')}</option>
          <option value="horizontal">{t('Horizontal')}</option>
          <option value="vertical">{t('Vertical')}</option>
        </select>
      </label>
      <ExpressionField label="Gap" value={gapMm === null ? null : toDisplayValue(gapMm, displayUnit)} unit={displayUnit} lengthUnit={displayUnit} placeholder="auto" min={0} testId="dimension-gap" onLiveChange={setGap} onCommit={setGap} />
      <button type="button" onClick={() => setShowDimensionInspectorModal(true)}>{t('Edit dimensions')}</button>
    </div>
  )
}
