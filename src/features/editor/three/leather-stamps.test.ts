import { BufferGeometry, Float32BufferAttribute, MeshStandardMaterial } from 'three'
import { describe, expect, it } from 'vitest'
import type { LineType, TextShape } from '../cad/cad-types'
import { stampedTexts } from '../ops/stamped-text'
import type { LeatherBody } from './leather-skins'
import { stampMesh, textsByBody } from './leather-stamps'

const box = (x: number, y: number, width: number, height: number) => [{ x, y }, { x: x + width, y }, { x: x + width, y: y + height }, { x, y: y + height }]
const panel: LeatherBody = { key: 'panel', polygon: box(0, 0, 100, 60), shapeIds: [] }
const pocket: LeatherBody = { key: 'pocket', polygon: box(10, 10, 40, 30), shapeIds: [] }
const text = (id: string, x: number, y: number, more: Partial<TextShape> = {}): TextShape => ({
  id, type: 'text', layerId: 'l', lineTypeId: 'mark', start: { x, y }, end: { x: x + 10, y }, text: id, fontFamily: 'Arial', fontSizeMm: 5, transform: 'none', radiusMm: 0, sweepDeg: 0, ...more,
})
const lineTypes = [{ id: 'mark', role: 'mark' }, { id: 'note', role: 'guide' }] as LineType[]

describe('letters stamped into the leather', () => {
  it('are the texts that are not only notes on the pattern', () => {
    const texts = stampedTexts([text('AB', 0, 0), text('MAIN PANEL', 0, 0, { lineTypeId: 'note' }), text(' ', 0, 0)], lineTypes)
    expect(texts.map(({ id }) => id)).toEqual(['AB'])
  })

  it('are in the pocket they are drawn on, and not in the panel behind it', () => {
    const found = textsByBody([text('IN', 20, 25), text('OUT', 70, 30), text('AWAY', 300, 0)], [panel, pocket])
    expect(found.get('pocket')?.map(({ id }) => id)).toEqual(['IN'])
    expect(found.get('panel')?.map(({ id }) => id)).toEqual(['OUT'])
    expect(found.size).toBe(2)
  })

  it('are on the front only, the right way round, where there are any', () => {
    // A sheet seen from above, with the pattern running down the page: its top, its underside, and a part far from the letters.
    const corners = { a: [0, 0], b: [0, 10], c: [10, 0], far: [500, 500], further: [500, 510], furthest: [510, 500] } as const
    const faces = ['a', 'b', 'c', 'a', 'c', 'b', 'far', 'further', 'furthest'] as const
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(faces.flatMap((name) => [corners[name][0], 0, corners[name][1]]), 3))
    geometry.setAttribute('uv1', new Float32BufferAttribute(faces.flatMap((name) => [...corners[name]]), 2))
    const mesh = stampMesh(geometry, { material: new MeshStandardMaterial(), box: { minX: 0, minY: 0, width: 20, height: 20 } })!
    const position = (mesh.geometry as BufferGeometry).getAttribute('position')
    expect(position.count).toBe(3)
    expect([...position.array]).toEqual([0, 0, 0, 0, 0, 10, 10, 0, 0])
    expect((mesh.geometry as BufferGeometry).getAttribute('normal').getY(0)).toBeCloseTo(1)
    expect(stampMesh(geometry, { material: new MeshStandardMaterial(), box: { minX: 90, minY: 90, width: 5, height: 5 } })).toBeNull()
  })
})
