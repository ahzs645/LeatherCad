import { describe, expect, it } from 'vitest'
import type { Layer, Shape, SketchGroup } from '../cad/cad-types'
import { LINE_TYPE_STYLES, createDefaultLineTypes } from '../cad/line-types'
import { buildDxfFromShapes } from '../io/io-dxf'
import { importDxfDocument } from '../io/io-dxf-import'
import { applyLineTypeToShapeIds, lineTypeName, lineTypesOf, resetLineType, selectableOfType, shapesToRestyle } from './line-type-ops'

const line = (id: string, lineTypeId: string, more: Partial<Shape> = {}) =>
  ({ id, type: 'line', layerId: 'a', lineTypeId, start: { x: 0, y: 0 }, end: { x: 30, y: 40 }, ...more }) as Shape
const layers: Layer[] = [
  { id: 'a', name: 'A', visible: true, locked: false }, { id: 'b', name: 'B', visible: true, locked: true }, { id: 'c', name: 'C', visible: false, locked: false },
]
const groups: SketchGroup[] = []
const shapes = [line('1', 'x'), line('2', 'x', { locked: true }), line('3', 'x', { layerId: 'b' }), line('4', 'x', { layerId: 'c' }), line('5', 'y')]

describe('line types', () => {
  it('gives a line type to what is selected and not locked', () => {
    const targets = shapesToRestyle(shapes, ['1', '2', '3'], layers, groups)
    expect([...targets]).toEqual(['1'])
    const next = applyLineTypeToShapeIds(shapes, targets, 'y')
    expect(next.map(({ lineTypeId }) => lineTypeId)).toEqual(['y', 'x', 'x', 'x', 'y'])
    // Nothing to change is no change, so there is nothing to undo either.
    expect(applyLineTypeToShapeIds(next, targets, 'y')).toBe(next)
  })

  it('selects only what can be seen and edited', () => {
    expect(selectableOfType(shapes, 'x', layers, groups)).toEqual(['1'])
  })

  it('names the line types of a selection and measures it, text left out', () => {
    const lineTypes = createDefaultLineTypes()
    const text = { ...line('t', lineTypes[2].id), type: 'text', text: 'Hi' } as Shape
    expect(lineTypesOf([line('1', lineTypes[8].id), line('2', lineTypes[0].id), text], lineTypes)).toEqual({ numbers: [1, 3, 9], lengthMm: 100 })
  })

  it('shows a name without its number, and none where nobody gave one', () => {
    expect(['2 - Green Solid', '14 - Custom', 'Pocket edge'].map((name) => lineTypeName({ name }))).toEqual(['Green Solid', '', 'Pocket edge'])
  })

  it('resets how one looks, not whether it is shown, and leaves imported ones alone', () => {
    const fresh = createDefaultLineTypes()[1]
    expect(resetLineType({ ...fresh, name: 'Mine', color: '#123456', visible: false })).toEqual({ ...fresh, visible: false })
    const imported = { ...fresh, id: 'from-dxf', color: '#123456' }
    expect(resetLineType(imported)).toBe(imported)
  })

  it.each(LINE_TYPE_STYLES)('keeps the %s style through a DXF file', (style) => {
    const lineType = { ...createDefaultLineTypes()[0], id: 'x', style }
    const { lineTypes } = importDxfDocument(buildDxfFromShapes([line('1', 'x')], { version: 'r2004', layers, lineTypes: [lineType] }).content)
    expect(lineTypes.map((entry) => entry.style)).toContain(style)
  })
})
