import { useState } from 'react'
import { useTranslate } from '../hooks/useTranslate'

const [LEAST_MM, MOST_MM] = [0.2, 20]

/** Taken on once it is typed. On the way to 1.2 lies 1, and folds of that size are not meant. */
export function LeatherThicknessField({ value, onCommit }: { value: number; onCommit: (thicknessMm: number) => void }) {
  const t = useTranslate()
  const [typed, setTyped] = useState<string | null>(null)
  const commit = () => {
    const next = Math.min(MOST_MM, Math.max(LEAST_MM, Number(typed)))
    if (typed?.trim() && Number.isFinite(next) && next !== value) onCommit(next)
    setTyped(null)
  }
  return (
    <label className="field-row">
      <span>{t('Thickness (mm)')}</span>
      <input
        type="number" min={LEAST_MM} max={MOST_MM} step={0.1} value={typed ?? value}
        onChange={(event) => setTyped(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') commit()
          if (event.key === 'Escape') setTyped(null)
        }}
      />
    </label>
  )
}
