import { widestSeamGap, type SeamGap } from '../assembly/seam-gaps'
import { formatDisplayDistance, type DisplayUnit } from '../ops/unit-ops'

/** One line on whether the assembly closes, and the seam that says it does not. */
export function describeSeamGaps(gaps: readonly SeamGap[], unit: DisplayUnit) {
  const open = gaps.filter((gap) => !gap.closed)
  if (open.length === 0) {
    return gaps.length === 1 ? 'The seam is closed' : `All ${gaps.length} seams are closed`
  }
  const widest = widestSeamGap(open)!
  return `${open.length} of ${gaps.length} seams open · widest ${gapLabel(widest, unit)} at ${widest.name}`
}

export const gapLabel = (gap: SeamGap, unit: DisplayUnit) => formatDisplayDistance(gap.gapMm, unit, unit === 'in' ? 2 : 1).replace(unit, ` ${unit}`)
