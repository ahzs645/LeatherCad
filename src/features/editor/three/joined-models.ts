/**
 * The assembled view with pieces lying on the faces of others.
 *
 * A piece that is joined to a face goes wherever that leather is drawn now, so it
 * follows a fold while its slider is dragged. What it is laid on is therefore built
 * first, and the joins read that, folds, bends and drape included.
 */

import { CylinderGeometry, Group, Mesh, SphereGeometry, TorusGeometry, Vector3, type Material, type Object3D } from 'three'
import { coversAt, type PlacedHardware } from '../assembly/hardware-checks'
import type { PiecePlacement3D, Point, SeamConnection } from '../cad/cad-types'
import type { ResolvedFaceJoin } from '../assembly/face-join-spots'
import type { AssembledPieceModel } from './assembled-model-builder'
import type { DrawnFolds } from './close-seams'
import { bodiesOf, layOnFaces, measureFaceJoinGaps, type FaceJoinGap, type Leather } from './face-join-placement'
import type { ModelTransform } from './model-builder-types'
import type { PieceMeshData } from './piece-mesh-data'
import { isPart } from '../ops/hardware-parts'

/** Leather bent for a face join last time, and the placement in the document it was bent from. */
export type LaidLeather = Map<string, { from: PiecePlacement3D | undefined; placement: PiecePlacement3D }>

export type JoinedModels = {
  models: Map<string, AssembledPieceModel>
  /** Every placement as drawn, what the joins moved included. */
  placements: PiecePlacement3D[]
  gaps: FaceJoinGap[]
}

export function buildJoinedModels(params: {
  pieceMeshes: readonly PieceMeshData[]
  seamConnections: readonly SeamConnection[]
  faceJoins: readonly ResolvedFaceJoin[]
  placements: readonly PiecePlacement3D[]
  drawnFolds: DrawnFolds
  thicknessMm: number
  laid: LaidLeather
  /** Build a piece at its place in these. */
  build: (pieceId: string, placements: PiecePlacement3D[]) => AssembledPieceModel
  /** Where a flat point is drawn, `height` world units above the middle of the leather. */
  drawnAt: (model: AssembledPieceModel, point: Point, height: number) => Vector3
  discard: (group: Group) => void
  transform: ModelTransform
}): JoinedModels {
  const { pieceMeshes, seamConnections, faceJoins, drawnFolds, thicknessMm, laid, build, drawnAt, discard, transform } = params
  const scale = transform.scale || 1
  const own = new Map(params.placements.map((placement) => [placement.pieceId, placement]))
  const current = new Map(own)
  for (const [pieceId, { from, placement }] of laid) if (own.get(pieceId) === from) current.set(pieceId, placement)

  const built = new Map<string, { from: PiecePlacement3D | undefined; model: AssembledPieceModel }>()
  const modelOf = (pieceId: string, placement: PiecePlacement3D | undefined) => {
    const found = built.get(pieceId)
    if (found && found.from === placement) return found.model
    if (found) discard(found.model.group)
    if (placement) current.set(pieceId, placement)
    const model = build(pieceId, [...current.values()])
    built.set(pieceId, { from: placement, model })
    return model
  }
  const leatherOf = (pieceId: string, placement: PiecePlacement3D): Leather => {
    const model = modelOf(pieceId, placement)
    const point = (at: Point, height = 0) => {
      const { x, y, z } = drawnAt(model, at, height * scale).sub(model.exploded)
      return new Vector3(x / scale + transform.centerX, y / scale, z / scale + transform.centerY)
    }
    return { point, normal: (at) => point(at, 1).sub(point(at)).normalize() }
  }

  const layout = layOnFaces({
    pieceMeshes, seamConnections, faceJoins, thicknessMm, drawnFolds, leatherOf, keepShapes: true, placements: [...current.values()],
  })
  const gaps = measureFaceJoinGaps({ faceJoins, layers: layout.layers, thicknessMm, leatherOf: layout.leatherOf, creasesOf: layout.creasesOf })
  laid.clear()
  for (const placement of layout.placements) laid.set(placement.pieceId, { from: own.get(placement.pieceId), placement })
  const placements = new Map(own)
  for (const placement of layout.placements) placements.set(placement.pieceId, placement)
  const models = new Map(pieceMeshes.map(({ pieceId }) =>
    [pieceId, modelOf(pieceId, placements.get(pieceId) ?? built.get(pieceId)?.from)]))
  return { models, placements: [...placements.values()], gaps }
}

/**
 * What each piece touches only because it is joined to it. A fold has nothing to
 * land on there: whatever lies on its leather moves with it.
 */
export function joinedNeighbours(
  pieceMeshes: readonly PieceMeshData[],
  seamConnections: readonly SeamConnection[],
  faceJoins: readonly ResolvedFaceJoin[],
): Map<string, ReadonlySet<string>> {
  const bodies = bodiesOf(pieceMeshes, seamConnections)
  const links = faceJoins.map(({ pieceId, ontoPieceId }) => ({ from: { pieceId }, to: { pieceId: ontoPieceId } }))
  const sets = bodiesOf(pieceMeshes, [...seamConnections, ...links])
  return new Map(pieceMeshes.map(({ pieceId }) => [pieceId, new Set(pieceMeshes
    .filter((other) => sets.get(other.pieceId) === sets.get(pieceId) && bodies.get(other.pieceId) !== bodies.get(pieceId))
    .map((other) => other.pieceId))]))
}

/** A hole this near a fixing is for that fixing. */
const SAME_HOLE_MM = 1.5
const CAP_MM = 0.9
const UP = new Vector3(0, 1, 0)

/** A snap's cap is about 10 mm across; a rivet's head is smaller. */
const [SNAP_RADIUS_MM, RIVET_RADIUS_MM] = [5, 3.5]

/** What one half of a snap shows where it meets the other: a ring round the hole, or the stud that goes in it. */
function snapHalf(half: 'stud' | 'socket', radius: number, mm: number, metal: Material) {
  const holder = new Group()
  const rim = new Mesh(new TorusGeometry(radius * 0.62, 0.7 * mm, 10, 28), metal)
  rim.rotation.x = Math.PI / 2
  holder.add(rim)
  if (half === 'stud') {
    const post = new Mesh(new CylinderGeometry(1.7 * mm, 1.5 * mm, 1.8 * mm, 20), metal)
    post.position.y = 0.9 * mm
    const tip = new Mesh(new SphereGeometry(1.7 * mm, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), metal)
    tip.scale.y = 0.5
    tip.position.y = 1.8 * mm
    holder.add(post, tip)
  }
  return holder
}

/** The two heads of every fixing, each on the outermost leather it goes through, and the halves of a snap that is undone. */
export function addFixingCaps(group: Group, params: {
  faceJoins: readonly ResolvedFaceJoin[]
  models: ReadonlyMap<string, AssembledPieceModel>
  drawnAt: (model: AssembledPieceModel, point: Point, height: number) => Vector3
  scale: number
  metal: Material
  /** Everything set in the leather, so that a hole through a cover is known. */
  hardware: readonly PlacedHardware[]
  /** Joins that are shut as the leather lies now. */
  shutJoinIds: ReadonlySet<string>
}) {
  const { faceJoins, models, drawnAt, scale, metal, hardware, shutJoinIds } = params
  const meshes = [...models.values()].map(({ pieceMesh }) => pieceMesh)
  for (const join of faceJoins) {
    if (join.kind !== 'fixing' || join.markers?.some(({ kind }) => isPart(kind))) continue
    const [{ at, on }] = join.spots
    const isSnap = join.markers?.some(({ kind }) => kind === 'snap') === true
    // A head has to cover its hole.
    const radius = Math.max(isSnap ? SNAP_RADIUS_MM : RIVET_RADIUS_MM, (Math.max(...(join.holeDiametersMm ?? [0])) / 2) * 1.8) * scale
    const upper = (join.side === 'front' ? 1 : -1) * (join.faceDown ? -1 : 1)
    for (const [pieceId, point, side, half] of [
      [join.pieceId, at, upper, 'stud'], [join.ontoPieceId, on, join.side === 'front' ? -1 : 1, 'socket'],
    ] as const) {
      const model = models.get(pieceId)
      if (!model) continue
      const stand = (name: string, facing: number, height: number, ...parts: Object3D[]) => {
        const holder = new Group()
        holder.name = `${name}-${join.id}`
        holder.userData.stiff = true
        holder.add(...parts)
        holder.position.copy(drawnAt(model, point, facing * height))
        holder.quaternion.setFromUnitVectors(UP, drawnAt(model, point, facing * model.halfThickness).sub(drawnAt(model, point, 0)).normalize())
        group.add(holder)
      }
      const rim = new Mesh(new CylinderGeometry(radius, radius, CAP_MM * scale, 24), metal)
      rim.position.y = (CAP_MM * scale) / 2
      const dome = new Mesh(new SphereGeometry(radius, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), metal)
      dome.scale.y = 0.25
      dome.position.y = CAP_MM * scale
      // Leather sewn over it lies between it and the eye, unless it goes through that as well.
      const over = coversAt(faceJoins, meshes, pieceId, side === 1 ? 'front' : 'back', point)
      const goesThrough = over.every((cover) => hardware.some(({ marker, pieceId: holedId }) =>
        holedId === cover.pieceId && !isPart(marker.kind) && Math.hypot(marker.point.x - cover.at.x, marker.point.y - cover.at.y) < SAME_HOLE_MM))
      if (over.length === 0 || goesThrough) stand('fixing-cap', side, model.halfThickness * (1 + 2 * over.length), rim, dome)
      if (isSnap && !shutJoinIds.has(join.id)) stand(`snap-${half}`, -side, model.halfThickness, snapHalf(half, radius, scale, metal))
    }
  }
}
