import type { SeamClosure } from './close-seams'
import { EASY_STRAIN } from './leather-limits'

const percent = (share: number) => `${Math.max(1, Math.round(share * 100))}%`

/**
 * What was done to the pieces to bring their seams together, in a few plain
 * sentences. Whether they are closed is for the model to say, as drawn and measured.
 */
export function describeSeamClosure(closure: SeamClosure, pieceName: (pieceId: string) => string): string {
  const { angleDeg, by, gaps, placements, strain, tangled, turnedFolds } = closure
  const open = gaps.filter((gap) => !gap.closed)
  const creases = placements.reduce((count, { fit }) => count + (fit?.suggestedFolds.length ?? 0), 0)
  const said: string[] = []
  if (open.length === 0) {
    said.push(by === 'shaping' ? 'Curved the leather both ways.' : `Folded the pieces to ${angleDeg}°.`)
  } else {
    const names = open.map((gap) => `${gap.name} (${gap.gapMm.toFixed(1)} mm)`).join(', ')
    said.push(`Could not close ${names}. Check that both edges are the same length and run the right way.`)
  }
  if (turnedFolds.length > 0 && angleDeg > 0) {
    said.push(turnedFolds.length === 1
      ? `Turned your crease to ${angleDeg}°.`
      : `Turned your ${turnedFolds.length} creases to ${angleDeg}°.`)
  }
  if (creases > 0) {
    said.push(creases === 1
      ? 'It needs a crease you have not drawn.'
      : `It needs ${creases} creases you have not drawn.`)
  }
  if (strain) {
    const [stretch, gather] = [strain.stretched.ratio - 1, 1 - strain.gathered.ratio]
    const worst = pieceName((stretch >= gather ? strain.stretched : strain.gathered).pieceId)
    if (Math.max(stretch, gather) < 0.02) {
      said.push('It hardly has to stretch.')
    } else {
      said.push(stretch >= gather
        ? `${worst} has to stretch by up to ${percent(stretch)}.`
        : `${worst} has to gather by up to ${percent(gather)}.`)
      if (Math.max(stretch, gather) > EASY_STRAIN) {
        said.push('That is more than leather gives, so change the pattern or add a dart.')
      }
    }
  }
  if (tangled) {
    said.push('The leather passes through itself, so it cannot be made like this.')
  }
  return said.join(' ')
}
