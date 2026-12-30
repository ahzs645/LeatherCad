import { distance, uid } from '../cad/cad-geometry'
import type { LineShape, Point, Shape, StitchHole, TextShape } from '../cad/cad-types'
import { copyDimensions } from './dimension-links'
import { applyEditResult, connectedRunIds, type EditResult } from './edit-commands'
import { shapeEnds } from './geometry/shape-intersections'
import { mirrorPoint, mirrorShape } from './geometry/shape-transform'
import type { PointingAim, PointingContext } from './pointing-commands'
import { pickNearestShape } from './shape-picking'

type Axis = { start: Point; end: Point }

/** An end this close to the axis stays where it is, so both halves share the very same point. */
const ON_AXIS_MM = 0.01
/** Height of capitals against the font size: the text's visible middle is half of it above the baseline. */
const CAP_HEIGHT = 0.7

const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`

function onAxis(point: Point, axis: Axis) {
  return distance(point, mirrorPoint(point, axis.start, axis.end)) <= ON_AXIS_MM * 2
}

/** Text moves to the other side but still reads the right way round. */
function mirrorText(shape: TextShape, axis: Axis): TextShape {
  let start = mirrorPoint(shape.start, axis.start, axis.end)
  let end = mirrorPoint(shape.end, axis.start, axis.end)
  const above = (from: Point, to: Point) => {
    const length = distance(from, to) || 1
    return { x: (to.y - from.y) / length, y: -(to.x - from.x) / length }
  }
  const up = above(shape.start, shape.end)
  const tip = mirrorPoint({ x: shape.start.x + up.x, y: shape.start.y + up.y }, axis.start, axis.end)
  const mirroredUp = { x: tip.x - start.x, y: tip.y - start.y }
  // Of the two directions along the mirrored baseline, take the one nearer to how it read before.
  const along = { x: shape.end.x - shape.start.x, y: shape.end.y - shape.start.y }
  if ((end.x - start.x) * along.x + (end.y - start.y) * along.y < 0) [start, end] = [end, start]
  const nowUp = above(start, end)
  if (nowUp.x * mirroredUp.x + nowUp.y * mirroredUp.y < 0) {
    const shift = CAP_HEIGHT * shape.fontSizeMm
    const move = (point: Point) => ({ x: point.x - nowUp.x * shift, y: point.y - nowUp.y * shift })
    start = move(start)
    end = move(end)
  }
  return { ...shape, start, end }
}

function mirrored(shape: Shape, axis: Axis): Shape {
  if (shape.type === 'text') return mirrorText(shape, axis)
  const copy = { ...mirrorShape(shape, axis.start, axis.end), id: shape.id }
  if (copy.type === 'ellipse' || shape.type === 'ellipse') return copy
  return {
    ...copy,
    start: onAxis(shape.start, axis) ? shape.start : copy.start,
    end: onAxis(shape.end, axis) ? shape.end : copy.end,
  }
}

function mirroredHole(hole: StitchHole, axis: Axis): StitchHole {
  const axisDeg = (Math.atan2(axis.end.y - axis.start.y, axis.end.x - axis.start.x) * 180) / Math.PI
  return {
    ...hole,
    point: mirrorPoint(hole.point, axis.start, axis.end),
    angleDeg: 2 * axisDeg - hole.angleDeg,
    // A slanted slit leans the other way in a mirror.
    ...(hole.tiltDeg ? { tiltDeg: -hole.tiltDeg } : {}),
    ...(hole.sourceStitchIn ? { sourceStitchIn: mirrorPoint(hole.sourceStitchIn, axis.start, axis.end) } : {}),
    ...(hole.sourceStitchOut ? { sourceStitchOut: mirrorPoint(hole.sourceStitchOut, axis.start, axis.end) } : {}),
  }
}

/** Mirrors shapes and their stitch holes: as a copy, or in place when `keep` is false. */
export function mirrorEdit(shapes: Shape[], stitchHoles: StitchHole[], axis: Axis, keep: boolean): EditResult & { holes: StitchHole[]; copyOf: ReadonlyMap<string, string> } {
  // A line lying on the axis is its own mirror image.
  const moving = keep
    ? shapes.filter((shape) => shape.type !== 'line' || !onAxis(shape.start, axis) || !onAxis(shape.end, axis))
    : shapes
  const results = moving.map((shape) => mirrored(shape, axis))
  const movingIds = new Set(moving.map((shape) => shape.id))
  const holes = stitchHoles.filter((hole) => movingIds.has(hole.shapeId)).map((hole) => mirroredHole(hole, axis))
  if (!keep) {
    return { ok: results.length > 0, message: `Mirror ${plural(results.length, 'shape')}`, created: [], updated: results, removedIds: new Set(), holes, copyOf: new Map() }
  }
  const newId = new Map(moving.map((shape) => [shape.id, uid()]))
  const groups = new Map<string, string>()
  const chains = new Map<string, string>()
  const renamed = (map: Map<string, string>, id: string) => {
    if (!map.has(id)) map.set(id, uid())
    return map.get(id)
  }
  return {
    ok: results.length > 0,
    message: `Add ${plural(results.length, 'mirrored shape')}`,
    created: results.map((shape) => ({
      ...shape,
      id: newId.get(shape.id)!,
      ...(shape.groupId ? { groupId: renamed(groups, shape.groupId) } : {}),
    })),
    updated: [],
    removedIds: new Set(),
    copyOf: newId,
    holes: holes.map((hole) => ({
      ...hole,
      id: uid(),
      shapeId: newId.get(hole.shapeId)!,
      ...(hole.chainId ? { chainId: renamed(chains, hole.chainId) } : {}),
      // The copy is sewn to nothing yet.
      interfaceId: undefined,
      connectionId: undefined,
      pairedHoleId: undefined,
    })),
  }
}

function axisLine(axis: Axis, id: string): LineShape {
  return { id, type: 'line', layerId: '', lineTypeId: '', start: axis.start, end: axis.end }
}

/** Mirror: take some lines, then a line to mirror across, or two points when no line is there. */
export function aimMirror(context: PointingContext): PointingAim {
  const { point, picks, reachMm, preferences } = context
  const keep = preferences.mirrorKeep
  const usable = keep ? context.shapes : context.editable
  const near = point ? pickNearestShape(context.shapes, point, reachMm)?.shape ?? null : null

  if (context.selectedShapeIds.length === 0) {
    if (!near) return { message: 'Click the lines to mirror' }
    const run = connectedRunIds(context.shapes, near)
    return {
      message: `Take ${plural(run.length, 'joined line')}`,
      marked: context.shapes.filter((shape) => run.includes(shape.id)),
      select: run,
    }
  }

  const selected = new Set(context.selectedShapeIds)
  const moving = usable.filter((shape) => selected.has(shape.id))
  if (moving.length === 0) return { message: 'The selection is locked' }

  const finish = (axis: Axis, id: string): PointingAim => {
    const line = axisLine(axis, id)
    const edit = mirrorEdit(moving, context.stitchHoles, axis, keep)
    if (!edit.ok) return { message: 'Everything selected lies on that line', marked: [line] }
    return {
      message: edit.message,
      preview: [...edit.created, ...edit.updated],
      previewHoles: edit.holes,
      marked: [line],
      done: `${keep ? 'Mirrored copy' : 'Mirrored'}: ${plural(edit.created.length + edit.updated.length, 'shape')}`,
      change: {
        shapes: (previous) => applyEditResult(previous, edit),
        stitchHoles: (previous) => {
          if (keep) return edit.holes.length > 0 ? [...previous, ...edit.holes] : previous
          const updated = new Map(edit.holes.map((hole) => [hole.id, hole]))
          return previous.map((hole) => updated.get(hole.id) ?? hole)
        },
        // Moved lines take their dimensions along by themselves; copies need their own.
        ...(keep ? { dimensionLines: (previous) => [...previous, ...copyDimensions(previous, edit.copyOf, { place: (at) => mirrorPoint(at, axis.start, axis.end) })] } : {}),
      },
    }
  }

  if (!point || !context.snapped) return { message: 'Click a line to mirror across, or two points' }

  // Being right at an end means the point, so the two ends of an open outline can be the axis.
  const ends = context.shapes.flatMap((shape) => shapeEnds(shape) ?? [])
  const end = ends.reduce<Point | null>((best, candidate) => {
    const gap = distance(candidate, point)
    return gap <= reachMm * 0.6 && (!best || gap < distance(best, point)) ? candidate : best
  }, null)

  if (picks.length > 0) {
    const from = picks[0].point
    const to = end ?? context.snapped
    if (distance(from, to) < 0.1) return { message: 'Click the second point of the mirror line' }
    return finish({ start: from, end: to }, 'mirror-axis')
  }

  if (!end) {
    const folds = context.foldLines.map((fold) => axisLine(fold, fold.id))
    const straight = [...context.shapes.filter((shape): shape is LineShape => shape.type === 'line'), ...folds]
    const line = pickNearestShape(straight, point, reachMm)?.shape as LineShape | undefined
    if (line && distance(line.start, line.end) >= 0.1) return finish(line, line.id)
    if (near) return { message: 'A mirror line has to be straight. Click two points instead' }
  }
  return {
    message: end ? 'Mirror line starts at this end; click a second point next' : 'Click a line to mirror across, or two points',
    pick: { point: end ?? context.snapped, shapeId: null },
  }
}
