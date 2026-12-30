/**
 * Bring the seams of an assembly together, by the least the leather has to do.
 *
 * First the pieces are only placed: swung about their seams, rolled or wrapped. A
 * net closes at the angle it was cut for, a boxed gusset at 90 degrees, a pocket on
 * its panel at 180, so the whole range is tried and the angle that leaves the least
 * open is kept. If that will not do, pieces are creased where their seams call for
 * it. Only then is the leather itself bent both ways, and it says how much it had to
 * stretch. What comes back is measured on the pieces as they end up.
 */

import type { FoldLine, PieceFit, PiecePlacement3D, SeamConnection } from '../cad/cad-types'
import { measureSeamGaps, widestSeamGap, type SeamGap } from '../assembly/seam-gaps'
import { splitPieceByFolds, type AssembledFoldRegion } from './assembled-fold-regions'
import { closeFaceJoins, type FaceClosure } from './close-face-joins'
import { creaseFolds, dartTip, inferCreases, signedArea, turnRestingFolds, type CreasePlan } from './crease-inference'
import { EASY_STRAIN } from './leather-limits'
import type { PieceMeshData } from './piece-mesh-data'
import { outlineKey, placementPivot, posedPiece, poseFromPlacement, turningFolds, type PiecePose } from './piece-pose'
import {
  solveSeamDrivenPlacements,
  toPlacement,
  type SeamDrivenPlacementOptions,
  type SeamDrivenPlacementResult,
} from './seam-driven-placement'
import type { ResolvedFaceJoin } from '../assembly/face-join-spots'
import { closestPlacement, joinLeather, outsideFaces, type LeatherStrain, type SeamJoin, type SheetCrease } from './seam-join'

export const ASSEMBLY_ANGLE_STEP_DEG = 5

/** Folds drawn on each piece that turn it, by piece id. */
export type DrawnFolds = ReadonlyMap<string, FoldLine[]>

/** Seam gaps of pieces standing where these placements put them. */
export function gapsForPlacements(params: {
  pieceMeshes: PieceMeshData[]
  seamConnections: SeamConnection[]
  thicknessMm: number
  placements: SeamDrivenPlacementResult['placements']
  drawnFolds?: DrawnFolds
}): SeamGap[] {
  const meshById = new Map(params.pieceMeshes.map((mesh) => [mesh.pieceId, mesh]))
  const poses = new Map(params.placements.flatMap((placement) => {
    const mesh = meshById.get(placement.pieceId)
    return mesh
      ? [[placement.pieceId, posedPiece(poseFromPlacement(mesh, placement, params.drawnFolds?.get(placement.pieceId)))] as const]
      : []
  }))
  return measureSeamGaps({ ...params, place: (pieceId, point) => poses.get(pieceId)?.point(point) ?? null })
}

export type Assembly = {
  pieceMeshes: PieceMeshData[]
  seamConnections: SeamConnection[]
  thicknessMm: number
  drawnFolds?: DrawnFolds
  /** Creases drawn on pieces that nobody has turned yet. Closing the seams may turn them. */
  restingFolds?: DrawnFolds
  /** Pieces laid on the faces of others, once the seams are shut. */
  faceJoins?: ResolvedFaceJoin[]
  /** Where pieces stand now, for the ones no seam reaches. */
  standing?: PiecePlacement3D[]
}

/** The assembly with its resting creases turned to one angle. */
function withRestingFoldsTurned(assembly: Assembly, angleDeg: number): Assembly {
  const { pieceMeshes, seamConnections, drawnFolds, restingFolds } = assembly
  const faces = outsideFaces(pieceMeshes, seamConnections)
  const turned = pieceMeshes.flatMap((mesh) => {
    const folds = restingFolds?.get(mesh.pieceId)
    return folds ? [[mesh.pieceId, turnRestingFolds({ mesh, folds, angleDeg, outside: faces.get(mesh.pieceId) ?? 1 })] as const] : []
  })
  return { ...assembly, drawnFolds: new Map([...(drawnFolds ?? []), ...turned]) }
}

/** Creases of a plan as fold lines at one angle, every piece turned away from its outer face. */
function plannedFolds({ pieceMeshes, seamConnections, drawnFolds }: Assembly, plan: CreasePlan, angleDeg: number) {
  const faces = outsideFaces(pieceMeshes, seamConnections)
  return new Map(pieceMeshes.flatMap((mesh) => {
    const creases = plan.get(mesh.pieceId)
    return creases
      ? [[mesh.pieceId, creaseFolds({
          mesh,
          creases: creases.map((crease) => ({ ...crease, angleDeg })),
          drawn: drawnFolds?.get(mesh.pieceId),
          outside: faces.get(mesh.pieceId) ?? 1,
        })] as const]
      : []
  }))
}

/** Every piece where its seams put it at one angle, creased by a plan if there is one. */
export function placeAtAngle(assembly: Assembly, angleDeg: number, plan?: CreasePlan): SeamDrivenPlacementResult {
  const { pieceMeshes, seamConnections, thicknessMm, drawnFolds } = assembly
  const planned = plan ? plannedFolds(assembly, plan, angleDeg) : new Map<string, FoldLine[]>()
  const foldRegions = new Map<string, AssembledFoldRegion[]>()
  for (const mesh of pieceMeshes) {
    const folds = [...(drawnFolds?.get(mesh.pieceId) ?? []), ...(planned.get(mesh.pieceId) ?? [])]
    if (folds.length > 0) foldRegions.set(mesh.pieceId, splitPieceByFolds(mesh.outer, folds))
  }
  const options: SeamDrivenPlacementOptions = { assemblyAngleDeg: angleDeg, materialThicknessMm: thicknessMm, foldRegions }
  const result = solveSeamDrivenPlacements({ pieceMeshes, seamConnections, options })
  const meshById = new Map(pieceMeshes.map((mesh) => [mesh.pieceId, mesh]))
  return {
    ...result,
    placements: result.placements.map((placement) => {
      const folds = planned.get(placement.pieceId)
      return folds ? { ...placement, fit: fitWith(meshById.get(placement.pieceId)!, folds, assembly.drawnFolds) } : placement
    }),
  }
}

function fitWith(mesh: PieceMeshData, folds: FoldLine[], drawnFolds?: DrawnFolds): PieceFit {
  const pivot = placementPivot(mesh)
  return {
    outlineKey: outlineKey(mesh),
    drawnFolds: Object.fromEntries(turningFolds(drawnFolds?.get(mesh.pieceId) ?? []).map((fold) => [fold.id, fold.angleDeg])),
    suggestedFolds: folds.map(({ start, end, angleDeg, direction }) => ({
      start: { x: start.x - pivot.x, y: start.y - pivot.z },
      end: { x: end.x - pivot.x, y: end.y - pivot.z },
      angleDeg: direction === 'mountain' ? -angleDeg : angleDeg,
    })),
  }
}

type Attempt = { assembly: Assembly; angleDeg: number; placements: PiecePlacement3D[]; gaps: SeamGap[]; stillOpen: SeamGap[]; widestMm: number }

function attempt(assembly: Assembly, placements: PiecePlacement3D[], angleDeg: number): Attempt {
  const gaps = gapsForPlacements({ ...assembly, placements })
  return {
    assembly, angleDeg, placements, gaps,
    stillOpen: gaps.filter((gap) => !gap.closed),
    widestMm: widestSeamGap(gaps)?.gapMm ?? 0,
  }
}

/**
 * Whether the seams only meet because the pieces lie in a pile: three or more in a
 * ring, fronts all outside, squashed flat. That is a form not yet opened, unlike a
 * pocket or a lining, which is sewn face up on its panel and belongs flat.
 */
export function isFlatPile(assembly: Assembly, placements: PiecePlacement3D[]) {
  const { pieceMeshes, seamConnections } = assembly
  const meshById = new Map(pieceMeshes.map((mesh) => [mesh.pieceId, mesh]))
  const normals = new Map(placements.flatMap((placement) => {
    const mesh = meshById.get(placement.pieceId)
    if (!mesh || placement.bend || placement.fit) return []
    return [[placement.pieceId, posedPiece(poseFromPlacement(mesh, placement)).normal(mesh.outer[0])] as const]
  }))
  const links = seamConnections.flatMap((seam) => {
    const [from, to] = [meshById.get(seam.from.pieceId), meshById.get(seam.to.pieceId)]
    if (seam.kind === 'aligned' || !from || !to || from === to) return []
    const [a, b] = [normals.get(from.pieceId), normals.get(to.pieceId)]
    if (!a || !b || Math.abs(a.dot(b)) < 0.99) return []
    const sameWinding = Math.sign(signedArea(from.outer)) === Math.sign(signedArea(to.outer))
    return (seam.reversed !== false) === sameWinding ? [[from.pieceId, to.pieceId]] : []
  })
  // Strip loose ends until only rings are left; two pieces sewn twice are not one.
  const neighbours = new Map<string, Set<string>>()
  for (const [a, b] of links) {
    neighbours.set(a, (neighbours.get(a) ?? new Set()).add(b))
    neighbours.set(b, (neighbours.get(b) ?? new Set()).add(a))
  }
  for (let stripped = true; stripped; ) {
    stripped = false
    for (const [pieceId, others] of neighbours) {
      if (others.size > 1) continue
      for (const other of others) neighbours.get(other)!.delete(pieceId)
      neighbours.delete(pieceId)
      stripped = true
    }
  }
  return neighbours.size >= 3
}

const better = (a: Attempt, b: Attempt) =>
  a.stillOpen.length < b.stillOpen.length || (a.stillOpen.length === b.stillOpen.length && a.widestMm < b.widestMm - 0.01)

/** The angle that leaves the least open. Resting creases turn with everything else when asked to. */
export function findClosingAngle(assembly: Assembly, plan?: CreasePlan, turnResting = false): Attempt {
  let best: Attempt | null = null
  for (let angleDeg = 0; angleDeg <= 180; angleDeg += ASSEMBLY_ANGLE_STEP_DEG) {
    const standing = turnResting ? withRestingFoldsTurned(assembly, angleDeg) : assembly
    const next = attempt(standing, placeAtAngle(standing, angleDeg, plan).placements, angleDeg)
    if (!best || better(next, best)) best = next
  }
  return best!
}

export type SeamClosure = {
  angleDeg: number
  placements: PiecePlacement3D[]
  gaps: SeamGap[]
  /** What the leather had to do. `shaped` is curved both ways, and only that strains it. */
  by: 'placing' | 'creasing' | 'shaping'
  strain: { stretched: LeatherStrain; gathered: LeatherStrain } | null
  /** The leather had to pass through itself. */
  tangled: boolean
  /** Creases of the drawing that were lying open, as they are turned now. */
  turnedFolds: FoldLine[]
  /** What was laid on the faces of other pieces, when any was. */
  faces?: Omit<FaceClosure, 'turnedFolds'>
}

/** Close the seams, and then lay on what is joined to a face. No face join changes where a seam puts a piece. */
export function closeSeams(assembly: Assembly): SeamClosure {
  const closure = closeEdgeSeams(assembly)
  if (!assembly.faceJoins?.length) return closure
  // What no seam reaches stays where it stands until a face join lays it somewhere.
  const sewn = new Set(assembly.seamConnections.flatMap(({ from, to }) => [from.pieceId, to.pieceId]))
  closure.placements = closure.placements.filter(({ pieceId }) => sewn.has(pieceId))
  const { turnedFolds, ...faces } = closeFaceJoins(assembly, closure)
  const laid = new Set(faces.placements.map(({ pieceId }) => pieceId))
  const placements = [...closure.placements.filter(({ pieceId }) => !laid.has(pieceId)), ...faces.placements]
  const folds = turnedFolds.length > 0
    ? new Map([...(assembly.drawnFolds ?? []), ...[...(assembly.restingFolds ?? [])].map(([pieceId, resting]) =>
        [pieceId, resting.map((fold) => turnedFolds.find(({ id }) => id === fold.id) ?? fold)] as const)])
    : assembly.drawnFolds
  // A tab sewn on by its end may have been bent over since, so its seam is measured again.
  const gaps = gapsForPlacements({ ...assembly, placements, drawnFolds: folds })
  return { ...closure, placements, gaps, turnedFolds, faces }
}

/** Close the seams by the first of the ways above that does it. */
function closeEdgeSeams(assembly: Assembly): SeamClosure {
  const placed = findClosingAngle(assembly)
  const closure = (found: Attempt, by: SeamClosure['by']): SeamClosure =>
    ({
      angleDeg: found.angleDeg, placements: found.placements, gaps: found.gaps, by, strain: null, tangled: false,
      turnedFolds: found.assembly === assembly
        ? []
        : [...(assembly.restingFolds?.keys() ?? [])].flatMap((pieceId) => found.assembly.drawnFolds?.get(pieceId) ?? []),
    })
  const shapedClosure = ({ found, join }: NonNullable<ReturnType<typeof shapeLeather>>): SeamClosure => ({
    ...closure(found, 'shaping'),
    strain: { stretched: join.stretched, gathered: join.gathered },
    tangled: join.crossings > 0,
  })
  // Folds drawn by hand are the maker's to set; seams on them are not chased.
  // A dart is the exception: no fold shuts it, only the leather doming does.
  const meshById = new Map(assembly.pieceMeshes.map((mesh) => [mesh.pieceId, mesh]))
  const drawn = (seam: SeamConnection) =>
    [seam.from.pieceId, seam.to.pieceId].some((pieceId) => assembly.drawnFolds?.has(pieceId)) && !dartTip(meshById, seam)
  const seamById = new Map(assembly.seamConnections.map((seam) => [seam.id, seam]))
  if (placed.stillOpen.every((gap) => drawn(seamById.get(gap.seamId)!))) {
    if (!isFlatPile(assembly, placed.placements)) return closure(placed, 'placing')
    const opened = shapeLeather(assembly, [0, 60, 90].map((angleDeg) => ({ plan: new Map(), angleDeg })))
    return opened && opened.found.stillOpen.length === 0 && isClean(opened.join)
      ? shapedClosure(opened)
      : closure(placed, 'placing')
  }

  // Creases that are drawn say where the maker means to fold, so they come first.
  const none: CreasePlan = new Map()
  const drawnOn = [...(assembly.drawnFolds?.keys() ?? [])]
  const resting = [...(assembly.restingFolds?.keys() ?? [])]
  const candidates = [
    ...(resting.length > 0
      ? [none, ...inferCreases({ ...assembly, foldedPieceIds: new Set([...drawnOn, ...resting]) })].map((plan) => ({ plan, turn: true }))
      : []),
    ...inferCreases({ ...assembly, foldedPieceIds: new Set(drawnOn) }).map((plan) => ({ plan, turn: false })),
  ]
  const creased = candidates.map(({ plan, turn }) => ({ plan, found: findClosingAngle(assembly, plan, turn) }))
  const shut = creased.find(({ found }) => found.stillOpen.length === 0)
  if (shut) return closure(shut.found, 'creasing')

  const best = creased.reduce((a, b) => (better(b.found, a.found) ? b : a), { plan: none, found: placed })
  const shaped = shapeLeather(best.found.assembly, [
    ...(best.plan.size > 0 ? [{ plan: best.plan, angleDeg: best.found.angleDeg }] : []),
    { plan: none, angleDeg: 0 },
    { plan: none, angleDeg: 60 },
    { plan: none, angleDeg: 90 },
  ])
  if (!shaped || !better(shaped.found, best.found)) {
    return closure(best.found, best.plan.size > 0 || best.found.assembly !== assembly ? 'creasing' : 'placing')
  }
  return shapedClosure(shaped)
}

const isClean = ({ widestMm, crossings, stretched, gathered }: SeamJoin) =>
  widestMm < 0.5 && crossings === 0 && stretched.ratio - 1 < EASY_STRAIN && 1 - gathered.ratio < EASY_STRAIN

/**
 * Bend the leather both ways. Where it starts can decide which of two forms it falls
 * into, so starts are tried until one gives a form with nothing wrong with it.
 */
function shapeLeather(assembly: Assembly, starts: Array<{ plan: CreasePlan; angleDeg: number }>) {
  const { pieceMeshes, seamConnections, thicknessMm, drawnFolds } = assembly
  const meshById = new Map(pieceMeshes.map((mesh) => [mesh.pieceId, mesh]))
  const tried = new Set<string>()
  type Start = { join: SeamJoin; refine: (coarse: SeamJoin) => SeamJoin; poses: Map<string, PiecePose>; angleDeg: number }
  let best: Start | null = null
  const cost = ({ widestMm, crossings, stretched, gathered }: SeamJoin) =>
    Math.max(0, widestMm - 0.5) * 10 + Math.min(crossings, 50) + (stretched.ratio - gathered.ratio) * 5
  for (const { plan, angleDeg } of starts) {
    const key = `${angleDeg}:${plan.size}`
    if (tried.has(key)) continue
    tried.add(key)
    const poses = new Map(placeAtAngle(assembly, angleDeg, plan).placements.map((placement) => {
      const mesh = meshById.get(placement.pieceId)!
      return [placement.pieceId, poseFromPlacement(mesh, placement, drawnFolds?.get(placement.pieceId))] as const
    }))
    const creases = new Map(pieceMeshes.map(({ pieceId }): [string, SheetCrease[]] => [pieceId, [
      ...(plan.get(pieceId) ?? []),
      ...(drawnFolds?.get(pieceId) ?? []).map(({ start, end }) => ({ start, end, drawn: true })),
    ]]))
    const { coarse, refine } = joinLeather({ pieceMeshes, seamConnections, poses, creases, thicknessMm })
    const join = coarse()
    if (!best || cost(join) < cost(best.join)) best = { join, refine, poses, angleDeg }
    if (isClean(join)) break
  }
  if (!best) return null
  const join = best.refine(best.join)
  return { join, found: attempt(assembly, placementsFor(assembly, join, best.poses), best.angleDeg) }
}

/** Off flat by less than this and a piece is drawn flat. */
const FLAT_MM = 0.25

function placementsFor({ pieceMeshes, drawnFolds }: Assembly, join: SeamJoin, poses: Map<string, PiecePose>): PiecePlacement3D[] {
  const meshById = new Map(pieceMeshes.map((mesh) => [mesh.pieceId, mesh]))
  // The solve floats in space. Stand it where the largest piece was placed.
  const matrices = join.pieces.map((piece) => closestPlacement(piece))
  const largest = join.pieces.reduce((best, piece, index) => (piece.rest.length > join.pieces[best].rest.length ? index : best), 0)
  const settle = poses.get(join.pieces[largest].pieceId)!.matrix.clone().multiply(matrices[largest].clone().invert())
  const round = (value: number) => Math.round(value * 100) / 100
  return join.pieces.map((piece, index) => {
    const mesh = meshById.get(piece.pieceId)!
    const pivot = placementPivot(mesh)
    const placement = toPlacement(piece.pieceId, { matrix: settle.clone().multiply(matrices[index]), bend: null }, pivot)
    const local = matrices[index].clone().invert()
    const positionsMm: number[] = []
    let off = 0
    const point = pivot.clone()
    for (let at = 0; at < piece.positions.length; at += 3) {
      point.fromArray(piece.positions, at).applyMatrix4(local).sub(pivot)
      off = Math.max(off, Math.abs(point.y))
      positionsMm.push(round(point.x), round(point.y), round(point.z))
    }
    if (off < FLAT_MM) return placement
    return {
      ...placement,
      fit: {
        ...fitWith(mesh, piece.creases.filter(({ drawn }) => !drawn).map(({ start, end, turnDeg }) => ({
          id: '', name: '', start, end,
          angleDeg: Math.round(Math.abs(turnDeg)), maxAngleDeg: 180, direction: turnDeg < 0 ? 'mountain' : 'valley',
        })), drawnFolds),
        shape: {
          restMm: Array.from(piece.rest, (value, at) => round(value - (at % 2 === 0 ? pivot.x : pivot.z))),
          positionsMm,
          triangles: Array.from(piece.triangles),
        },
      },
    }
  })
}
