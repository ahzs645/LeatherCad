import { BufferGeometry, Float32BufferAttribute } from 'three'
import { describe, expect, it } from 'vitest'
import type { LeatherCover } from '../ops/leather-cover'
import { createColorLeather } from '../ops/leather-image-fill-ops'
import { coversByBody, fitSkin, type LeatherBody } from './leather-skins'

const box = (x: number, y: number, width: number, height: number) => [
  { x, y }, { x: x + width, y }, { x: x + width, y: y + height }, { x, y: y + height },
]
const panel: LeatherBody = { key: 'panel', polygon: box(0, 0, 100, 60), shapeIds: ['p1', 'p2'] }
const pocket: LeatherBody = { key: 'pocket', polygon: box(10, 10, 40, 30), shapeIds: ['q1', 'q2'] }
const cover = (name: string, whole: boolean, shapeIds: string[], polygon: ReturnType<typeof box>): LeatherCover => ({
  fill: createColorLeather(name, '#9c6b3f'),
  whole,
  area: { id: name, polygon, shapeIds, area: 1, at: { x: (polygon[0].x + polygon[2].x) / 2, y: (polygon[0].y + polygon[2].y) / 2 }, outline: null },
})

describe('leather on the model', () => {
  it('puts an outline’s leather on the piece cut along it, not on one drawn over it', () => {
    const result = coversByBody([cover('whole', true, ['p1', 'p2'], panel.polygon)], [panel, pocket])
    expect([...result.keys()]).toEqual(['panel'])
  })

  it('puts part of a pocket on the pocket and part of the panel on the panel', () => {
    const covers = [cover('in pocket', false, ['q1', 'line'], box(10, 10, 20, 30)), cover('beside it', false, ['p1', 'line'], box(60, 0, 40, 60))]
    const result = coversByBody(covers, [panel, pocket])
    expect(result.get('pocket')?.map((entry) => entry.fill.name)).toEqual(['in pocket'])
    expect(result.get('panel')?.map((entry) => entry.fill.name)).toEqual(['beside it'])
  })

  it('puts an outline that is no piece on the piece around it', () => {
    expect([...coversByBody([cover('patch', true, ['z'], box(70, 20, 10, 10))], [panel, pocket]).keys()]).toEqual(['panel'])
    expect(coversByBody([cover('elsewhere', true, ['z'], box(300, 0, 10, 10))], [panel, pocket]).size).toBe(0)
  })

  it('maps pattern millimetres onto the picture, top edge up', () => {
    const geometry = new BufferGeometry()
    geometry.setAttribute('uv1', new Float32BufferAttribute([10, 20, 110, 70, 60, 45], 2))
    fitSkin(geometry, { box: { minX: 10, minY: 20, width: 100, height: 50 } })
    expect([...geometry.getAttribute('uv').array]).toEqual([0, 1, 1, 0, 0.5, 0.5])
  })
})
