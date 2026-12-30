import type { ThreePreviewSettings } from '../cad/cad-types'

export const TEMPERS = [
  { id: 'soft', label: 'Soft', value: 0 },
  { id: 'medium', label: 'Medium', value: 0.5 },
  { id: 'firm', label: 'Firm', value: 1 },
] as const
export const DEFAULT_TEMPER = 0.5

/** How firm the leather bends, or null where the exact folds are what is being looked at. */
export function bendingTemper({ leatherFolds, leatherTemper, explodedFactor, showFoldStressOverlay, showFoldClashOverlay }: ThreePreviewSettings) {
  if (leatherFolds === 'exact' || explodedFactor > 0 || showFoldStressOverlay || showFoldClashOverlay) return null
  return leatherTemper ?? DEFAULT_TEMPER
}
