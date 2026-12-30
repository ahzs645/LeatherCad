/**
 * The pockets of a project, read off its stitches, and what goes into each.
 *
 * A pocket is one piece lying on another and sewn down on two sides or three.
 * The stitches are its walls, wherever the leather itself ends. Everything here
 * is measured on the flat pattern, in the frame of the piece that carries it.
 */

import type { FaceJoin, FoldLine, PieceFace, Point, SeamConnection, Shape, StitchHole } from '../cad/cad-types'
import { faceLinePoints, fitFlat, liesMirrored, pointAlong, polylineLengthMm, type ResolvedFaceJoin } from '../assembly/face-join-spots'
import { resolveConnectionSide, seamSidePolyline } from '../assembly/seam-geometry'
import type { PieceMeshData } from '../three/piece-mesh-data'
import { isTurnedUnder } from '../three/turned-mesh'
import type { PocketItem } from './pocket-items'

/** Stitches run about this far inside an edge that has no holes along it yet. */
const USUAL_INSET_MM = 3
/** Half a stitch hole and the thread in it. */
const WALL_MM = 0.6
/** Something that has to be pushed in needs this much play in all. */
export const PLAY_MM = 1

export type Pocket = {
  /** Of the join, or of the pair of pieces when edges are sewn. */
  id: string
  name: string
  pieceId: string
  ontoPieceId: string
  side: PieceFace
  /** From the flat pocket to the flat leather it lies on. */
  onto: (point: Point) => Point
  /** In the frame of the carrying piece: the middle of the floor, the way out, and across. */
  floor: Point
  out: Point
  across: Point
  /** Clear width between the stitches. */
  widthMm: number
  /** The widest part of it no crease runs up through, which is all that stiff things have. Across from the middle. */
  flat: { fromMm: number; toMm: number }
  /** From the floor to where the pocket's own leather stops, at its lowest and highest. */
  mouthMm: [number, number]
  /** From the floor to the end of the leather behind, and to the first stitch across the way. */
  leatherMm: number
  blockedMm: number
  /** From the floor to the creases on the way out, nearest first. */
  creasesMm: number[]
  /** Nothing is sewn across the floor: what is in there can slide on through. */
  slidesThrough: boolean
  /** How far back past the floor it can then slide, to the next crease or stitches. */
  backMm: number
  /** How far a rounded floor pushes up something this wide. */
  riseMm: (acrossMm: number) => number
  /** The stitches, for what has to stay down when the pocket is filled. */
  walls: Wall[]
  /** Its own turned edge lies this thick in it, at the floor. */
  turnedMm: number
  /** Sewn along one side, or two that meet: things can be slipped behind it, and only the closed leather keeps them there. */
  isGap?: true
  /** Pieces further out that hang free over the leather behind: a note goes on under them. Never set on a pocket that holds things by itself. */
  passesUnder?: Array<{ pieceId: string; fromMm: number; toMm: number }>
}

/** An edge it is sewn along, and how far inside that edge the stitches run. */
export type Wall = { points: Point[]; insetMm: number }
/** A piece sewn down flat on another, and where on it. */
export type Lying = { id: string; name: string; pieceId: string; ontoPieceId: string; side: PieceFace; onto: (point: Point) => Point; walls: Wall[]; /** Its outline as it lies there, where edges of it are folded under. */ finished?: readonly Point[] }

const dot = (a: Point, b: Point) => a.x * b.x + a.y * b.y
const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

export function distanceToPolyline(point: Point, line: readonly Point[]) {
  let nearest = Infinity
  for (let index = 1; index < line.length; index += 1) {
    const [a, b] = [line[index - 1], line[index]]
    const [dx, dy] = [b.x - a.x, b.y - a.y]
    const length = dx * dx + dy * dy
    const t = length > 0 ? Math.min(1, Math.max(0, ((point.x - a.x) * dx + (point.y - a.y) * dy) / length)) : 0
    nearest = Math.min(nearest, Math.hypot(point.x - a.x - dx * t, point.y - a.y - dy * t))
  }
  return nearest
}

/** How far along a ray it first meets a line, or infinity. */
export function meets(from: Point, way: Point, line: readonly Point[]) {
  let nearest = Infinity
  for (let index = 1; index < line.length; index += 1) {
    const [a, b] = [line[index - 1], line[index]]
    const [ex, ey] = [b.x - a.x, b.y - a.y]
    const denominator = way.x * ey - way.y * ex
    if (Math.abs(denominator) < 1e-12) continue
    const [ox, oy] = [a.x - from.x, a.y - from.y]
    const along = (ox * ey - oy * ex) / denominator
    const t = (ox * way.y - oy * way.x) / denominator
    if (along > 1e-6 && t >= -1e-6 && t <= 1 + 1e-6) nearest = Math.min(nearest, along)
  }
  return nearest
}

const looped = (outline: readonly Point[]) => [...outline, outline[0]]

/** How far inside an edge its stitches are, by the holes punched along it. */
function insetOf(edge: readonly Point[], holes: readonly StitchHole[]) {
  const near = holes.map(({ point }) => distanceToPolyline(point, edge)).filter((off) => off <= 8).sort((a, b) => a - b)
  return near.length >= 3 ? near[Math.floor(near.length / 2)] : USUAL_INSET_MM
}

export type LyingParams = {
  pieceMeshes: readonly PieceMeshData[]
  shapes: readonly Shape[]
  stitchHoles: readonly StitchHole[]
  foldLinesOf: (pieceId: string) => readonly FoldLine[]
  seamConnections: readonly SeamConnection[]
  faceJoins: readonly FaceJoin[]
  resolvedJoins: readonly ResolvedFaceJoin[]
  /** Which face of the second piece the first lies on, where they are sewn edge to edge. */
  sideOf: (pieceId: string, ontoPieceId: string, onto: (point: Point) => Point) => PieceFace | null
}

/** Every piece that lies flat on another where the two are sewn. */
export function piecesLyingOn(params: LyingParams): Lying[] {
  const { pieceMeshes, stitchHoles, seamConnections, faceJoins, resolvedJoins } = params
  const meshById = new Map(pieceMeshes.map((mesh) => [mesh.pieceId, mesh]))
  const shapeById = new Map(params.shapes.map((shape) => [shape.id, shape]))
  const lying: Lying[] = []

  for (const join of faceJoins) {
    const resolved = resolvedJoins.find(({ id }) => id === join.id)
    const [mesh, onto] = [meshById.get(join.pieceId), meshById.get(join.ontoPieceId)]
    if (join.kind !== 'sewn' || !resolved || resolved.spots.length < 2 || !mesh || !onto) continue
    const flat = fitFlat(resolved.spots, liesMirrored(resolved))
    if (flat.off > 1.5) continue
    const edges = new Set(mesh.shapeSegments.map(({ shapeId }) => shapeId))
    let isHidden = false
    const walls = join.lines.flatMap((line): Wall[] => {
      const points = faceLinePoints(line, shapeById)
      if (points.length < 2) return []
      // Stitches in an edge that is folded under hold that, and leave the leather over it free.
      if (isTurnedUnder(mesh, pointAlong(points, polylineLengthMm(points) / 2))) {
        isHidden = true
        return []
      }
      return [{ points: points.map(flat.onto), insetMm: edges.has(line.shapeId) ? insetOf(points, stitchHoles) : 0 }]
    })
    if (walls.length > 0 || isHidden) lying.push({ id: join.id, name: mesh.name, pieceId: mesh.pieceId, ontoPieceId: onto.pieceId, side: join.side, onto: flat.onto, walls })
  }

  const pairs = new Map<string, SeamConnection[]>()
  for (const seam of seamConnections) {
    if (seam.kind === 'aligned' || seam.from.pieceId === seam.to.pieceId) continue
    const key = [seam.from.pieceId, seam.to.pieceId].sort().join('|')
    pairs.set(key, [...(pairs.get(key) ?? []), seam])
  }
  for (const [key, seams] of pairs) {
    const pair = key.split('|').map((id) => meshById.get(id))
    if (!pair[0] || !pair[1]) continue
    const [small, large] = (areaOf(pair[0].outer) <= areaOf(pair[1].outer) ? pair : [...pair].reverse()) as [PieceMeshData, PieceMeshData]
    const sides = seams.flatMap((seam) => {
      const [from, to] = (['from', 'to'] as const).map((name) => resolveConnectionSide(meshById, seam, name))
      if (!from || !to) return []
      const swap = seam.from.pieceId !== small.pieceId
      const [mine, theirs] = (swap ? [to, from] : [from, to]).map(seamSidePolyline)
      return [{ mine, theirs: seam.reversed === false ? theirs : [...theirs].reverse() }]
    })
    if (sides.length === 0) continue
    const spots = sides.flatMap(({ mine, theirs }) => Array.from({ length: 9 }, (_, index) => ({
      at: pointAlong(mine, (polylineLengthMm(mine) * index) / 8), on: pointAlong(theirs, (polylineLengthMm(theirs) * index) / 8),
    })))
    // Faces only lie on each other where the sewn edges have the same shape.
    const [flat] = [fitFlat(spots, false), fitFlat(spots, true)].sort((a, b) => a.off - b.off)
    if (flat.off > 2) continue
    const side = params.sideOf(small.pieceId, large.pieceId, flat.onto)
    if (!side) continue
    lying.push({
      id: `seam:${small.pieceId}:${large.pieceId}`, name: small.name, pieceId: small.pieceId, ontoPieceId: large.pieceId, side, onto: flat.onto,
      walls: sides.map(({ mine }) => ({ points: mine.map(flat.onto), insetMm: insetOf(mine, stitchHoles) })),
    })
  }

  return lying.map((entry) => { const mesh = meshById.get(entry.pieceId)!; return mesh.turned ? { ...entry, finished: mesh.outer } : entry })
}

export function findPockets(lying: readonly Lying[], { pieceMeshes, foldLinesOf, thicknessMm, closures }: Pick<LyingParams, 'pieceMeshes' | 'foldLinesOf'> & {
  thicknessMm: number
  /** Pieces that snap or buckle onto something. A flap that closes is no place to keep things. */
  closures?: ReadonlySet<string>
}): Pocket[] {
  const meshById = new Map(pieceMeshes.map((mesh) => [mesh.pieceId, mesh]))
  const beside = (entry: Lying) => lying.filter((other) => other !== entry && other.ontoPieceId === entry.ontoPieceId && other.side === entry.side)
  const read = (entry: Lying, held: Held = 'sewn') =>
    pocketOf(entry, beside(entry).flatMap(({ walls }) => walls), meshById, foldLinesOf(entry.ontoPieceId), thicknessMm, held)
  const pockets = new Map(lying.map((entry): [Lying, Pocket | null] => [entry, read(entry)]))
  /**
   * A flap sewn down at its far end only holds nothing. But a note tucked under it stays when its
   * other end goes under a piece that hangs free, with nothing sewn where the note comes in.
   */
  const sizeOf = ({ pieceId }: Lying) => areaOf(meshById.get(pieceId)!.outer)
  const tuckedInto = new Set<Pocket>()
  const gapsOf = (entry: Lying) => {
    const gap = closures?.has(entry.pieceId) ? null : read(entry, 'side')
    return gap && gap.widthMm >= LEAST_GAP_MM && gap.mouthMm[0] >= LEAST_GAP_MM ? [{ ...gap, isGap: true as const }] : []
  }
  const found = lying.flatMap((entry) => {
    const pocket = pockets.get(entry)
    if (pocket) return [pocket]
    const larger = beside(entry).filter((other) => sizeOf(other) > sizeOf(entry))
    const tuck = larger.length > 0 ? read(entry, 'end') : null
    if (!tuck) return gapsOf(entry)
    // One that opens the other way takes the far end of the note, and is the same place to put it.
    const free = larger.filter((other) => { const own = pockets.get(other); return !own || dot(own.out, tuck.out) < -0.9 })
    const middle = { x: tuck.floor.x + tuck.out.x * tuck.mouthMm[1] * 0.5, y: tuck.floor.y + tuck.out.y * tuck.mouthMm[1] * 0.5 }
    const passesUnder = free.flatMap((other) => {
      const met = crossingsOf(middle, tuck.out, meshById.get(other.pieceId)!.outer.map(other.onto)).map((reach) => reach + tuck.mouthMm[1] * 0.5)
      const [fromMm, toMm] = [met[0], Math.min(met[met.length - 1], tuck.blockedMm)]
      return met.length >= 2 && fromMm > tuck.mouthMm[1] && toMm - fromMm > LEAST_TUCKED_MM ? [{ pieceId: other.pieceId, fromMm, toMm }] : []
    })
    if (passesUnder.length === 0) return gapsOf(entry)
    for (const other of free) {
      const own = pockets.get(other)
      if (own && passesUnder.some(({ pieceId }) => pieceId === other.pieceId)) tuckedInto.add(own)
    }
    return [{ ...tuck, passesUnder }]
  })
  return found.filter((pocket) => !tuckedInto.has(pocket))
}

/** Smaller than this it is a strap or a tab, and nothing goes behind it. */
const LEAST_GAP_MM = 30

/** Less than this under a piece does not keep a note there. */
const LEAST_TUCKED_MM = 20

/** Every place a ray goes through an outline, nearest first. */
function crossingsOf(from: Point, way: Point, outline: readonly Point[]) {
  return outline.map((point, index) => meets(from, way, [point, outline[(index + 1) % outline.length]])).filter((reach) => reach < Infinity).sort((a, b) => a - b)
}

function areaOf(polygon: readonly Point[]) {
  return Math.abs(polygon.reduce((sum, a, index) => {
    const b = polygon[(index + 1) % polygon.length]
    return sum + a.x * b.y - b.x * a.y
  }, 0)) / 2
}

/** How it is held: on two or three sides, by one end that curls round, or along one side. */
type Held = 'sewn' | 'end' | 'side'

function pocketOf(entry: Lying, otherWalls: Wall[], meshById: ReadonlyMap<string, PieceMeshData>, folds: readonly FoldLine[], thicknessMm: number, held: Held): Pocket | null {
  const { walls: sewn } = entry
  // An edge that is folded under shuts the pocket as stitches do, but holds nothing down.
  const turned = (meshById.get(entry.pieceId)!.turned?.edges ?? []).map((edge) => ({ edge, points: [edge.start, edge.end].map(entry.onto), insetMm: thicknessMm / 2 }))
  const cover = meshById.get(entry.pieceId)!.outer.map(entry.onto)
  const behind = meshById.get(entry.ontoPieceId)!.outer
  // The pocket is squared up with its longest straight stitch line.
  let longest = { length: 0, way: { x: 1, y: 0 } }
  for (const { points } of [...sewn, ...turned]) {
    for (let index = 1; index < points.length; index += 1) {
      const length = apart(points[index - 1], points[index])
      if (length > longest.length + 1e-6) longest = { length, way: { x: (points[index].x - points[index - 1].x) / length, y: (points[index].y - points[index - 1].y) / length } }
    }
  }
  const { way } = longest
  const ways = [way, { x: -way.y, y: way.x }, { x: -way.x, y: -way.y }, { x: way.y, y: -way.x }]
  const range = (points: readonly Point[], axis: Point) => {
    const at = points.map((point) => dot(point, axis))
    return [Math.min(...at), Math.max(...at)] as const
  }
  const [alongRange, sideRange] = [range(cover, ways[0]), range(cover, ways[1])]
  const inFrame = (s: number, v: number): Point => ({ x: ways[0].x * s + ways[1].x * v, y: ways[0].y * s + ways[1].y * v })
  const share = ([low, high]: readonly [number, number], at: number) => low + (high - low) * at
  const middle = inFrame(share(alongRange, 0.5), share(sideRange, 0.5))
  // What is sewn at one end only is looked at there.
  const sewnRange = (axis: Point, whole: readonly [number, number]) => (held === 'end' && sewn.length > 0 ? range(sewn.flatMap(({ points }) => points), axis) : whole)
  const [alongSewn, sideSewn] = [sewnRange(ways[0], alongRange), sewnRange(ways[1], sideRange)]
  /** A side is shut when most of the ways out of it meet a stitch line. */
  const openIn = (by: readonly Wall[]) => [0, 1, 2, 3].filter((index) => [0.3, 0.5, 0.7].filter((at) => {
    const from = index % 2 === 0 ? inFrame(share(alongRange, 0.5), share(sideSewn, at)) : inFrame(share(alongSewn, at), share(sideRange, 0.5))
    return by.some(({ points }) => meets(from, ways[index], points) < Infinity)
  }).length < 2)
  // The deepest turned edges first. One that would shut the last way in is a hem.
  const walls: Wall[] = [...sewn]
  for (const edge of [...turned].sort((a, b) => b.edge.depthMm - a.edge.depthMm)) if (openIn([...walls, edge]).length > 0) walls.push(edge)
  const open = openIn(walls)
  const isAcross = open.length === 2 && open[1] - open[0] === 2
  if (held === 'side' ? open.length < 2 || open.length > 3 || isAcross : open.length === 0 || open.length > 2 || (open.length === 2 && !isAcross)) return null

  const sewnAlong = (index: number) => { const [low, high] = range(sewn.flatMap(({ points }) => points), ways[(index + 1) % 4]); return high - low }
  const beyond = (direction: Point) => meets(middle, direction, looped(behind))
  // What is sewn along one side opens away from that, or from the first of two that meet: the longest.
  const mouth = held === 'side' ? ([0, 1, 2, 3].filter((index) => !open.includes(index)).sort((a, b) => sewnAlong(b) - sewnAlong(a))[0] + 2) % 4 : open.length === 1 || beyond(ways[open[0]]) <= beyond(ways[open[1]]) ? open[0] : open[1]
  const [out, across] = [ways[mouth], ways[(mouth + 1) % 4]]
  const slidesThrough = held !== 'side' && open.length === 2
  const middleU = dot(middle, out)

  // Where the leather of the pocket stops, seen from five places across it.
  const [lowEdge] = range(cover, out)
  const wide = range(cover, across)
  const mouthAt = [0.2, 0.35, 0.5, 0.65, 0.8].map((at) => {
    const from = { x: out.x * middleU + across.x * share(wide, at), y: out.y * middleU + across.y * share(wide, at) }
    const reach = meets(from, out, looped(cover))
    return middleU + (reach < Infinity ? reach : 0)
  })
  const mouthTop = Math.max(...mouthAt)

  const centre = dot(middle, across)
  let [left, right] = held === 'side' ? wide : [-Infinity, Infinity]
  const low: Array<[number, number]> = []
  for (const { points, insetMm } of walls) {
    for (let index = 1; index < points.length; index += 1) {
      const isFloor = Math.abs(dot({ x: points[index].x - points[index - 1].x, y: points[index].y - points[index - 1].y }, across)) >
        apart(points[index - 1], points[index]) * 0.7
      const pieces = Math.max(1, Math.ceil(apart(points[index - 1], points[index]) / 1.5))
      for (let step = 0; step <= pieces; step += 1) {
        const point = { x: share([points[index - 1].x, points[index].x], step / pieces), y: share([points[index - 1].y, points[index].y], step / pieces) }
        const [u, v] = [dot(point, out), dot(point, across)]
        if (u > mouthTop + 0.1) continue
        if (isFloor) {
          if (u < middleU) low.push([u + insetMm, v])
        } else if (v < centre) left = Math.max(left, v + insetMm)
        else right = Math.min(right, v - insetMm)
      }
    }
  }
  if (!Number.isFinite(left) || !Number.isFinite(right)) return null
  const halfway = (left + right) / 2
  const highest = (acrossMm: number) => Math.max(...low.filter(([, v]) => Math.abs(v - halfway) <= acrossMm / 2).map(([u]) => u)) + WALL_MM
  const deepest = highest(Math.max(4, (right - left) * 0.1))
  const floorU = Number.isFinite(deepest) ? deepest : lowEdge
  const widthMm = right - left - 2 * WALL_MM
  if (widthMm <= 2 || mouthTop - floorU <= 2) return null

  const at = (u: number, v: number): Point => ({ x: out.x * u + across.x * v, y: out.y * u + across.y * v })
  const floor = at(floorU, (left + right) / 2)
  // Creases that run up the pocket, like a spine under a full-length one.
  const upright = folds.flatMap(({ start: a, end: b }) => {
    const [up, sideways] = [dot(b, out) - dot(a, out), dot(b, across) - dot(a, across)]
    if (Math.abs(up) < Math.abs(sideways) * 3 || Math.max(dot(a, out), dot(b, out)) < floorU || Math.min(dot(a, out), dot(b, out)) > mouthTop) return []
    const v = dot(a, across) + (sideways * (middleU - dot(a, out))) / up - (left + right) / 2
    return Math.abs(v) < widthMm / 2 ? [v] : []
  }).sort((a, b) => a - b)
  const ends = [-widthMm / 2, ...upright, widthMm / 2]
  const flat = ends.slice(1).map((toMm, index) => ({ fromMm: ends[index], toMm })).reduce((best, part) =>
    (part.toMm - part.fromMm > best.toMm - best.fromMm + 1e-6 ? part : best))
  const inside = [-0.3, 0, 0.3].map((part) => at(middleU, (left + right) / 2 + widthMm * part))
  const firstOf = (line: readonly Point[]) => Math.min(...inside.map((from) => meets(from, out, line)))
  const start = middleU - floorU
  const back = { x: -out.x, y: -out.y }
  const stops = [...folds.map(({ start: a, end: b }) => [a, b]), ...otherWalls.map(({ points }) => points), looped(behind)]
  const backMm = slidesThrough ? Math.max(0, Math.min(...stops.flatMap((line) => inside.map((from) => meets(from, back, line)))) - start) : 0
  return {
    id: entry.id, name: entry.name, pieceId: entry.pieceId, ontoPieceId: entry.ontoPieceId, side: entry.side, onto: entry.onto,
    floor, out, across, widthMm, flat,
    mouthMm: [Math.min(...mouthAt) - floorU, mouthTop - floorU],
    leatherMm: start + Math.max(...inside.map((from) => { const reach = meets(from, out, looped(behind)); return reach < Infinity ? reach : 0 })),
    blockedMm: start + Math.min(Infinity, ...otherWalls.map(({ points, insetMm }) => firstOf(points) - insetMm - WALL_MM)),
    creasesMm: folds.map(({ start: a, end: b }) => start + firstOf([a, b])).filter((reach) => reach < Infinity).sort((a, b) => a - b),
    slidesThrough, backMm,
    riseMm: (acrossMm) => (low.length > 0 ? Math.max(0, highest(acrossMm) - floorU) : 0),
    walls: sewn, turnedMm: turned.length > 0 ? thicknessMm : 0,
  }
}

export type ItemFit = {
  itemId: string
  fits: boolean
  /** Sheets on top of each other, 2 for a bill folded once. */
  layers: number
  /** How it lies in the pocket. */
  acrossMm: number
  alongMm: number
  /** Where its lower edge lies, from the floor. */
  fromFloorMm: number
  sideRoomMm: number
  /** Where its middle lies, across from the middle of the pocket. */
  asideMm: number
  /** How much shows above the pocket, and past the end of the leather behind it. */
  showsMm: number
  pastLeatherMm: number
  /** It bends over this many creases. */
  overCreases: number
  /** What is in the way when it does not fit, and by how much. */
  blockedBy?: 'width' | 'spine' | 'stitches' | 'fold' | 'depth' | 'loose'
  overMm?: number
}

/** The best way to put one thing into a pocket, or how far it is from fitting. */
export function fitItem(pocket: Pocket, item: PocketItem, stackMm = item.thicknessMm): ItemFit {
  const ways = [1, ...(item.soft ? [2] : [])].flatMap((layers) => {
    const long = item.longMm / layers
    return (item.round ? [[long, item.shortMm]] : [[long, item.shortMm], [item.shortMm, long]])
      .map(([acrossMm, alongMm]) => tryIt(layers, acrossMm, alongMm))
  })
  /** How far the way out is clear: stiff things stop at a crease, all of them at a stitch line. */
  function tryIt(layers: number, acrossMm: number, alongMm: number): ItemFit {
    // Leather that goes round something thick has less to spare sideways.
    const { fromMm, toMm } = pocket.flat
    const wideMm = item.soft ? pocket.widthMm : toMm - fromMm
    const sideRoomMm = wideMm - acrossMm - stackMm * (item.soft ? 0 : 1)
    const isSpine = !item.soft && pocket.widthMm - wideMm + sideRoomMm >= PLAY_MM
    const crease = item.soft ? Infinity : pocket.creasesMm.find((reach) => reach > 1) ?? Infinity
    const fromFloorMm = pocket.riseMm(acrossMm) - Math.min(pocket.backMm, Math.max(0, alongMm - pocket.leatherMm))
    const top = alongMm + fromFloorMm
    const under = (pocket.passesUnder ?? []).reduce((sum, { fromMm: from, toMm: to }) => sum + Math.max(0, Math.min(top, to) - from), 0)
    const showsMm = Math.max(0, top - pocket.mouthMm[1] - under)
    const over = [
      { by: isSpine ? 'spine' as const : 'width' as const, mm: PLAY_MM - sideRoomMm },
      { by: 'stitches' as const, mm: top - pocket.blockedMm },
      { by: 'fold' as const, mm: top - crease },
      // Held by less than half its length it falls out. Tucked in at one end, it has to reach what holds the other.
      { by: 'depth' as const, mm: showsMm - alongMm / 2 },
      { by: 'loose' as const, mm: pocket.isGap && item.round ? 1 : 0 },
      { by: 'depth' as const, mm: pocket.passesUnder ? LEAST_TUCKED_MM - under : 0 },
    ].filter(({ mm }) => mm > 1e-6).sort((a, b) => b.mm - a.mm)
    return {
      itemId: item.id, fits: over.length === 0, layers, acrossMm, alongMm, fromFloorMm, sideRoomMm, showsMm,
      asideMm: item.soft ? 0 : (fromMm + toMm) / 2,
      pastLeatherMm: Math.max(0, top - pocket.leatherMm),
      overCreases: pocket.creasesMm.filter((reach) => reach > 0 && reach < top - 0.5).length,
      ...(over[0] ? { blockedBy: over[0].by, overMm: over[0].mm } : {}),
    }
  }
  const worse = (fit: ItemFit) => fit.fits
    ? fit.pastLeatherMm * 1000 + (fit.layers - 1) * 200 + fit.showsMm
    : 1e9 + (fit.overMm ?? 0)
  return ways.sort((a, b) => worse(a) - worse(b))[0]
}
