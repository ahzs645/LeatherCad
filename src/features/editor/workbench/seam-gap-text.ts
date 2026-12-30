import { widestSeamGap, type SeamGap } from '../assembly/seam-gaps'
import { formatDisplayDistance, type DisplayUnit } from '../ops/unit-ops'

/** One line on whether the assembly closes, and the seam that says it does not. */
export function describeSeamGaps(gaps: readonly SeamGap[], unit: DisplayUnit) {
  const open = gaps.filter((gap) => !gap.closed)
  const onFace = gaps.filter((gap) => gap.onFace).length
  const what = onFace === 0 ? 'seams' : onFace === gaps.length ? 'joins' : 'seams and joins'
  if (open.length === 0) {
    const all = gaps.length === 1 ? `The ${what.slice(0, -1)} is closed` : `All ${gaps.length} ${what} are closed`
    const filled = widestSeamGap(gaps.filter((gap) => gap.filled))
    return filled ? `${all} with what is in it · ${gapLabel(filled, unit)} at ${filled.name} when empty` : all
  }
  const widest = widestSeamGap(open)!
  return `${open.length} of ${gaps.length} ${what} open · widest ${gapLabel(widest, unit)} at ${widest.name}`
}

export const gapLabel = (gap: SeamGap, unit: DisplayUnit) => formatDisplayDistance(gap.gapMm, unit, unit === 'in' ? 2 : 1).replace(unit, ` ${unit}`)
