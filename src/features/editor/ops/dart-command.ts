import type { Shape } from '../cad/cad-types'
import { changedParts, changesLocked } from './piece-change'
import { addDarts, type DartResult } from './piece-darts'
import { documentOutlines } from './piece-outline'
import { edgeAround } from './piece-spread'
import type { PointingAim, PointingContext } from './pointing-commands'
import { dotAt, lengthText, outlineAt, settleOnOutline } from './spread-command'
import type { DisplayUnit } from './unit-ops'

const FIRST = 'Point at the edge of a piece, where the dart goes'
const SEVERAL = 'Point at the edge of a piece to spread the darts along'

function describe(result: DartResult, unit: DisplayUnit): string {
  const text = (mm: number) => lengthText(mm, unit)
  const { darts, holesPerSide, edgeBeforeMm, edgeAfterMm, partners } = result
  const kept = Math.abs(edgeAfterMm - edgeBeforeMm) < 0.01
  const parts = [
    `Cut ${darts === 1 ? 'a dart' : `${darts} darts`}: edge ${kept ? `stays ${text(edgeBeforeMm)}` : `${text(edgeBeforeMm)} becomes ${text(edgeAfterMm)}`} once sewn`,
  ]
  if (holesPerSide > 0) parts.push(`${holesPerSide} ${holesPerSide === 1 ? 'hole' : 'holes'} on each side`)
  for (const { name, changed, reason } of partners) {
    if (changed) parts.push(`${name} is shortened to match`)
    else if (reason) parts.push(`${name} cannot follow: ${reason.charAt(0).toLowerCase()}${reason.slice(1)}`)
    else parts.push(`${name}, sewn to it, is now longer`)
  }
  if (!result.sewn) parts.push('Make this outline a piece to have the darts sewn shut in 3D')
  if (result.overlaps) parts.push(`${result.overlaps} now overlap on the drawing`)
  return [...new Set(parts)].join('. ')
}

/** Darts: one click on an edge cuts one there, or several evenly along it. */
export function aimDart(context: PointingContext): PointingAim {
  const { workspace, point, preferences, reachMm } = context
  const settings = preferences.dart
  const first = settings.count > 1 ? SEVERAL : FIRST
  if (!workspace || !point) return { message: first }
  const { document, lockedIds } = workspace
  const found = outlineAt(context, point, reachMm)
  if (!found) {
    const open = documentOutlines(document).open.some(({ shapeIds, polygon }) => context.shapes.some((shape) => shapeIds.includes(shape.id)) &&
      polygon.some((corner, index) => index > 0 && Math.hypot(corner.x - point.x, corner.y - point.y) + Math.hypot(polygon[index - 1].x - point.x, polygon[index - 1].y - point.y)
        < Math.hypot(corner.x - polygon[index - 1].x, corner.y - polygon[index - 1].y) + reachMm * 0.2))
    return { message: open ? 'This outline is open. Close it first, so there is a piece to cut' : first }
  }
  const { outline } = found
  const { from, to } = edgeAround(outline, found.s)
  const at = settings.count === 1
    ? settleOnOutline(outline, point, [context.snapped, outline.path.at((from + to) / 2)], reachMm * 0.6)
    : found.point
  const marked: Shape[] = settings.count === 1 ? [dotAt('dart-at', at, reachMm * 0.3)] : []
  const result = addDarts({ document, shapeId: outline.chain.shapeIds[0], at, settings, holeDefaults: context.holeDefaults })
  if (!result.ok) {
    const { reason, most } = result
    return { message: most ? `${reason}. The most that works here is ${lengthText(most.mm, preferences.displayUnit)} ${most.what === 'width' ? 'wide' : 'deep'}` : reason, marked }
  }
  if (changesLocked(workspace, result.document) || outline.chain.shapeIds.some((id) => lockedIds.has(id))) {
    return { message: 'Part of this piece is locked. Unlock it first', marked }
  }
  const { shapes, holes } = changedParts(document, result.document)
  const text = describe(result, preferences.displayUnit)
  return { message: text, marked, preview: shapes, previewHoles: holes, done: text, change: { document: { before: document, after: result.document } } }
}
