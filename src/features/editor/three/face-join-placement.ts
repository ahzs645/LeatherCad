/**
 * Lay pieces on the faces of others: riveted, snapped or sewn there.
 *
 * It runs once the seams have put their pieces in place, and takes that as given.
 * What a piece is laid on is asked for as leather, wherever it has been folded or
 * bent to, so a pocket follows its panel and a handle the bag. A piece that fits as
 * it is stays rigid. A strap that does not is bent along its length, arching where
 * it is longer than the way between its ends.
 */

import { bendRibbon, meshSheet, rigidFit, type RibbonObstacle, type RibbonPin, type Vec3 } from '@atelier/geometry'
import { Matrix4, Vector3 } from 'three'
import type { FoldLine, HardwareMarker, PieceFace, PiecePlacement3D, Point, SeamConnection } from '../cad/cad-types'
import { fitFlat, liesAmong, liesMirrored, type FaceSpot, type ResolvedFaceJoin } from '../assembly/face-join-spots'
import { SEAM_CLOSED_TOLERANCE_MM, type MeetingFaces } from '../assembly/seam-gaps'
import { resolveConnectionSide, sampleSide, stretchPoint } from '../assembly/seam-geometry'
import { splitPieceByFolds } from './assembled-fold-regions'
import type { DrawnFolds } from './close-seams'
import { signedArea } from './crease-inference'
import { clothMm } from '../ops/piece-cloth'
import type { PieceMeshData } from './piece-mesh-data'
import { currentFit, posedPiece, poseFromPlacement, turningFolds } from './piece-pose'
import { outsideFaces } from './seam-join'
import { partOf } from '../ops/hardware-parts'
import { matrixOf, movePlacement, shapedPlacement, unplaced } from './shaped-placement'

/** One piece's leather where it stands, in millimetres. Heights are along the front's normal. */
export type Leather = {
  point: (point: Point, height?: number) => Vector3
  normal: (point: Point) => Vector3
}

export type FaceJoinScene = {
  pieceMeshes: readonly PieceMeshData[]
  seamConnections: readonly SeamConnection[]
  faceJoins: readonly ResolvedFaceJoin[]
  thicknessMm: number
  /** Where everything stood before. A piece without one lies on the page. */
  placements: readonly PiecePlacement3D[]
  /** Every fold drawn on a piece, by piece. */
  drawnFolds?: DrawnFolds
  /** Leather as it is really drawn, when that is known better than from the placement. */
  leatherOf?: (pieceId: string, placement: PiecePlacement3D) => Leather | null
  /** Leave straps as they are: for trying many angles, where only the folds matter. */
  rigidOnly?: boolean
  /** Move leather that is bent already, where that still fits, rather than bend it afresh. */
  keepShapes?: boolean
}

export type FaceJoinLayout = {
  /** The pieces that were laid on others, in the order it was done. */
  placements: PiecePlacement3D[]
  /** Layers already lying between the two sides of each spot, by join. */
  layers: Map<string, number[]>
  leatherOf: (pieceId: string) => Leather | null
  /** Where a piece is creased, by its own folds or by those of what it is laid over. */
  creasesOf: (pieceId: string) => ReadonlyArray<readonly [Point, Point]>
}

/** A piece that lands this near its spots keeps its shape. */
const RIGID_MM = 0.4
const NORMAL_ARM_MM = 20
/** Spots this close together are one, and leave the piece free to turn. */
const ONE_SPOT_MM = 1
/** How far bent leather may lean from the face it is kept on. */
const KEPT_TURN = 0.15
const MOST_PINS = 24
const COVER_MM = 0.6
const LANDED_MM = 0.05

/** Leather laid over the edge of another piece comes down to what is behind within this much for each layer. */
const DRAPE_MM = 4
/** As fine as the net of a draped piece is, so that it follows those edges. */
const DRAPE_NET_MM = 4

/** Sewn down flat, give or take this much. */
const COVER_OFF_MM = 1.5

/** This far behind the leather it lies on is through it, not a round of the crease. */
const INTRUDES_MM = 4

type Sheet = { key: string; rest: Float64Array; triangles: Uint32Array }
const sheets = new WeakMap<PieceMeshData, Sheet>()
/** The net a piece is bent on, with edges along the lines. */
function sheetOf(mesh: PieceMeshData, lines: ReadonlyArray<readonly [Point, Point]> = [], finest = Infinity): Sheet {
  const key = `${finest} ` + lines.map((line) => line.map(({ x, y }) => `${x.toFixed(3)},${y.toFixed(3)}`).join(' ')).join('|')
  const known = sheets.get(mesh)
  if (known?.key === key) return known
  const spacing = Math.min(finest, Math.max(2, Math.min(mesh.bounds.width, mesh.bounds.height) / 3, Math.max(mesh.bounds.width, mesh.bounds.height) / 90))
  const { rest, triangles } = meshSheet({ outer: mesh.outer, holes: mesh.holes, spacing, ...(lines.length > 0 ? { lines: [...lines], tolerance: 0.2 } : {}) })
  // The page's y runs down it, so anticlockwise on the page faces the bench.
  const made = { key, rest, triangles: triangles.map((_, index, all) => all[index - (index % 3) + (2 - (index % 3))]) }
  sheets.set(mesh, made)
  return made
}

/** The place on a laid piece that lies on this one of the leather behind. */
function backFrom(onto: (point: Point) => Point, on: Point): Point {
  const [o, a, b] = [onto({ x: 0, y: 0 }), onto({ x: 1, y: 0 }), onto({ x: 0, y: 1 })]
  const [dx, dy] = [on.x - o.x, on.y - o.y]
  return { x: dx * (a.x - o.x) + dy * (a.y - o.y), y: dx * (b.x - o.x) + dy * (b.y - o.y) }
}

const middleOf = (outline: readonly Point[]): Point =>
  outline.reduce((sum, { x, y }) => ({ x: sum.x + x / outline.length, y: sum.y + y / outline.length }), { x: 0, y: 0 })

const vec = (vector: Vector3): Vec3 => [vector.x, vector.y, vector.z]
const outward = (side: PieceFace) => (side === 'front' ? 1 : -1)
/** The face of the laid piece that touches the other. */
export const touching = (join: Pick<ResolvedFaceJoin, 'faceDown'>): PieceFace => (join.faceDown ? 'front' : 'back')
const nearestTo = (points: readonly Point[], { x, y }: Point) =>
  Math.min(Infinity, ...points.map((point) => Math.hypot(point.x - x, point.y - y)))

type Held = {
  pieceId: string
  at: Point
  /** Where the middle of the leather goes, and which way its front faces there. */
  to: Vector3
  front: Vector3 | null
  /** The front as it is now, where it may turn: along a seam. */
  likelyFront?: Vector3
}

/** One end of a join, seen from the piece that has still to be laid. */
function seenFrom(join: ResolvedFaceJoin, pieceId: string) {
  const laid = join.pieceId === pieceId
  return {
    otherId: laid ? join.ontoPieceId : join.pieceId,
    /** The face of the other piece that is lain on. */
    face: laid ? join.side : touching(join),
    /** How this piece's front faces beside the other's. */
    facing: outward(join.side) * (join.faceDown ? -1 : 1),
    mine: (spot: FaceSpot) => (laid ? spot.at : spot.on),
    theirs: (spot: FaceSpot) => (laid ? spot.on : spot.at),
  }
}

export function layOnFaces(scene: FaceJoinScene): FaceJoinLayout {
  const { pieceMeshes, seamConnections, faceJoins, thicknessMm, drawnFolds } = scene
  const meshById = new Map(pieceMeshes.map((mesh) => [mesh.pieceId, mesh]))
  const placements = new Map(scene.placements.map((placement) => [placement.pieceId, placement]))
  const joins = faceJoins.filter((join) => meshById.has(join.pieceId) && meshById.has(join.ontoPieceId))
  const placementOf = (pieceId: string) => placements.get(pieceId) ?? unplaced(pieceId)
  const laid = new Map<string, PiecePlacement3D>()
  const layers = new Map<string, number[]>()
  const creases = new Map<string, Array<[Point, Point]>>()

  const known = new Map<string, Leather | null>()
  const leatherOf = (pieceId: string): Leather | null => {
    const found = known.get(pieceId)
    if (found !== undefined) return found
    const mesh = meshById.get(pieceId)
    const placement = placementOf(pieceId)
    const leather = !mesh
      ? null
      : (scene.leatherOf?.(pieceId, placement) ?? posedPiece(poseFromPlacement(mesh, placement, drawnFolds?.get(pieceId))))
    known.set(pieceId, leather)
    return leather
  }

  const bodies = bodiesOf(pieceMeshes, seamConnections)
  const standing = standingBodies(bodies, joins, meshById)
  /** Joins whose two pieces are both in place, in the order that came about. */
  const settled: ResolvedFaceJoin[] = []

  /** How much already lies on this face there, its own cloth too, in thicknesses of the leather. */
  const layersOn = (pieceId: string, face: PieceFace, point: Point, except: string, exceptFace?: PieceFace) => {
    let count = clothMm(meshById.get(pieceId), face) / thicknessMm
    /** What the other piece has on its far side is not between the two. */
    const isBeyond = (coverId: string) => exceptFace !== undefined && settled.some((join) =>
      [seenFrom(join, join.pieceId), seenFrom(join, join.ontoPieceId)].some((seen) =>
        seen.otherId === except && seen.face !== exceptFace && coverId === (join.pieceId === except ? join.ontoPieceId : join.pieceId)))
    for (const join of settled) {
      for (const seen of [seenFrom(join, join.pieceId), seenFrom(join, join.ontoPieceId)]) {
        const coverId = seen.otherId === join.pieceId ? join.ontoPieceId : join.pieceId
        if (seen.otherId !== pieceId || seen.face !== face || coverId === except || join.pieceId === join.ontoPieceId || isBeyond(coverId)) continue
        const pairs = join.spots.map((spot): FaceSpot => ({ at: seen.theirs(spot), on: seen.mine(spot) }))
        if (nearestTo(pairs.map(({ at }) => at), point) < COVER_MM || coveredBy(pairs, join, meshById.get(coverId)!, point, drawnFolds?.get(coverId))) {
          count += 1 + clothMm(meshById.get(coverId)) / thicknessMm
          break
        }
      }
    }
    return count
  }
  /** Pieces that lie flat on this face already, each as the part of its outline that is held there. */
  const liningUnder = (pieceId: string, face: PieceFace, except: string) =>
    settled.flatMap((join) => {
      const seen = [seenFrom(join, join.pieceId), seenFrom(join, join.ontoPieceId)].find((side) => side.otherId === pieceId && side.face === face)
      if (!seen || join.kind !== 'sewn' || join.pieceId === join.ontoPieceId) return []
      const coverId = pieceId === join.ontoPieceId ? join.pieceId : join.ontoPieceId
      const cover = meshById.get(coverId)
      const pairs = join.spots.map((spot): FaceSpot => ({ at: seen.theirs(spot), on: seen.mine(spot) }))
      if (!cover || coverId === except || pairs.length < 2) return []
      const { onto, off } = fitFlat(pairs, liesMirrored(join))
      if (off > 1) return []
      const parts = splitPieceByFolds(cover.outer, turningFolds(drawnFolds?.get(coverId) ?? []))
      const held = parts.length < 2 ? [cover.outer]
        : parts.map(({ polygon }) => polygon).filter((polygon) => pairs.some((pair) => contains(polygon, pair.on)))
      const thick = 1 + clothMm(cover) / thicknessMm
      return held.map((outline) => ({ coverId, outline, onto, thick }))
    }).filter((entry, index, all) => all.findIndex((other) => other.coverId === entry.coverId) === index)
  const layersBetween = (join: ResolvedFaceJoin, spot: FaceSpot) =>
    layersOn(join.ontoPieceId, join.side, spot.on, join.pieceId, touching(join)) + layersOn(join.pieceId, touching(join), spot.at, join.ontoPieceId, join.side)

  /** Where a join wants one piece, from where the other is. */
  const heldBy = (join: ResolvedFaceJoin, pieceId: string): Held[] => {
    const seen = seenFrom(join, pieceId)
    const other = leatherOf(seen.otherId)
    if (!other) return []
    return join.spots.map((spot) => {
      const point = seen.theirs(spot)
      const away = outward(seen.face) * thicknessMm * (1 + layersBetween(join, spot))
      return { pieceId, at: seen.mine(spot), to: other.point(point, away), front: other.normal(point).multiplyScalar(seen.facing) }
    })
  }
  const settle = (join: ResolvedFaceJoin) => {
    layers.set(join.id, join.spots.map((spot) => layersBetween(join, spot)))
    settled.push(join)
  }
  const put = (placement: PiecePlacement3D) => {
    placements.set(placement.pieceId, placement)
    laid.set(placement.pieceId, placement)
    known.delete(placement.pieceId)
  }

  const left = [...joins]
  while (left.length > 0) {
    const inPlace = left.findIndex((join) => standing.has(bodies.get(join.pieceId)!) && standing.has(bodies.get(join.ontoPieceId)!))
    if (inPlace >= 0) {
      const [join] = left.splice(inPlace, 1)
      if (!scene.rigidOnly) reachWithin(join)
      settle(join)
      continue
    }
    const next = left.find((join) => standing.has(bodies.get(join.pieceId)!) || standing.has(bodies.get(join.ontoPieceId)!))
    if (!next) break
    const body = [next.pieceId, next.ontoPieceId].map((id) => bodies.get(id)!).find((id) => !standing.has(id))!
    layBody(body)
    standing.add(body)
  }

  /** Put a body where every join between it and what already stands wants it. */
  function layBody(body: string) {
    const members = pieceMeshes.filter((mesh) => bodies.get(mesh.pieceId) === body)
    const ties = left.flatMap((join) => {
      const pieceId = [join.pieceId, join.ontoPieceId].find((id) => bodies.get(id) === body)
      const otherId = join.pieceId === pieceId ? join.ontoPieceId : join.pieceId
      return pieceId && standing.has(bodies.get(otherId)!) ? [{ join, pieceId }] : []
    })
    const binding = withoutLoops(ties, meshById)
    const held = binding.flatMap(({ join, pieceId }) => heldBy(join, pieceId))
    if (held.length === 0) return
    const motion = members.length === 1 && bendsFreely(members[0].pieceId)
      ? null
      : new Map(members.map((mesh) => [mesh.pieceId, leatherOf(mesh.pieceId)!]))

    const [first] = held
    if (held.every(({ pieceId, at }) => pieceId === first.pieceId && Math.hypot(at.x - first.at.x, at.y - first.at.y) < ONE_SPOT_MM)) {
      const { join } = binding[0]
      const from = motion?.get(first.pieceId) ?? flatLeather
      const turn = turnAboutSpot({ held: first, from, join, onto: leatherOf(seenFrom(join, first.pieceId).otherId)!, was: motion ? null : placementOf(first.pieceId), mesh: meshById.get(first.pieceId)! })
      moveBody(turn)
      return
    }

    const pairs = held.flatMap(({ pieceId, at, to, front }): Array<[Vec3, Vec3]> => {
      const from = motion?.get(pieceId) ?? flatLeather
      return [
        [vec(from.point(at)), vec(to)],
        ...(front ? [[vec(from.point(at, NORMAL_ARM_MM)), vec(to.clone().addScaledVector(front, NORMAL_ARM_MM))] as [Vec3, Vec3]] : []),
      ]
    })
    const rigid = rigidFit(pairs)
    const turned = matrixOf(rigid)
    const off = Math.max(...held.map(({ pieceId, at, to }) =>
      (motion?.get(pieceId) ?? flatLeather).point(at).applyMatrix4(turned).distanceTo(to)))
    if (!motion) {
      const covering = coverOver(members[0], held, binding.map(({ join }) => join), off > RIGID_MM ? null : (point) => flatLeather.point(point).applyMatrix4(turned))
      if (covering) {
        put(covering)
        return
      }
    }
    // Off by the arm alone is a normal that cannot be met flat.
    if (!motion && !scene.rigidOnly && (off > RIGID_MM || rigid.worst > 2)) {
      if (scene.keepShapes && moveAsBent()) return
      const shaped = bendOnto(members[0], held, binding[0].join)
      if (shaped) {
        put(shaped)
        return
      }
    }
    moveBody(turned)

    /** Bent for this before, and only the way there has moved. */
    function moveAsBent() {
      const [mesh, placement] = [members[0], placementOf(members[0].pieceId)]
      if (!currentFit(placement.fit, mesh, drawnFolds?.get(mesh.pieceId))?.shape) return false
      const bent = posedPiece(poseFromPlacement(mesh, placement))
      const kept = matrixOf(rigidFit(held.map(({ at, to }): [Vec3, Vec3] => [vec(bent.point(at)), vec(to)])))
      const fits = held.every(({ at, to, front }) => {
        const now = bent.point(at).applyMatrix4(kept)
        return now.distanceTo(to) <= RIGID_MM &&
          (!front || bent.point(at, NORMAL_ARM_MM).applyMatrix4(kept).sub(now).angleTo(front) < KEPT_TURN)
      })
      if (fits) put(movePlacement(mesh, placement, kept))
      return fits
    }

    function moveBody(matrix: Matrix4) {
      for (const mesh of members) {
        put(motion
          ? movePlacement(mesh, placementOf(mesh.pieceId), matrix)
          : movePlacement(mesh, unplaced(mesh.pieceId), matrix))
      }
    }
  }

  /** Straps bend. A piece with folds of its own, or sewn to itself, moves as it is. */
  function bendsFreely(pieceId: string) {
    return turningFolds(drawnFolds?.get(pieceId) ?? []).length === 0 &&
      !seamConnections.some((seam) => seam.from.pieceId === pieceId && seam.to.pieceId === pieceId)
  }

  /**
   * A join between two pieces that are both held already. A tab sewn on by one edge
   * can still bend over to its snap. Anything else is only measured.
   */
  function reachWithin(join: ResolvedFaceJoin) {
    const { pieceId, ontoPieceId } = join
    if (pieceId === ontoPieceId || bodies.get(pieceId) !== bodies.get(ontoPieceId) || !bendsFreely(pieceId)) return
    const mesh = meshById.get(pieceId)!
    const sewn = seamPoints(mesh, seamConnections, meshById)
    if (sewn.length === 0 || !isNarrow(sewn.map(({ at }) => at), mesh)) return
    const leather = leatherOf(pieceId)!
    const all = [join, ...settled.filter((other) => other.pieceId === pieceId && !laid.has(other.ontoPieceId))]
    const wanted = all.flatMap((entry) => heldBy(entry, pieceId))
    const pins = sewn.map(({ at, otherId, on }): Held =>
      ({ pieceId, at, to: leather.point(at).add(movedInDrawing(otherId, on)), front: null, likelyFront: leather.normal(at) }))
    if ([...pins, ...wanted].every(({ at, to }) => leather.point(at).distanceTo(to) <= RIGID_MM)) return
    const shaped = bendOnto(mesh, [...pins, ...wanted], join)
    if (shaped) put(shaped)
  }

  /**
   * How far leather is drawn from where its placement puts it. A sharp crease is
   * drawn round, which carries the edge a tab is sewn to along with it.
   */
  function movedInDrawing(pieceId: string, point: Point): Vector3 {
    const drawn = scene.leatherOf?.(pieceId, placementOf(pieceId))
    if (!drawn) return new Vector3()
    const placed = posedPiece(poseFromPlacement(meshById.get(pieceId)!, placementOf(pieceId), drawnFolds?.get(pieceId)))
    return drawn.point(point).sub(placed.point(point))
  }

  /** Where a piece is creased: at its own folds, or at those it was laid over. */
  function creasesUnder(pieceId: string): Array<[Point, Point]> {
    return creases.get(pieceId) ?? (drawnFolds?.get(pieceId) ?? []).map(({ start, end }) => [start, end])
  }

  /**
   * A lining, or a panel that runs over a crease: sewn down flat on leather that
   * goes on behind all of it. It bends where that does. One that would do as it is,
   * and not go through the leather behind, stays flat.
   */
  function coverOver(mesh: PieceMeshData, held: readonly Held[], by: readonly ResolvedFaceJoin[], rigid: ((point: Point) => Vector3) | null): PiecePlacement3D | null {
    const join = by.find(({ kind, pieceId }) => kind === 'sewn' && pieceId === mesh.pieceId)
    const behind = join && meshById.get(join.ontoPieceId)
    if (!join || !behind || join.spots.length < 2) return null
    const { off, onto } = fitFlat(join.spots, liesMirrored(join))
    const outline = mesh.outer.map(onto)
    if (off > COVER_OFF_MM || !outline.every((point) => contains(behind.outer, point) || distanceToLoop(behind.outer, point) <= COVER_OFF_MM)) return null
    const leather = leatherOf(join.ontoPieceId)
    if (!leather) return null
    const layersUnder = Math.min(...join.spots.map((spot) => layersBetween(join, spot)))
    const away = outward(join.side) * thicknessMm * (1 + layersUnder)
    const ownCloth = clothMm(mesh, touching(join)) / thicknessMm + clothMm(behind, join.side) / thicknessMm
    const sewnDown = by.flatMap((entry) => heldBy(entry, mesh.pieceId).map(({ at: own, to }, index) => ({
      at: own,
      // Beside a crease the distance to what is behind is not the height over it.
      layers: entry.ontoPieceId === join.ontoPieceId && entry.pieceId === mesh.pieceId
        ? layersBetween(entry, entry.spots[index])
        : to.distanceTo(leather.point(onto(own))) / thicknessMm - 1,
    })))
    // What only lies beside it does not lift it.
    const under = liningUnder(join.ontoPieceId, join.side, mesh.pieceId).filter((cover) =>
      [...outline, middleOf(outline)].some((point) => contains(cover.outline, cover.onto(point))) ||
      [...cover.outline, middleOf(cover.outline)].some((point) => contains(outline, backFrom(cover.onto, point))))
    // Something lies under part of it that the stitches go past. It comes up over that.
    const isDraped = under.length > 0 && Math.max(...sewnDown.map((spot) => spot.layers), mostUnder()) > layersUnder + 0.01
    const at = (point: Point) => leather.point(onto(point), isDraped ? outward(join.side) * thicknessMm * (1 + layersAt(point)) : away)
    /** Layers of leather behind a point, going down to none beside the edge of each, and exact at the stitches. */
    function layersAt(point: Point) {
      const on = onto(point)
      const over = under.reduce((sum, cover) => {
        const there = cover.onto(on)
        const beside = contains(cover.outline, there) ? 0 : distanceToLoop(cover.outline, there)
        return sum + cover.thick * Math.max(0, 1 - beside / DRAPE_MM)
      }, ownCloth)
      const [near, far] = sewnDown.reduce<[typeof sewnDown[number] | null, number]>((best, spot) => {
        const distance = Math.hypot(spot.at.x - point.x, spot.at.y - point.y)
        return distance < best[1] ? [spot, distance] : best
      }, [null, Infinity])
      return near && far < DRAPE_MM ? near.layers + (over - near.layers) * (far / DRAPE_MM) : over
    }
    function mostUnder() {
      return Math.max(...under.map(({ outline, onto: laid }) => {
        return layersOn(join!.ontoPieceId, join!.side, backFrom(laid, middleOf(outline)), mesh.pieceId)
      }))
    }
    const alongEdge = mesh.edges.flatMap(({ start, end, lengthMm }) => {
      const steps = Math.ceil(lengthMm / 3)
      return Array.from({ length: steps }, (_, step) => ({ x: start.x + ((end.x - start.x) * step) / steps, y: start.y + ((end.y - start.y) * step) / steps }))
    })
    if (rigid && !isDraped && !alongEdge.some((point) => {
      const on = onto(point)
      return rigid(point).sub(leather.point(on)).dot(leather.normal(on)) * outward(join.side) < -INTRUDES_MM
    })) return null
    if (held.some((spot) => at(spot.at).distanceTo(spot.to) > COVER_OFF_MM)) return null
    // The net has an edge along every crease, so nothing is cut short there.
    const lines = creasesUnder(join.ontoPieceId).map((line) => line.map((point) => backFrom(onto, point)) as [Point, Point])
    creases.set(mesh.pieceId, lines)
    // In a square crease a layer turns its own thickness before the one behind, and after it.
    // A draped piece also has a point of its net at every stitch it is measured by.
    const rows = !isDraped ? [] : held.slice(1).flatMap(({ at: to }, index): Array<[Point, Point]> => {
      const from = held[index].at
      const length = Math.hypot(to.x - from.x, to.y - from.y)
      return length > 0.5 && length < 12 ? [[from, to]] : []
    })
    const { rest, triangles } = sheetOf(mesh, rows.concat(lines.flatMap(([start, end]) => {
      const length = Math.hypot(end.x - start.x, end.y - start.y)
      const aside = { x: (-(end.y - start.y) / length) * away, y: ((end.x - start.x) / length) * away }
      return [1, -1].map((side): [Point, Point] => [{ x: start.x + aside.x * side, y: start.y + aside.y * side }, { x: end.x + aside.x * side, y: end.y + aside.y * side }])
    })), isDraped ? DRAPE_NET_MM : Infinity)
    const positions = new Float64Array((rest.length / 2) * 3)
    for (let index = 0; index < rest.length / 2; index += 1) positions.set(vec(at({ x: rest[index * 2], y: rest[index * 2 + 1] })), index * 3)
    return shapedPlacement(mesh, { rest, triangles, positions })
  }

  /** Bend one piece along itself through the places it is held at. */
  function bendOnto(mesh: PieceMeshData, held: Held[], join: ResolvedFaceJoin): PiecePlacement3D | null {
    const obstacle = obstacleFor(mesh.pieceId, join)
    const lift = (seenFrom(join, mesh.pieceId).face === 'front' ? 1 : -1) * seenFrom(join, mesh.pieceId).facing as 1 | -1
    const middle = mesh.center
    let best: { off: number; at: (point: Point) => Vec3 } | null = null
    for (const along of stripDirections(mesh, held)) {
      const across = { x: -along.y, y: along.x }
      const flat = ({ x, y }: Point) => ({
        s: (x - middle.x) * along.x + (y - middle.y) * along.y, v: (x - middle.x) * across.x + (y - middle.y) * across.y,
      })
      const outline = mesh.outer.map(flat)
      const [lengths, widths] = [outline.map(({ s }) => s), outline.map(({ v }) => v)]
      const pins = thinned(held).map(({ at, to, front, likelyFront }): RibbonPin => ({
        ...flat(at), to: vec(to), ...(front ? { front: vec(front) } : {}), ...(likelyFront ? { likelyFront: vec(likelyFront) } : {}),
      }))
      const ribbon = bendRibbon({
        from: Math.min(...lengths), to: Math.max(...lengths), sides: [Math.min(...widths), Math.max(...widths)],
        pins, bulge: lift, obstacle,
      })
      const off = Math.max(...ribbon.missed, ribbon.intrusion)
      if (!best || off < best.off - 0.05) best = { off, at: (point) => ribbon.place(flat(point)).position }
      if (best.off <= RIGID_MM) break
    }
    if (!best) return null
    const { at } = best
    const { rest, triangles } = sheetOf(mesh)
    const positions = new Float64Array((rest.length / 2) * 3)
    for (let index = 0; index < rest.length / 2; index += 1) {
      positions.set(at({ x: rest[index * 2], y: rest[index * 2 + 1] }), index * 3)
    }
    return shapedPlacement(mesh, { rest, triangles, positions })
  }

  /** The leather a strap has to go round: the body it is held to. */
  function obstacleFor(pieceId: string, join: ResolvedFaceJoin): RibbonObstacle | undefined {
    const { otherId, face } = seenFrom(join, pieceId)
    const outside = outsideFaces([...pieceMeshes], [...seamConnections])
    const showing = outward(face) * (outside.get(otherId) ?? 1)
    const triangles: number[] = []
    const outwards: number[] = []
    for (const mesh of pieceMeshes) {
      if (mesh.pieceId === pieceId || bodies.get(mesh.pieceId) !== bodies.get(otherId)) continue
      const leather = leatherOf(mesh.pieceId)
      if (!leather) continue
      const size = Math.max(mesh.bounds.width, mesh.bounds.height)
      const lines = (drawnFolds?.get(mesh.pieceId) ?? []).map(({ start, end }) => [start, end] as const)
      const flat = meshSheet({ outer: mesh.outer, spacing: Math.max(6, size / 14), lines, tolerance: 1 })
      const corners = Array.from({ length: flat.rest.length / 2 }, (_, index) =>
        leather.point({ x: flat.rest[index * 2], y: flat.rest[index * 2 + 1] }))
      const sign = showing * (outside.get(mesh.pieceId) ?? 1)
      for (let at = 0; at < flat.triangles.length; at += 3) {
        const [a, b, c] = [0, 1, 2].map((corner) => corners[flat.triangles[at + corner]])
        const front = c.clone().sub(a).cross(b.clone().sub(a)).normalize().multiplyScalar(sign)
        triangles.push(...a, ...b, ...c)
        outwards.push(...front)
      }
    }
    return triangles.length > 0
      ? { triangles, outward: outwards, clearance: thicknessMm * 0.95, depth: Math.max(4, thicknessMm * 3) }
      : undefined
  }

  return { placements: [...laid.values()], layers, leatherOf, creasesOf: creasesUnder }
}

/** Pieces sewn edge to edge stand or move as one. */
export function bodiesOf(
  pieceMeshes: readonly Pick<PieceMeshData, 'pieceId'>[],
  seamConnections: readonly { from: { pieceId: string }; to: { pieceId: string } }[],
): Map<string, string> {
  const bodies = new Map(pieceMeshes.map(({ pieceId }) => [pieceId, pieceId]))
  for (const { from, to } of seamConnections) {
    const [a, b] = [bodies.get(from.pieceId), bodies.get(to.pieceId)]
    if (!a || !b || a === b) continue
    for (const [pieceId, body] of bodies) if (body === b) bodies.set(pieceId, a)
  }
  return bodies
}

/** In each set of joined bodies, the one the rest are laid on: the largest that is laid on nothing. */
function standingBodies(bodies: ReadonlyMap<string, string>, joins: readonly ResolvedFaceJoin[], meshById: ReadonlyMap<string, PieceMeshData>) {
  const areas = new Map<string, number>()
  for (const [pieceId, body] of bodies) areas.set(body, (areas.get(body) ?? 0) + Math.abs(signedArea(meshById.get(pieceId)!.outer)))
  const links = joins.map((join) => [bodies.get(join.pieceId)!, bodies.get(join.ontoPieceId)!] as const)
  const sets = new Map([...areas.keys()].map((body) => [body, body]))
  for (const [a, b] of links) {
    const [into, from] = [sets.get(a)!, sets.get(b)!]
    for (const [body, set] of sets) if (set === from) sets.set(body, into)
  }
  const isLaid = new Set(links.flatMap(([laid, onto]) => (laid === onto ? [] : [laid])))
  const best = new Map<string, string>()
  for (const [body, set] of sets) {
    const rival = best.get(set)
    const rank = (id: string) => (isLaid.has(id) ? 0 : 1e12) + areas.get(id)!
    if (!rival || rank(body) > rank(rival)) best.set(set, body)
  }
  return new Set(best.values())
}

/**
 * Leave out a snap on leather that is held already: it closes onto the piece, it
 * does not carry or bend it. That is so among or beside the stitches, and wherever
 * a piece that is sewn down has the other one behind it.
 */
function withoutLoops<T extends { join: ResolvedFaceJoin; pieceId: string }>(ties: T[], meshById: ReadonlyMap<string, PieceMeshData>): T[] {
  return ties.filter(({ join, pieceId }) => {
    if (!join.opens) return true
    const snap = seenFrom(join, pieceId)
    const fast = ties.filter((tie) => tie.pieceId === pieceId && !tie.join.opens)
    const held = fast.flatMap((tie) => tie.join.spots.map(seenFrom(tie.join, pieceId).mine))
    return !join.spots.map(snap.mine).every((point) => liesAmong(point, held) || fast.some((tie) => {
      const seen = seenFrom(tie.join, pieceId)
      if (tie.join.kind !== 'sewn' || seen.otherId === snap.otherId) return false
      const { onto, off } = fitFlat(tie.join.spots.map((spot) => ({ at: seen.mine(spot), on: seen.theirs(spot) })), liesMirrored(tie.join))
      return off <= 1 && contains(meshById.get(seen.otherId)!.outer, onto(point))
    }))
  })
}

/** Whether a laid piece covers a spot of the piece it lies on. Only one that lies flat there says so, and of a folded one only the part that is held. */
function coveredBy(pairs: FaceSpot[], join: ResolvedFaceJoin, mesh: PieceMeshData, point: Point, folds: readonly FoldLine[] = []) {
  if (pairs.length < 2) return false
  const { onto, off } = fitFlat(pairs, liesMirrored(join))
  if (off > 1) return false
  const at = onto(point)
  const isOn = (loop: readonly Point[]) => contains(loop, at) || distanceToLoop(loop, at) < COVER_MM
  if (!isOn(mesh.outer)) return false
  const parts = join.kind === 'sewn' ? splitPieceByFolds(mesh.outer, turningFolds(folds)) : []
  return parts.length < 2 || parts.some(({ polygon }) => isOn(polygon) && pairs.some((pair) => contains(polygon, pair.on)))
}

export function contains(loop: readonly Point[], { x, y }: Point) {
  let inside = false
  loop.forEach((a, index) => {
    const b = loop[(index + 1) % loop.length]
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside
  })
  return inside
}

export function distanceToLoop(loop: readonly Point[], { x, y }: Point) {
  return Math.min(...loop.map((a, index) => {
    const b = loop[(index + 1) % loop.length]
    const [dx, dy] = [b.x - a.x, b.y - a.y]
    const length = dx * dx + dy * dy
    const t = length > 0 ? Math.min(1, Math.max(0, ((x - a.x) * dx + (y - a.y) * dy) / length)) : 0
    return Math.hypot(x - a.x - dx * t, y - a.y - dy * t)
  }))
}

const flatLeather: Leather = {
  point: ({ x, y }, height = 0) => new Vector3(x, height, y),
  normal: () => new Vector3(0, 1, 0),
}

/** Lay a piece on its one spot, turned as asked or, failing that, as little as it can be. */
function turnAboutSpot({ held, from, join, onto, was, mesh }: {
  held: Held
  from: Leather
  join: ResolvedFaceJoin
  onto: Leather
  /** Where a piece that starts out flat stood. Null for one that is moved from where it stands. */
  was: PiecePlacement3D | null
  mesh: PieceMeshData
}): Matrix4 {
  const { at, to } = held
  const front = held.front!.clone().normalize()
  /** Down the page and across it, on the leather. */
  const axes = (leather: Leather, point: Point) => {
    const up = leather.normal(point).normalize()
    const middle = leather.point(point)
    const down = leather.point({ x: point.x, y: point.y + 0.5 }).sub(middle)
      .sub(leather.point({ x: point.x, y: point.y - 0.5 }).sub(middle))
    down.addScaledVector(up, -down.dot(up)).normalize()
    return { up, down, right: down.clone().cross(up) }
  }
  const mine = axes(from, at)
  const start = new Matrix4().makeBasis(mine.right, mine.up, mine.down)
  let down: Vector3
  if (join.turnDeg !== undefined) {
    const seen = seenFrom(join, held.pieceId)
    const spot = seen.theirs(join.spots[0])
    // Laid the other way round, the turn is read the other way too.
    const turn = (seen.otherId === join.ontoPieceId ? 1 : -1) * join.turnDeg * (Math.PI / 180)
    const theirs = axes(onto, spot)
    down = theirs.down.clone().applyAxisAngle(theirs.up, -turn)
  } else {
    const before = was ? poseFromPlacement(mesh, was).matrix : new Matrix4()
    const [wasDown, wasUp] = [mine.down, mine.up].map((axis) => axis.clone().transformDirection(before))
    // Of the turns that face it right, the nearest to how it stood.
    const wasRight = wasDown.clone().cross(wasUp)
    const flat = (vector: Vector3) => vector.addScaledVector(front, -vector.dot(front))
    const wanted = flat(wasDown.clone()).add(front.clone().cross(flat(wasRight.clone())))
    down = wanted.lengthSq() > 1e-6 ? wanted.normalize() : flat(new Vector3(1, 0, 0)).add(flat(new Vector3(0, 0, 0.5))).normalize()
  }
  down.addScaledVector(front, -down.dot(front)).normalize()
  const turn = new Matrix4().makeBasis(down.clone().cross(front), front, down).multiply(start.transpose())
  return turn.setPosition(to.clone().sub(from.point(at).applyMatrix4(turn)))
}

/** Points of a piece along its edge seams, each with the point it is sewn to. */
function seamPoints(mesh: PieceMeshData, seamConnections: readonly SeamConnection[], meshById: Map<string, PieceMeshData>) {
  return seamConnections.flatMap((seam) => {
    const [from, to] = (['from', 'to'] as const).map((name) => resolveConnectionSide(meshById, seam, name))
    if (!from || !to) return []
    return Array.from({ length: 5 }, (_, index) => index / 4).flatMap((share) => {
      const [a, b] = [{ side: from, along: share }, { side: to, along: seam.reversed === false ? share : 1 - share }].map(({ side, along }) => {
        const { stretch, t } = sampleSide(side.stretches, side.lengthMm * along)
        return { pieceId: stretch.pieceId, point: stretchPoint(stretch, t) }
      })
      return [[a, b], [b, a]].flatMap(([mine, other]) =>
        (mine.pieceId === mesh.pieceId ? [{ at: mine.point, otherId: other.pieceId, on: other.point }] : []))
    })
  })
}

/** Along one line or nearly, beside the size of the piece, so that the piece hinges there. */
function isNarrow(points: readonly Point[], mesh: PieceMeshData) {
  const size = Math.max(mesh.bounds.width, mesh.bounds.height)
  let least = Infinity
  for (let step = 0; step < 36; step += 1) {
    const angle = (step * Math.PI) / 36
    const reach = points.map(({ x, y }) => x * Math.cos(angle) + y * Math.sin(angle))
    least = Math.min(least, Math.max(...reach) - Math.min(...reach))
  }
  return least <= Math.max(2, size * 0.15)
}

/** The ways a piece may be bent as a strip: along its length first, then across it, then between its spots. */
function stripDirections(mesh: PieceMeshData, held: readonly Held[]): Point[] {
  let [long, longest] = [0, -Infinity]
  for (let step = 0; step < 90; step += 1) {
    const angle = (step * Math.PI) / 90
    const [c, s] = [Math.cos(angle), Math.sin(angle)]
    const [along, across] = [mesh.outer.map(({ x, y }) => x * c + y * s), mesh.outer.map(({ x, y }) => y * c - x * s)]
    const width = Math.max(...across) - Math.min(...across)
    // The narrowest box round the piece says which way it runs.
    const slim = Math.max(...along) - Math.min(...along) - 2 * width
    if (slim > longest + 1e-6) [long, longest] = [angle, slim]
  }
  const angles = [long, long + Math.PI / 2]
  const far = held.reduce((a, b) => (Math.hypot(b.at.x - held[0].at.x, b.at.y - held[0].at.y) > Math.hypot(a.at.x - held[0].at.x, a.at.y - held[0].at.y) ? b : a), held[0])
  if (far !== held[0]) angles.push(Math.atan2(far.at.y - held[0].at.y, far.at.x - held[0].at.x))
  return angles.map((angle) => ({ x: Math.cos(angle), y: Math.sin(angle) }))
}

/** Few enough places to hold a strip by, ends included. */
function thinned(held: readonly Held[]): Held[] {
  if (held.length <= MOST_PINS) return [...held]
  return Array.from({ length: MOST_PINS }, (_, index) => held[Math.round((index * (held.length - 1)) / (MOST_PINS - 1))])
}

export type FaceJoinGap = {
  joinId: string
  name: string
  /** How far the worst spot is from where it lies face to face. */
  gapMm: number
  /** The spots of that place, on each piece. */
  worst: FaceSpot
  closed: boolean
  /** For a clasp: how its post should be turned on the page for the window to go over it. */
  postRotationDeg?: number
  /** The faces that really meet, where the join names others. */
  meets?: MeetingFaces
  /** For a closure that misses: where on the page of the other piece it comes down. */
  landsAt?: Point
}

/** Measure every join on leather as it stands. The rule for closed is the one seams have. */
export function measureFaceJoinGaps(params: {
  faceJoins: readonly ResolvedFaceJoin[]
  layers: ReadonlyMap<string, readonly number[]>
  thicknessMm: number
  leatherOf: (pieceId: string) => Leather | null
  creasesOf?: FaceJoinLayout['creasesOf']
}): FaceJoinGap[] {
  const { faceJoins, layers, thicknessMm, leatherOf, creasesOf } = params
  return faceJoins.flatMap((join): FaceJoinGap[] => {
    const [piece, onto] = [leatherOf(join.pieceId), leatherOf(join.ontoPieceId)]
    if (!piece || !onto) return []
    const awayAt = (index: number) => thicknessMm * (1 + (layers.get(join.id)?.[index] ?? 0))
    // Right in a crease the layers bunch up, and there is no telling what is beside what.
    const creases = join.kind === 'sewn' ? creasesOf?.(join.ontoPieceId) ?? [] : []
    const isBunched = join.spots.map(({ on }, index) => creases.some((line) => distanceToLoop(line, on) <= awayAt(index) * 1.05))
    const gaps = join.spots.map((spot, index) => (isBunched[index] && isBunched.includes(false) ? 0
      : piece.point(spot.at).distanceTo(onto.point(spot.on, outward(join.side) * awayAt(index)))))
    const gapMm = Math.max(...gaps)
    const closed = gapMm <= SEAM_CLOSED_TOLERANCE_MM
    const [plate, post] = join.markers ?? []
    const meets = join.kind === 'fixing' ? facesMeeting(piece, onto, join.spots[0], thicknessMm) : null
    // Named wrongly, the faces are a layer or two out. Named rightly, they close.
    const misnamed = meets && (meets.side !== join.side || meets.faceDown !== (join.faceDown === true)) &&
      (closed || (join.opens && landing(piece, onto, join, meets.side, thicknessMm) !== null))
    const landsAt = join.opens && !closed && !misnamed ? landing(piece, onto, join, join.side, thicknessMm * (1 + (layers.get(join.id)?.[0] ?? 0))) : null
    return [{
      joinId: join.id, name: join.name, gapMm, worst: join.spots[gaps.indexOf(gapMm)], closed,
      ...(landsAt ? { landsAt } : {}),
      ...(misnamed ? { meets } : {}),
      ...(plate?.kind === 'clasp' && post?.kind === 'clasp' ? { postRotationDeg: directionAcross(piece, plate, onto, post) } : {}),
    }]
  })
}

/** The spot under the first half of a closure, where the other half would meet it. Null when it hangs in the air. */
function landing(piece: Leather, onto: Leather, join: ResolvedFaceJoin, side: PieceFace, awayMm: number): Point | null {
  const { at, on } = join.spots[0]
  const target = piece.point(at)
  const height = outward(side) * awayMm
  let spot = on
  for (let step = 0; step < 6; step += 1) {
    const off = target.clone().sub(onto.point(spot, height))
    if (off.length() <= LANDED_MM) return { x: Math.round(spot.x * 100) / 100, y: Math.round(spot.y * 100) / 100 }
    const along = (dx: number, dy: number) =>
      off.dot(onto.point({ x: spot.x + dx, y: spot.y + dy }).sub(onto.point({ x: spot.x - dx, y: spot.y - dy })))
    spot = { x: spot.x + along(0.5, 0), y: spot.y + along(0, 0.5) }
  }
  return target.distanceTo(onto.point(spot, height)) <= SEAM_CLOSED_TOLERANCE_MM ? { x: Math.round(spot.x * 100) / 100, y: Math.round(spot.y * 100) / 100 } : null
}

/** Which face of each piece looks at the other where they lie on each other. Null where that cannot be told. */
function facesMeeting(piece: Leather, onto: Leather, { at, on }: FaceSpot, thicknessMm: number): MeetingFaces | null {
  const up = onto.normal(on).normalize()
  const height = piece.point(at).sub(onto.point(on)).dot(up)
  const facing = piece.normal(at).normalize().dot(up)
  if (Math.abs(height) < thicknessMm / 2 || Math.abs(facing) < 0.7) return null
  const side: PieceFace = height > 0 ? 'front' : 'back'
  return { side, faceDown: facing * outward(side) < 0 }
}

/** The direction a part lies in, read off on the page of the piece it closes on. Between 0 and 180. */
function directionAcross(piece: Leather, plate: HardwareMarker, onto: Leather, post: HardwareMarker) {
  const step = (leather: Leather, { x, y }: Point, dx: number, dy: number) =>
    leather.point({ x: x + dx, y: y + dy }).sub(leather.point({ x: x - dx, y: y - dy }))
  const angle = (partOf(plate).rotationDeg * Math.PI) / 180
  const along = step(piece, plate.point, Math.cos(angle), Math.sin(angle))
  const turned = (Math.atan2(along.dot(step(onto, post.point, 0, 1)), along.dot(step(onto, post.point, 1, 0))) * 180) / Math.PI
  return ((turned % 180) + 180) % 180
}
