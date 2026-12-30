/**
 * Opening and closing what has been made, without unpicking it.
 *
 * A finished wallet opens at some of its folds and not at others: the flap and
 * the front panel swing, the folds inside a sewn gusset cannot. A fold can open
 * when nothing but the leather across it holds its two sides together. A snap or
 * a buckle does not count, it is undone first. What is sewn or riveted to one
 * side goes where that side goes.
 */

import { MathUtils, Matrix4, Vector3 } from 'three'
import type { FoldInstructionNode, FoldLine, PiecePlacement3D, Point, SeamConnection } from '../cad/cad-types'
import { fitFlat, liesMirrored, type ResolvedFaceJoin } from '../assembly/face-join-spots'
import { resolveConnectionSide, stretchPoint } from '../assembly/seam-geometry'
import { seamPieceIds } from '../assembly/seam-spans'
import { regionContains, splitPieceByFolds, type AssembledFoldRegion } from './assembled-fold-regions'
import { compileFoldTimeline, foldOrderRankFromTimeline } from './fold-timeline'
import type { PieceMeshData } from './piece-mesh-data'
import type { RollFold } from './leather-roll'
import { currentFit, hingeMatrix, poseFromPlacement, turningFolds } from './piece-pose'
import { movePlacement, unplaced } from './shaped-placement'
import { turnOf } from './fold-turn'

/** Two creases of one spine lie no further apart than this. */
const SPINE_MM = 45
const PARALLEL = Math.sin(MathUtils.degToRad(8))
/** Leaning less than two degrees, and no higher than what is sewn onto a wallet. */
const [ROLL_FLAT, ROLL_HIGH_MM] = [Math.cos(MathUtils.degToRad(2)), 15]
const SPINE_SHARE = 0.4
const ROLL_PARALLEL = Math.sin(MathUtils.degToRad(1.5))
/** A flap inside a wallet has been folded for long, and does not lie down on what is beside it. */
const FLAP_RESTS_AT = 0.08

export type OpeningStep = { name: string; pieceId: string; foldLineIds: string[] }

export type Opening = {
  /** What moves together, in the order it closes. */
  steps: OpeningStep[]
  /** Snaps and buckles that come undone at some time. */
  releasedJoinIds: string[]
  /** How it bends as leather does, where one strip carries all the rest. */
  roll: RollPlan | null
  /** The folds and placements with the leather shut this far, from 0 for open to 1, and what is undone then. */
  at(closed: number): { foldLines: FoldLine[]; placements: PiecePlacement3D[]; steps: number[]; releasedJoinIds: string[] }
}

/** One strip of leather that folds along lines side by side, with everything else lying on it. */
export type RollPlan = {
  pieceId: string
  /** Across the folds, on the page. */
  along: Point
  start: number
  end: number
  still: number
  folds: RollFold[]
  /** How many steps this strip closes in, once the flaps lying on it have closed in `flapSteps` of their own. */
  stepCount: number
  flapSteps: number
  joinIds: readonly string[]
}

type Node = { pieceId: string; region: number }
type Hinge = { pieceId: string; foldId: string; parent: number; child: number }

function unionFind(size: number) {
  const parent = Array.from({ length: size }, (_, index) => index)
  const find = (index: number): number => (parent[index] === index ? index : (parent[index] = find(parent[index])))
  return { find, join: (a: number, b: number) => { parent[find(a)] = find(b) } }
}

const areaOf = (polygon: readonly Point[]) => Math.abs(polygon.reduce((sum, a, index) => {
  const b = polygon[(index + 1) % polygon.length]
  return sum + a.x * b.y - b.x * a.y
}, 0)) / 2

function nearestRegion(regions: readonly AssembledFoldRegion[], point: Point) {
  const inside = regions.findIndex((region) => regionContains(region, point))
  if (inside >= 0) return inside
  const off = regions.map(({ polygon }) => Math.min(...polygon.map((a, index) => {
    const b = polygon[(index + 1) % polygon.length]
    const [dx, dy] = [b.x - a.x, b.y - a.y]
    const length = dx * dx + dy * dy
    const t = length > 0 ? MathUtils.clamp(((point.x - a.x) * dx + (point.y - a.y) * dy) / length, 0, 1) : 0
    return Math.hypot(point.x - a.x - dx * t, point.y - a.y - dy * t)
  })))
  return off.indexOf(Math.min(...off))
}

/** The region most of these points fall in. */
function mostHeld(regions: readonly AssembledFoldRegion[], points: readonly Point[]) {
  const hits = regions.map(() => 0)
  for (const point of points) hits[nearestRegion(regions, point)] += 1
  return hits.indexOf(Math.max(...hits))
}

const hingeKey = (region: AssembledFoldRegion, depth: number) =>
  region.hinges.slice(0, depth).map(({ foldLineId, start, end }) => `${foldLineId}:${start.x},${start.y},${end.x},${end.y}`).join('|')

export function findOpening(params: {
  pieceMeshes: readonly PieceMeshData[]
  foldLines: readonly FoldLine[]
  drawnFolds: ReadonlyMap<string, readonly FoldLine[]>
  placements: readonly PiecePlacement3D[]
  seamConnections: readonly SeamConnection[]
  faceJoins: readonly ResolvedFaceJoin[]
  timeline?: FoldInstructionNode[]
}): Opening | null {
  const { pieceMeshes, foldLines, drawnFolds, seamConnections, faceJoins } = params
  const meshById = new Map(pieceMeshes.map((mesh) => [mesh.pieceId, mesh]))
  const placementById = new Map(params.placements.map((placement) => [placement.pieceId, placement]))
  const placementOf = (pieceId: string) => placementById.get(pieceId) ?? unplaced(pieceId)
  // A piece lying on another goes where that is drawn, folds and all. A snap says so only where nothing else does.
  const ids = pieceMeshes.map(({ pieceId }) => pieceId)
  const fastened = unionFind(ids.length)
  const joins = faceJoins.filter(({ pieceId, ontoPieceId, spots }) => meshById.has(pieceId) && meshById.has(ontoPieceId) && spots.length > 0)
  const fasten = (first: string, second: string) => fastened.join(ids.indexOf(first), ids.indexOf(second))
  for (const { opens, pieceId, ontoPieceId } of joins) if (!opens) fasten(pieceId, ontoPieceId)
  for (const connection of seamConnections) {
    if (connection.kind === 'aligned') continue
    const [first, ...others] = seamPieceIds(connection).filter((id) => meshById.has(id))
    for (const other of others) fasten(first, other)
  }
  const holds = new Set(joins.filter(({ opens, pieceId, ontoPieceId }) => {
    if (opens && fastened.find(ids.indexOf(pieceId)) === fastened.find(ids.indexOf(ontoPieceId))) return false
    fasten(pieceId, ontoPieceId)
    return true
  }))
  const laid = new Set([...holds].map(({ pieceId }) => pieceId))
  const foldsOf = (pieceId: string) => turningFolds(drawnFolds.get(pieceId) ?? [])
  /** The parts of a piece that is sewn on by one of them only: the rest is a flap, and swings. */
  const flapRegions = (mesh: PieceMeshData) => {
    const folds = foldsOf(mesh.pieceId)
    if (folds.length === 0) return null
    const regions = splitPieceByFolds(mesh.outer, folds)
    const held = joins.filter((join) => holds.has(join)).flatMap((join) =>
      [...(join.pieceId === mesh.pieceId ? join.spots.map(({ at }) => at) : []), ...(join.ontoPieceId === mesh.pieceId ? join.spots.map(({ on }) => on) : [])])
      .map((point) => nearestRegion(regions, point))
    return regions.length > 1 && held.length > 0 && held.every((region) => region === held[0]) ? { regions, held: held[0] } : null
  }
  const flaps = new Map(pieceMeshes.flatMap((mesh) => {
    const found = laid.has(mesh.pieceId) ? flapRegions(mesh) : null
    return found ? [[mesh.pieceId, found] as const] : []
  }))
  if (![...meshById.keys()].some((pieceId) => (flaps.has(pieceId) || !laid.has(pieceId)) && foldsOf(pieceId).length > 0)) return null

  const nodes: Node[] = []
  const firstNode = new Map<string, number>()
  const regionsOf = new Map<string, readonly AssembledFoldRegion[]>()
  const hinges: Hinge[] = []
  for (const mesh of pieceMeshes) {
    const { pieceId } = mesh
    const posed = laid.has(pieceId) ? null : poseFromPlacement(mesh, placementOf(pieceId), foldsOf(pieceId))
    const regions = flaps.get(pieceId)?.regions ?? (posed && !posed.shape && posed.regions ? posed.regions : [{ polygon: mesh.outer, hinges: [] }])
    regionsOf.set(pieceId, regions)
    firstNode.set(pieceId, nodes.length)
    const byChain = new Map(regions.map((region, index) => [hingeKey(region, region.hinges.length), index]))
    regions.forEach((region, index) => {
      nodes.push({ pieceId, region: index })
      const last = region.hinges[region.hinges.length - 1]
      const parent = byChain.get(hingeKey(region, region.hinges.length - 1))
      if (last && parent !== undefined) hinges.push({ pieceId, foldId: last.foldLineId, parent, child: index })
    })
  }
  const nodeAt = (pieceId: string, region: number) => firstNode.get(pieceId)! + region

  const links: Array<[number, number]> = []
  for (const connection of seamConnections) {
    if (connection.kind === 'aligned') continue
    const held = (['from', 'to'] as const).flatMap((name) =>
      (resolveConnectionSide(meshById, connection, name)?.stretches ?? [])
        .filter(({ pieceId }) => meshById.has(pieceId))
        .map((stretch) => nodeAt(stretch.pieceId, nearestRegion(regionsOf.get(stretch.pieceId)!, stretchPoint(stretch, (stretch.t0 + stretch.t1) / 2)))))
    for (const other of held.slice(1)) links.push([held[0], other])
  }
  /**
   * The part these places of a piece are over. A lining goes across several, and what is
   * sewn to it belongs to the one it lies on there.
   */
  const partUnder = (pieceId: string, points: readonly Point[], depth = 0): number => {
    const flap = flaps.get(pieceId)
    const part = flap ? mostHeld(flap.regions, points) : 0
    if (flap && part !== flap.held) return nodeAt(pieceId, part)
    const carrying = laid.has(pieceId) && depth < 8 ? joins.find((join) => holds.has(join) && join.pieceId === pieceId && join.spots.length > 1) : undefined
    if (!carrying) return nodeAt(pieceId, mostHeld(regionsOf.get(pieceId)!, points))
    return partUnder(carrying.ontoPieceId, points.map(fitFlat(carrying.spots, liesMirrored(carrying)).onto), depth + 1)
  }
  const undone: Array<{ id: string; ends: [number, number] }> = []
  const sewnOn = new Set<string>()
  for (const join of joins) {
    const ends: [number, number] = [
      nodeAt(join.pieceId, mostHeld(regionsOf.get(join.pieceId)!, join.spots.map(({ at }) => at))),
      nodeAt(join.ontoPieceId, mostHeld(regionsOf.get(join.ontoPieceId)!, join.spots.map(({ on }) => on))),
    ]
    if (!holds.has(join)) undone.push({ id: join.id, ends: [partUnder(join.pieceId, join.spots.map(({ at }) => at)), partUnder(join.ontoPieceId, join.spots.map(({ on }) => on))] })
    // A lining sewn down on both sides of a fold bends with it, so its first line says where it belongs.
    else if (join.kind === 'fixing' || !sewnOn.has(join.pieceId)) links.push(ends)
    if (join.kind === 'sewn') sewnOn.add(join.pieceId)
  }

  // A fold opens when taking its hinge away leaves its two sides apart.
  const held = new Set(hinges.filter((hinge) => {
    const sets = unionFind(nodes.length)
    for (const [a, b] of links) sets.join(a, b)
    for (const other of hinges) if (other !== hinge) sets.join(nodeAt(other.pieceId, other.parent), nodeAt(other.pieceId, other.child))
    return sets.find(nodeAt(hinge.pieceId, hinge.parent)) === sets.find(nodeAt(hinge.pieceId, hinge.child))
  }))
  const opens = new Set(hinges.map(({ foldId }) => foldId))
  for (const hinge of hinges) {
    // One crease over two flaps opens only as one, and a fold the solver added is not drawn.
    if (!foldsOf(hinge.pieceId).some(({ id }) => id === hinge.foldId) || held.has(hinge)) opens.delete(hinge.foldId)
  }
  if (opens.size === 0) return null

  /** What still hangs together with these folds open. */
  const partsWith = (open: ReadonlySet<string>) => {
    const sets = unionFind(nodes.length)
    for (const [a, b] of links) sets.join(a, b)
    for (const { pieceId, foldId, parent, child } of hinges) if (!open.has(foldId)) sets.join(nodeAt(pieceId, parent), nodeAt(pieceId, child))
    return sets
  }
  const [whole, parts] = [partsWith(new Set()), partsWith(opens)]
  const releasedWith = (sets: typeof parts) => undone
    .filter(({ ends: [a, b] }) => whole.find(a) === whole.find(b) && sets.find(a) !== sets.find(b))
    .map(({ id }) => id)
  const releasedJoinIds = releasedWith(parts)

  // A flap on the side the leather closes to has to be shut before that is; one outside goes over the rest.
  const turnsTo = new Set(hinges.filter(({ pieceId, foldId }) => !laid.has(pieceId) && opens.has(foldId)).map(({ pieceId, foldId, child }) => {
    const chain = regionsOf.get(pieceId)![child].hinges
    return turnOf(chain.find(({ foldLineId }) => foldLineId === foldId)!, regionsOf.get(pieceId)![child].polygon) > 0 ? 'front' : 'back'
  }))
  const inside = new Set(joins.flatMap((join) => (flaps.has(join.pieceId) && holds.has(join) && (turnsTo.size === 0 || turnsTo.has(join.side)) ? [join.pieceId] : [])))
  const placeOf = (pieceId: string) => (!flaps.has(pieceId) ? 1 : inside.has(pieceId) ? 0 : 2)
  const steps = closingOrder({ foldLines, hinges, opens, regionsOf, placeOf, timeline: params.timeline })
  const flapFolds = new Set(steps.flatMap(({ pieceId, foldLineIds }) => (flaps.has(pieceId) ? foldLineIds : [])))
  const foldById = new Map(foldLines.map((fold) => [fold.id, fold]))

  /** Where a part of a piece goes once its own folds have opened, its body staying put. */
  const swing = (pieceId: string, region: number, share: ReadonlyMap<string, number>) => {
    const regions = regionsOf.get(pieceId)!
    const chain = (turn: (foldId: string) => number) => regions[region].hinges.reduce((matrix, hinge) =>
      matrix.multiply(hingeMatrix({ ...hinge, angleDeg: hinge.angleDeg * turn(hinge.foldLineId) })), new Matrix4())
    const place = poseFromPlacement(meshById.get(pieceId)!, placementOf(pieceId)).matrix
    return place.clone().multiply(chain((id) => share.get(id) ?? 1)).multiply(chain(() => 1).invert()).multiply(place.clone().invert())
  }

  const at = (closed: number) => {
    const through = MathUtils.clamp(closed, 0, 1) * steps.length
    const stepShares = steps.map((_, index) => MathUtils.clamp(through - index, 0, 1))
    const share = new Map(steps.flatMap(({ foldLineIds }, index) => foldLineIds.map((id) =>
      [id, flapFolds.has(id) ? Math.max(FLAP_RESTS_AT, stepShares[index]) : stepShares[index]] as const)))
    const opened = (fold: FoldLine) => (share.has(fold.id) ? { ...fold, angleDeg: fold.angleDeg * share.get(fold.id)! } : fold)

    // The largest piece stays where it is. From there every part follows what it hangs from.
    const motions = new Map<number, Matrix4>()
    const moved = new Map<string, Matrix4>()
    const bySize = [...meshById.values()].filter(({ pieceId }) => !laid.has(pieceId)).sort((a, b) => areaOf(b.outer) - areaOf(a.outer))
    for (const { pieceId: start } of bySize) {
      const body = regionsOf.get(start)!.findIndex((region) => region.hinges.length === 0)
      const root = parts.find(nodeAt(start, body))
      if (motions.has(root)) continue
      motions.set(root, new Matrix4())
      const queue = [root]
      for (const part of queue) {
        for (const [index, node] of nodes.entries()) {
          if (laid.has(node.pieceId) || moved.has(node.pieceId) || parts.find(index) !== part) continue
          const bodyMoves = motions.get(part)!.clone().multiply(swing(node.pieceId, node.region, share).invert())
          moved.set(node.pieceId, bodyMoves)
          regionsOf.get(node.pieceId)!.forEach((_, region) => {
            const next = parts.find(nodeAt(node.pieceId, region))
            if (motions.has(next)) return
            motions.set(next, bodyMoves.clone().multiply(swing(node.pieceId, region, share)))
            queue.push(next)
          })
        }
      }
    }

    const still = new Matrix4()
    const placements = new Map(placementById)
    for (const [pieceId, motion] of moved) {
      const mesh = meshById.get(pieceId)!
      const before = placementOf(pieceId)
      const folds = drawnFolds.get(pieceId) ?? []
      const fit = currentFit(before.fit, mesh, folds)
      const carried = motion.elements.every((value, index) => Math.abs(value - still.elements[index]) < 1e-9)
        ? before
        : movePlacement(mesh, before, motion)
      // What was worked out for the closed folds still holds, or the piece would lose its other creases.
      const next = fit && folds.some(({ id }) => share.has(id))
        ? { ...carried, fit: { ...fit, drawnFolds: Object.fromEntries(turningFolds(folds.map(opened)).map(({ id, angleDeg }) => [id, angleDeg])) } }
        : carried
      if (next !== before) placements.set(pieceId, next)
    }
    return { foldLines: foldLines.map(opened), placements: [...placements.values()], steps: stepShares, releasedJoinIds: releasedWith(partsWith(new Set(steps.flatMap(({ foldLineIds }, index) => (stepShares[index] < 1 ? foldLineIds : []))))) }
  }

  const flapSteps = steps.filter(({ pieceId }) => flaps.has(pieceId)).length
  const flapsFirst = steps.every(({ pieceId }, index) => flaps.has(pieceId) === index < flapSteps)
  // A lining with folds of its own that is held on both sides of them follows nothing the strip does.
  const isStiff = pieceMeshes.some(({ pieceId }) => laid.has(pieceId) && !flaps.has(pieceId) && foldsOf(pieceId).length > 0)
  const roll = flapsFirst && !isStiff && flapSteps < steps.length
    ? rollPlan({
        meshes: [...meshById.values()], laid, regionsOf, steps: steps.slice(flapSteps), flapSteps, foldsOf, lying: at(0).placements,
        joinIds: releasedWith(partsWith(new Set(steps.slice(flapSteps).flatMap(({ foldLineIds }) => foldLineIds)))),
      })
    : null
  return { roll, steps: steps.map((step) => ({ ...step, name: step.name || foldById.get(step.foldLineIds[0])?.name || 'Fold' })), releasedJoinIds, at }
}

/** Null where the leather is held in some other way, and folds have to do. */
function rollPlan({ meshes, laid, regionsOf, steps, flapSteps, foldsOf, lying, joinIds }: {
  meshes: readonly PieceMeshData[]
  laid: ReadonlySet<string>
  regionsOf: ReadonlyMap<string, readonly AssembledFoldRegion[]>
  steps: readonly OpeningStep[]
  flapSteps: number
  foldsOf: (pieceId: string) => FoldLine[]
  /** Where everything is when it is all open. */
  lying: readonly PiecePlacement3D[]
  joinIds: readonly string[]
}): RollPlan | null {
  const folding = meshes.filter(({ pieceId }) => !laid.has(pieceId) && foldsOf(pieceId).length > 0)
  if (folding.length !== 1) return null
  const [{ pieceId, outer }] = folding
  const poseOf = (mesh: PieceMeshData) => {
    const placement = lying.find((entry) => entry.pieceId === mesh.pieceId) ?? unplaced(mesh.pieceId)
    return placement.fit?.shape || placement.bend ? null : poseFromPlacement(mesh, placement).matrix
  }
  const strip = poseOf(folding[0])
  if (!strip) return null
  // Whatever is sewn on by its edges has to lie flat on it too, or it could not bend along.
  const toStrip = strip.clone().invert()
  if (meshes.some((mesh) => {
    if (mesh === folding[0] || laid.has(mesh.pieceId)) return false
    const matrix = poseOf(mesh)?.premultiply(toStrip)
    return !matrix || Math.abs(matrix.elements[5]) < ROLL_FLAT || mesh.outer.some(({ x, y }) => Math.abs(new Vector3(x, 0, y).applyMatrix4(matrix).y) > ROLL_HIGH_MM)
  })) return null
  const regions = regionsOf.get(pieceId)!
  const stepOf = new Map(steps.flatMap(({ foldLineIds }, index) => foldLineIds.map((id) => [id, index] as const)))
  const folds = foldsOf(pieceId)
  if (folds.some(({ id }) => !stepOf.has(id))) return null
  const way = ({ start, end }: Pick<FoldLine, 'start' | 'end'>) => {
    const length = Math.hypot(end.x - start.x, end.y - start.y) || 1
    return { x: (end.y - start.y) / length, y: -(end.x - start.x) / length }
  }
  const along = way(folds[0])
  if (folds.some((fold) => { const other = way(fold); return Math.abs(along.x * other.y - along.y * other.x) > ROLL_PARALLEL })) return null
  const reach = (point: Point) => point.x * along.x + point.y * along.y
  const middle = (polygon: readonly Point[]) => (Math.min(...polygon.map(reach)) + Math.max(...polygon.map(reach))) / 2
  const found = new Map<string, RollFold>()
  for (const { polygon, hinges } of regions) {
    const hinge = hinges[hinges.length - 1]
    if (!hinge) continue
    const at = (reach(hinge.start) + reach(hinge.end)) / 2
    // A line drawn over two flaps side by side is no fold of one strip.
    if (found.has(hinge.foldLineId)) return null
    found.set(hinge.foldLineId, { at, turn: turnOf(hinge, polygon) * Math.abs(MathUtils.degToRad(hinge.angleDeg)), step: stepOf.get(hinge.foldLineId)! })
  }
  if (found.size !== folds.length) return null
  const reaches = outer.map(reach)
  const [start, end] = [Math.min(...reaches), Math.max(...reaches)]
  // The part that has least hanging off it on either side is what the others close onto.
  const wide = (polygon: readonly Point[]) => Math.max(...polygon.map(reach)) - Math.min(...polygon.map(reach))
  const widest = Math.max(...regions.map(({ polygon }) => wide(polygon)))
  // A spine is no part to lie on.
  const middles = regions.filter(({ polygon }) => wide(polygon) > widest * SPINE_SHARE).map(({ polygon }) => middle(polygon))
  const hanging = (at: number) => Math.max(at - start, end - at)
  const still = middles.reduce((best, at) => (hanging(at) < hanging(best) - 1 ? at : best))
  return {
    pieceId, along, start, end, still,
    folds: [...found.values()].sort((a, b) => a.at - b.at), stepCount: steps.length, flapSteps, joinIds,
  }
}

/**
 * Folds that move together, innermost first.
 *
 * Two creases side by side are one spine and turn as one. Whatever closes over
 * more leather needs the wider spine, so the narrowest closes first; between
 * equals the larger part goes under. An order the user wrote down comes first.
 */
function closingOrder({ foldLines, hinges, opens, regionsOf, placeOf, timeline }: {
  foldLines: readonly FoldLine[]
  hinges: readonly Hinge[]
  opens: ReadonlySet<string>
  regionsOf: ReadonlyMap<string, readonly AssembledFoldRegion[]>
  /** What goes before the rest, and what after it. */
  placeOf: (pieceId: string) => number
  timeline?: FoldInstructionNode[]
}): OpeningStep[] {
  const foldById = new Map(foldLines.map((fold) => [fold.id, fold]))
  const moving = hinges.filter(({ foldId }) => opens.has(foldId))
  const rank = timeline?.length ? foldOrderRankFromTimeline(compileFoldTimeline({ foldLines: [...foldLines], instructions: timeline })) : null
  const groups: Array<{ pieceId: string; foldLineIds: string[]; members: Hinge[]; widthMm: number }> = []
  for (const hinge of moving) {
    const own = groups.find(({ foldLineIds }) => foldLineIds.includes(hinge.foldId))
    if (own) {
      own.members.push(hinge)
      continue
    }
    const beside = groups.find(({ pieceId, members }) => pieceId === hinge.pieceId && members.some((member) =>
      (member.child === hinge.parent || hinge.child === member.parent) &&
      spineWidth(foldById.get(member.foldId)!, foldById.get(hinge.foldId)!) !== null))
    if (beside) {
      beside.widthMm += spineWidth(foldById.get(beside.members[beside.members.length - 1].foldId)!, foldById.get(hinge.foldId)!) ?? 0
      beside.members.push(hinge)
      beside.foldLineIds.push(hinge.foldId)
    } else {
      groups.push({ pieceId: hinge.pieceId, foldLineIds: [hinge.foldId], members: [hinge], widthMm: 0 })
    }
  }
  const area = ({ pieceId, members }: (typeof groups)[number]) => {
    const regions = regionsOf.get(pieceId)!
    const past = new Set(members.map(({ foldId }) => foldId))
    return regions.reduce((sum, { polygon, hinges: chain }) => sum + (chain.some(({ foldLineId }) => past.has(foldLineId)) ? areaOf(polygon) : 0), 0)
  }
  const ranked = (group: (typeof groups)[number]) => Math.min(...group.foldLineIds.map((id) => rank?.get(id) ?? Infinity))
  return groups
    .sort((a, b) => {
      const [first, second] = [ranked(a), ranked(b)]
      return first !== second ? first - second : placeOf(a.pieceId) - placeOf(b.pieceId) || a.widthMm - b.widthMm || area(b) - area(a)
    })
    .map(({ pieceId, foldLineIds }) => ({ name: '', pieceId, foldLineIds }))
}

/** How wide a spine two creases make, or null when they are not one. */
function spineWidth(first: FoldLine, second: FoldLine) {
  if (first.direction !== second.direction) return null
  const along = (fold: FoldLine) => new Vector3(fold.end.x - fold.start.x, 0, fold.end.y - fold.start.y).normalize()
  const [a, b] = [along(first), along(second)]
  if (a.clone().cross(b).length() > PARALLEL) return null
  const middle = { x: (second.start.x + second.end.x) / 2, y: (second.start.y + second.end.y) / 2 }
  const width = Math.abs(a.x * (middle.y - first.start.y) - a.z * (middle.x - first.start.x))
  return width <= SPINE_MM ? width : null
}
