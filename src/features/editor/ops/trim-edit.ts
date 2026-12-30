import { uid } from '../cad/cad-geometry'
import type { Point, Shape, StitchHole } from '../cad/cad-types'
import type { EditResult } from './edit-commands'
import { contactsAlong, nearestOnShape, shapeSection } from './geometry/shape-intersections'
import { pickNearestShape } from './shape-picking'

export type TrimResult = EditResult & {
  /** The part that goes, for showing it before the click. */
  cut: Shape | null
}

/** Remove the part under the pointer, from one crossing to the next. */
export function trimEdit(shapes: Shape[], editable: Shape[], point: Point, pickRadiusMm: number): TrimResult {
  const none = (message: string): TrimResult => ({ ok: false, message, created: [], updated: [], removedIds: new Set(), cut: null })
  const shape = pickNearestShape(editable.filter((entry) => entry.type !== 'text'), point, pickRadiusMm)?.shape
  if (!shape) return none('Point at the part to remove')
  const at = nearestOnShape(shape, point).t
  const contacts = contactsAlong(shape, shapes)
  const result = (cut: Shape, kept: Shape[], message: string): TrimResult => ({
    ok: true,
    message,
    cut,
    updated: kept.slice(0, 1),
    created: kept.slice(1).map((part) => ({ ...part, id: uid() })),
    removedIds: new Set(kept.length === 0 ? [shape.id] : []),
  })

  if (shape.type === 'ellipse' && Math.abs(shape.sweepDeg) >= 360 - 1e-6) {
    if (contacts.length < 2) return result(shape, [], 'Removes the whole shape: nothing crosses it twice')
    const before = contacts.filter((t) => t <= at).at(-1) ?? contacts[contacts.length - 1] - 1
    const after = contacts.find((t) => t > at) ?? contacts[0] + 1
    return result(shapeSection(shape, before, after), [shapeSection(shape, after, before + 1)], 'Removes the part between two crossings')
  }

  const inside = contacts.filter((t) => t > 1e-6 && t < 1 - 1e-6)
  const before = inside.filter((t) => t <= at).at(-1) ?? 0
  const after = inside.find((t) => t > at) ?? 1
  if (before === 0 && after === 1) return result(shape, [], 'Removes the whole shape: nothing crosses it')
  const kept = [
    ...(before > 0 ? [shapeSection(shape, 0, before)] : []),
    ...(after < 1 ? [shapeSection(shape, after, 1)] : []),
  ]
  return result(shapeSection(shape, before, after), kept, kept.length === 2 ? 'Removes the part between two crossings' : 'Removes the end up to the crossing')
}

/** Holes on the part that goes, go with it; the rest stay with the piece of line they are on. */
export function trimStitchHoles(holes: StitchHole[], trim: TrimResult): StitchHole[] {
  if (!trim.cut) return holes
  const cut = trim.cut
  const kept = [...trim.updated, ...trim.created]
  return holes.flatMap((hole) => {
    if (hole.shapeId !== cut.id) return [hole]
    const nearest = kept
      .map((shape) => ({ shape, distance: nearestOnShape(shape, hole.point).distance }))
      .sort((a, b) => a.distance - b.distance)[0]
    if (!nearest || nearest.distance > nearestOnShape(cut, hole.point).distance + 1e-6) return []
    return [nearest.shape.id === hole.shapeId ? hole : { ...hole, shapeId: nearest.shape.id }]
  })
}
