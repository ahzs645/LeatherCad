import type { SeamClosure } from './close-seams'
import { EASY_STRAIN } from './leather-limits'

/** What came of the pieces joined to the faces of others. */
function describeFaces({ faces, turnedFolds, angleDeg }: SeamClosure): string[] {
  if (!faces || faces.gaps.length === 0) return []
  const said: string[] = []
  const turned = turnedFolds.filter((fold) => fold.angleDeg > 0)
  if (turned.length > 0 && angleDeg === 0) {
    const angles = turned.map((fold) => fold.angleDeg)
    const [least, most] = [Math.min(...angles), Math.max(...angles)].map(Math.round)
    const what = turned.length === 1 ? 'crease' : `${turned.length} creases`
    said.push(`Turned your ${what} to ${least === most ? `${least}°` : `${least} to ${most}°`} so that the joins meet.`)
  }
  if (faces.placements.length > 0) {
    said.push(`Laid ${faces.placements.length} ${faces.placements.length === 1 ? 'piece' : 'pieces'} on the faces they are joined to.`)
  }
  const open = faces.gaps.filter((gap) => !gap.closed)
  if (open.length > 0) {
    said.push(`${open.map(({ name, gapMm }) => `${name} stays ${gapMm.toFixed(1)} mm open`).join(', ')}.`)
  }
  return said
}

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
  if (gaps.length === 0 && closure.faces) {
    // Nothing is sewn edge to edge, so there was nothing to fold for that.
  } else if (open.length === 0) {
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
  said.push(...describeFaces(closure))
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
