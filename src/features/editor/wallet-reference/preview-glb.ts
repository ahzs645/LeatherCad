import { Mesh, Vector3, type BufferGeometry, type Group, type MeshStandardMaterial } from 'three'
import type { DocFile } from '../cad/cad-types'
import { createWalletModel } from './preview-model'
import type { WalletPose } from './preview-pose'
import type { WalletSpec } from './spec'

/** glTF expects an explicit tangent basis for a portable tangent-space normal map.
 * Cut walls share the geometry but have no grain UV area. Give them a valid
 * perpendicular when Three cannot form one from the face coordinates. */
function prepareExport(root: Group) {
  root.traverse((object) => {
    if (!(object instanceof Mesh)) return
    const surface = (Array.isArray(object.material) ? object.material[0] : object.material) as MeshStandardMaterial
    const geometry = object.geometry as BufferGeometry
    if (!surface.normalMap) {
      geometry.deleteAttribute('uv')
      return
    }
    geometry.computeTangents()
    const normals = geometry.getAttribute('normal')
    const tangents = geometry.getAttribute('tangent')
    const normal = new Vector3()
    const along = new Vector3()
    for (let i = 0; i < tangents.count; i++) {
      normal.fromBufferAttribute(normals, i)
      along.fromBufferAttribute(tangents, i)
      if (!(along.lengthSq() > 1e-8)) {
        if (Math.abs(normal.x) < 0.9) along.set(1, 0, 0)
        else along.set(0, 0, 1)
      }
      along.addScaledVector(normal, -along.dot(normal)).normalize()
      tangents.setXYZW(i, along.x, along.y, along.z, tangents.getW(i) < 0 ? -1 : 1)
    }
    // A supplied tangent carries the handedness Three derives on screen.
    surface.normalScale.y = Math.abs(surface.normalScale.x)
  })
}

/** Export a temporary assembly in mm. Mutates the geometry, materials and root scale. */
export async function exportWalletAssembly(group: Group): Promise<ArrayBuffer> {
  const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js')
  prepareExport(group)
  group.scale.setScalar(0.001) // glTF uses metres
  const exporter = new GLTFExporter()
  exporter.register(() => ({
    writeMesh(mesh, definition) {
      if (!Array.isArray(mesh.material)) return
      // Three shares the grain attributes between the face and painted
      // edge primitives. Only the face uses them.
      const edge = (definition.primitives as { attributes: Record<string, number> }[])[1]
      if (!edge) return
      edge.attributes = { ...edge.attributes }
      delete edge.attributes.TANGENT
      delete edge.attributes.TEXCOORD_0
    },
  }))
  const result = await exporter.parseAsync(group, { binary: true })
  if (!(result instanceof ArrayBuffer)) throw new Error('Expected a binary glTF file.')
  return result
}

/** Export the displayed pose, including material, saddle stitching and snap geometry, without camera or floor. */
export async function exportWalletGlb(doc: DocFile, spec: WalletSpec, pose: Partial<WalletPose> = {}): Promise<ArrayBuffer> {
  const textured = typeof ImageData !== 'undefined' && typeof document !== 'undefined' && !!document.createElement('canvas').getContext('2d')
  const model = createWalletModel(doc, spec, textured)
  try {
    model.pose(pose)
    return await exportWalletAssembly(model.group)
  } finally {
    model.dispose()
  }
}
