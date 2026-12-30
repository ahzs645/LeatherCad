import { describe, expect, it } from 'vitest'
import type { Shape, SketchGroup, StitchHole } from '../cad/cad-types'
import { parseSketchGroup } from '../editor-parsers'
import { editorDocumentReducer } from '../state/providers/EditorDocumentStateProvider'
import type { EditorDocumentState } from '../state/editor-domain-types'
import { copyGenerated, generatedGroupOf, pasteGenerated } from './generated-groups'
import { readGeneratedPattern, updateGeneratedPattern } from './generated-patterns'
import { generatePattern, generatorParams, GENERATORS, standardValues, type GeneratorValues } from './generator-fields'
import { mapShapePoints } from './shape-selection-ops'

const strap = GENERATORS[0]
const make = (changes: GeneratorValues = {}) => generatePattern(strap.type, generatorParams(strap.type, { ...standardValues(strap), ...changes }, 'l', 'c')).shapes.map((shape): Shape => ({ ...shape, groupId: 'g' }))
const group: SketchGroup = { id: 'g', name: 'Watch Strap', layerId: 'l', visible: true, locked: false, generator: { type: strap.type, values: standardValues(strap) } }
const turned = (shapes: Shape[]) => shapes.map((shape) => mapShapePoints(shape, ({ x, y }) => ({ x: 50 - y, y: x + 20 })))
const read = (shapes: Shape[], holes: StitchHole[] = []) => readGeneratedPattern(group, shapes, holes)!
const other: Shape = { id: 'other', type: 'line', layerId: 'l', lineTypeId: 'c', start: { x: 0, y: 0 }, end: { x: 9, y: 0 } }

describe('generated patterns', () => {
  it('puts the new pattern where the old one was moved and turned to', () => {
    const old = turned(make())
    const pattern = read([other, ...old])
    expect(pattern.changed).toBeNull()
    const next = updateGeneratedPattern(pattern, make({ lugInnerWidth: 30, holeCount: 3 }), [other, ...old, { ...other, id: 'last' }])
    expect([next[0].id, next.at(-1)?.id]).toEqual(['other', 'last'])
    const expected = turned(make({ lugInnerWidth: 30, holeCount: 3 }))
    expect(next).toHaveLength(expected.length + 2)
    expected.forEach((shape, index) => {
      const was = shape as Extract<Shape, { type: 'line' }>
      const is = next[index + 1] as Extract<Shape, { type: 'line' }>
      expect(is.start.x).toBeCloseTo(was.start.x, 2)
      expect(is.end.y).toBeCloseTo(was.end.y, 2)
    })
  })

  it('keeps the id of a shape that plays the same part', () => {
    const old = make()
    const next = updateGeneratedPattern(read(old), make({ holeCount: 3, lugInnerWidth: 26 }), old)
    expect(next.slice(0, 7).map(({ id }) => id)).toEqual(old.slice(0, 7).map(({ id }) => id))
    // The keeper comes last, after however many holes.
    expect(next.slice(-4).map(({ id }) => id)).toEqual(old.slice(-4).map(({ id }) => id))
    expect(new Set(next.map(({ id }) => id)).size).toBe(next.length)
  })

  it('notices changes by hand, and what sits on the shapes', () => {
    const old = make()
    expect(read(old.slice(1)).changed).toEqual({ shapes: 1, stitchHoles: 0 })
    expect(read(old.map((shape, index) => (index === 3 ? { ...shape, lineTypeId: 'mark' } : shape))).changed).toEqual({ shapes: 1, stitchHoles: 0 })
    expect(read(old, [{ id: 'h', shapeId: old[2].id } as StitchHole]).changed).toEqual({ shapes: 0, stitchHoles: 1 })
    const longer = old.map((shape, index) => (index === 0 && shape.type === 'line' ? { ...shape, end: { x: 3, y: 3 } } : shape))
    expect(read(turned(longer)).changed?.shapes).toBe(1)
    // Scaled: nothing is left as it was made, but the place is still known.
    const scaled = read(old.map((shape) => mapShapePoints(shape, ({ x, y }) => ({ x: x * 2 + 500, y: y * 2 }))))
    expect(scaled.changed?.shapes).toBe(old.length)
    expect(scaled.place({ x: 0, y: 0 }).x).toBeGreaterThan(500)
  })

  it('leaves alone what was added to its group', () => {
    const old = make()
    const extra = { ...other, groupId: 'g' }
    const pattern = read([...old, extra])
    expect(pattern.changed).toBeNull()
    expect(updateGeneratedPattern(pattern, make(), [...old, extra]).at(-1)).toBe(extra)
  })

  it('reads its settings back from a file, and drops what is not a setting', () => {
    expect(parseSketchGroup(JSON.parse(JSON.stringify(group)))?.generator).toEqual(group.generator)
    expect(parseSketchGroup({ ...group, generator: { type: 'watch-strap', values: { holeCount: 3, odd: { a: 1 } } } })?.generator).toEqual({ type: 'watch-strap', values: { holeCount: 3 } })
    expect(parseSketchGroup({ ...group, generator: 'x' })).not.toHaveProperty('generator')
    expect(readGeneratedPattern({ ...group, generator: { type: 'gone', values: {} } }, make(), [])).toBeNull()
  })

  it('gives a copy of the whole pattern a group of its own, and a copy of a part none', () => {
    const shapes = [...make(), other]
    const whole = copyGenerated(shapes, new Set(shapes.map(({ id }) => id)), [group])
    const pasted = pasteGenerated(whole.shapes.map((shape) => ({ ...shape, id: `${shape.id}2` })), whole.groups)
    expect(pasted.groups).toHaveLength(1)
    expect(pasted.groups[0].id).not.toBe('g')
    expect(pasted.groups[0].generator).toEqual(group.generator)
    expect(generatedGroupOf(pasted.shapes.slice(0, -1), pasted.groups)).toBe(pasted.groups[0])
    const part = copyGenerated(shapes, new Set([shapes[0].id]), [group])
    expect(part.groups).toEqual([])
    expect(part.shapes[0].groupId).toBeUndefined()
  })

  it('drops the group with its last shape and moves it to another layer with all of them', () => {
    const shapes = make()
    const state = { shapes, sketchGroups: [group], foldLines: [], hardwareMarkers: [], dimensionLines: [], faceJoins: [] } as unknown as EditorDocumentState
    expect(editorDocumentReducer(state, { type: 'shapes', value: (all) => all.slice(1) }).sketchGroups).toBe(state.sketchGroups)
    expect(editorDocumentReducer(state, { type: 'shapes', value: () => [] }).sketchGroups).toEqual([])
    expect(editorDocumentReducer(state, { type: 'shapes', value: (all) => all.map((shape) => ({ ...shape, layerId: 'm' })) }).sketchGroups[0].layerId).toBe('m')
  })
})
