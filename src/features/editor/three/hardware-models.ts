/** Clasps, magnets and metal trim in the assembled view, at the size they are. */

import {
  BoxGeometry, BufferGeometry, Color, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute, Group, LatheGeometry, Matrix4, Mesh, Path, Shape as ThreeShape, Vector2, Vector3,
  type Material,
} from 'three'
import { coversAt, type PlacedHardware } from '../assembly/hardware-checks'
import type { ResolvedFaceJoin } from '../assembly/face-join-spots'
import type { HardwareMarker, PieceFace, Point } from '../cad/cad-types'
import { claspSizes, isBar, isBox, isShown, METALS, oblongPoints, partOf, stiffnessOf } from '../ops/hardware-parts'
import type { AssembledPieceModel } from './assembled-model-builder'
import { touching } from './face-join-placement'

const BASE_PLATE_MM = 0.6
const KNOB_MM = 1.8
const PLAY_MM = 0.2
const BEVEL_MM = 0.25
/** A disc is let in this share of the leather, so the grain on the other side stays whole. */
const LET_IN_SHARE = 0.6
/** Between two layers a disc hides in both. */
const HIDDEN_SHARE = 1.6
const TRIM_STEP_MM = 3
/** Half a millimetre of steel bends no more than hundreds of layers of leather would. */
const STEEL_AS_LAYERS = 300

const tinted = (material: Material, color: string) => {
  const own = material.clone()
  if ('color' in own && own.color instanceof Color) own.color.set(color)
  return own
}

type DrawnAt = (model: AssembledPieceModel, point: Point, height: number) => Vector3

/** Skived leather round a magnet, and how far it stands proud of the opening it shows in. */
const [DISC_MM, DOME_MM] = [0.5, 0.2]

const other = (face: PieceFace): PieceFace => (face === 'front' ? 'back' : 'front')
const outward = (face: PieceFace) => (face === 'front' ? 1 : -1)

export function addHardwareParts(group: Group, params: {
  hardware: readonly PlacedHardware[]
  faceJoins: readonly ResolvedFaceJoin[]
  /** Joins that are shut as the leather lies now. */
  shutJoinIds: ReadonlySet<string>
  models: ReadonlyMap<string, AssembledPieceModel>
  drawnAt: DrawnAt
  scale: number
  metal: Material
  steel: Material
  /** Magnets between two discs of leather, by the colour of the discs. */
  dressed?: ReadonlyMap<string, Material>
}) {
  const { hardware, faceJoins, shutJoinIds, models, drawnAt, scale, metal, steel, dressed } = params
  const meshes = [...models.values()].map(({ pieceMesh }) => pieceMesh)
  for (const { marker, pieceId } of hardware) {
    const model = models.get(pieceId)
    const part = partOf(marker)
    if (!model || (marker.kind === 'clasp' && part.half === 'lining')) continue
    const join = faceJoins.find(({ markerIds }) => markerIds?.includes(marker.id))
    // The face that meets the other half.
    const inner: PieceFace | null = !join ? null : join.markerIds![0] === marker.id ? touching(join) : join.side
    const shut = join !== undefined && shutJoinIds.has(join.id)
    const { point } = marker
    const halfMm = model.halfThickness / scale
    const at = (x: number, y: number, heightMm: number) => {
      const angle = (part.rotationDeg * Math.PI) / 180
      const [c, s] = [Math.cos(angle), Math.sin(angle)]
      return drawnAt(model, { x: point.x + x * c - y * s, y: point.y + x * s + y * c }, heightMm * scale)
    }
    /** A place on the leather: x along the part, y away from the face, in millimetres. */
    const stand = (face: PieceFace, heightMm: number) => {
      const out = at(0, 0, outward(face)).sub(at(0, 0, 0)).normalize()
      const along = at(1, 0, 0).sub(at(-1, 0, 0))
      along.addScaledVector(out, -along.dot(out)).normalize()
      const holder = new Group()
      holder.name = `hardware-${marker.kind}-${marker.id}`
      holder.userData.stiff = true
      holder.applyMatrix4(new Matrix4().makeBasis(along, out, along.clone().cross(out)).scale(new Vector3(scale, scale, scale)).setPosition(at(0, 0, outward(face) * heightMm)))
      group.add(holder)
      return holder
    }
    const covers = (face: PieceFace) => coversAt(faceJoins, meshes, pieceId, face, point).length

    if (marker.kind === 'clasp' && part.half === 'flap') {
      const face = inner ? other(inner) : 'front'
      stand(face, halfMm + covers(face) * 2 * halfMm).add(slab(part, part.thicknessMm, metal, claspSizes(part).window))
    } else if (marker.kind === 'clasp') {
      const face = inner ?? 'front'
      const { base, knob } = claspSizes(part)
      const holder = stand(face, halfMm + covers(face) * 2 * halfMm)
      const stem = part.reachMm + part.thicknessMm + PLAY_MM
      const post = new Mesh(new CylinderGeometry(knob.widthMm * 0.4, knob.widthMm * 0.4, stem, 20), metal)
      post.position.y = stem / 2
      const head = slab(knob, KNOB_MM, metal)
      head.name = 'clasp-knob'
      head.position.y = stem
      // Shut, it stands across the window. Undone, it lies along it and the flap lifts off.
      head.rotation.y = shut ? Math.PI / 2 : 0
      holder.add(slab(base, BASE_PLATE_MM, metal), post, head)
    } else if (marker.kind === 'magnet' && dressed?.has(marker.id)) {
      // It fills the opening it is glued behind, level with the leather round it.
      const height = halfMm + covers(part.face) * 2 * halfMm
      const button = new Mesh(isBox(marker) ? new BoxGeometry(part.lengthMm + DISC_MM * 2, height, part.widthMm + DISC_MM * 2) : new CylinderGeometry(part.lengthMm / 2 + DISC_MM * 0.6, part.lengthMm / 2 + DISC_MM * 1.6, height, 48), dressed.get(marker.id))
      button.name = `hardware-magnet-dressed-${marker.id}`
      stand(part.face, height / 2 + DOME_MM).add(button)
    } else if (marker.kind === 'magnet') {
      const covered = covers(part.face) > 0 || (shut && inner === part.face)
      const thick = covered ? Math.min(part.thicknessMm, HIDDEN_SHARE * 2 * halfMm) : part.thicknessMm
      const letIn = isShown(marker) ? 0 : Math.min(part.thicknessMm, LET_IN_SHARE * 2 * halfMm)
      const middle = covered ? halfMm : halfMm - letIn + part.thicknessMm / 2
      const color = marker.steel ? undefined : Object.entries(FINISHES).find(([name]) => marker.product?.finish?.toLowerCase().includes(name))?.[1]
      const block = new Mesh(magnetShape(marker, thick), color ? tinted(metal, color) : steel)
      block.name = `hardware-magnet-block-${marker.id}`
      stand(part.face, middle).add(block)
    } else if (isBar(marker.kind)) {
      const face = outward(part.face)
      // Real leather swells over a plate. Drawn leather does not, so the plate stays within it.
      const thicknessMm = covers(part.face) > 0 ? Math.min(part.thicknessMm, HIDDEN_SHARE * 2 * halfMm) : part.thicknessMm
      const bar = new Mesh(barOver({ ...part, thicknessMm }, (x, y, height) => at(x, y, face * (halfMm + height))), marker.metal ? tinted(metal, METALS[marker.metal].color) : metal)
      bar.name = `hardware-${marker.kind}-${marker.id}`
      bar.userData.stiff = true
      bar.userData.stiffAs = STEEL_AS_LAYERS * stiffnessOf({ metal: marker.metal, thicknessMm: part.thicknessMm })
      group.add(bar)
    }
  }
}

/** By what a maker calls them. The rest is nickel. */
const FINISHES = { gold: '#d3ae55', brass: '#c9a24b', copper: '#b87348', epoxy: '#2b2c2e', rubber: '#2b2c2e', tpu: '#2b2c2e', ptfe: '#eceae4' }

/** A magnet lying flat, its thickness along y. */
function magnetShape(marker: HardwareMarker, thick: number): BufferGeometry {
  const { lengthMm, widthMm } = partOf(marker)
  if (isBox(marker)) return new BoxGeometry(lengthMm, thick, widthMm)
  const [outer, inner] = [lengthMm / 2, Math.min(marker.boreMm ?? 0, lengthMm - 0.5) / 2]
  if (inner <= 0) return new CylinderGeometry(outer, outer, thick, 40)
  const [low, high] = [-thick / 2, thick / 2]
  return new LatheGeometry([[inner, low], [outer, low], [outer, high], [inner, high], [inner, low]].map(([x, y]) => new Vector2(x, y)), 64)
}

type Size = { lengthMm: number; widthMm: number }

/** A plate with round ends lying on y = 0, with an opening in it or not. */
function slab(size: Size, thicknessMm: number, material: Material, window?: Size) {
  const outline = (of: Size) => oblongPoints(of, 16).map(({ x, y }) => new Vector2(x, y))
  const shape = new ThreeShape(outline(size))
  if (window) shape.holes.push(new Path(outline(window)))
  const bevel = Math.min(BEVEL_MM, thicknessMm / 3)
  const geometry = new ExtrudeGeometry(shape, { depth: thicknessMm - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2 })
  geometry.translate(0, 0, bevel)
  geometry.rotateX(-Math.PI / 2)
  return new Mesh(geometry, material)
}

/** A flat bar lying on the leather, going where the leather goes. */
function barOver({ lengthMm, widthMm, thicknessMm }: Size & { thicknessMm: number }, at: (x: number, y: number, height: number) => Vector3) {
  const steps = Math.max(1, Math.ceil(lengthMm / TRIM_STEP_MM))
  // Round its section: under, up the side, over the top with the corners taken off, down again.
  const bevel = Math.min(BEVEL_MM, thicknessMm / 2)
  const half = widthMm / 2
  const section: Array<[number, number]> = [
    [-half, 0], [-half, thicknessMm - bevel], [-half + bevel, thicknessMm], [half - bevel, thicknessMm], [half, thicknessMm - bevel], [half, 0],
  ]
  const rings = Array.from({ length: steps + 1 }, (_, index) => section.map(([y, height]) => at((index / steps - 0.5) * lengthMm, y, height)))
  const corners: Vector3[] = []
  const quad = (a: Vector3, b: Vector3, c: Vector3, d: Vector3) => corners.push(a, b, c, a, c, d)
  for (let step = 0; step < steps; step += 1) {
    section.forEach((_, index) => {
      const next = (index + 1) % section.length
      quad(rings[step][index], rings[step + 1][index], rings[step + 1][next], rings[step][next])
    })
  }
  for (const [ring, turned] of [[rings[0], false], [rings[steps], true]] as const) {
    for (let index = 1; index < ring.length - 1; index += 1) corners.push(ring[0], ...(turned ? [ring[index + 1], ring[index]] : [ring[index], ring[index + 1]]))
  }
  // Metal on the back of the leather, or mirrored leather, has its section the other way round.
  const middle = rings[0][3].clone().add(rings[steps][3]).add(rings[0][2]).add(rings[steps][2]).divideScalar(4)
  const inside = rings[0][0].clone().add(rings[steps][5]).divideScalar(2)
  const [a, b, c] = corners.slice(2 * 6, 2 * 6 + 3)
  if (b.clone().sub(a).cross(c.clone().sub(a)).dot(middle.sub(inside)) < 0) {
    for (let index = 0; index < corners.length; index += 3) [corners[index + 1], corners[index + 2]] = [corners[index + 2], corners[index + 1]]
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(corners.flatMap((corner) => corner.toArray()), 3))
  geometry.computeVertexNormals()
  return geometry
}
