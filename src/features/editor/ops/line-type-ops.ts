import type { Layer, LineType, Shape, SketchGroup } from '../cad/cad-types'
import { createDefaultLineTypes } from '../cad/line-types'
import { constraintCurveLength } from '../solver/constraint-geometry'
import { lockedShapeIds } from './piece-change'

export function countShapesByLineType(shapes: Shape[]) {
  const counts: Record<string, number> = {}
  for (const shape of shapes) {
    counts[shape.lineTypeId] = (counts[shape.lineTypeId] ?? 0) + 1
  }
  return counts
}

/** The selected shapes a line type can be given to: all but the locked ones. */
export function shapesToRestyle(shapes: Shape[], selectedIds: readonly string[], layers: Layer[], groups: SketchGroup[]): Set<string> {
  if (selectedIds.length === 0) return new Set()
  const locked = lockedShapeIds(shapes, layers, groups)
  return new Set(selectedIds.filter((id) => !locked.has(id)))
}

export function applyLineTypeToShapeIds(shapes: Shape[], shapeIds: ReadonlySet<string>, lineTypeId: string) {
  if (!shapes.some((shape) => shapeIds.has(shape.id) && shape.lineTypeId !== lineTypeId)) return shapes
  return shapes.map((shape) => (shapeIds.has(shape.id) ? { ...shape, lineTypeId } : shape))
}

/** Line types of this kind that can be selected: on a layer that is shown, and not locked. */
export function selectableOfType(shapes: Shape[], lineTypeId: string, layers: Layer[], groups: SketchGroup[]): string[] {
  const hidden = new Set(layers.filter((layer) => !layer.visible).map((layer) => layer.id))
  const locked = lockedShapeIds(shapes, layers, groups)
  return shapes.filter((shape) => shape.lineTypeId === lineTypeId && !hidden.has(shape.layerId) && !locked.has(shape.id)).map((shape) => shape.id)
}

/** The line type as a new document has it, shown or hidden as it is now. Ones from another file stay. */
export function resetLineType(lineType: LineType): LineType {
  const fresh = createDefaultLineTypes().find((entry) => entry.id === lineType.id)
  return fresh ? { ...fresh, visible: lineType.visible } : lineType
}

/** What it was named, without the number in front and without "Custom", which says nothing. */
export function lineTypeName({ name }: Pick<LineType, 'name'>): string {
  const plain = name.replace(/^\d+\s*-\s*/, '').trim()
  return plain === 'Custom' ? '' : plain
}

const ROLE_NAMES: Record<LineType['role'], string> = { cut: 'Cut line', stitch: 'Stitch line', fold: 'Fold line', guide: 'Guide line', mark: 'Mark' }
export const LINE_TYPE_ROLES = Object.entries(ROLE_NAMES) as [LineType['role'], string][]

/** Which numbers the shapes have in the palette, and how long their lines are together. Text has no length. */
export function lineTypesOf(shapes: readonly Shape[], lineTypes: readonly LineType[]) {
  const used = new Set(shapes.map((shape) => shape.lineTypeId))
  return {
    numbers: lineTypes.flatMap((lineType, index) => (used.has(lineType.id) ? [index + 1] : [])),
    lengthMm: shapes.reduce((sum, shape) => sum + (shape.type === 'text' ? 0 : constraintCurveLength(shape, 1e-3)), 0),
  }
}
