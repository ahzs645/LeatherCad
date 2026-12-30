import { useId, useState } from 'react'
import { useTranslate } from '../hooks/useTranslate'
import { evaluateNumericExpression, isComputedExpression } from '../ops/numeric-expression'
import type { DisplayUnit } from '../ops/unit-ops'

type FieldProps = {
  label: string
  /** Current value in field units, or null when the field is free. */
  value: number | null
  unit?: string
  /** Display unit used to convert unit suffixes; null for unitless values. */
  lengthUnit?: DisplayUnit | null
  placeholder?: string
  min?: number
  testId?: string
  /** Relative fields (rotate by, scale by) return to their resting value after applying. */
  resetAfterCommit?: boolean
  onCommit: (value: number | null, by: 'enter' | 'blur') => void
  /** Called on every keystroke that leaves a usable value. */
  onLiveChange?: (value: number | null) => void
}

const formatNumber = (value: number) => String(Number(value.toFixed(4)))

/** Compact numeric field: accepts arithmetic, commits on Enter/blur, Escape reverts. */
export function ExpressionField({ label, value, unit, lengthUnit = null, placeholder, min, testId, resetAfterCommit = false, onCommit, onLiveChange }: FieldProps) {
  const id = useId()
  const t = useTranslate()
  const shown = value === null ? '' : formatNumber(value)
  const [text, setText] = useState(shown)
  const [syncedFrom, setSyncedFrom] = useState(shown)
  const evaluated = text.trim() === '' ? null : evaluateNumericExpression(text, lengthUnit)
  if (syncedFrom !== shown) {
    setSyncedFrom(shown)
    // Leave "5." or "100/3" alone while it is being typed: it already means `shown`.
    if (evaluated === null || formatNumber(evaluated) !== shown) setText(shown)
  }
  const invalid = text.trim() !== '' && (evaluated === null || (min !== undefined && evaluated < min))
  const commit = (by: 'enter' | 'blur') => {
    if (invalid) return
    if (evaluated === null) {
      if (value !== null) onCommit(null, by)
      return
    }
    // A live field already holds the value; Enter still means "use it now".
    if ((onLiveChange && by === 'enter') || value === null || Math.abs(evaluated - value) > 1e-9) onCommit(evaluated, by)
    setText(resetAfterCommit ? shown : formatNumber(evaluated))
  }
  return (
    <label className={`tool-option-field${invalid ? ' invalid' : ''}`} htmlFor={id}>
      <span>{t(label)}</span>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        spellCheck={false}
        data-testid={testId}
        value={text}
        placeholder={placeholder ? t(placeholder) : undefined}
        aria-invalid={invalid}
        title={evaluated !== null && isComputedExpression(text) ? `= ${formatNumber(evaluated)}` : t('Accepts arithmetic and units, e.g. 100/3 or 5/32in')}
        onChange={(event) => {
          const next = event.target.value
          setText(next)
          if (!onLiveChange) return
          const nextValue = next.trim() === '' ? null : evaluateNumericExpression(next, lengthUnit)
          if (next.trim() === '' || (nextValue !== null && (min === undefined || nextValue >= min))) onLiveChange(nextValue)
        }}
        onBlur={() => commit('blur')}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            commit('enter')
          } else if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            setText(shown)
            event.currentTarget.blur()
          }
        }}
      />
      {unit && <span className="tool-option-unit">{unit}</span>}
    </label>
  )
}
