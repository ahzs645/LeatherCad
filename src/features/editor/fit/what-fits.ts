/** The pockets of a project, what has been put in them, and whether it still closes. */

import type { FaceJoin, FoldLine, PatternPiece, PiecePlacement3D, PocketContent, Point, SeamConnection, Shape, StitchHole } from '../cad/cad-types'
import type { ResolvedFaceJoin } from '../assembly/face-join-spots'
import { foldLinesForPiece } from '../three/assembled-fold-regions'
import { layOnFaces } from '../three/face-join-placement'
import type { PieceMeshData } from '../three/piece-mesh-data'
import { turningFolds } from '../three/piece-pose'
import { clothMm } from '../ops/piece-cloth'
import { stacksIn, type Stack } from './contents'
import { findPockets, piecesLyingOn, type Lying, type Pocket } from './pockets'
import { backOnto, closingRoom, lyingHeight, pocketHeight, type ClosedLeather, type ClosingReport } from './room'

export type WhatFits = {
  pockets: Pocket[]
  /** Every piece sewn down flat on another, pocket or not. */
  lying: Lying[]
  /** Those of them that are no pocket. */
  loose: Lying[]
  stacks: Stack[]
  closing: ClosingReport
  /** The same with something else in the pockets. */
  closingWith: (contents: readonly PocketContent[]) => { stacks: Stack[]; closing: ClosingReport }
  /** How high the leather of each pocket lies above its carrier when empty. */
  heightsMm: Map<string, number>
  /** Whether coins could drop out of a piece. */
  hasHoles: (pieceId: string) => boolean
  /** Where the leather of a piece is once all is folded and shut. */
  leatherOf: (pieceId: string) => ClosedLeather | null
}

export type WhatFitsParams = {
  patternPieces: readonly PatternPiece[]
  pieceMeshes: PieceMeshData[]
  shapes: readonly Shape[]
  stitchHoles: readonly StitchHole[]
  foldLines: FoldLine[]
  piecePlacements3d: PiecePlacement3D[]
  seamConnections: SeamConnection[]
  faceJoins: readonly FaceJoin[]
  resolvedJoins: ResolvedFaceJoin[]
  thicknessMm: number
  contents: readonly PocketContent[]
}

/** A crease this near a right angle is one, as far as room goes. Closing turns creases by this much to meet a fastening. */
const NEARLY_SQUARE_DEG = 6

const ACROSS_MM = 2

const squared = (fold: FoldLine): FoldLine => {
  const off = Math.abs(Math.abs(fold.angleDeg) - 90)
  return off > 0 && off <= NEARLY_SQUARE_DEG ? { ...fold, angleDeg: Math.sign(fold.angleDeg) * 90 } : fold
}

export function whatFits(params: WhatFitsParams): WhatFits {
  const { patternPieces, pieceMeshes, foldLines, seamConnections, resolvedJoins, thicknessMm } = params
  const folds = new Map(pieceMeshes.flatMap((mesh) => {
    const piece = patternPieces.find(({ id }) => id === mesh.pieceId)
    return piece ? [[mesh.pieceId, foldLinesForPiece(piece, foldLines, mesh)] as const] : []
  }))
  const foldLinesOf = (pieceId: string) => folds.get(pieceId) ?? []
  const lay = (drawnFolds: ReadonlyMap<string, FoldLine[]>) => layOnFaces({
    pieceMeshes, seamConnections, thicknessMm, faceJoins: resolvedJoins.filter(({ opens }) => !opens), drawnFolds, placements: params.piecePlacements3d,
    rigidOnly: true,
  }).leatherOf
  const drawn = lay(folds)
  const meshById = new Map(pieceMeshes.map((mesh) => [mesh.pieceId, mesh]))
  const lying = piecesLyingOn({
    pieceMeshes, shapes: params.shapes, stitchHoles: params.stitchHoles, foldLinesOf, seamConnections, faceJoins: params.faceJoins, resolvedJoins,
    sideOf: (pieceId, ontoPieceId, onto) => {
      const [own, carrier, mesh] = [drawn(pieceId), drawn(ontoPieceId), meshById.get(pieceId)!]
      if (!own || !carrier) return null
      const on: Point = onto(mesh.center)
      const above = own.point(backOnto(onto, on)).sub(carrier.point(on)).dot(carrier.normal(on))
      // Sewn up in 3D the two lie face to face. Until then nobody knows which face it is.
      return Math.abs(above) < thicknessMm * 0.3 || Math.abs(above) > thicknessMm * 12 ? 'front' : above > 0 ? 'front' : 'back'
    },
  })
  const { leatherOf, foldLinesOf: bentAt } = goingAlong({ lying, meshById, thicknessMm, leatherOf: drawn, foldLinesOf })
  // An empty flap is pressed down past square to reach its fastening. What goes in pushes it up again.
  const filled = new Map([...folds].map(([pieceId, list]) => [pieceId, list.map(squared)]))
  const isPressed = [...filled].some(([pieceId, list]) => list.some((fold, index) => fold !== folds.get(pieceId)![index]))
  const room = isPressed
    ? goingAlong({ lying, meshById, thicknessMm, leatherOf: lay(filled), foldLinesOf: (pieceId: string) => filled.get(pieceId) ?? [] })
    : { leatherOf, foldLinesOf: bentAt }
  const pockets = findPockets(lying, { pieceMeshes, foldLinesOf: bentAt, thicknessMm, closures: new Set(resolvedJoins.filter(({ opens }) => opens).map(({ pieceId }) => pieceId)) })
  const loose = lying.filter(({ id }) => !pockets.some((pocket) => pocket.id === id))
  const closes = closingRoom({
    pieceMeshes, seamConnections, pockets, thicknessMm, ...room,
    laid: new Set(pockets.map(({ pieceId }) => pieceId).concat(resolvedJoins.filter(({ opens }) => !opens).map(({ pieceId }) => pieceId))),
  })
  const closingWith = (contents: readonly PocketContent[]) => {
    const stacks = stacksIn(pockets, contents)
    return { stacks, closing: closes(stacks) }
  }
  return {
    pockets, lying, loose, leatherOf, closingWith, hasHoles: (pieceId) => {
      const mesh = meshById.get(pieceId)
      // One over a fold is a notch in the finished edge, and as good a way out.
      return (mesh?.turned?.holes ?? mesh?.holes ?? []).length > 0
    }, ...closingWith(params.contents),
    heightsMm: new Map([
      ...pockets.map((pocket) => [pocket.id, pocketHeight(pocket, leatherOf, thicknessMm)] as const),
      ...loose.map((entry) => [entry.id, lyingHeight(entry, leatherOf, thicknessMm)] as const),
    ]),
  }
}

type Laid = { leatherOf: (pieceId: string) => ClosedLeather | null; foldLinesOf: (pieceId: string) => FoldLine[] }

/**
 * A lining sewn over a crease bends with the leather it is on, and so does whatever is
 * sewn to that lining. Laid down as a stiff board it would stick out into the air.
 */
function goingAlong({ lying, meshById, thicknessMm, leatherOf, foldLinesOf }: Laid & {
  lying: readonly Lying[]
  meshById: ReadonlyMap<string, PieceMeshData>
  thicknessMm: number
}): Laid {
  const along = new Map<string, Lying>()
  const ownFolds = new Map<string, FoldLine[]>()
  const foldsNow = (pieceId: string) => ownFolds.get(pieceId) ?? foldLinesOf(pieceId)
  // From the carriers outwards, however deep they are stacked.
  for (let found = true; found;) {
    found = false
    for (const entry of lying) {
      if (along.has(entry.pieceId)) continue
      const cover = meshById.get(entry.pieceId)!.outer.map(entry.onto)
      const crossed = turningFolds(foldsNow(entry.ontoPieceId)).filter((fold) => liesAcross(cover, fold))
      if (crossed.length === 0 && !along.has(entry.ontoPieceId)) continue
      along.set(entry.pieceId, entry)
      ownFolds.set(entry.pieceId, crossed.map((fold) => ({ ...fold, start: backOnto(entry.onto, fold.start), end: backOnto(entry.onto, fold.end) })))
      found = true
    }
  }
  if (along.size === 0) return { leatherOf, foldLinesOf }
  const known = new Map<string, ClosedLeather | null>()
  const follow = (pieceId: string): ClosedLeather | null => {
    const entry = along.get(pieceId)
    if (!entry) return leatherOf(pieceId)
    if (known.has(pieceId)) return known.get(pieceId)!
    const carrier = follow(entry.ontoPieceId)
    const [o, a, b] = [entry.onto({ x: 0, y: 0 }), entry.onto({ x: 1, y: 0 }), entry.onto({ x: 0, y: 1 })]
    const facing = Math.sign((a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x))
    const out = entry.side === 'front' ? 1 : -1
    const between = clothMm(meshById.get(entry.ontoPieceId), entry.side) + clothMm(meshById.get(pieceId), facing * out > 0 ? 'back' : 'front')
    const lift = out * (thicknessMm + between)
    const own = carrier && {
      point: (at: Point, height = 0) => carrier.point(entry.onto(at), lift + height * facing),
      normal: (at: Point) => carrier.normal(entry.onto(at)).multiplyScalar(facing),
    }
    known.set(pieceId, own)
    return own
  }
  return { leatherOf: follow, foldLinesOf: foldsNow }
}

/** Has leather well to both sides of a crease, and not just up to it. */
function liesAcross(cover: readonly Point[], { start, end }: FoldLine) {
  const length = Math.hypot(end.x - start.x, end.y - start.y) || 1
  const off = cover.map(({ x, y }) => ((x - start.x) * (end.y - start.y) - (y - start.y) * (end.x - start.x)) / length)
  return Math.min(...off) < -ACROSS_MM && Math.max(...off) > ACROSS_MM
}
