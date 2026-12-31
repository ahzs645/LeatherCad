import { widestSeamGap, type SeamGap } from '../assembly/seam-gaps'
import { fillText, inEnglish, type Translate } from '../ops/fill-text'
import { formatDisplayDistance, type DisplayUnit } from '../ops/unit-ops'

export const GAP_TEXTS = {
  seams: { one: 'The seam is closed', all: 'All {count} seams are closed', open: '{open} of {count} seams open · widest {gap} at {name}' },
  joins: { one: 'The join is closed', all: 'All {count} joins are closed', open: '{open} of {count} joins open · widest {gap} at {name}' },
  both: { one: 'The seam is closed', all: 'All {count} seams and joins are closed', open: '{open} of {count} seams and joins open · widest {gap} at {name}' },
}

/** One line on whether the assembly closes, and the seam that says it does not. */
export function describeSeamGaps(gaps: readonly SeamGap[], unit: DisplayUnit, t: Translate = inEnglish) {
  const open = gaps.filter((gap) => !gap.closed)
  const onFace = gaps.filter((gap) => gap.onFace).length
  const texts = GAP_TEXTS[onFace === 0 ? 'seams' : onFace === gaps.length ? 'joins' : 'both']
  const count = gaps.length
  if (open.length === 0) {
    const all = fillText(t(count === 1 ? texts.one : texts.all), { count })
    const filled = widestSeamGap(gaps.filter((gap) => gap.filled))
    return filled ? fillText(t('{all} with what is in it · {gap} at {name} when empty'), { all, gap: gapLabel(filled, unit), name: filled.name }) : all
  }
  const widest = widestSeamGap(open)!
  return fillText(t(texts.open), { open: open.length, count, gap: gapLabel(widest, unit), name: widest.name })
}

export const gapLabel = (gap: SeamGap, unit: DisplayUnit) => formatDisplayDistance(gap.gapMm, unit, unit === 'in' ? 2 : 1).replace(unit, ` ${unit}`)
