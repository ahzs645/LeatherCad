/** Which fold is moving, and how far, for whoever cannot see the model. */
export function describeOpening(steps: ReadonlyArray<{ name: string }>, closed: number) {
  if (closed <= 0) return 'Open'
  if (closed >= 1) return 'Closed'
  const through = closed * steps.length
  const step = Math.min(steps.length - 1, Math.floor(through))
  return `${steps[step].name} ${Math.round((through - step) * 100)}% closed`
}
