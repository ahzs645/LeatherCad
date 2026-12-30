/**
 * Splits a piece at its fold lines, so the assembled view can hinge it.
 *
 * The assembled view places whole pieces from the seams that join them, which
 * is right for where a piece sits and says nothing about a piece that bends. A
 * wallet body is one piece of leather with a flap: the seams hold the flap's
 * root against the pocket, and the flap itself folds over. Without a split
 * there is nothing to rotate, so the assembly lies open however far the fold is
 * dialled.
 *
 * A fold cuts the piece in two along the crease, and only there: a crease across
 * one flap leaves the flap opposite whole, though it lies on the same line. Every
 * part then swings with what it hangs from, so a panel beyond a folded base goes
 * where the base takes it, in whatever order the creases were drawn.
 *
 * Which part stays where the seams put it is decided by area: the larger side of
 * each cut is the body of the piece and the smaller is the flap that moves. That
 * is a rule, not a certainty — a piece folded exactly down its middle could go
 * either way — so it is stated here rather than buried in the renderer.
 */

import type { FoldLine, PatternPiece, Point } from '../cad/cad-types'
import type { PieceMeshData } from './piece-mesh-data'

/** Sides that differ by less than this share of the whole are as large as each other. */
const EVEN_SHARE = 0.002
/** Smallest area worth treating as a region rather than a clipping artefact. */
const MIN_REGION_AREA_MM2 = 0.5
/** An outline corner this close to a crease is on it. */
const ON_LINE_MM = 0.05
/** A crease drawn past its end by less than this does not cut what lies beyond. */
const OVERSHOOT_MM = 1

export type FoldHingeStep = {
  foldLineId: string
  /** The axis, in the piece's flat frame. */
  start: Point
  end: Point
  /** Signed rotation about that axis, in degrees. */
  angleDeg: number
  /** Radius the mid-surface turns through, from the fold line's own setting. */
  bendRadiusMm: number
}

export type AssembledFoldRegion = {
  polygon: Point[]
  /**
   * Hinges to apply, outermost first: a region past two folds swings about the
   * first, then about the second in the frame the first left it in.
   */
  hinges: FoldHingeStep[]
}

function area(polygon: Point[]) {
  if (polygon.length < 3) return 0
  let sum = 0
  for (let index = 0; index < polygon.length; index += 1) {
    const current = polygon[index]
    const next = polygon[(index + 1) % polygon.length]
    sum += current.x * next.y - next.x * current.y
  }
  return Math.abs(sum) / 2
}

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

/**
 * The two parts a crease cuts a polygon into, or null when it does not cut across
 * it. The part to the left of the crease comes first, so that halves of one size
 * are told apart the same way however the outline was drawn.
 */
function cutAlong(polygon: Point[], start: Point, end: Point): [Point[], Point[]] | null {
  const length = apart(start, end)
  const along = { x: (end.x - start.x) / length, y: (end.y - start.y) / length }
  const off = (p: Point) => along.x * (p.y - start.y) - along.y * (p.x - start.x)
  const at = (p: Point) => along.x * (p.x - start.x) + along.y * (p.y - start.y)

  // The outline, with a corner wherever it meets the line of the crease.
  const ring: Point[] = []
  const met: Array<{ index: number; at: number }> = []
  polygon.forEach((point, index) => {
    const next = polygon[(index + 1) % polygon.length]
    const [here, there] = [off(point), off(next)]
    if (Math.abs(here) <= ON_LINE_MM) met.push({ index: ring.length, at: at(point) })
    ring.push(point)
    if (Math.abs(here) > ON_LINE_MM && Math.abs(there) > ON_LINE_MM && here > 0 !== there > 0) {
      const share = here / (here - there)
      const crossing = { x: point.x + (next.x - point.x) * share, y: point.y + (next.y - point.y) * share }
      met.push({ index: ring.length, at: at(crossing) })
      ring.push(crossing)
    }
  })
  met.sort((a, b) => a.at - b.at)
  for (let i = 1; i < met.length; i += 1) {
    const [from, to] = [met[i - 1], met[i]]
    const chord = to.at - from.at
    const covered = Math.min(to.at, length) - Math.max(from.at, 0)
    if (chord <= ON_LINE_MM || covered <= Math.min(OVERSHOOT_MM, chord / 2)) continue
    const middle = (from.at + to.at) / 2
    const [low, high] = from.index < to.index ? [from.index, to.index] : [to.index, from.index]
    const parts: [Point[], Point[]] = [ring.slice(low, high + 1), [...ring.slice(high), ...ring.slice(0, low + 1)]]
    if (!contains(polygon, { x: start.x + along.x * middle, y: start.y + along.y * middle })) continue
    if (parts.some((part) => area(part) < MIN_REGION_AREA_MM2)) continue
    const furthest = parts[0].map(off).reduce((most, here) => (Math.abs(here) > Math.abs(most) ? here : most))
    return furthest > 0 ? parts : [parts[1], parts[0]]
  }
  return null
}

/** How much of an edge two parts share, in mm. */
function sharedEdge(first: Point[], second: Point[]) {
  let shared = 0
  first.forEach((a, i) => {
    const b = first[(i + 1) % first.length]
    const length = apart(a, b)
    if (length < 1e-6) return
    const along = { x: (b.x - a.x) / length, y: (b.y - a.y) / length }
    const off = (p: Point) => Math.abs(along.x * (p.y - a.y) - along.y * (p.x - a.x))
    const at = (p: Point) => along.x * (p.x - a.x) + along.y * (p.y - a.y)
    second.forEach((c, j) => {
      const d = second[(j + 1) % second.length]
      if (off(c) > ON_LINE_MM || off(d) > ON_LINE_MM) return
      shared += Math.max(0, Math.min(length, Math.max(at(c), at(d))) - Math.max(0, Math.min(at(c), at(d))))
    })
  })
  return shared
}

/**
 * Which way a fold turns.
 *
 * A mountain fold lifts the flap towards the viewer and a valley drops it away;
 * the two are the same rotation with opposite signs, and the document names one
 * of them per fold line.
 */
function signedAngleDeg(fold: FoldLine) {
  const magnitude = Math.abs(fold.angleDeg)
  return fold.direction === 'mountain' ? -magnitude : magnitude
}

/**
 * The regions a piece's outline falls into once its folds are applied.
 *
 * A piece with no folds — or none that reach it — comes back as a single
 * region with no hinges, which is the shape the caller already knew how to
 * draw.
 */
export function splitPieceByFolds(outer: Point[], foldLines: FoldLine[]): AssembledFoldRegion[] {
  if (outer.length < 3) return [{ polygon: outer, hinges: [] }]

  // Each part remembers every cut it came from and whether it was the side that swings.
  type Part = { polygon: Point[]; cuts: Array<{ cut: number; swings: boolean }> }
  let parts: Part[] = [{ polygon: outer, cuts: [] }]
  const cuts: FoldLine[] = []
  for (const fold of foldLines) {
    if (apart(fold.start, fold.end) <= ON_LINE_MM) continue
    const divide = (part: Part): Part[] => {
      const halves = cutAlong(part.polygon, fold.start, fold.end)
      if (!halves) return [part]
      const cut = cuts.push(fold) - 1
      const [first, second] = halves.map(area)
      // Folded in the middle neither side is smaller: the drawn line decides, not the last decimal.
      const [stays, swings] = first >= second - (first + second) * EVEN_SHARE ? halves : [halves[1], halves[0]]
      return [
        ...divide({ polygon: stays, cuts: [...part.cuts, { cut, swings: false }] }),
        ...divide({ polygon: swings, cuts: [...part.cuts, { cut, swings: true }] }),
      ]
    }
    parts = parts.flatMap(divide)
  }

  // The body is the part that no cut let go of. From there, each part hangs from the one before it.
  const body = parts.findIndex((part) => part.cuts.every(({ swings }) => !swings))
  const hinges = new Map<number, FoldHingeStep[]>([[body, []]])
  const queue = [body]
  for (const from of queue) {
    const neighbours = parts.flatMap((part, index) => {
      if (hinges.has(index) || sharedEdge(parts[from].polygon, part.polygon) <= ON_LINE_MM) return []
      const parted = part.cuts.find(({ cut, swings }) => parts[from].cuts.some((other) => other.cut === cut && other.swings !== swings))
      return parted ? [{ index, ...parted }] : []
    }).sort((a, b) => a.cut - b.cut)
    for (const { index, cut, swings } of neighbours) {
      const fold = cuts[cut]
      hinges.set(index, [...hinges.get(from)!, {
        foldLineId: fold.id,
        start: fold.start,
        end: fold.end,
        // A fold says how its smaller side turns. Met from that side, the other turns back.
        angleDeg: swings ? signedAngleDeg(fold) : -signedAngleDeg(fold),
        bendRadiusMm: Math.max(0, fold.radiusMm ?? 0),
      }])
      queue.push(index)
    }
  }
  return parts.map(({ polygon }, index) => ({ polygon, hinges: hinges.get(index) ?? [] }))
}

/** Whether a point falls in a region, for handing stitch holes to the part they sit on. */
export function regionContains(region: AssembledFoldRegion, point: Point) {
  return contains(region.polygon, point)
}

function contains(polygon: Point[], point: Point) {
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const a = polygon[i]
    const b = polygon[j]
    if (
      a.y > point.y !== b.y > point.y &&
      point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x
    ) {
      inside = !inside
    }
  }
  return inside
}

/**
 * The fold lines that bend this piece.
 *
 * A crease names its piece when the document knows which one it was drawn on.
 * When it does not, the crease belongs to whichever piece it sits inside: the
 * split clips against the infinite line through the crease, so an unattributed
 * crease would otherwise also slice a piece three sheets away that happens to
 * lie in line with it.
 */
export function foldLinesForPiece(piece: PatternPiece, foldLines: FoldLine[], pieceMesh: PieceMeshData) {
  const outline: AssembledFoldRegion = { polygon: pieceMesh.outer, hinges: [] }
  return foldLines.filter((foldLine) => {
    // An edge that is turned under is the end of the finished piece, and never moves.
    if (foldLine.turnsUnder) return false
    if (foldLine.pieceId) {
      return foldLine.pieceId === piece.id
    }
    return regionContains(outline, {
      x: (foldLine.start.x + foldLine.end.x) / 2,
      y: (foldLine.start.y + foldLine.end.y) / 2,
    })
  })
}

/** Whether a crease drawn on the piece is turning it, so that the drape shapes it. */
export function pieceIsFolded(piece: PatternPiece, foldLines: FoldLine[], pieceMesh: PieceMeshData) {
  const pieceFolds = foldLinesForPiece(piece, foldLines, pieceMesh)
  return splitPieceByFolds(pieceMesh.outer, pieceFolds).some((region) =>
    region.hinges.some((hinge) => Math.abs(hinge.angleDeg) >= 0.5))
}
