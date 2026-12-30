/**
 * Clasps, magnets and trim against the leather they are set in: how much of it lies
 * between two halves once shut, and what would not go together.
 */

import type { FoldLine, HardwareMarker, PieceFace, Point, StitchHole } from '../cad/cad-types'
import { footprintOf, HALF_NAMES, isPair, isPart, isShown, partOf } from '../ops/hardware-parts'
import { pullThrough } from '../ops/magnet-pull'
import { contains, distanceToLoop, touching } from '../three/face-join-placement'
import type { PieceMeshData } from '../three/piece-mesh-data'
import type { AssemblyDiagnostic } from './assembly-diagnostics'
import { pinned } from './face-join-diagnostics'
import { fitFlat, liesMirrored, type ResolvedFaceJoin } from './face-join-spots'
import type { SeamGap } from './seam-gaps'

/** Two hidden magnets hold through about two layers of wallet leather, and little further. */
export const MAGNET_REACH_MM = 3
/** Weaker than this a flap falls open by itself. A judgement, not a measured value. */
export const HOLDS_KGF = 0.15
/** A prong needs this much past the leather to be folded over. A judgement. */
const PRONG_FOLD_MM = 3
/** A post turned this far off its window still goes through. */
const POST_TURN_DEG = 5
const EDGE_SLACK_MM = 0.5
/** Room for the awl and the leather's turn beside a hidden plate. A judgement, not a measured value. */
export const PLATE_CLEARANCE_MM = 2
/** A window cut this near where it should be is that window. */
const SAME_WINDOW_MM = 1.5

export type PlacedHardware = { marker: HardwareMarker; pieceId: string }

/** Everything set in the leather that shows, with the piece it is on. */
export function placedHardware(
  markers: readonly HardwareMarker[],
  joins: readonly ResolvedFaceJoin[],
  meshes: readonly PieceMeshData[],
): PlacedHardware[] {
  const joined = new Map(joins.flatMap((join) => (join.markerIds
    ? [[join.markerIds[0], join.pieceId] as const, [join.markerIds[1], join.ontoPieceId] as const]
    : [])))
  const size = ({ bounds }: PieceMeshData) => bounds.width * bounds.height
  return markers.flatMap((marker) => {
    if (!marker.visible) return []
    // Pieces can be drawn one inside another. The smaller one is meant.
    const pieceId = joined.get(marker.id) ??
      meshes.filter(({ outer }) => contains(outer, marker.point)).sort((a, b) => size(a) - size(b))[0]?.pieceId
    return pieceId ? [{ marker, pieceId }] : []
  })
}

type Cover = { pieceId: string; at: Point; carry: (point: Point) => Point }

/** The pieces sewn or riveted to one face of a piece where a point of it is. */
export function coversAt(joins: readonly ResolvedFaceJoin[], meshes: readonly PieceMeshData[], pieceId: string, face: PieceFace, point: Point): Cover[] {
  const found = new Map<string, Cover>()
  for (const join of joins) {
    if (join.opens || join.pieceId === join.ontoPieceId) continue
    const under = join.ontoPieceId === pieceId && join.side === face
    const over = join.pieceId === pieceId && touching(join) === face
    if (!under && !over) continue
    const coverId = under ? join.pieceId : join.ontoPieceId
    // Two rivets are two joins, and only together say how a piece lies.
    const pairs = joins
      .filter((other) => !other.opens && other.pieceId === join.pieceId && other.ontoPieceId === join.ontoPieceId && other.side === join.side)
      .flatMap(({ spots }) => spots.map(({ at, on }) => (under ? { at: on, on: at } : { at, on })))
    const mesh = meshes.find((entry) => entry.pieceId === coverId)
    if (!mesh || pairs.length < 2 || found.has(coverId)) continue
    const { onto: carry, off } = fitFlat(pairs, liesMirrored(join))
    const at = carry(point)
    if (off <= 1 && contains(mesh.outer, at)) found.set(coverId, { pieceId: coverId, at, carry })
  }
  return [...found.values()]
}

export type ClosureFit = {
  joinId: string
  kind: 'clasp' | 'magnet'
  /** Layers of leather the post goes through, or that lie between the magnets. */
  layers: number
  leatherMm: number
  allowedMm: number
  fits: boolean
  /** For magnets with a figure from their maker: on bare metal, and what should be left of it. */
  pull?: { bareKgf: number; kgf: number }
}

type Scene = {
  joins: readonly ResolvedFaceJoin[]
  meshes: readonly PieceMeshData[]
  thicknessMm: number
}

const flapSide = ([first]: readonly [HardwareMarker, HardwareMarker]) => (partOf(first).half === 'body' ? 1 : 0)

/** How much leather each clasp and pair of magnets has to deal with once it is shut. */
export function closureFits({ joins, meshes, thicknessMm }: Scene): ClosureFit[] {
  return joins.flatMap((join): ClosureFit[] => {
    if (!join.markers || join.markers[0].kind !== join.markers[1].kind || !isPair(join.markers[0].kind)) return []
    const [mine, theirs] = join.markers
    const ends = [
      { pieceId: join.pieceId, marker: mine, inner: touching(join) },
      { pieceId: join.ontoPieceId, marker: theirs, inner: join.side },
    ]
    const covers = (end: (typeof ends)[number], face: PieceFace) => coversAt(joins, meshes, end.pieceId, face, end.marker.point).length
    if (mine.kind === 'clasp') {
      const flap = ends[flapSide(join.markers)]
      const layers = 1 + covers(flap, 'front') + covers(flap, 'back')
      const { reachMm } = partOf(ends[1 - flapSide(join.markers)].marker)
      const leatherMm = layers * thicknessMm
      return [{ joinId: join.id, kind: 'clasp', layers, leatherMm, allowedMm: reachMm, fits: leatherMm <= reachMm + 1e-6 }]
    }
    // A magnet let into the face that touches has only what covers it in front. Else its own leather too.
    // One that is meant to be seen stands on that face.
    const layers = ends.reduce((sum, end) => sum + covers(end, end.inner) + (partOf(end.marker).face === end.inner || isShown(end.marker) ? 0 : 1), 0)
    const leatherMm = layers * thicknessMm
    const pull = pullThrough(join.markers, leatherMm)
    return [{ joinId: join.id, kind: 'magnet', layers, leatherMm, allowedMm: MAGNET_REACH_MM, fits: pull ? pull.kgf >= HOLDS_KGF : leatherMm <= MAGNET_REACH_MM + 1e-6, ...(pull ? { pull } : {}) }]
  })
}

const middleOf = ({ start, end }: Pick<FoldLine, 'start' | 'end'>) => ({ x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 })

/** Whether part of an outline lies on each side of a line, within its ends. */
function crosses(outline: readonly Point[], { start, end }: Pick<FoldLine, 'start' | 'end'>) {
  const [dx, dy] = [end.x - start.x, end.y - start.y]
  const length = Math.hypot(dx, dy)
  if (length < 1e-6) return false
  const beside = outline.map(({ x, y }) => ((x - start.x) * dy - (y - start.y) * dx) / length)
  const along = outline.map(({ x, y }) => ((x - start.x) * dx + (y - start.y) * dy) / length)
  return Math.min(...beside) < -EDGE_SLACK_MM && Math.max(...beside) > EDGE_SLACK_MM && Math.max(...along) > 0 && Math.min(...along) < length
}

const layersText = (count: number) => `${count} ${count === 1 ? 'layer' : 'layers'}`

/** What is wrong with the clasps, magnets and trim, from the drawing alone. */
export function buildHardwareDiagnostics(params: Scene & { placed: readonly PlacedHardware[]; foldLines: readonly FoldLine[]; stitchHoles?: readonly Pick<StitchHole, 'point'>[]; layerOf: (pieceId: string) => string | undefined }): AssemblyDiagnostic[] {
  const { joins, meshes, placed, foldLines, stitchHoles = [], layerOf } = params
  const nameOf = (pieceId: string) => meshes.find((mesh) => mesh.pieceId === pieceId)?.name ?? pieceId
  const base = { severity: 'warning', gate: 'assembly-preflight', blocking: false } as const
  const found: AssemblyDiagnostic[] = []

  for (const join of joins) {
    const { id, name, markers } = join
    if (!markers || !markers.some(({ kind }) => isPart(kind))) continue
    const [first, second] = markers
    const say = (code: string, message: string) => found.push({ ...base, ...pinned(join), id: `${code}:${id}`, code, message })
    if (first.kind !== second.kind) {
      say('hardware.kinds', `${name}: a ${first.label} cannot close on a ${second.label}. Both halves have to be the same kind.`)
      continue
    }
    if (first.kind !== 'clasp' && first.kind !== 'magnet') continue
    const [mine, theirs] = markers.map(partOf)
    if (first.kind === 'clasp' && mine.half === theirs.half) {
      say('hardware.halves', `${name}: both halves are the ${HALF_NAMES.clasp[mine.half]}. One has to be the ${HALF_NAMES.clasp[mine.half === 'body' ? 'flap' : 'body']}.`)
    }
    if (mine.lengthMm !== theirs.lengthMm || mine.widthMm !== theirs.widthMm) {
      say('hardware.size', `${name}: the halves are ${mine.lengthMm} and ${theirs.lengthMm} mm. They have to be the same size.`)
    }
  }

  for (const { joinId, kind, layers, leatherMm, allowedMm, fits, pull } of closureFits(params)) {
    if (fits) continue
    const join = joins.find(({ id }) => id === joinId)!
    found.push({
      ...base,
      ...pinned(join),
      id: `hardware.leather:${joinId}`,
      code: 'hardware.leather',
      message: kind === 'clasp'
        ? `${join.name}: the post goes through ${allowedMm.toFixed(1)} mm of leather, and the flap is ${leatherMm.toFixed(1)} mm there (${layersText(layers)}). Skive it or take a longer post.`
        : `${join.name}: ${leatherMm.toFixed(1)} mm of leather lies between the magnets (${layersText(layers)}). ${pull ? `Of ${pull.bareKgf} kgf on bare metal about ${pull.kgf.toFixed(2)} kgf should be left. Take a stronger one or skive the leather.` : `Over about ${allowedMm} mm they hardly hold.`}`,
      metrics: { leatherMm, allowedMm, layers },
    })
  }

  for (const { marker, pieceId } of placed) {
    const mesh = meshes.find((entry) => entry.pieceId === pieceId)
    if (!mesh || !isPart(marker.kind)) continue
    const part = partOf(marker)
    const pin = { entityRefs: [{ kind: 'hardware' as const, id: marker.id, label: marker.label }, { kind: 'piece' as const, id: pieceId }], locations: [marker.point] }
    const over = Math.max(0, ...footprintOf(marker).filter((point) => !contains(mesh.outer, point)).map((point) => distanceToLoop(mesh.outer, point)))
    if (over > EDGE_SLACK_MM) {
      found.push({
        ...base, ...pin, id: `hardware.over_edge:${marker.id}`, code: 'hardware.over_edge',
        message: `${marker.label} reaches ${over.toFixed(1)} mm past the edge of ${mesh.name}.`, metrics: { overMm: over },
      })
    }
    const bend = marker.kind === 'magnet' ? undefined : foldLines.find((fold) =>
      fold.angleDeg !== 0 && contains(mesh.outer, middleOf(fold)) && crosses(footprintOf(marker), fold))
    if (bend) {
      found.push({
        ...base, ...pin, id: `hardware.over_fold:${marker.id}`, code: 'hardware.over_fold',
        message: `${marker.label} lies across the fold ${bend.name}, and metal does not fold with the leather.`,
      })
    }
    if (marker.prongs) {
      const through = (1 + coversAt(joins, meshes, pieceId, part.face === 'front' ? 'back' : 'front', marker.point).length) * params.thicknessMm
      if (marker.prongs.longMm - through < PRONG_FOLD_MM) {
        found.push({
          ...base, ...pin, id: `hardware.prongs:${marker.id}`, code: 'hardware.prongs',
          message: `The prongs of ${marker.label} are ${marker.prongs.longMm} mm long, and ${through.toFixed(1)} mm of leather lies behind it on ${mesh.name}. That leaves too little to fold over.`, metrics: { leatherMm: through },
        })
      }
    }
    if (marker.kind === 'plate') {
      const covers = coversAt(joins, meshes, pieceId, part.face, marker.point)
      if (covers.length === 0) {
        found.push({
          ...base, ...pin, id: `hardware.plate_open:${marker.id}`, code: 'hardware.plate_open',
          message: `Nothing is sewn over the ${part.face} of ${mesh.name} where ${marker.label} lies, so it would show. Sew a piece over it, or put it on the other side.`,
        })
      }
      const footprint = footprintOf(marker)
      const inWay = [(point: Point) => point, ...covers.map(({ carry }) => carry)].reduce((sum, carry) => {
        const lies = footprint.map(carry)
        return sum + stitchHoles.filter(({ point }) => contains(lies, point) || distanceToLoop(lies, point) < PLATE_CLEARANCE_MM).length
      }, 0)
      if (inWay > 0) {
        found.push({
          ...base, ...pin, id: `hardware.plate_stitches:${marker.id}`, code: 'hardware.plate_stitches',
          message: `${inWay} stitch ${inWay === 1 ? 'hole is' : 'holes are'} on ${marker.label} or within ${PLATE_CLEARANCE_MM} mm of it. Make it smaller or move it.`, metrics: { holes: inWay },
        })
      }
    }
    if (marker.kind !== 'clasp' || part.half !== 'flap') continue
    const angle = (part.rotationDeg * Math.PI) / 180
    for (const face of ['front', 'back'] as const) {
      for (const cover of coversAt(joins, meshes, pieceId, face, marker.point)) {
        const cut = placed.some((other) => other.pieceId === cover.pieceId && other.marker.kind === 'clasp' && partOf(other.marker).half !== 'body' &&
          Math.hypot(other.marker.point.x - cover.at.x, other.marker.point.y - cover.at.y) < SAME_WINDOW_MM && partOf(other.marker).lengthMm === part.lengthMm)
        const layerId = layerOf(cover.pieceId)
        if (cut || !layerId) continue
        const tip = cover.carry({ x: marker.point.x + Math.cos(angle), y: marker.point.y + Math.sin(angle) })
        const rotationDeg = Math.round((Math.atan2(tip.y - cover.at.y, tip.x - cover.at.x) * 180) / Math.PI * 100) / 100
        found.push({
          ...base, ...pin, id: `hardware.lining:${marker.id}:${cover.pieceId}`, code: 'hardware.lining',
          message: `${nameOf(cover.pieceId)} covers the clasp on ${mesh.name}. The window has to be cut in it too.`,
          metrics: { ...cover.at, rotationDeg, markerId: marker.id, layerId },
          suggestedFixes: [{ action: 'cut-lining-window', label: `Cut it in ${nameOf(cover.pieceId)}`, confidence: 0.9 }],
        })
      }
    }
  }
  return found
}

/** Posts that stand across their window once the flap is down. Measured on the model. */
export function buildPostTurnDiagnostics(joins: readonly ResolvedFaceJoin[], gaps: readonly SeamGap[]): AssemblyDiagnostic[] {
  return joins.flatMap((join): AssemblyDiagnostic[] => {
    const wanted = gaps.find(({ seamId, onFace, closed }) => onFace && closed && seamId === join.id)?.postRotationDeg
    if (wanted === undefined || !join.markers) return []
    const { rotationDeg } = partOf(join.markers[1])
    // Half a turn is no turn for a slot.
    const off = Math.abs(((((rotationDeg - wanted) % 180) + 270) % 180) - 90)
    if (off <= POST_TURN_DEG) return []
    const turned = Math.round(wanted * 10) / 10
    return [{
      ...pinned(join),
      id: `hardware.post_turn:${join.id}`,
      code: 'hardware.post_turn',
      severity: 'warning',
      gate: 'assembly-preflight',
      blocking: false,
      message: `${join.name}: once shut, the two halves of the clasp stand ${off.toFixed(0)}° across each other.`,
      metrics: { offDeg: off, rotationDeg: turned, markerId: join.markers[1].id },
      suggestedFixes: [{ action: 'turn-post', label: `Turn it to ${turned}°`, confidence: 0.9 }],
    }]
  })
}
