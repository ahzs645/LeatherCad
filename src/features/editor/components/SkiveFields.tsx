import type { PieceSkive } from '../cad/cad-types'
import { useTranslate } from '../hooks/useTranslate'
import { THINNEST_SKIVE_MM, USUAL_SKIVE, WIDEST_SKIVE_MM } from '../ops/making-plan'

/** Thins the edges that are sewn, so that layers do not add up. It becomes a step of the making. */
export function SkiveFields({ skive, onChange }: { skive?: PieceSkive; onChange: (skive: PieceSkive | undefined) => void }) {
  const t = useTranslate()
  const field = (key: keyof PieceSkive, label: string, most: number, step: number) => (
    <label className="layer-field">
      <span>{t(label)}</span>
      <input
        type="number" min={THINNEST_SKIVE_MM} max={most} step={step} defaultValue={skive![key]}
        onBlur={(event) => {
          const typed = event.target.valueAsNumber
          const value = Number.isFinite(typed) ? Math.min(most, Math.max(THINNEST_SKIVE_MM, typed)) : skive![key]
          event.target.value = String(value)
          if (value !== skive![key]) onChange({ ...skive!, [key]: value })
        }}
      />
    </label>
  )
  return (
    <>
      <label className="layer-toggle-item">
        <input type="checkbox" checked={skive !== undefined} onChange={(event) => onChange(event.target.checked ? { ...USUAL_SKIVE } : undefined)} />
        <span>{t('Thin the edges that are sewn')}</span>
      </label>
      {skive && field('toMm', 'Down to (mm)', 10, 0.1)}
      {skive && field('widthMm', 'Strip width (mm)', WIDEST_SKIVE_MM, 1)}
      <p className="hint">{t('Added to the making steps. The sewn edges are drawn thinner in 3D.')}</p>
    </>
  )
}
