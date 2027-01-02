import { Group, Mesh, Vector3, type BufferGeometry, type Material } from 'three'
import type { DocFile } from '../cad/cad-types'
import { chainsByShape, detectOutlines } from '../ops/outline-detection'
import { buildPieceMeshes } from '../three/piece-mesh'
import { patternLayout } from './pattern-layout'
import { walletAssembly } from './preview-assembly'
import { leatherGeometry, snapGeometry, threadGeometry } from './preview-geometry'
import { walletInserts, type InsertView } from './preview-inserts'
import { walletMaterials } from './preview-materials'
import type { WalletPose } from './preview-pose'
import type { WalletSpec } from './spec'

const up = new Vector3(0, 1, 0)

/** Reuse the cutting meshes while inspecting the motion. All coordinates stay in mm until export. */
export function createWalletModel(doc: DocFile, spec: WalletSpec, textured = true, view: InsertView = 'empty', highlight: readonly string[] = []) {
  const pieces = doc.patternPieces ?? []
  const outlines = chainsByShape(detectOutlines(doc.objects, doc.lineTypes))
  const sheets = buildPieceMeshes(pieces, outlines)
  if (sheets.length !== pieces.length || !sheets.length) throw new Error('Unclosed wallet outlines.')
  const examples = view === 'empty' ? undefined : walletInserts(doc, spec, view)
  const initial = walletAssembly(doc, spec, {}, examples?.seats)
  const layers = new Map(doc.objects.map((shape) => [shape.id, shape.layerId]))
  const material = walletMaterials(spec, textured)
  const layout = patternLayout(spec)
  const group = new Group()
  group.name = doc.documentName || 'Wallet'
  const geometries: BufferGeometry[] = []

  const parts = sheets.map((sheet, index) => {
    const { pieceId, name } = sheet
    const selection = highlight.indexOf(pieceId)
    const ghost = highlight.length > 0 && selection < 0
    const { axis, cuts, across } = initial.part(pieceId)
    const { layerId, code } = pieces[index]
    const piece = new Group()
    piece.name = [code, name].filter(Boolean).join(' · ')
    piece.userData = { pieceId }
    group.add(piece)

    function mesh(geometry: BufferGeometry, cloth: Material | Material[], label: string) {
      geometries.push(geometry)
      const object = new Mesh(geometry, cloth)
      object.name = label
      object.frustumCulled = false
      object.castShadow = !ghost
      object.receiveShadow = true
      piece.add(object)
      return object
    }

    const leather = leatherGeometry(sheet, spec.thicknessMm, axis, cuts, across, layout[pieceId].grainBehind)
    const hide = layout[pieceId].lining ? material.lining : material
    const surface = ghost ? material.ghost
      : selection >= 0 ? material.selected[selection % material.selected.length]
        : [hide.leather, hide.edge, hide.flesh]
    mesh(leather, surface, name)
    const holes = (doc.stitchHoles ?? []).filter((h) => layers.get(h.shapeId) === layerId)
    const stitches = threadGeometry(holes, spec.thicknessMm, spec.stitchPitchMm)
    if (stitches) {
      const line = mesh(stitches, material.thread, name + ' · stitching')
      line.castShadow = false
      line.visible = !ghost
    }
    const surfaces = (stitches ? [leather, stitches] : [leather]).map((geometry) => ({
      geometry, flat: geometry.getAttribute('position').array.slice(),
    }))
    const snaps = (doc.hardwareMarkers ?? []).filter((m) => m.kind === 'snap' && m.layerId === layerId).map((marker) => {
      const shape = snapGeometry(marker.half === 'flap', spec.snapDiameterMm)
      const object = mesh(shape, material.nickel, marker.label)
      object.userData = { markerId: marker.id }
      object.visible = !ghost
      if (marker.id.startsWith('pouch-')) object.scale.y = initial.lidGap
      return { object, marker }
    })
    const point = new Vector3()
    return (assembly: ReturnType<typeof walletAssembly>) => {
      const { project } = assembly.part(pieceId)
      for (const { geometry, flat } of surfaces) {
        const target = geometry.getAttribute('position')
        for (let i = 0; i < flat.length; i += 3) {
          project(flat[i], flat[i + 1], flat[i + 2], point)
          target.setXYZ(i / 3, point.x, point.y, point.z)
        }
        target.needsUpdate = true
        geometry.computeVertexNormals()
        geometry.computeBoundingBox()
        geometry.boundingSphere = null
      }
      for (const { object, marker } of snaps) {
        const { x, y } = marker.point
        const h = (marker.face === 'back' ? -1 : 1) * spec.thicknessMm / 2
        project(x, h, y, object.position)
        project(x, h * 2, y, point)
        object.quaternion.setFromUnitVectors(up, point.sub(object.position).normalize())
      }
    }
  })

  return {
    group, examples: examples?.group,
    pose(state: Partial<WalletPose>) {
      const assembly = walletAssembly(doc, spec, state, examples?.seats)
      examples?.place(assembly)
      for (const update of parts) update(assembly)
      group.userData = { pose: assembly.pose, design: spec.design }
    },
    dispose() {
      for (const geometry of geometries) geometry.dispose()
      examples?.dispose()
      material.dispose()
    },
  }
}
