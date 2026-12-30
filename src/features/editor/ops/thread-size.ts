/**
 * Which thread goes with which distance between the stitches, and which needle takes it.
 * Sizes makers pair up, not a standard: see docs/MATERIALS_AND_WASTE.md for where they come from.
 */

/** Up to this far apart, thread this thick. */
const PAIRS: ReadonlyArray<readonly [upToMm: number, threadMm: number]> = [[2.7, 0.45], [3.6, 0.55], [4.2, 0.6], [5.2, 0.8]]
const THICKEST_USUAL_MM = 1

export const THREAD_SIZES_MM = [0.35, 0.45, 0.55, 0.6, 0.8, 1] as const

export const usualThreadMm = (pitchMm: number) => PAIRS.find(([upToMm]) => pitchMm <= upToMm)?.[1] ?? THICKEST_USUAL_MM

/** John James harness needles, by the thickest thread that goes with them. */
export function needleFor(threadMm: number): string {
  if (threadMm <= 0.45) return '004'
  if (threadMm <= 0.6) return '002'
  return threadMm <= 0.8 ? '1' : '0'
}
