import { BufferGeometry, Float32BufferAttribute, Group, Mesh, type Material } from 'three'
import type { PreparedDeformableSurface } from '@atelier/sim/surface'

/** Remap the shared mid-surface to the rendered panels, including local shell thickness. */
export function renderCoupledLeatherTrial(
  surface: PreparedDeformableSurface,
  solved: Float32Array,
  scale: number,
  front: Material,
  back: Material,
  edge: Material,
) {
  if (solved.length !== surface.positionsM.length || !solved.every(Number.isFinite)) {
    throw new Error('The coupled result is missing panel coordinates.')
  }
  const root = new Group()
  for (const piece of surface.provenance.pieces) {
    const local = solved.slice(piece.start * 3, (piece.start + piece.count) * 3)
    for (let i = 0; i < local.length; i++) local[i] *= scale * 1000
    const panelFaces: number[] = []
    const boundary = new Map<string, [number, number]>()
    for (let at = 0; at < surface.triangles.length; at += 3) {
      const vertices = surface.triangles.slice(at, at + 3).map(id => id - piece.start)
      if (vertices.some(id => id < 0 || id >= piece.count)) continue
      panelFaces.push(...vertices)
      for (let i = 0; i < 3; i++) {
        const a = vertices[i], b = vertices[(i + 1) % 3]
        const key = a < b ? `${a},${b}` : `${b},${a}`
        if (boundary.has(key)) boundary.delete(key)
        else boundary.set(key, [a, b])
      }
    }
    const geometry = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(local, 3))
    geometry.setIndex(panelFaces)
    geometry.computeVertexNormals()
    const normals = geometry.getAttribute('normal')
    const shell = new Float32Array(local.length * 2)
    for (let vertex = 0; vertex < piece.count; vertex++) {
      const thicknessM = surface.localThicknessM?.[piece.start + vertex] ?? surface.materials[0].thicknessM ?? 0
      const offset = 0.5 * thicknessM * scale * 1000
      for (let axis = 0; axis < 3; axis++) {
        const at = vertex * 3 + axis
        const displacement = normals.array[at] * offset
        shell[at] = local[at] + displacement
        shell[local.length + at] = local[at] - displacement
      }
    }
    const backIndices: number[] = []
    const sideIndices: number[] = []
    for (let i = 0; i < panelFaces.length; i += 3) {
      const [a, b, c] = panelFaces.slice(i, i + 3).map(vertex => vertex + piece.count)
      backIndices.push(a, c, b)
    }
    for (const [a, b] of boundary.values()) {
      sideIndices.push(a, a + piece.count, b + piece.count, a, b + piece.count, b)
    }
    geometry.setAttribute('position', new Float32BufferAttribute(shell, 3))
    geometry.setAttribute('normal', new Float32BufferAttribute(new Float32Array(shell.length), 3))
    geometry.setIndex([...panelFaces, ...backIndices, ...sideIndices])
    geometry.addGroup(0, panelFaces.length, 0)
    geometry.addGroup(panelFaces.length, backIndices.length, 1)
    geometry.addGroup(panelFaces.length + backIndices.length, sideIndices.length, 2)
    geometry.computeVertexNormals()
    const mesh = new Mesh(geometry, [front, back, edge])
    mesh.userData.pieceId = piece.id
    mesh.name = 'coupled-leather-panel'
    root.add(mesh)
  }
  return root
}
