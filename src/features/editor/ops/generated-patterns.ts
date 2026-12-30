import { matchRigid } from '@atelier/geometry'
import type { Point, Shape, SketchGroup, StitchHole } from '../cad/cad-types'
import { cleanValues, generatePattern, generatorOf, generatorParams, type Generator, type GeneratorValues } from './generator-fields'
import { computeBoundsFromShapes } from './pattern-ops'
import { mapShapePoints } from './shape-selection-ops'

export type GeneratedPattern = {
  group: SketchGroup
  generator: Generator
  values: GeneratorValues
  /** What an update takes away. */
  shapeIds: Set<string>
  /** Why an update would lose work, or null when the pattern is as it was made. */
  changed: { shapes: number; stitchHoles: number } | null
  layerId: string
  lineTypeId: string
  place: (point: Point) => Point
}

/** The points that make up a shape, in the order the generators give them. */
function pointsOf(shape: Shape): Point[] {
  if (shape.type === 'line') return [shape.start, shape.end]
  if (shape.type === 'arc') return [shape.start, shape.mid, shape.end]
  if (shape.type === 'bezier') return [shape.start, shape.control, shape.end]
  return []
}

/**
 * Compares a generated pattern with a fresh one from the same settings. Moving,
 * turning or mirroring it as a whole is no change: the update goes to the same place.
 */
export function readGeneratedPattern(group: SketchGroup, shapes: Shape[], stitchHoles: StitchHole[]): GeneratedPattern | null {
  const generator = generatorOf(group.generator?.type ?? '')
  const members = shapes.filter((shape) => shape.groupId === group.id)
  if (!generator || members.length === 0) return null
  const values = cleanValues(generator, group.generator?.values)
  const fresh = generatePattern(generator.type, generatorParams(generator.type, values, '', '')).shapes
  const match = matchRigid(fresh.map(pointsOf), members.map(pointsOf), 0.002)
  const found = (match?.pairs ?? []).filter(([from, to]) => fresh[from].type === members[to].type).map(([, to]) => members[to])
  const whole = found.length === fresh.length
  const kept = whole ? found : members
  const shapeIds = new Set(kept.map((shape) => shape.id))
  const holes = stitchHoles.filter((hole) => shapeIds.has(hole.shapeId)).length
  const style = found[0] ?? members[0]
  const restyled = kept.filter((shape) => shape.lineTypeId !== style.lineTypeId || shape.layerId !== style.layerId).length
  const changedShapes = whole ? restyled : Math.max(1, fresh.length - found.length, members.length - found.length)
  return {
    group,
    generator,
    values,
    shapeIds,
    changed: changedShapes > 0 || holes > 0 ? { shapes: changedShapes, stitchHoles: holes } : null,
    layerId: style.layerId,
    lineTypeId: style.lineTypeId,
    place: match && found.length > 0 ? match.transform : centredOn(fresh, members),
  }
}

/** For a pattern of which nothing is left as it was: at least the same spot. */
function centredOn(fresh: Shape[], members: Shape[]): (point: Point) => Point {
  const [from, to] = [computeBoundsFromShapes(fresh), computeBoundsFromShapes(members)]
  if (!from || !to) return (point) => point
  const dx = (to.minX + to.maxX - from.minX - from.maxX) / 2
  const dy = (to.minY + to.maxY - from.minY - from.maxY) / 2
  return (point) => ({ x: point.x + dx, y: point.y + dy })
}

/**
 * Puts newly made shapes where the old pattern was. Shapes that play the same
 * part keep their id, so dimensions and pieces on them stay with them.
 */
export function updateGeneratedPattern(pattern: GeneratedPattern, made: Shape[], shapes: Shape[]): Shape[] {
  const old = shapes.filter((shape) => pattern.shapeIds.has(shape.id))
  const ids = new Map<number, string>()
  let front = 0
  while (front < made.length && front < old.length && made[front].type === old[front].type) {
    ids.set(front, old[front].id)
    front += 1
  }
  for (let back = 1; back <= Math.min(made.length, old.length) - front; back += 1) {
    const [next, was] = [made[made.length - back], old[old.length - back]]
    if (next.type !== was.type) break
    ids.set(made.length - back, was.id)
  }
  const placed = made.map((shape, index): Shape => ({
    ...mapShapePoints(shape, pattern.place),
    id: ids.get(index) ?? shape.id,
    layerId: pattern.layerId,
    lineTypeId: pattern.lineTypeId,
    groupId: pattern.group.id,
  }))
  const at = Math.max(0, shapes.findIndex((shape) => pattern.shapeIds.has(shape.id)))
  const rest = shapes.filter((shape) => !pattern.shapeIds.has(shape.id))
  return [...rest.slice(0, at), ...placed, ...rest.slice(at)]
}
