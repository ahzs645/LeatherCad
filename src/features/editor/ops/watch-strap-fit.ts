/** Flat strap length whose first sizing hole fits the wrist. */
export function fitWatchStrapLength(params: {
  watchLength: number
  wristCircumference: number
  buckleLength: number
  holeStartOffset: number
}): number {
  const { watchLength, wristCircumference, buckleLength, holeStartOffset } = params
  return Math.max(50, wristCircumference - Math.max(0, watchLength) - Math.max(0, buckleLength) + holeStartOffset)
}
