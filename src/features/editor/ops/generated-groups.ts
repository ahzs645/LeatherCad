import { uid } from '../cad/cad-geometry'
import type { Shape, SketchGroup } from '../cad/cad-types'

/** The generated pattern that all of these shapes belong to, if there is one. */
export function generatedGroupOf(selected: Shape[], groups: SketchGroup[]): SketchGroup | null {
  const id = selected[0]?.groupId
  if (!id || selected.some((shape) => shape.groupId !== id)) return null
  return groups.find((group) => group.id === id && group.generator) ?? null
}

/** The group of a generated pattern goes when its last shape does, and to another layer along with all of them. */
export function followGeneratedGroups(groups: SketchGroup[], before: Shape[], after: Shape[]): SketchGroup[] {
  if (!groups.some((group) => group.generator)) return groups
  let changed = false
  const next = groups.flatMap((group) => {
    if (!group.generator) return [group]
    const members = after.filter((shape) => shape.groupId === group.id)
    if (members.length === 0) {
      const gone = before.some((shape) => shape.groupId === group.id) && !groups.some((other) => other.parentId === group.id || other.baseGroupId === group.id)
      changed ||= gone
      return gone ? [] : [group]
    }
    const { layerId } = members[0]
    if (layerId === group.layerId || members.some((shape) => shape.layerId !== layerId)) return [group]
    changed = true
    return [{ ...group, layerId }]
  })
  return changed ? next : groups
}

/** What of a selection can still be edited in its generator once copied: whole patterns. A part is copied as plain shapes. */
export function copyGenerated(shapes: Shape[], selected: ReadonlySet<string>, groups: SketchGroup[]): { shapes: Shape[]; groups: SketchGroup[] } {
  const copied = shapes.filter((shape) => selected.has(shape.id))
  const generated = groups.filter((group) => group.generator && copied.some((shape) => shape.groupId === group.id))
  const whole = generated.filter((group) => !shapes.some((shape) => shape.groupId === group.id && !selected.has(shape.id)))
  const parts = new Set(generated.filter((group) => !whole.includes(group)).map((group) => group.id))
  return {
    shapes: copied.map((shape) => (shape.groupId !== undefined && parts.has(shape.groupId) ? { ...shape, groupId: undefined } : shape)),
    groups: whole,
  }
}

/** Gives the copies of whole patterns groups of their own. */
export function pasteGenerated(copies: Shape[], groups: SketchGroup[]): { shapes: Shape[]; groups: SketchGroup[] } {
  const own = new Map(groups.map((group) => [group.id, uid()]))
  return {
    shapes: copies.map((shape) => ({ ...shape, groupId: own.get(shape.groupId ?? '') ?? shape.groupId })),
    groups: groups.flatMap((group): SketchGroup[] => {
      const first = copies.find((shape) => shape.groupId === group.id)
      return first ? [{ id: own.get(group.id)!, name: group.name, layerId: first.layerId, visible: true, locked: false, generator: group.generator }] : []
    }),
  }
}
