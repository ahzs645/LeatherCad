import { Box3, Mesh, Vector3, type BufferGeometry } from 'three'
import { describe, expect, it } from 'vitest'
import { buildWalletPattern } from './pattern'
import { walletAssembly } from './preview-assembly'
import { exportWalletGlb } from './preview-glb'
import { createWalletModel } from './preview-model'
import { walletDefaults } from './spec'

describe.each(['trifold', 'book'] as const)('%s wallet preview', (design) => {
  const spec = walletDefaults(design)
  const doc = buildWalletPattern(spec)
  it('binds every cut, thread and fastener to a single moving part', () => {
    const model = createWalletModel(doc, spec, false)
    try {
      expect(model.group.children.map(({ userData }) => userData.pieceId as string)).toEqual(doc.patternPieces!.map(p => p.id))
      for (const pose of [{ open: 0 }, { open: 0.5 }, { open: 1 }, { page: 1 }, { pocket: 1 }, { explode: 1 }]) {
        model.pose(pose)
        const bounds = new Box3().setFromObject(model.group)
        if (pose.open === 0) {
          const size = bounds.getSize(new Vector3())
          // The book's tab goes round one edge.
          expect(size.x).toBeCloseTo(spec.widthMm + (design === 'book' ? 1.03 : 0), 1)
          // The crease-to-crease height excludes both outside bends and raised thread.
          const radius = (design === 'book' ? 4.25 : 2.5) * spec.thicknessMm
          const outside = spec.heightMm + (4 - Math.PI) * radius + spec.thicknessMm
          expect(size.z).toBeGreaterThanOrEqual(outside - 0.01)
          expect(size.z).toBeLessThan(outside + 0.8)
        }
        const meshes: string[] = []
        model.group.traverse((item) => {
          if (!(item instanceof Mesh)) return
          meshes.push(item.name)
          const normal = (item.geometry as BufferGeometry).getAttribute('normal')
          const vec = new Vector3()
          let maxDeviation = 0
          for (let i = 0; i < normal.count; i++) {
            maxDeviation = Math.max(maxDeviation, Math.abs(vec.fromBufferAttribute(normal, i).length() - 1))
          }
          expect(maxDeviation, item.name).toBeLessThan(0.001)
          const box = new Box3().setFromObject(item)
          expect(box.isEmpty()).toBe(false)
          expect(box.max.length()).toBeLessThan(400)
        })
        expect(meshes.filter((name) => name.endsWith('stitching'))).toHaveLength(doc.patternPieces!.length)
        expect(meshes).toHaveLength(doc.patternPieces!.length * 2 + 4)
      }
    } finally {
      model.dispose()
    }
  })

  it.each(['left', 'right'] as const)('keeps both pairs of snaps coaxial on the %s-handed design', (hand) => {
    const config = { ...spec, hand }
    const pattern = buildWalletPattern(config)
    const pose = walletAssembly(pattern, config, { open: 0 })
    for (const name of ['outer', 'pouch']) {
      const [stud, socket] = ['stud', 'socket'].map((half) => {
        const marker = pattern.hardwareMarkers!.find((m) => m.id === name + '-' + half)!
        const piece = pattern.patternPieces!.find((p) => p.layerId === marker.layerId)!
        return pose.part(piece.id).project(marker.point.x, 0, marker.point.y, new Vector3())
      })
      expect(stud.x).toBeCloseTo(socket.x)
      expect(stud.z).toBeCloseTo(socket.z)
      expect(stud.y).toBeGreaterThan(socket.y)
    }
  })

  it('embeds an inspectable metre-scaled scene and omits source media from GLB', async () => {
    const binary = await exportWalletGlb(doc, spec, { open: 0 })
    const view = new DataView(binary)
    expect(view.getUint32(0, true)).toBe(0x46546c67)
    expect(view.getUint32(4, true)).toBe(2)
    expect(view.getUint32(8, true)).toBe(binary.byteLength)
    const json = new TextDecoder().decode(binary.slice(20, 20 + view.getUint32(12, true)))
    const gltf = JSON.parse(json) as {
      nodes: { extras?: { pieceId?: string }; matrix?: number[] }[]
      buffers: { uri?: string }[]
    }
    expect(gltf.nodes.filter(n => n.extras?.pieceId)).toHaveLength(doc.patternPieces!.length)
    expect(gltf.nodes.some(n => n.matrix?.[0] === 0.001)).toBe(true)
    expect(gltf.buffers.every(b => !b.uri)).toBe(true)
  })
})
