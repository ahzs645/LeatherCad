import type { LineType, Shape, TextShape } from '../cad/cad-types'

/** Text that is pressed into the leather. On guide lines it only says something about the pattern. */
export function stampedTexts(shapes: readonly Shape[], lineTypes: readonly LineType[]): TextShape[] {
  const guides = new Set(lineTypes.filter(({ role }) => role === 'guide').map(({ id }) => id))
  return shapes.filter((shape): shape is TextShape => shape.type === 'text' && shape.text.trim() !== '' && !guides.has(shape.lineTypeId))
}
