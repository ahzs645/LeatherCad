import type { ThreePreviewSettings } from '../cad/cad-types'
import { DEFAULT_TEMPER, TEMPERS } from '../ops/leather-bending'

type Bending = Pick<ThreePreviewSettings, 'leatherFolds' | 'leatherTemper'>

/** Whether finished leather bends or shows its exact folds, and how firm it is. */
export function LeatherBendingFields({ settings, canBend, onChange }: { settings: ThreePreviewSettings; canBend: boolean; onChange: (patch: Bending) => void }) {
  if (!canBend) return <p className="hint">Shown with exact folds. Bending like leather needs one strip that everything is sewn on, with its folds side by side.</p>
  const isExact = settings.leatherFolds === 'exact'
  const temper = settings.leatherTemper ?? DEFAULT_TEMPER
  const nearest = TEMPERS.reduce((best, one) => (Math.abs(one.value - temper) < Math.abs(best.value - temper) ? one : best))
  return (
    <>
      <label className="field-row">
        <span>Folds</span>
        <select aria-label="Folds" value={isExact ? 'exact' : 'bending'} onChange={(event) => onChange({ leatherFolds: event.target.value === 'exact' ? 'exact' : undefined })}>
          <option value="bending">Bend like leather</option>
          <option value="exact">Exact, as drawn</option>
        </select>
      </label>
      {!isExact && (
        <label className="field-row">
          <span>Leather is</span>
          <select aria-label="Leather is" value={nearest.id} onChange={(event) => onChange({ leatherTemper: TEMPERS.find(({ id }) => id === event.target.value)?.value })}>
            {TEMPERS.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
      )}
    </>
  )
}
