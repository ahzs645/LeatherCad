import { clamp } from '../cad/cad-geometry'
import type { FoldDirection, FoldLine } from '../cad/cad-types'

export const DEFAULT_FOLD_DIRECTION: FoldDirection = 'mountain'
export const DEFAULT_FOLD_RADIUS_MM = 1.2
export const DEFAULT_FOLD_THICKNESS_MM = 1.6
export const DEFAULT_FOLD_NEUTRAL_AXIS_RATIO = 0.5
export const DEFAULT_FOLD_STIFFNESS = 0.3
export const DEFAULT_FOLD_CLEARANCE_MM = 0.25

/** Bent tighter than this many thicknesses, leather cracks or bulges. */
export const MIN_FOLD_RADIUS_RATIO = 1.5

type FoldBend = { thicknessMm: number; radiusMm: number }

/** How a fold starts in leather this thick: as tight as it goes without a warning. */
export function newFoldBend(leatherMm: number = DEFAULT_FOLD_THICKNESS_MM): FoldBend {
  const thicknessMm = clamp(leatherMm, 0.2, 20)
  return { thicknessMm, radiusMm: Math.round(thicknessMm * MIN_FOLD_RADIUS_RATIO * 100) / 100 }
}

/** What changes on each fold when the leather does. A value that was set by hand is left as it is. */
export function foldsForLeather(foldLines: readonly FoldLine[], wasMm: number, nowMm: number): Array<{ id: string; patch: Partial<FoldBend> }> {
  if (wasMm === nowMm) return []
  const [was, now] = [newFoldBend(wasMm), newFoldBend(nowMm)]
  return foldLines.flatMap(({ id, thicknessMm, radiusMm }) => (thicknessMm !== was.thicknessMm ? [] : [{
    id, patch: { thicknessMm: now.thicknessMm, ...(radiusMm === was.radiusMm ? { radiusMm: now.radiusMm } : {}) },
  }]))
}

export type ResolvedFoldBehavior = {
  targetAngleDeg: number
  maxAngleDeg: number
  direction: FoldDirection
  radiusMm: number
  thicknessMm: number
  neutralAxisRatio: number
  stiffness: number
  clearanceMm: number
}

export function parseFoldDirection(value: unknown): FoldDirection | null {
  if (value === 'mountain' || value === 'valley') {
    return value
  }
  return null
}

export function foldDirectionSign(direction: FoldDirection) {
  return direction === 'valley' ? 1 : -1
}

export function resolveFoldBehavior(foldLine: FoldLine | null | undefined): ResolvedFoldBehavior {
  const maxAngleDeg = clamp(foldLine?.maxAngleDeg ?? 180, 10, 180)
  const targetAngleDeg = clamp(foldLine?.angleDeg ?? 0, -maxAngleDeg, maxAngleDeg)
  const direction = parseFoldDirection(foldLine?.direction) ?? DEFAULT_FOLD_DIRECTION
  const radiusMm = clamp(foldLine?.radiusMm ?? DEFAULT_FOLD_RADIUS_MM, 0, 30)
  const thicknessMm = clamp(foldLine?.thicknessMm ?? DEFAULT_FOLD_THICKNESS_MM, 0.2, 20)
  const neutralAxisRatio = clamp(foldLine?.neutralAxisRatio ?? DEFAULT_FOLD_NEUTRAL_AXIS_RATIO, 0, 1)
  const stiffness = clamp(foldLine?.stiffness ?? DEFAULT_FOLD_STIFFNESS, 0, 1)
  const clearanceMm = clamp(foldLine?.clearanceMm ?? DEFAULT_FOLD_CLEARANCE_MM, 0, 20)

  return {
    targetAngleDeg,
    maxAngleDeg,
    direction,
    radiusMm,
    thicknessMm,
    neutralAxisRatio,
    stiffness,
    clearanceMm,
  }
}
