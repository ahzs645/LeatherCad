import { AUTO_GRID_STEP } from '../editor-constants'
import { useTranslate } from '../hooks/useTranslate'
import { useOptionalEditorDocumentApi } from '../state/providers/EditorDocumentStateProvider'
import { useOptionalEditorUIApi } from '../state/providers/EditorUIStateProvider'
import { MM_PER_INCH } from '../ops/reference-grid'

const MM_STEPS = [0.1, 0.5, 1, 2, 5, 10, 25, 50]
const INCH_STEPS = [1 / 32, 1 / 16, 1 / 8, 1 / 4, 1 / 2, 1]
const inchLabel = (value: number) => (value < 1 ? `1/${Math.round(1 / value)} in` : `${value} in`)

/** The distance between grid lines, which is also what points snap to. */
export function GridStepSelect({ className, label = 'Grid' }: { className?: string; label?: string }) {
  const t = useTranslate()
  const documentApi = useOptionalEditorDocumentApi()
  const inch = useOptionalEditorUIApi()?.state.displayUnit === 'in'
  if (!documentApi) return null
  const { gridStep } = documentApi.state.snapSettings
  const options = inch ? INCH_STEPS.map((step) => ({ mm: step * MM_PER_INCH, text: inchLabel(step) })) : MM_STEPS.map((mm) => ({ mm, text: `${mm} mm` }))
  if (gridStep > 0 && !options.some((option) => Math.abs(option.mm - gridStep) < 1e-6)) {
    options.unshift({ mm: gridStep, text: inch ? `${(gridStep / MM_PER_INCH).toFixed(3)} in` : `${gridStep} mm` })
  }
  const value = options.find((option) => Math.abs(option.mm - gridStep) < 1e-6)?.mm ?? AUTO_GRID_STEP
  return (
    <label className={className} title={t('Distance between grid lines. Points snap to the same lines.')}>
      <span>{t(label)}</span>
      <select
        data-testid="grid-step"
        value={value}
        onChange={(event) => documentApi.actions.setSnapSettings((previous) => ({ ...previous, gridStep: Number(event.target.value) }))}
      >
        <option value={AUTO_GRID_STEP}>{t('Follow zoom')}</option>
        {options.map((option) => <option key={option.mm} value={option.mm}>{option.text}</option>)}
      </select>
    </label>
  )
}
