/**
 * Solve where pieces sit in 3D from the seams that join them.
 *
 * The alternative, and what this replaces, is typing six numbers per piece into
 * the inspector — three translations and three rotations — which is how the
 * assembled view worked. Seamer Studio never asks for that: it arranges pieces
 * on a body and lets the seams pull them together. Leather panels are stiff
 * rather than draping, so the equivalent here is not a cloth solve but a rigid
 * one: walk the seam graph and place each piece so its seam edge meets the edge
 * it is sewn to.
 *
 * The solve produces a flat, connected layout at an assembly angle of 0 — every
 * piece in one plane, folded open like a paper net. Raising the angle rotates
 * each piece about the seam it hangs from, so 90 degrees stands a gusset up and
 * 180 folds a lining back onto its panel. That single scrubber is what turns the
 * net into the object.
 *
 * A piece that no rigid pose can close is bent, in the one direction stiff
 * leather allows. A straight edge sewn to a run that turns wraps round it: a
 * gusset creases at the corners of its panel, a wall rolls round its base. A
 * strip held at both ends with length to spare arches, and one sewn to itself
 * rolls into a tube. A bent piece stands on its seam, so its angle stops at 90.
 *
 * The finished face goes outside. Pieces sewn face to face, so that their edges
 * run against each other, fold away from their fronts. A seam whose edges run the
 * same way holds one piece face up on the other, and there the piece goes on top:
 * one of the two is a lining by construction.
 *
 * Pieces are zero-thickness sheets to the rotation, and stacked by
 * `materialThicknessMm` afterwards: without that a lining folded flat onto its
 * panel shares the panel's plane exactly, and two layers sewn together render
 * as one.
 *
 * Coordinates here are document millimetres in the viewport's axis convention:
 * X is document X, Z is document Y, and Y is up out of the flat plane.
 */

import { bentSheet, type BendSpan, type SheetBend } from '@atelier/geometry'
import { Euler, MathUtils, Matrix4, Vector3 } from 'three'
import type { PiecePlacement3D, Point, SeamConnection } from '../cad/cad-types'
import type { AssembledFoldRegion } from './assembled-fold-regions'
import { signedArea } from './crease-inference'
import { resolveConnectionSide, stretchPoint } from '../assembly/seam-geometry'
import { seamsInSewOrder, type SeamSide } from '../assembly/seam-spans'
import type { PieceMeshData } from './piece-mesh'
import { pieceBendFor, placementPivot, posedPiece, type PiecePose } from './piece-pose'

const UP = new Vector3(0, 1, 0)
const MIN_AXIS_LENGTH = 1e-6
/** Turn per facet a bent piece is sampled and drawn at. */
export const BEND_STEP_RAD = MathUtils.degToRad(5)

export type SeamPlacementDiagnostic = {
  seamId: string
  pieceId: string
  /** Distance still separating the far ends of the two seam sides, in mm. */
  residualGapMm: number
  /**
   * The two sides are the same length but do not lie on each other yet, so the
   * piece has to crease, as a boxed gusset does at each corner. True while the
   * piece is still opened flat, and where nothing here can bend it.
   */
  requiresCrease: boolean
}

export type SeamDrivenPlacementResult = {
  placements: PiecePlacement3D[]
  /** Pieces no seam reaches, left where they were. */
  unplacedPieceIds: string[]
  /** Seams that could not be used, because a side would not resolve. */
  skippedSeamIds: string[]
  diagnostics: SeamPlacementDiagnostic[]
}

export type SeamDrivenPlacementOptions = {
  /**
   * Dihedral angle applied at every seam, in degrees. 0 lays the pieces out
   * flat and connected; 90 stands them up; 180 folds them closed.
   */
  assemblyAngleDeg?: number
  /** Piece to hold fixed. Defaults to the one with the largest area. */
  rootPieceId?: string
  /**
   * Leather thickness, in millimetres.
   *
   * The solve treats pieces as zero-thickness sheets, which is right for
   * deciding where a seam puts them and wrong for how they stack: a lining
   * folded onto its panel about their shared seam lands exactly in the panel's
   * plane, so the two occupy the same space and the assembly reads as one
   * sheet. Real leather sits one thickness up. Zero keeps the old behaviour.
   */
  materialThicknessMm?: number
  /**
   * How creases divide and turn a piece, for pieces that have any. Those shape it;
   * it is only placed, by its edges where the creases take them.
   */
  foldRegions?: ReadonlyMap<string, readonly AssembledFoldRegion[]>
}

/** Total turn above which a run counts as turning, and below which as straight. */
const TURNING_RAD = MathUtils.degToRad(15)
const STRAIGHT_RAD = MathUtils.degToRad(1)
/** A single corner this sharp is creased. Anything gentler is part of a curve. */
const CREASE_RAD = MathUtils.degToRad(15)
/** How far two sides may differ in length and still be eased together. */
const EASE_RATIO = 0.05
const TOUCHING_MM = 0.5

type SidePoint = { pieceId: string; point: Point }

type Side = {
  points: SidePoint[]
  pieceIds: string[]
  lengthMm: number
}

type Placed = PiecePose & {
  /** Which face a bend closes towards: 1 the front, -1 the back, 0 flat. */
  concave: number
}

/** One seam seen from the piece being placed. */
type Join = {
  seam: SeamConnection
  child: Side
  parent: Side
  /** The parent's side runs against the child's. */
  opposed: boolean
}

const flat = (point: Point) => new Vector3(point.x, 0, point.y)
const direction = (from: Vector3, to: Vector3) => to.clone().sub(from).normalize()

/** 1 where the interior lies to the left of the boundary walk in document axes, else -1. */
function windingOf(mesh: PieceMeshData) {
  return Math.sign(signedArea(mesh.outer)) || 1
}

/** Turn from one direction to the next about an axis, in radians. */
function turnAbout(axis: Vector3, from: Vector3, to: Vector3) {
  return Math.atan2(new Vector3().crossVectors(from, to).dot(axis), from.dot(to))
}

/** How much a flat side turns in all, however the turns alternate. */
function totalTurn(points: Point[]) {
  let total = 0
  for (let index = 2; index < points.length; index += 1) {
    const [a, b, c] = [flat(points[index - 2]), flat(points[index - 1]), flat(points[index])]
    if (a.distanceTo(b) > MIN_AXIS_LENGTH && b.distanceTo(c) > MIN_AXIS_LENGTH) {
      total += Math.abs(turnAbout(UP, direction(a, b), direction(b, c)))
    }
  }
  return total
}

function resolveSide(
  pieceMeshesById: Map<string, PieceMeshData>,
  connection: SeamConnection,
  side: SeamSide,
): Side | null {
  const resolved = resolveConnectionSide(pieceMeshesById, connection, side)
  if (!resolved) {
    return null
  }
  const { stretches, pieceIds, lengthMm } = resolved
  const last = stretches[stretches.length - 1]
  const points = stretches.map((stretch) => ({ pieceId: stretch.pieceId, point: stretchPoint(stretch, stretch.t0) }))
  points.push({ pieceId: last.pieceId, point: stretchPoint(last, last.t1) })
  return { points, pieceIds, lengthMm }
}

/**
 * Where a side of the placed pieces runs through the assembly. A straight edge
 * of a bent piece turns with it, so the edge is cut wherever the bend turns.
 */
function placedPath(side: Side, placed: Map<string, Placed>) {
  const path: Array<SidePoint & { position: Vector3 }> = []
  const add = (pieceId: string, point: Point) => {
    path.push({ pieceId, point, position: posedPiece(placed.get(pieceId)!).point(point) })
  }
  side.points.forEach(({ pieceId, point }, index) => {
    add(pieceId, point)
    const next = side.points[index + 1]
    const { bend, regions = [] } = placed.get(pieceId)!
    if (!next || next.pieceId !== pieceId) {
      return
    }
    if (!bend) {
      for (const t of creaseCrossings(regions, point, next.point)) {
        add(pieceId, { x: point.x + (next.point.x - point.x) * t, y: point.y + (next.point.y - point.y) * t })
      }
      return
    }
    const { curve, distance } = bentSheet(bend)
    const [from, to] = [distance(point), distance(next.point)]
    const cuts = curve.cuts(BEND_STEP_RAD).filter((s) => (s - from) * (s - to) < -1e-6)
    if (to < from) cuts.reverse()
    for (const s of cuts) {
      const t = (s - from) / (to - from)
      add(pieceId, { x: point.x + (next.point.x - point.x) * t, y: point.y + (next.point.y - point.y) * t })
    }
  })
  return path
}

/** Where an edge crosses the creases of its piece, as shares of its length. */
function creaseCrossings(regions: readonly AssembledFoldRegion[], from: Point, to: Point) {
  const [dx, dy] = [to.x - from.x, to.y - from.y]
  const crossings = regions.flatMap(({ hinges }) => hinges.map(({ start, end }) => {
    const [ex, ey] = [end.x - start.x, end.y - start.y]
    const across = dx * ey - dy * ex
    const on = across === 0 ? -1 : ((start.x - from.x) * dy - (start.y - from.y) * dx) / across
    // Only as far as the crease is drawn: its line runs on through other parts.
    return on < -1e-6 || on > 1 + 1e-6 ? -1 : ((start.x - from.x) * ey - (start.y - from.y) * ex) / across
  }))
  return [...new Set(crossings.map((t) => Math.round(t * 1e9) / 1e9))].filter((t) => t > 1e-6 && t < 1 - 1e-6).sort((a, b) => a - b)
}

/**
 * The bend that lays a straight edge along a path, as turns met along the edge.
 *
 * A sampled curve turns a little at every vertex; its bend is spread over half a
 * chord either side so the leather curves instead of creasing at each one.
 */
function wrapSpans(turns: Array<{ s: number; turn: number }>, lengthMm: number): { start: number; spans: BendSpan[] } | null {
  const met = turns.filter(({ turn }) => Math.abs(turn) > 1e-6)
  if (met.length === 0) {
    return null
  }
  const pieces = met.map(({ s, turn }, index) => {
    if (Math.abs(turn) >= CREASE_RAD) {
      return { from: s, to: s, turn }
    }
    const before = s - (met[index - 1]?.s ?? 0)
    const after = (met[index + 1]?.s ?? lengthMm) - s
    // Vertices of one curve are evenly spaced. A long gap is a straight run.
    const reach = Math.min(before, after) / 2
    return { from: s - reach, to: s + reach, turn }
  })
  const start = pieces[0].from
  const spans: BendSpan[] = []
  let cursor = start
  for (const { from, to, turn } of pieces) {
    if (from - cursor > 1e-6) {
      spans.push({ length: from - cursor, turn: 0 })
    }
    const previous = spans[spans.length - 1]
    const length = to - from
    const sameCurve = previous && previous.length > 0 && length > 0 &&
      Math.abs(previous.turn / previous.length - turn / length) < 0.02 * Math.abs(turn / length)
    if (sameCurve) {
      previous.length += length
      previous.turn += turn
    } else {
      spans.push({ length, turn })
    }
    cursor = to
  }
  return { start, spans }
}

/** The face creases close a piece towards: 1 its front, -1 its back, 0 when they cancel. */
function foldedTowards(regions: readonly AssembledFoldRegion[]) {
  let total = 0
  for (const { hinges, polygon } of regions) {
    const last = hinges[hinges.length - 1]
    if (!last) continue
    const [dx, dy] = [last.end.x - last.start.x, last.end.y - last.start.y]
    const side = polygon.reduce((sum, { x, y }) => sum + dx * (y - last.start.y) - dy * (x - last.start.x), 0)
    total += Math.sign(side) * last.angleDeg
  }
  return Math.sign(Math.round(total))
}

/** Half the angle of an arc whose chord is this share of its length. */
function archHalfAngle(chordShare: number) {
  const share = Math.min(Math.max(chordShare, 0), 1)
  let [low, high] = [0, Math.PI]
  for (let step = 0; step < 60; step += 1) {
    const middle = (low + high) / 2
    if (Math.sin(middle) / Math.max(middle, 1e-12) > share) low = middle
    else high = middle
  }
  return (low + high) / 2
}

/** Where a flat side lies along a line through `origin`, or null when it is not on that line. */
function onLine(side: Side, origin: Vector3, along: Vector3) {
  const offsets = side.points.map(({ point }) => flat(point).sub(origin))
  if (offsets.some((offset) => offset.clone().addScaledVector(along, -offset.dot(along)).length() > TOUCHING_MM)) {
    return null
  }
  return { from: offsets[0].dot(along), to: offsets[offsets.length - 1].dot(along) }
}

/**
 * Express a solved world transform as a `PiecePlacement3D`.
 *
 * The viewport rotates a piece about its own centroid (see
 * `assembled-model-builder`), so the stored translation is the residue left
 * after that rotation, and the Z component is negated to match the viewport's
 * left-handed document mapping.
 */
export function toPlacement(pieceId: string, { matrix, bend }: PiecePose, centroid: Vector3): PiecePlacement3D {
  const rotationOnly = new Matrix4().extractRotation(matrix)
  const euler = new Euler().setFromRotationMatrix(rotationOnly, 'XYZ')
  // Rotating about the centroid leaves the centroid's own displacement as the
  // whole of the translation: M*c = R*(c - c) + c + T, so T = M*c - c.
  const translation = centroid.clone().applyMatrix4(matrix).sub(centroid)

  return {
    pieceId,
    translationMm: {
      x: translation.x,
      y: translation.y,
      z: -translation.z,
    },
    rotationDeg: {
      x: (euler.x * 180) / Math.PI,
      y: (euler.y * 180) / Math.PI,
      z: (euler.z * 180) / Math.PI,
    },
    flipped: false,
    ...(bend ? { bend: pieceBendFor(bend) } : {}),
  }
}

export function solveSeamDrivenPlacements(params: {
  pieceMeshes: PieceMeshData[]
  seamConnections: SeamConnection[]
  options?: SeamDrivenPlacementOptions
}): SeamDrivenPlacementResult {
  const { pieceMeshes, seamConnections, options } = params
  const assemblyAngle = MathUtils.degToRad(options?.assemblyAngleDeg ?? 0)
  // Bent pieces stand on their seam at 90 degrees, and are bent in full by then.
  const standingAngle = Math.min(assemblyAngle, Math.PI / 2)
  const bentShare = standingAngle / (Math.PI / 2)
  const materialThicknessMm = Math.max(0, options?.materialThicknessMm ?? 0)
  const pieceMeshesById = new Map(pieceMeshes.map((mesh) => [mesh.pieceId, mesh]))

  if (pieceMeshes.length === 0) {
    return { placements: [], unplacedPieceIds: [], skippedSeamIds: [], diagnostics: [] }
  }

  const skippedSeamIds: string[] = []
  const diagnostics: SeamPlacementDiagnostic[] = []

  // Sewing order is the natural traversal order: it is the order a maker would
  // attach the pieces in, so the piece a seam hangs from is usually already placed.
  const seams = seamsInSewOrder(seamConnections)
    .filter((connection) => connection.kind === 'sewn' || connection.kind === 'hinge')
    .flatMap((connection) => {
      const from = resolveSide(pieceMeshesById, connection, 'from')
      const to = resolveSide(pieceMeshesById, connection, 'to')
      if (!from || !to) {
        skippedSeamIds.push(connection.id)
        return []
      }
      // Sewn sides run against each other, so the child's start meets the
      // parent's end unless the seam says the two run the same way.
      return [{ seam: connection, from, to, opposed: connection.reversed !== false }]
    })

  const isFolded = (pieceId: string) => options?.foldRegions?.has(pieceId) === true

  // A straight side sewn to one that turns has to follow it round. A tube with
  // two round ends can follow either, whichever is placed first.
  const wrapSeamIdsByPieceId = new Map<string, Set<string>>()
  for (const { seam, from, to } of seams) {
    for (const [straight, turning] of [[from, to], [to, from]]) {
      const pieceId = straight.pieceIds[0]
      if (
        straight.pieceIds.length === 1 &&
        !turning.pieceIds.includes(pieceId) &&
        !isFolded(pieceId) &&
        totalTurn(straight.points.map(({ point }) => point)) < STRAIGHT_RAD &&
        totalTurn(turning.points.map(({ point }) => point)) > TURNING_RAD &&
        Math.abs(straight.lengthMm - turning.lengthMm) <= EASE_RATIO * turning.lengthMm
      ) {
        wrapSeamIdsByPieceId.set(pieceId, (wrapSeamIdsByPieceId.get(pieceId) ?? new Set()).add(seam.id))
      }
    }
  }

  // What everything else is built round: the largest piece that keeps its shape.
  const area = (mesh: PieceMeshData) => Math.abs(signedArea(mesh.outer))
  const byArea = [...pieceMeshes].sort((left, right) => area(right) - area(left))
  const rootOf = (meshes: PieceMeshData[]) =>
    (meshes.find((mesh) => !wrapSeamIdsByPieceId.has(mesh.pieceId)) ?? meshes[0]).pieceId
  const rootPieceId = options?.rootPieceId && pieceMeshesById.has(options.rootPieceId)
    ? options.rootPieceId
    : rootOf(byArea)

  /** Roll of a piece sewn to itself along two opposite edges, or null. */
  const tubeBend = (pieceId: string, origin?: Point): SheetBend | null => {
    if (isFolded(pieceId) || bentShare === 0) {
      return null
    }
    for (const { from, to, opposed } of seams) {
      if (from.pieceIds.length !== 1 || to.pieceIds.length !== 1 || from.pieceIds[0] !== pieceId || to.pieceIds[0] !== pieceId) {
        continue
      }
      const [start, mate] = [from.points, opposed ? [...to.points].reverse() : to.points]
        .map((points) => points.map(({ point }) => flat(point)))
      const across = mate[0].clone().sub(start[0])
      const farAcross = mate[mate.length - 1].clone().sub(start[start.length - 1])
      const edge = direction(start[0], start[start.length - 1])
      const square = Math.abs(across.dot(edge)) < TOUCHING_MM && across.distanceTo(farAcross) < TOUCHING_MM
      if (!square || totalTurn(from.points.map(({ point }) => point)) > STRAIGHT_RAD || across.length() < TOUCHING_MM) {
        continue
      }
      // Away from the front, so the finished face ends up outside.
      return {
        origin: origin ?? from.points[0].point,
        angle: Math.atan2(across.z, across.x),
        start: origin ? flat(from.points[0].point).sub(flat(origin)).dot(across.clone().normalize()) : 0,
        spans: [{ length: across.length(), turn: -2 * Math.PI * bentShare }],
      }
    }
    return null
  }

  const foldsOf = (pieceId: string): Pick<Placed, 'regions' | 'concave'> => {
    const regions = options?.foldRegions?.get(pieceId)
    return { regions, concave: regions ? foldedTowards(regions) : 0 }
  }
  const placed = new Map<string, Placed>()
  const placeRoot = (pieceId: string) => {
    const bend = tubeBend(pieceId)
    placed.set(pieceId, { matrix: new Matrix4(), bend, ...(bend ? { concave: -1 } : foldsOf(pieceId)) })
  }
  placeRoot(rootPieceId)
  const sewnPieceIds = new Set(seams.flatMap(({ from, to }) => [...from.pieceIds, ...to.pieceIds]))

  const joinsOf = (pieceId: string): Join[] =>
    seams.flatMap(({ seam, from, to, opposed }) => {
      const childIsFrom = from.pieceIds.length === 1 && from.pieceIds[0] === pieceId
      const [child, parent] = childIsFrom ? [from, to] : [to, from]
      return child.pieceIds.length === 1 && child.pieceIds[0] === pieceId && !parent.pieceIds.includes(pieceId)
        ? [{ seam, child, parent, opposed }]
        : []
    })

  /** Place a piece by one of its seams, bent as its other seams ask. */
  const place = (pieceId: string, join: Join) => {
    const mesh = pieceMeshesById.get(pieceId)!
    const pathOf = ({ parent, opposed }: Join) => {
      const path = placedPath(parent, placed)
      return opposed ? path.reverse() : path
    }
    const target = pathOf(join)
    const parentPlaced = placed.get(target[0].pieceId)!
    const childPoints = join.child.points.map(({ point }) => point)
    const childStart = flat(childPoints[0])
    const childAlong = direction(childStart, flat(childPoints[1]))
    // The first stretch as the piece's own creases carry it, before it is placed.
    const own: Placed = { matrix: new Matrix4(), bend: null, ...foldsOf(pieceId) }
    const creased = posedPiece(own)
    const grip = { start: creased.point(childPoints[0]), up: UP.clone(), along: childAlong }
    if (own.regions) {
      const [first, second] = placedPath(join.child, new Map([[pieceId, own]]))
      grip.along = direction(first.position, second.position)
      grip.up = creased.normal({ x: (first.point.x + second.point.x) / 2, y: (first.point.y + second.point.y) / 2 })
    }

    // The frame of the seam: along it, out of the parent, and up from its face.
    // Aligned on the first stretch of each side. The two far ends instead would
    // span a run that turns corners at an angle that matches neither.
    const origin = target[0].position
    const along = direction(origin, target[1].position)
    // Read in the middle of the stretch: its ends can lie on a crease.
    const up = posedPiece(parentPlaced).normal({
      x: (target[0].point.x + target[1].point.x) / 2,
      y: (target[0].point.y + target[1].point.y) / 2,
    })
    const winding = windingOf(mesh)
    const parentWalk = join.opposed ? -1 : 1
    const inward = new Vector3().crossVectors(up, along)
      .multiplyScalar(-windingOf(pieceMeshesById.get(target[0].pieceId)!) * parentWalk)
    // Into the hollow of a parent that is bent. Behind a flat one, so that both
    // fronts are outside, unless the seam holds the piece face up on it.
    const parentWinding = windingOf(pieceMeshesById.get(target[0].pieceId)!)
    const faceToFace = join.opposed === (parentWinding === winding)
    // A pocket sewn round onto one flat half of a creased piece lies on that half.
    const liesOnParent = faceToFace && parentPlaced.regions !== undefined &&
      totalTurn(childPoints) > TURNING_RAD &&
      target.every(({ position }) => Math.abs(position.clone().sub(origin).dot(up)) < TOUCHING_MM)
    const hollow = liesOnParent ? 0 : parentPlaced.concave
    const towards = up.clone().multiplyScalar(hollow || (faceToFace ? -1 : 1))

    /** The child's front, when its leather leaves the seam in this direction. */
    const frontFor = (leaving: Vector3) => new Vector3().crossVectors(along, leaving).multiplyScalar(-winding)
    const leavingAt = (angle: number) =>
      inward.clone().multiplyScalar(-Math.cos(angle)).addScaledVector(towards, Math.sin(angle))
    const seat = (front: Vector3) =>
      new Matrix4()
        .makeBasis(along, front, new Vector3().crossVectors(along, front))
        .setPosition(origin)
        .multiply(
          new Matrix4()
            .makeBasis(grip.along, grip.up, new Vector3().crossVectors(grip.along, grip.up))
            .setPosition(grip.start)
            .invert(),
        )

    const wraps = wrapSeamIdsByPieceId.get(pieceId)?.has(join.seam.id)
    const others = joinsOf(pieceId).filter((other) =>
      other !== join && other.seam.id !== join.seam.id && other.parent.pieceIds.every((id) => placed.has(id)))
    const canBend = !isFolded(pieceId)

    let angle = wraps || hollow !== 0 ? standingAngle : assemblyAngle
    let front = frontFor(leavingAt(angle))
    let bend: SheetBend | null = null
    let liftMm = materialThicknessMm * Math.sin(angle / 2) ** 2

    if (wraps) {
      // The turns of the path, read in the plane the wrapped edge will lie in.
      const standing = frontFor(leavingAt(Math.PI / 2))
      const axis = new Vector3().crossVectors(along, standing)
      const stretchRatio = join.child.lengthMm / join.parent.lengthMm
      const turns: Array<{ s: number; turn: number }> = []
      let s = 0
      for (let index = 1; index + 1 < target.length; index += 1) {
        const [a, b, c] = [target[index - 1], target[index], target[index + 1]].map((entry) => entry.position)
        s += a.distanceTo(b) * stretchRatio
        turns.push({ s, turn: turnAbout(axis, direction(a, b), direction(b, c)) })
      }
      const wrap = bentShare > 0 ? wrapSpans(turns, join.child.lengthMm) : null
      if (wrap) {
        bend = {
          origin: childPoints[0],
          angle: Math.atan2(childAlong.z, childAlong.x),
          start: wrap.start,
          spans: wrap.spans.map(({ length, turn }) => ({ length, turn: turn * bentShare })),
        }
      }
    } else if (canBend) {
      const strap = archBetween(join, others)
      const held = strap ? null : arcAcross(join, others)
      const tube = strap || held ? null : tubeBend(pieceId, childPoints[0])
      if (strap) {
        // It closes as it lies. Folding it over would only lay it through
        // whatever the pieces it hangs from close against.
        angle = 0
        liftMm = 0
        front = frontFor(leavingAt(0))
        const outward = front.dot(towards) > 0 ? -1 : 1
        const half = archHalfAngle(1 - bentShare * (1 - strap.chordMm / strap.lengthMm)) * outward
        const quarter = strap.lengthMm / 4
        if (bentShare > 0) {
          bend = {
            origin: childPoints[0],
            angle: Math.atan2(childAlong.z, childAlong.x),
            start: strap.startMm,
            spans: [
              { length: quarter, turn: half },
              { length: quarter * 2, turn: -2 * half },
              { length: quarter, turn: half },
            ],
          }
        }
      } else if (held) {
        if (held.between) liftMm = 0
        front = frontFor(held.leaving)
        bend = held.turn === 0 ? null : {
          origin: childPoints[0],
          angle: Math.atan2(held.across.z, held.across.x),
          start: 0,
          // Turning back towards the chord, whichever face that is.
          spans: [{ length: held.widthMm, turn: held.turn * Math.sign(front.dot(held.back)) }],
        }
      } else if (tube && Math.abs(Math.sin(tube.angle) * childAlong.x - Math.cos(tube.angle) * childAlong.z) > 0.999) {
        // Rolled on the edge it hangs from, which stays straight.
        bend = tube
      }
    }

    const seated: Placed = {
      matrix: seat(front),
      bend,
      concave: bend ? Math.sign(bend.spans.reduce((sum, { turn }) => sum + turn, 0)) : own.concave,
      regions: own.regions,
    }
    // Off the parent's face, along its normal, so a chain of pieces stacks: the
    // child lands on a seam the parent's own lift already raised, and adds its
    // own on top.
    placed.set(pieceId, liftMm > 1e-9
      ? {
          ...seated,
          matrix: new Matrix4()
            .makeTranslation(towards.x * liftMm, towards.y * liftMm, towards.z * liftMm)
            .multiply(seated.matrix),
        }
      : seated)

    // Measured before the lift: the lift is deliberate, and counting it as a
    // gap would report every stacked seam as one that failed to close.
    const reached = posedPiece(seated)
    const residualGapMm = Math.max(
      reached.point(childPoints[childPoints.length - 1]).distanceTo(target[target.length - 1].position),
      reached.point(childPoints[0]).distanceTo(origin),
    )
    // Same length, different shape: the run turns and the piece would have to
    // turn with it. That is a crease, not a solver failure.
    const lengthsAgree = Math.abs(join.parent.lengthMm - join.child.lengthMm) < 0.5
    diagnostics.push({
      seamId: join.seam.id,
      pieceId,
      residualGapMm,
      requiresCrease: residualGapMm > 0.5 && lengthsAgree,
    })

    /**
     * A strip whose every seam lies on one straight line, held at two places
     * closer together than the leather between them.
     */
    function archBetween(first: Join, rest: Join[]) {
      if (rest.length === 0) {
        return null
      }
      const held = joinsOf(pieceId).map(({ child }) => onLine(child, childStart, childAlong))
      const own = onLine(first.child, childStart, childAlong)
      if (!own || held.some((entry) => entry === null)) {
        return null
      }
      for (const other of rest) {
        const tab = onLine(other.child, childStart, childAlong)!
        const path = pathOf(other).map(({ position }) => position.clone().sub(origin))
        const reach = [path[0], path[path.length - 1]].map((offset) => offset.dot(along))
        const strays = path.some((offset) =>
          offset.clone().addScaledVector(along, -offset.dot(along)).length() > TOUCHING_MM)
        if (strays || (reach[1] - reach[0]) * (tab.to - tab.from) <= 0) {
          continue
        }
        const after = Math.min(tab.from, tab.to) >= own.to - TOUCHING_MM
        const lengthMm = after ? Math.min(tab.from, tab.to) - own.to : own.from - Math.max(tab.from, tab.to)
        const chordMm = after ? Math.min(...reach) - own.to : own.from - Math.max(...reach)
        if (lengthMm > TOUCHING_MM && chordMm >= 0 && chordMm < lengthMm - TOUCHING_MM) {
          return { startMm: after ? own.to : own.from - lengthMm, lengthMm, chordMm }
        }
      }
      return null
    }

    /**
     * A piece held along two parallel edges no further apart than it is wide:
     * straight between them, or bowed. Between two pieces it bows away from them,
     * and off a single one it bows outwards as it folds over.
     */
    function arcAcross(first: Join, rest: Join[]) {
      if (angle === 0 || totalTurn(first.child.points.map(({ point }) => point)) > STRAIGHT_RAD) {
        return null
      }
      for (const other of rest) {
        const points = other.child.points.map(({ point }) => flat(point))
        const across = points[0].clone().sub(childStart)
        const shiftMm = across.dot(childAlong)
        across.addScaledVector(childAlong, -shiftMm)
        const widthMm = across.length()
        const far = points[points.length - 1].clone().sub(childStart)
        const parallel = far.addScaledVector(childAlong, -far.dot(childAlong)).distanceTo(across) < TOUCHING_MM
        if (widthMm < TOUCHING_MM || !parallel || totalTurn(other.child.points.map(({ point }) => point)) > STRAIGHT_RAD) {
          continue
        }
        const path = pathOf(other).map(({ position }) => position.clone().sub(origin))
        const chord = path[0].clone()
        const shiftHere = chord.dot(along)
        chord.addScaledVector(along, -shiftHere)
        const end = path[path.length - 1].clone()
        const parallelHere = end.addScaledVector(along, -end.dot(along)).distanceTo(chord) < TOUCHING_MM * 2
        const chordMm = chord.length()
        if (!parallelHere || Math.abs(shiftHere - shiftMm) > TOUCHING_MM * 2 || chordMm > widthMm + TOUCHING_MM) {
          continue
        }
        const onePiece = other.parent.pieceIds[0] === first.parent.pieceIds[0]
        if (onePiece && (hollow !== 0 || chordMm > widthMm - TOUCHING_MM)) {
          // Folding it over closes it as it is.
          continue
        }
        const straight = onePiece ? leavingAt(angle) : chordMm > TOUCHING_MM ? chord.normalize() : towards.clone()
        const back = onePiece ? leavingAt(angle + Math.PI / 2) : new Vector3().crossVectors(straight, along)
        if (!onePiece && back.dot(inward) < 0) back.negate()
        const spanMm = onePiece ? widthMm - (widthMm - chordMm) * (angle / Math.PI) : chordMm
        const half = spanMm > widthMm - 0.05 ? 0 : archHalfAngle(spanMm / widthMm)
        return {
          between: !onePiece,
          across,
          widthMm,
          turn: 2 * half,
          leaving: straight.clone().multiplyScalar(Math.cos(half)).addScaledVector(back, -Math.sin(half)),
          // At the seam, the face that looks the way the leather will turn.
          back: back.clone().multiplyScalar(Math.cos(half)).addScaledVector(straight, Math.sin(half)),
        }
      }
      return null
    }
  }

  // Repeat until no further progress: a seam whose parent is not yet placed on
  // one pass may become usable on the next. A piece that wraps waits for the
  // seam it wraps along, unless nothing else can go on without it.
  for (let progressed = true; progressed; ) {
    progressed = false
    for (const patient of [true, false]) {
      for (const { seam, from, to, opposed } of seams) {
        const ready = (side: Side) => side.pieceIds.every((pieceId) => placed.has(pieceId))
        if (ready(from) === ready(to)) {
          continue
        }
        const [parent, child] = ready(from) ? [from, to] : [to, from]
        // A side of two unplaced pieces is under-determined; leave it for a
        // seam that pins one of them down first.
        if (child.pieceIds.length !== 1) {
          continue
        }
        const wrapSeamIds = wrapSeamIdsByPieceId.get(child.pieceIds[0])
        if (patient && wrapSeamIds && !wrapSeamIds.has(seam.id)) {
          continue
        }
        place(child.pieceIds[0], { seam, child, parent, opposed })
        progressed = true
        if (!patient) break
      }
      if (progressed) break
    }
    // Pieces sewn only to each other close where they lie, round their own root.
    const apart = progressed ? [] : byArea.filter(({ pieceId }) => sewnPieceIds.has(pieceId) && !placed.has(pieceId))
    if (apart.length > 0) {
      placeRoot(rootOf(apart))
      progressed = true
    }
  }

  const placements: PiecePlacement3D[] = []
  const unplacedPieceIds: string[] = []
  for (const mesh of pieceMeshes) {
    const pose = placed.get(mesh.pieceId)
    if (!pose) {
      unplacedPieceIds.push(mesh.pieceId)
      continue
    }
    placements.push(toPlacement(mesh.pieceId, pose, placementPivot(mesh)))
  }

  return { placements, unplacedPieceIds, skippedSeamIds, diagnostics }
}
