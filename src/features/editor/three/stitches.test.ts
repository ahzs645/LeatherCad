import { Group, InstancedMesh, Matrix4, MeshStandardMaterial, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import type { StitchHole } from '../cad/cad-types'
import { addSewing, stitchEnds } from './stitches'

const hole = (x: number, over: Partial<StitchHole> = {}): StitchHole => ({ id: `hole-${x}`, shapeId: 'row', point: { x, y: 0 }, angleDeg: 0, holeType: 'round', diameterMm: 1, sequence: x, ...over })
const slit = (x: number, tiltDeg: number) => hole(x, { holeType: 'slit', heightMm: 2, tiltDeg })
const row = [0, 3, 6, 9].map((x) => hole(x))

describe('a sewn row', () => {
  it('has thread in every gap, on either face', () => {
    for (const side of [1, -1] as const) expect(stitchEnds(row, side, 0.6)).toEqual([0, 3, 6].map((x) => [{ x, y: 0 }, { x: x + 3, y: 0 }]))
  })

  it('has none where the row stops and goes on elsewhere', () => {
    expect(stitchEnds([...row, hole(30), hole(33)], 1, 0.6)).toHaveLength(4)
    expect(stitchEnds([hole(0)], 1, 0.6)).toEqual([])
  })

  it('lies aslant through slits, all the same way, and less so on the back', () => {
    const rise = (side: 1 | -1, tiltDeg: number) => stitchEnds([0, 3, 6].map((x) => slit(x, tiltDeg)), side, 0.5).map(([from, to]) => (to.y - from.y) / (to.x - from.x))
    const [first, second] = rise(1, 45)
    expect(Math.abs(first)).toBeGreaterThan(0.2)
    expect(second).toBeCloseTo(first)
    expect(rise(1, -45)[0]).toBeCloseTo(-first)
    expect(Math.abs(rise(-1, 45)[0])).toBeLessThan(Math.abs(first) / 2)
  })

  it('faces outwards, so that it is seen', () => {
    const group = new Group()
    const surface = { at: ({ x, y }: { x: number; y: number }, over: number) => new Vector3(x, over, y), up: () => new Vector3(0, 1, 0) }
    addSewing(group, [{ id: 'row', holes: row }], { surface, side: 1, scale: 1, thread: new MeshStandardMaterial(), hole: new MeshStandardMaterial(), name: 'row' })
    const { geometry } = group.children.find((child): child is InstancedMesh => child.name === 'row-row')!
    const [position, normal, index] = [geometry.getAttribute('position'), geometry.getAttribute('normal'), geometry.getIndex()!]
    for (let at = 0; at < index.count; at += 3) {
      const [a, b, c] = [0, 1, 2].map((corner) => new Vector3().fromBufferAttribute(position, index.getX(at + corner)))
      const facing = b.clone().sub(a).cross(c.clone().sub(a))
      expect(facing.dot(new Vector3().fromBufferAttribute(normal, index.getX(at)))).toBeGreaterThan(0)
    }
  })

  it('is as thick as the thread, and as goes with the stitches when nothing is said', () => {
    const across = (threadMm?: number) => {
      const group = new Group()
      const surface = { at: ({ x, y }: { x: number; y: number }, over: number) => new Vector3(x, over, y), up: () => new Vector3(0, 1, 0) }
      addSewing(group, [{ id: 'row', holes: row }], { surface, side: 1, scale: 1, threadMm, thread: new MeshStandardMaterial(), hole: new MeshStandardMaterial(), name: 'row' })
      const thread = group.children.find((child): child is InstancedMesh => child.name === 'row-row')!
      expect(thread.count).toBe(3)
      const matrix = new Matrix4()
      thread.getMatrixAt(0, matrix)
      return new Vector3().setFromMatrixScale(matrix).x * 2
    }
    expect(across(0.8)).toBeCloseTo(0.8)
    expect(across()).toBeCloseTo(0.55)
  })
})
