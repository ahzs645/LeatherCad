import type { SeamClosure } from './close-seams'
import { EASY_STRAIN } from './leather-limits'
import { sayNow, translateNow } from '../ops/fill-text'

/** What came of the pieces joined to the faces of others. */
function describeFaces({ faces, turnedFolds, angleDeg }: SeamClosure): string[] {
  if (!faces || faces.gaps.length === 0) return []
  const said: string[] = []
  const turned = turnedFolds.filter((fold) => fold.angleDeg > 0)
  if (turned.length > 0 && angleDeg === 0) {
    const angles = turned.map((fold) => fold.angleDeg)
    const [least, most] = [Math.min(...angles), Math.max(...angles)].map(Math.round)
    const angle = least === most ? `${least}°` : sayNow('{least} to {most}°', { least, most })
    said.push(sayNow(turned.length === 1 ? 'Turned your crease to {angle} so that the joins meet.' : 'Turned your {count} creases to {angle} so that the joins meet.', { count: turned.length, angle }))
  }
  if (faces.placements.length > 0) {
    said.push(sayNow(faces.placements.length === 1 ? 'Laid {count} piece on the faces they are joined to.' : 'Laid {count} pieces on the faces they are joined to.', { count: faces.placements.length }))
  }
  const open = faces.gaps.filter((gap) => !gap.closed)
  if (open.length > 0) {
    said.push(sayNow('{text}.', { text: open.map(({ name, gapMm }) => sayNow('{name} stays {gap} mm open', { name, gap: gapMm.toFixed(1) })).join(', ') }))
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
    said.push(by === 'shaping' ? translateNow('Curved the leather both ways.') : sayNow('Folded the pieces to {angle}°.', { angle: angleDeg }))
  } else {
    const names = open.map((gap) => `${gap.name} (${gap.gapMm.toFixed(1)} mm)`).join(', ')
    said.push(sayNow('Could not close {seams}. Check that both edges are the same length and run the right way.', { seams: names }))
  }
  if (turnedFolds.length > 0 && angleDeg > 0) {
    said.push(sayNow(turnedFolds.length === 1 ? 'Turned your crease to {angle}°.' : 'Turned your {count} creases to {angle}°.', { count: turnedFolds.length, angle: angleDeg }))
  }
  said.push(...describeFaces(closure))
  if (creases > 0) {
    said.push(sayNow(creases === 1 ? 'It needs a crease you have not drawn.' : 'It needs {count} creases you have not drawn.', { count: creases }))
  }
  if (strain) {
    const [stretch, gather] = [strain.stretched.ratio - 1, 1 - strain.gathered.ratio]
    const worst = pieceName((stretch >= gather ? strain.stretched : strain.gathered).pieceId)
    if (Math.max(stretch, gather) < 0.02) {
      said.push(translateNow('It hardly has to stretch.'))
    } else {
      said.push(sayNow(stretch >= gather ? '{piece} has to stretch by up to {percent}.' : '{piece} has to gather by up to {percent}.', { piece: worst, percent: percent(Math.max(stretch, gather)) }))
      if (Math.max(stretch, gather) > EASY_STRAIN) {
        said.push(translateNow('That is more than leather gives, so change the pattern or add a dart.'))
      }
    }
  }
  if (tangled) {
    said.push(translateNow('The leather passes through itself, so it cannot be made like this.'))
  }
  return said.join(' ')
}
