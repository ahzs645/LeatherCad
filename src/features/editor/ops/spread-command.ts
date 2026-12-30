import { distance } from '../cad/cad-geometry'
import type { Point, Shape } from '../cad/cad-types'
import { changedParts, changesLocked } from './piece-change'
import type { SpreadSettings } from './piece-command-settings'
import { documentOutlines, outlineWith, type PieceOutline } from './piece-outline'
import { cutThrough, edgeAround, spreadPiece, type SpreadResult } from './piece-spread'
import { cutAreas } from './piece-swing'
import type { PointingAim, PointingContext } from './pointing-commands'
import { toDisplayValue, type DisplayUnit } from './unit-ops'

export const lengthText = (mm: number, unit: DisplayUnit) =>
  `${Number(toDisplayValue(mm, unit).toFixed(unit === 'in' ? 3 : 2))} ${unit}`

export const dotAt = (id: string, center: Point, radiusMm: number): Shape =>
  ({ id, type: 'ellipse', layerId: '', lineTypeId: '', center, radiusX: radiusMm, radiusY: radiusMm, rotationDeg: 0, startAngleDeg: 0, sweepDeg: 360 })

/** The outline pointed at, of those on screen. */
export function outlineAt(context: PointingContext, point: Point, reachMm: number): { outline: PieceOutline; s: number; point: Point } | null {
  if (!context.workspace) return null
  const shown = new Set(context.shapes.map((shape) => shape.id))
  let best: { outline: PieceOutline; s: number; point: Point; distance: number } | null = null
  for (const outline of documentOutlines(context.workspace.document).closed) {
    if (!outline.chain.shapeIds.some((id) => shown.has(id))) continue
    const near = outline.path.nearest(point)
    // Where edges lie on each other, the one made into a piece is meant.
    const gap = near.distance - (outline.piece ? 0.01 : 0)
    if (near.distance <= reachMm && (!best || gap < best.distance)) best = { outline, s: near.s, point: near.point, distance: gap }
  }
  return best
}

/** The first of these places that is close enough to the pointer, else the nearest point of the outline. */
export function settleOnOutline({ path }: PieceOutline, point: Point, places: Array<Point | null>, reachMm: number): Point {
  for (const place of places) {
    if (!place || distance(place, point) > reachMm) continue
    const near = path.nearest(place)
    if (near.distance < 0.05) return near.point
  }
  return path.nearest(point).point
}

/** Where a cut square to the edge would come out. */
function squareFrom({ path }: PieceOutline, pivot: Point, s: number): Point | null {
  const at = path.at(s)
  const along = path.direction(s)
  const off = (pivot.x - at.x) * along.x + (pivot.y - at.y) * along.y
  const foot = path.nearest({ x: at.x + along.x * off, y: at.y + along.y * off })
  const way = path.direction(foot.s)
  const reach = distance(pivot, foot.point) || 1
  return Math.abs(((pivot.x - foot.point.x) * way.x + (pivot.y - foot.point.y) * way.y) / reach) < 0.01 ? foot.point : null
}

const FIRST = 'Click where the cut turns: on the edge of a piece, or a stitch hole'
const SECOND = 'Click the edge to open, on the other side'

/** What the pointer sets while it is followed: how far it is from the cut, along the edge. */
function openingAt(outline: PieceOutline, exit: Point, pivot: Point, point: Point, moves: SpreadSettings['moves']): number {
  const { path } = outline
  const s = path.nearest(exit).s
  const along = path.direction(s)
  const found = cutThrough(outline, exit, pivot)
  const areas = 'cut' in found ? cutAreas(outline, found.cut) : { after: 0, before: 1 }
  const afterMoves = moves === 'both' || (areas.after <= areas.before) === (moves === 'smaller')
  const off = (point.x - exit.x) * along.x + (point.y - exit.y) * along.y
  return Math.round((afterMoves ? off : -off) * 2) / 2
}

function describe(result: SpreadResult, unit: DisplayUnit): string {
  const text = (mm: number) => lengthText(mm, unit)
  const parts = [
    `${result.gainMm > 0 ? 'Open' : 'Close'} ${text(Math.abs(result.gainMm))} (${Number(result.angleDeg.toFixed(1))}°): edge ${text(result.edgeBeforeMm)} becomes ${text(result.edgeBeforeMm + result.gainMm)}`,
  ]
  for (const { name, changed, reason } of result.partners) {
    if (changed) parts.push(`${name} changes with it`)
    else if (reason) parts.push(`${name} cannot follow: ${reason.charAt(0).toLowerCase()}${reason.slice(1)}`)
    else parts.push(`${name}, sewn to it, stays as it is`)
  }
  if (result.overlaps) parts.push(`${result.overlaps} now overlap on the drawing`)
  return [...new Set(parts)].join('. ')
}

/** Slash and spread: a point to turn about, then where the cut leaves the piece. */
export function aimSpread(context: PointingContext): PointingAim {
  const { workspace, point, picks, preferences, reachMm } = context
  const settings = preferences.spread
  if (!workspace) return { message: FIRST }
  const { document, lockedIds } = workspace
  const dot = reachMm * 0.3

  const pivotPick = picks[0]
  const outline = pivotPick?.shapeId ? outlineWith(document, pivotPick.shapeId) : null
  if (!pivotPick || !outline) {
    if (!point) return { message: FIRST }
    const hole = document.stitchHoles
      .filter((entry) => distance(entry.point, point) <= reachMm * 0.5)
      .sort((a, b) => distance(a.point, point) - distance(b.point, point))[0]
    const around = hole && documentOutlines(document).closed
      .filter((entry) => entry.path.nearest(hole.point).distance < 0.05 || entry.path.crossings(hole.point, { x: hole.point.x + 1, y: hole.point.y + 0.001 }).filter(({ along }) => along > 0).length % 2 === 1)
      .sort((a, b) => a.chain.area - b.chain.area)
      .sort((a, b) => Number(Boolean(b.piece)) - Number(Boolean(a.piece)))[0]
    if (hole && around) {
      return { message: 'Turn about this stitch hole', marked: [dotAt('spread-pivot', hole.point, dot)], pick: { point: hole.point, shapeId: around.chain.shapeIds[0] } }
    }
    const found = outlineAt(context, point, reachMm)
    if (!found) {
      const open = documentOutlines(document).open.some((chain) => context.shapes.some((shape) => chain.shapeIds.includes(shape.id)) &&
        chain.polygon.some((corner, index) => index > 0 && distance(corner, point) + distance(chain.polygon[index - 1], point) < distance(corner, chain.polygon[index - 1]) + reachMm * 0.2))
      return { message: open ? 'This outline is open. Close it first, so there is a piece to cut' : FIRST }
    }
    const { from, to } = edgeAround(found.outline, found.s)
    const at = settleOnOutline(found.outline, point, [context.snapped, found.outline.path.at((from + to) / 2)], reachMm * 0.6)
    return { message: 'Turn about this point', marked: [dotAt('spread-pivot', at, dot)], pick: { point: at, shapeId: found.outline.chain.shapeIds[0] } }
  }

  const pivot = pivotPick.point
  const marked: Shape[] = [dotAt('spread-pivot', pivot, dot)]
  let exit = picks[1]?.point ?? null
  if (!exit) {
    if (!point) return { message: SECOND, marked }
    const near = outline.path.nearest(point)
    // Anywhere across the piece will do; the pointer need not sit on the line.
    const { from, to } = edgeAround(outline, near.s)
    exit = settleOnOutline(outline, point, [context.snapped, squareFrom(outline, pivot, near.s), outline.path.at((from + to) / 2)], reachMm * 0.6)
    if (near.distance > reachMm * 3) return { message: SECOND, marked }
  }

  const following = settings.by === 'pointer'
  if (following && !picks[1]) {
    const found = cutThrough(outline, exit, pivot)
    if ('reason' in found) return { message: found.reason, marked }
    return {
      message: 'Open here, then move the pointer to set how far',
      marked: [...marked, { id: 'spread-cut', type: 'line', layerId: '', lineTypeId: '', start: pivot, end: exit }],
      pick: { point: exit, shapeId: null },
    }
  }
  const lengthMm = following ? (point ? openingAt(outline, exit, pivot, point, settings.moves) : 0) : settings.lengthMm
  if (following && lengthMm === 0) {
    return { message: 'Move the pointer along the edge to open or close the cut', marked: [...marked, { id: 'spread-cut', type: 'line', layerId: '', lineTypeId: '', start: pivot, end: exit }] }
  }
  const result = spreadPiece({
    document, shapeId: outline.chain.shapeIds[0], exit, pivot, moves: settings.moves, partner: settings.partner, cuts: settings.cuts,
    amount: settings.by === 'angle' ? { angleDeg: settings.angleDeg } : { gainMm: lengthMm },
  })
  marked.push(...result.cutLines)
  if (!result.ok) {
    const { largest, reason } = result
    const most = settings.by === 'angle' ? `${largest}°` : lengthText(largest ?? 0, preferences.displayUnit)
    return { message: largest === undefined ? reason : `${reason}. The most that works here is ${most}`, marked }
  }
  if (changesLocked(workspace, result.document) || outline.chain.shapeIds.some((id) => lockedIds.has(id))) {
    return { message: 'Part of this piece is locked. Unlock it first', marked }
  }
  const { shapes, holes } = changedParts(document, result.document)
  const text = describe(result, preferences.displayUnit)
  return { message: text, marked, preview: shapes, previewHoles: holes, done: text, change: { document: { before: document, after: result.document } } }
}
