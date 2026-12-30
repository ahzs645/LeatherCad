/**
 * Work out where a piece has to crease for its seams to meet.
 *
 * Two things give a crease away. A piece sewn to itself, one side the mirror of
 * the other, folds along the mirror line. And where a seam turns a corner on one
 * piece but runs straight on past it on the other, the straight one has to turn
 * there too: a crease ends at that point. Points like that are joined up across
 * the piece, so a cross-shaped net folds along the four sides of its base.
 *
 * These are places a crease could go, not a claim that it must. Whether the seams
 * then meet is for whoever folds it to measure.
 */

import type { FoldLine, Point, SeamConnection } from '../cad/cad-types'
import { resolveConnectionSide, sampleSide, seamSidePolyline, stretchPoint, type ResolvedSeamSide } from '../assembly/seam-geometry'
import { splitPieceByFolds, type AssembledFoldRegion } from './assembled-fold-regions'
import type { PieceMeshData } from './piece-mesh-data'

export type CreaseLine = { start: Point; end: Point }
/** Creases by piece id. */
export type CreasePlan = ReadonlyMap<string, CreaseLine[]>

/** A corner in a seam. Anything gentler is a curve, which leather rolls round. */
const CORNER_RAD = (25 * Math.PI) / 180
/** A dart narrower than this shuts into a cone, without a crease. */
const DART_RAD = (50 * Math.PI) / 180
const TOUCHING_MM = 1
/** How far two sides may be from mirror images and still fold onto each other. */
const MIRROR_TOLERANCE_MM = 1.5
const SAMPLES = 16

const minus = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y })
const dot = (a: Point, b: Point) => a.x * b.x + a.y * b.y
const cross = (a: Point, b: Point) => a.x * b.y - a.y * b.x
const middle = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const turnBetween = (a: Point, b: Point) => Math.atan2(cross(a, b), dot(a, b))

export function signedArea(points: readonly Point[]) {
  return points.reduce((sum, point, index) => sum + cross(point, points[(index + 1) % points.length]) / 2, 0)
}

function inside(point: Point, polygon: readonly Point[]) {
  let found = false
  polygon.forEach((a, index) => {
    const b = polygon[(index + 1) % polygon.length]
    if (a.y > point.y !== b.y > point.y && point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x) {
      found = !found
    }
  })
  return found
}

/** The stretches of an infinite line that lie on the piece, longest first. */
function chordsAlong(mesh: Pick<PieceMeshData, 'outer'>, through: Point, along: Point): CreaseLine[] {
  const cuts: number[] = []
  mesh.outer.forEach((a, index) => {
    const edge = minus(mesh.outer[(index + 1) % mesh.outer.length], a)
    const across = cross(along, edge)
    if (Math.abs(across) < 1e-12) return
    const t = cross(minus(a, through), edge) / across
    const u = cross(minus(a, through), along) / across
    if (u > -1e-9 && u < 1 + 1e-9) cuts.push(t)
  })
  cuts.sort((a, b) => a - b)
  const at = (t: number): Point => ({ x: through.x + along.x * t, y: through.y + along.y * t })
  const chords: CreaseLine[] = []
  for (let i = 1; i < cuts.length; i += 1) {
    if (cuts[i] - cuts[i - 1] > TOUCHING_MM && inside(at((cuts[i] + cuts[i - 1]) / 2), mesh.outer)) {
      chords.push({ start: at(cuts[i - 1]), end: at(cuts[i]) })
    }
  }
  return chords.sort((a, b) => apart(b.start, b.end) - apart(a.start, a.end))
}

function sameLine(a: CreaseLine, b: CreaseLine) {
  return (apart(a.start, b.start) < TOUCHING_MM && apart(a.end, b.end) < TOUCHING_MM) ||
    (apart(a.start, b.end) < TOUCHING_MM && apart(a.end, b.start) < TOUCHING_MM)
}

/**
 * Where the two sides of a notch or dart come together, or null when leather lies
 * between them. The tip may be rounded or drilled, so they can stop short of each
 * other by the opening left there.
 */
function notchTip(mesh: Pick<PieceMeshData, 'outer'>, from: ResolvedSeamSide, to: ResolvedSeamSide, opposed: boolean) {
  const at = (side: ResolvedSeamSide, share: number) => {
    const found = sampleSide(side.stretches, side.lengthMm * share)
    return stretchPoint(found.stretch, found.t)
  }
  const ends = [0, 1].map((share) => {
    const [a, b] = [at(from, share), at(to, opposed ? 1 - share : share)]
    return { point: middle(a, b), openMm: apart(a, b) }
  }).sort((a, b) => a.openMm - b.openMm)
  const [tip, mouth] = ends
  const mostMm = Math.max(TOUCHING_MM, Math.min(mouth.openMm / 2, from.lengthMm / 4))
  return tip.openMm < mostMm && !inside(mouth.point, mesh.outer) ? tip : null
}

/** The tip of a dart: a piece sewn to itself across a notch. Null for any other seam. */
export function dartTip(meshById: Map<string, PieceMeshData>, seam: SeamConnection) {
  if (seam.kind === 'aligned' || seam.from.pieceId !== seam.to.pieceId) return null
  const [from, to] = [resolveConnectionSide(meshById, seam, 'from'), resolveConnectionSide(meshById, seam, 'to')]
  const mesh = meshById.get(seam.from.pieceId)
  return mesh && from?.pieceIds.length === 1 && to?.pieceIds.length === 1 ? notchTip(mesh, from, to, seam.reversed !== false) : null
}

/** The line one side of a self-seam mirrors onto the other in, or null. */
function mirrorCrease(mesh: PieceMeshData, from: ResolvedSeamSide, to: ResolvedSeamSide, opposed: boolean): CreaseLine | null {
  const pairs = Array.from({ length: SAMPLES + 1 }, (_, index) => {
    const share = index / SAMPLES
    const at = (side: ResolvedSeamSide, t: number) => {
      const found = sampleSide(side.stretches, side.lengthMm * t)
      return stretchPoint(found.stretch, found.t)
    }
    return [at(from, share), at(to, opposed ? 1 - share : share)] as const
  })
  const widest = pairs.reduce((best, pair) => (apart(...pair) > apart(...best) ? pair : best))
  const span = minus(widest[1], widest[0])
  const length = Math.hypot(span.x, span.y)
  if (length < TOUCHING_MM) return null
  const normal = { x: span.x / length, y: span.y / length }
  const centre = middle(...widest)
  // Two sides of a notch draw together into a cone. No crease there.
  if (notchTip(mesh, from, to, opposed)) return null
  const mirrored = pairs.every(([a, b]) => {
    const off = 2 * dot(minus(a, centre), normal)
    return apart({ x: a.x - normal.x * off, y: a.y - normal.y * off }, b) <= MIRROR_TOLERANCE_MM
  })
  return mirrored ? chordsAlong(mesh, centre, { x: -normal.y, y: normal.x })[0] ?? null : null
}

type SideOnPiece = { seam: SeamConnection; side: ResolvedSeamSide; partner: ResolvedSeamSide; opposed: boolean }

/** Corners of a side: how far along it each is, where, and how sharply it turns. */
function cornersOf(side: ResolvedSeamSide) {
  const points = seamSidePolyline(side)
  let along = 0
  return points.flatMap((point, index) => {
    if (index > 0) along += apart(points[index - 1], point)
    if (index === 0 || index === points.length - 1) return []
    const turn = turnBetween(minus(point, points[index - 1]), minus(points[index + 1], point))
    return [{ along, point, turn }]
  })
}

/** Ends and end directions of a side, in the direction it is walked. */
function endsOf(side: ResolvedSeamSide) {
  const points = seamSidePolyline(side)
  const last = points.length - 1
  return {
    start: points[0], startDirection: minus(points[1], points[0]),
    end: points[last], endDirection: minus(points[last], points[last - 1]),
  }
}

/** Points of a piece's edge where a crease has to end. */
function creaseEnds(own: SideOnPiece[], sewnTogether: (a: string, b: string) => boolean): Point[] {
  const ends: Point[] = []
  const add = (point: Point) => {
    if (!ends.some((other) => apart(other, point) < TOUCHING_MM)) ends.push(point)
  }
  for (const { side, partner, opposed } of own) {
    const pieceId = side.pieceIds[0]
    if (partner.pieceIds.includes(pieceId)) {
      // Two sides that start from one point turn about it.
      const [a, b] = [endsOf(side), endsOf(partner)]
      const pairs = opposed ? [[a.end, b.start], [a.start, b.end]] : [[a.start, b.start], [a.end, b.end]]
      for (const [p, q] of pairs) {
        if (apart(p, q) > TOUCHING_MM) continue
        const [onSide, onPartner] = [sampleSide(side.stretches, p === a.start ? side.lengthMm : 0), sampleSide(partner.stretches, q === b.start ? partner.lengthMm : 0)]
        const wedge = Math.abs(turnBetween(
          minus(stretchPoint(onSide.stretch, onSide.t), p), minus(stretchPoint(onPartner.stretch, onPartner.t), q)))
        if (wedge > DART_RAD) add(middle(p, q))
      }
      continue
    }
    // Where the partner turns a corner and this side does not.
    const here = cornersOf(side)
    for (const corner of cornersOf(partner)) {
      if (Math.abs(corner.turn) < CORNER_RAD) continue
      const share = corner.along / partner.lengthMm
      const along = side.lengthMm * (opposed ? 1 - share : share)
      const turned = here
        .filter((own) => Math.abs(own.along - along) < Math.max(TOUCHING_MM, side.lengthMm * 0.02))
        .reduce((sum, own) => sum + own.turn, 0)
      if (Math.abs(turned) > Math.abs(corner.turn) - CORNER_RAD) continue
      const found = sampleSide(side.stretches, along)
      add(stretchPoint(found.stretch, found.t))
    }
  }
  // Where one seam stops and the next begins, and only the other piece turns.
  for (const first of own) {
    for (const second of own) {
      if (first === second) continue
      const [a, b] = [endsOf(first.side), endsOf(second.side)]
      if (apart(a.end, b.start) > TOUCHING_MM) continue
      const turned = Math.abs(turnBetween(a.endDirection, b.startDirection))
      const [p, q] = [endsOf(first.partner), endsOf(second.partner)]
      const [leaving, arriving] = [first.opposed ? p.start : p.end, second.opposed ? q.end : q.start]
      const [firstPiece, secondPiece] = [first.partner.pieceIds[0], second.partner.pieceIds[0]]
      if (firstPiece === secondPiece) {
        if (apart(leaving, arriving) > TOUCHING_MM) continue
        const flip = (point: Point, opposed: boolean) => (opposed ? { x: -point.x, y: -point.y } : point)
        const partnerTurned = Math.abs(turnBetween(
          flip(first.opposed ? p.startDirection : p.endDirection, first.opposed),
          flip(second.opposed ? q.endDirection : q.startDirection, second.opposed)))
        if (partnerTurned > CORNER_RAD && turned < partnerTurned - CORNER_RAD) add(b.start)
      } else if (turned < CORNER_RAD && sewnTogether(firstPiece, secondPiece)) {
        add(b.start)
      }
    }
  }
  return ends
}

/** Join crease ends across the piece: each with the ends that face it with nothing between. */
function creasesBetween(mesh: PieceMeshData, ends: Point[]): CreaseLine[] {
  const lines: CreaseLine[] = []
  const paired = new Set<Point>()
  ends.forEach((start, i) => ends.slice(i + 1).forEach((end) => {
    const onPiece = [0.1, 0.3, 0.5, 0.7, 0.9].every((t) => {
      const at = { x: start.x + (end.x - start.x) * t, y: start.y + (end.y - start.y) * t }
      return inside(at, mesh.outer) && !mesh.holes.some((hole) => inside(at, hole))
    })
    // Another end inside the circle on this line faces both of them better.
    const reach = apart(start, end) / 2
    const crowded = ends.some((other) =>
      other !== start && other !== end && apart(other, middle(start, end)) < reach * 1.001)
    if (onPiece && !crowded) {
      lines.push({ start, end })
      paired.add(start).add(end)
    }
  }))
  for (const end of ends) {
    if (paired.has(end)) continue
    // On its own, it goes straight across from the edge it is on.
    const at = mesh.outer.findIndex((a, index) => {
      const edge = minus(mesh.outer[(index + 1) % mesh.outer.length], a)
      const length = Math.hypot(edge.x, edge.y)
      const along = dot(minus(end, a), edge) / length
      return along > -0.01 && along < length + 0.01 && Math.abs(cross(edge, minus(end, a))) / length < 0.05
    })
    if (at === -1) continue
    const edge = minus(mesh.outer[(at + 1) % mesh.outer.length], mesh.outer[at])
    const length = Math.hypot(edge.x, edge.y)
    const chord = chordsAlong(mesh, end, { x: -edge.y / length, y: edge.x / length })
      .find((line) => apart(line.start, end) < TOUCHING_MM || apart(line.end, end) < TOUCHING_MM)
    if (chord) lines.push(chord)
  }
  return lines
}

/** Plans worth trying, the likeliest first. Empty when nothing calls for a crease. */
export function inferCreases(params: {
  pieceMeshes: PieceMeshData[]
  seamConnections: SeamConnection[]
  /** Pieces that keep the creases they have. */
  foldedPieceIds?: ReadonlySet<string>
}): CreasePlan[] {
  const { pieceMeshes, seamConnections, foldedPieceIds } = params
  const meshById = new Map(pieceMeshes.map((mesh) => [mesh.pieceId, mesh]))
  const sides = new Map<string, SideOnPiece[]>()
  const joined = new Set<string>()
  for (const seam of seamConnections) {
    if (seam.kind === 'aligned') continue
    const from = resolveConnectionSide(meshById, seam, 'from')
    const to = resolveConnectionSide(meshById, seam, 'to')
    if (!from || !to) continue
    const opposed = seam.reversed !== false
    joined.add(`${from.pieceIds[0]}|${to.pieceIds[0]}`)
    for (const [side, partner] of [[from, to], [to, from]]) {
      // A side over two pieces has a joint there already.
      if (side.pieceIds.length !== 1) continue
      const own = sides.get(side.pieceIds[0]) ?? []
      sides.set(side.pieceIds[0], [...own, { seam, side, partner, opposed }])
    }
  }
  const sewnTogether = (a: string, b: string) => joined.has(`${a}|${b}`) || joined.has(`${b}|${a}`)

  const mirrors = new Map<string, CreaseLine[]>()
  const corners = new Map<string, CreaseLine[]>()
  for (const [pieceId, own] of sides) {
    if (foldedPieceIds?.has(pieceId)) continue
    const mesh = meshById.get(pieceId)!
    const mirror: CreaseLine[] = []
    for (const { seam, side, partner, opposed } of own) {
      if (!partner.pieceIds.includes(pieceId) || side !== resolvedFirst(own, seam)) continue
      const line = mirrorCrease(mesh, side, partner, opposed)
      if (line && !mirror.some((other) => sameLine(other, line))) mirror.push(line)
    }
    if (mirror.length > 0) mirrors.set(pieceId, mirror)
    const lines = creasesBetween(mesh, creaseEnds(own, sewnTogether))
    if (lines.length > 0) corners.set(pieceId, lines)
  }
  const plans = [new Map([...corners, ...mirrors]), new Map([...mirrors, ...corners])]
  const same = [...plans[0]].every(([pieceId, lines]) => {
    const other = plans[1].get(pieceId)!
    return lines.length === other.length && lines.every((line) => other.some((entry) => sameLine(entry, line)))
  })
  return plans.slice(same ? 1 : 0).filter((plan) => plan.size > 0)
}

/** A self-seam is listed from both of its sides; this is the first. */
function resolvedFirst(own: SideOnPiece[], seam: SeamConnection) {
  return own.find((entry) => entry.seam === seam)?.side
}

/**
 * Creases as fold lines of a piece, all turning it to the same side.
 *
 * Which half of a crease swings is decided by the split, and a fold line says
 * which way by its direction and sign together, so each line is laid to match.
 */
export function creaseFolds(params: {
  mesh: Pick<PieceMeshData, 'pieceId' | 'outer'>
  creases: ReadonlyArray<CreaseLine & { angleDeg: number }>
  /** Folds already drawn on the piece, which divide it first. */
  drawn?: FoldLine[]
  /** Which face ends up outside: 1 the front, -1 the back. */
  outside: 1 | -1
}): FoldLine[] {
  const { mesh, creases, drawn = [], outside } = params
  return creases.reduce<FoldLine[]>((folds, crease, index) => {
    const fold: FoldLine = {
      id: `suggested:${mesh.pieceId}:${index}`,
      name: `Fold ${index + 1}`,
      pieceId: mesh.pieceId,
      start: crease.start,
      end: crease.end,
      angleDeg: crease.angleDeg,
      maxAngleDeg: 180,
      direction: outside === 1 ? 'mountain' : 'valley',
    }
    // Seen at a right angle, since a crease at rest turns neither way.
    const swings = splitPieceByFolds(mesh.outer, [...drawn, ...folds, { ...fold, angleDeg: 90 }])
      .find((region) => region.hinges.at(-1)?.foldLineId === fold.id)
    const turnsBack = swings ? swings.hinges.at(-1)!.angleDeg > 0 === (fold.direction === 'mountain') : false
    if (swings && cross(minus(fold.end, fold.start), minus(centroid(swings), fold.start)) > 0 === turnsBack) {
      [fold.start, fold.end] = [fold.end, fold.start]
    }
    return [...folds, fold]
  }, [])
}

/** Creases that are drawn but lie open, turned to one angle, all to the side away from the outer face. */
export function turnRestingFolds(params: {
  mesh: Pick<PieceMeshData, 'pieceId' | 'outer'>
  folds: FoldLine[]
  angleDeg: number
  outside: 1 | -1
}): FoldLine[] {
  const { mesh, folds, angleDeg, outside } = params
  const laid = creaseFolds({ mesh, creases: folds.map(({ start, end }) => ({ start, end, angleDeg })), outside })
  return folds.map((fold, index) => {
    // The line stays as drawn, so where it was laid the other way it turns the other way.
    const { start, direction } = laid[index]
    const opposite = direction === 'mountain' ? 'valley' : 'mountain'
    return { ...fold, angleDeg, direction: start === fold.start ? direction : opposite }
  })
}

function centroid({ polygon }: AssembledFoldRegion): Point {
  const area = signedArea(polygon)
  const sum = polygon.reduce((total, a, index) => {
    const b = polygon[(index + 1) % polygon.length]
    const weight = cross(a, b) / (6 * area)
    return { x: total.x + (a.x + b.x) * weight, y: total.y + (a.y + b.y) * weight }
  }, { x: 0, y: 0 })
  return sum
}
