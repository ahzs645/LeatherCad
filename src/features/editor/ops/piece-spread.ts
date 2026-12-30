import { outlinesCross } from '@atelier/geometry'

import { distance } from '../cad/cad-geometry'
import type { LineShape, Point, SeamConnection } from '../cad/cad-types'
import { resolveSeamSpans, type SeamSide } from '../assembly/seam-spans'
import { documentOutlines, outlineWith, spanRange, type PieceDocument, type PieceOutline } from './piece-outline'
import { cutAreas, swingPiece, type PieceCut, type SwingFailure } from './piece-swing'

export type SpreadMoves = 'smaller' | 'larger' | 'both'

export type SpreadRequest = {
  document: PieceDocument
  /** Any line of the outline. */
  shapeId: string
  exit: Point
  pivot: Point
  /** In all, over every cut. Below 0 closes. */
  amount: { gainMm: number } | { angleDeg: number }
  /** More than one spreads them evenly along the edge between its corners. */
  cuts: number
  moves: SpreadMoves
  /** Change what the edge is sewn to by the same length. */
  partner: boolean
}

export type SpreadResult = {
  ok: true
  document: PieceDocument
  gainMm: number
  angleDeg: number
  edgeBeforeMm: number
  /** Cuts as drawn on the piece before it moves. */
  cutLines: LineShape[]
  addedHoles: number
  removedHoles: number
  /** What happened to each piece sewn along the edge. */
  partners: SeamPartner[]
  /** A piece this one now lies over on the drawing. */
  overlaps: string | null
}
export type SpreadFailure = { ok: false; reason: string; largest?: number; cutLines: LineShape[] }

/** A strip turned further than this at one place would kink, so the opening is shared out. */
const MOST_PER_CUT_RAD = (8 * Math.PI) / 180
const MOST_PARTNER_CUTS = 24
const AT_CORNER_MM = 0.02

export const mm = (value: number) => String(Number(value.toFixed(2)))

/** The stretch of edge between the corners on either side of a place. */
export function edgeAround({ path }: PieceOutline, s: number): { from: number; to: number } {
  const back = path.roomBeforeCorner(s, true)
  const on = path.roomBeforeCorner(s, false)
  if (path.corners.length === 0) return { from: s - path.length / 2, to: s + path.length / 2 }
  // Right on a corner the edge after it is meant.
  if (on < AT_CORNER_MM) return { from: s, to: s + path.roomBeforeCorner(s + 2 * AT_CORNER_MM, false) + 2 * AT_CORNER_MM }
  return { from: s - back, to: s + on }
}

/** The nearest place on the outline, or the end of a line when that is a hair away: no sliver of it is worth keeping. */
function placeOn({ path }: PieceOutline, point: Point) {
  const near = path.nearest(point)
  const end = path.starts.find((start) => Math.abs(start - near.s) < 0.02)
  return end === undefined ? near : { s: path.wrap(end), point: path.at(end), distance: near.distance }
}

/** The cut from the edge through the pivot, or why there is none. */
export function cutThrough(outline: PieceOutline, exit: Point, pivot: Point): { cut: PieceCut } | SwingFailure {
  const { path } = outline
  const leaves = placeOn(outline, exit)
  const onEdge = placeOn(outline, pivot)
  const reach = distance(leaves.point, pivot)
  if (reach < 1) return { reason: 'The cut needs some length. Pick the other side of the piece' }
  const crossings = path.crossings(leaves.point, pivot)
  if (crossings.some(({ along }) => along > 0.01 && along < reach - 0.01)) {
    return { reason: 'The cut leaves the piece on its way. Pick a place it can reach in a straight line' }
  }
  const middle = { x: (leaves.point.x + pivot.x) / 2, y: (leaves.point.y + pivot.y) / 2 }
  if (path.crossings(middle, { x: middle.x + (pivot.y - middle.y), y: middle.y - (pivot.x - middle.x) }).filter(({ along }) => along > 0).length % 2 === 0) {
    return { reason: 'The cut runs outside the piece. Pick a place on another side' }
  }
  if (onEdge.distance < 0.02) return { cut: { exit: leaves.s, back: onEdge.s, pivot: onEdge.point } }
  const behind = crossings.filter(({ along }) => along >= reach - 0.01).sort((a, b) => a.along - b.along)[0]
  return behind ? { cut: { exit: leaves.s, back: behind.s, pivot } } : { reason: 'The pivot has to lie on the piece' }
}

type Cut = { exit: Point; pivot: Point }

function spreadCuts(outline: PieceOutline, exit: Point, pivot: Point, count: number): Cut[] | SwingFailure {
  const { path } = outline
  const found = cutThrough(outline, exit, pivot)
  if ('reason' in found) return found
  if (count <= 1) return [{ exit: path.at(found.cut.exit), pivot: found.cut.pivot }]
  const [open, still] = [edgeAround(outline, found.cut.exit), edgeAround(outline, found.cut.back)]
  if (path.corners.length === 0 || path.wrap(open.from) === path.wrap(still.from)) {
    return { reason: 'Several cuts need two edges with a corner between them' }
  }
  const inset = distance(found.cut.pivot, path.at(found.cut.back))
  return Array.from({ length: count }, (_, index) => {
    const share = (index + 0.5) / count
    const at = path.at(open.from + (open.to - open.from) * share)
    const behind = path.at(still.to - (still.to - still.from) * share)
    const length = distance(at, behind) || 1
    return { exit: at, pivot: { x: behind.x + ((at.x - behind.x) * inset) / length, y: behind.y + ((at.y - behind.y) * inset) / length } }
  })
}

type Spread = { document: PieceDocument; gainMm: number; backGainMm: number; angleRad: number; addedHoles: number; removedHoles: number; move: (point: Point) => Point }

/** One cut after another along the edge, each turning all that comes after it. */
export function openCuts(document: PieceDocument, outline: PieceOutline, cuts: Cut[], amount: SpreadRequest['amount'], moves: SpreadMoves): Spread | SwingFailure {
  const id = outline.piece?.boundaryShapeId ?? outline.chain.shapeIds[0]
  const each = 'gainMm' in amount ? { gainMm: amount.gainMm / cuts.length } : { angleDeg: amount.angleDeg / cuts.length }
  let turns: 'after' | 'before' = 'after'
  if (moves !== 'both') {
    const first = cutThrough(outline, cuts[0].exit, cuts[0].pivot)
    const last = cutThrough(outline, cuts[cuts.length - 1].exit, cuts[cuts.length - 1].pivot)
    if ('reason' in first || 'reason' in last) return 'reason' in first ? first : (last as SwingFailure)
    const afterIsSmaller = cutAreas(outline, last.cut).after <= cutAreas(outline, first.cut).before
    turns = afterIsSmaller === (moves === 'smaller') ? 'after' : 'before'
  }
  const steps: Array<(point: Point) => Point> = []
  const move = (point: Point) => steps.reduce((at, step) => step(at), point)
  const total: Spread = { document, gainMm: 0, backGainMm: 0, angleRad: 0, addedHoles: 0, removedHoles: 0, move }
  let shapeId = id
  for (const cut of turns === 'after' ? cuts : [...cuts].reverse()) {
    const now = outlineWith(total.document, shapeId)
    const through = now && cutThrough(now, move(cut.exit), move(cut.pivot))
    if (!now || !through) return { reason: 'The outline would come apart' }
    if ('reason' in through) return through
    const swung = swingPiece(total.document, now, through.cut, each, turns)
    if ('reason' in swung) return swung
    steps.push(swung.move)
    total.document = swung.document
    total.gainMm += swung.gainMm
    total.backGainMm += swung.backGainMm
    total.angleRad += swung.angleRad
    total.addedHoles += swung.addedHoles
    total.removedHoles += swung.removedHoles
    shapeId = total.document.patternPieces.find((piece) => piece.id === now.piece?.id)?.boundaryShapeId ?? shapeId
  }
  if (moves === 'both') {
    const now = outlineWith(total.document, shapeId)
    if (now) {
      const pivots = cuts.map((cut) => move(cut.pivot))
      const middle = { x: pivots.reduce((sum, { x }) => sum + x, 0) / pivots.length, y: pivots.reduce((sum, { y }) => sum + y, 0) / pivots.length }
      const level = swingPiece(total.document, now, null, { angleDeg: (-total.angleRad * 90) / Math.PI }, 'after', middle)
      if ('reason' in level) return level
      steps.push(level.move)
      total.document = level.document
    }
  }
  return total
}

/** Part of a seam side: the piece it runs on and where, as distances along its outline. */
type SeamRun = { owner: PieceOutline; from: number; to: number }

/** One side of a seam in the order its outline is walked, or null when an edge cannot be found. */
function seamRuns(document: PieceDocument, seam: SeamConnection, side: SeamSide): SeamRun[] | null {
  const { closed } = documentOutlines(document)
  const runs = resolveSeamSpans(seam, side).map((span) => {
    const owner = closed.find((entry) => entry.piece?.id === span.pieceId)
    const range = owner && spanRange(owner, span)
    return owner && range ? { owner, from: range[0], to: range[1] } : null
  })
  if (runs.length === 0 || runs.some((run) => run === null)) return null
  const found = runs as SeamRun[]
  return found.length > 1 && meets(found[1], found[0]) ? found.reverse() : found
}

/** Whether the outline is walked straight on from one run into the other. */
function meets(run: SeamRun, next: SeamRun) {
  if (run.owner !== next.owner) return false
  const { path } = run.owner
  const gap = Math.abs(path.wrap(run.to) - path.wrap(next.from))
  return Math.min(gap, path.length - gap) < 1e-6
}

/** The seams that sew an edge at a place, and how far along their other side that place is. */
function seamsAt(document: PieceDocument, outline: PieceOutline, s: number): Array<{ seam: SeamConnection; other: SeamSide; share: number }> {
  if (!outline.piece) return []
  const { length } = outline.path
  return document.seamConnections.flatMap((seam) => (seam.kind === 'aligned' ? [] : (['from', 'to'] as const).flatMap((side) => {
    const runs = seamRuns(document, seam, side) ?? []
    let before = 0
    for (const [index, run] of runs.entries()) {
      // A corner between two runs of the seam counts, the seam's own ends do not.
      const end = runs[index + 1] && meets(run, runs[index + 1]) ? run.to + 1e-6 : run.to - 1e-6
      const at = run.owner === outline ? [s - length, s, s + length].find((lap) => lap > run.from + 1e-6 && lap < end) : undefined
      if (at !== undefined) {
        const share = (before + at - run.from) / runs.reduce((sum, { from, to }) => sum + to - from, 0)
        return [{ seam, other: side === 'from' ? 'to' as const : 'from' as const, share: seam.reversed === false ? share : 1 - share }]
      }
      before += run.to - run.from
    }
    return []
  })))
}

function placeAlong(runs: SeamRun[], share: number): { owner: PieceOutline; s: number } {
  let left = runs.reduce((sum, { from, to }) => sum + to - from, 0) * share
  for (const run of runs) {
    if (left <= run.to - run.from || run === runs[runs.length - 1]) return { owner: run.owner, s: run.from + Math.min(left, run.to - run.from) }
    left -= run.to - run.from
  }
  throw new Error('A seam side without any edge')
}

/** Straight across a piece from its edge. */
export function cutAcross({ path }: PieceOutline, s: number): Cut | null {
  const exit = path.at(s)
  const inward = path.inward(s)
  const far = path.crossings(exit, { x: exit.x + inward.x, y: exit.y + inward.y }).filter(({ along }) => along > 0.5).sort((a, b) => a.along - b.along)[0]
  return far ? { exit, pivot: far.point } : null
}

/** Makes a side of a seam longer or shorter by opening its piece from the other side. */
function followSeam(document: PieceDocument, runs: SeamRun[], shares: number[], gainMm: number, moves: SpreadMoves): { document: PieceDocument } | SwingFailure {
  const owner = placeAlong(runs, shares[0]).owner
  const single = shares.map((share) => placeAlong(runs, share)).filter((place) => place.owner === owner)
  const across = single.flatMap(({ s }) => cutAcross(owner, s) ?? [])
  if (across.length === 0) return { reason: 'it has no edge opposite to turn about' }
  const reach = across.reduce((sum, cut) => sum + distance(cut.exit, cut.pivot), 0) / across.length
  const needed = Math.min(MOST_PARTNER_CUTS, Math.ceil(Math.abs(gainMm) / reach / MOST_PER_CUT_RAD))
  const cuts = needed <= across.length ? across : Array.from({ length: needed }, (_, index) => placeAlong(runs, (index + 0.5) / needed))
    .filter((place) => place.owner === owner && place.owner.path.corners.every((corner) => Math.abs(corner - place.owner.path.wrap(place.s)) > 1))
    .flatMap(({ s }) => cutAcross(owner, s) ?? [])
  const attempt = openCuts(document, owner, cuts, { gainMm }, moves)
  return 'reason' in attempt ? attempt : { document: attempt.document }
}

export type SeamPartner = { name: string; changed: boolean; reason?: string }

/** Changes what is sewn to a piece where its edges became longer or shorter, if that is wanted. */
export function followSeams(
  before: PieceDocument,
  changed: PieceDocument,
  outline: PieceOutline,
  changes: Array<{ s: number; gainMm: number }>,
  moves: SpreadMoves,
  wanted: boolean,
): { document: PieceDocument; partners: SeamPartner[] } {
  /** What each seam has to follow. Several cuts may lie in different seams. */
  const sewn = new Map<string, { seam: SeamConnection; other: SeamSide; shares: number[]; gainMm: number }>()
  for (const { s, gainMm } of changes) {
    for (const { seam, other, share } of seamsAt(before, outline, s)) {
      const key = `${seam.id}:${other}`
      const entry = sewn.get(key) ?? { seam, other, shares: [], gainMm: 0 }
      entry.shares.push(share)
      entry.gainMm += gainMm
      sewn.set(key, entry)
    }
  }
  let document = changed
  const partners: SeamPartner[] = []
  for (const { seam, other, shares, gainMm } of sewn.values()) {
    // The piece may be this one, sewn to itself, or changed already by another seam.
    const now = document.seamConnections.find((entry) => entry.id === seam.id)
    const runs = now && seamRuns(document, now, other)
    const name = runs?.[0].owner.piece?.name ?? ''
    if (!wanted) {
      partners.push({ name, changed: false })
      continue
    }
    const followed = runs ? followSeam(document, runs, shares, gainMm, moves) : { reason: 'its edge cannot be found' }
    if ('reason' in followed) partners.push({ name, changed: false, reason: followed.reason })
    else {
      document = followed.document
      partners.push({ name, changed: true })
    }
  }
  return { document, partners }
}

const cutLine = ({ exit, pivot }: Cut, index: number): LineShape => ({ id: `spread-cut-${index}`, type: 'line', layerId: '', lineTypeId: '', start: pivot, end: exit })

/** Opens or closes a piece along one or more cuts, and what it is sewn to with it. */
export function spreadPiece(request: SpreadRequest): SpreadResult | SpreadFailure {
  const { document, shapeId, exit, pivot, amount, moves } = request
  const failed = (reason: string, cutLines: LineShape[] = [], largest?: number): SpreadFailure => ({ ok: false, reason, cutLines, ...(largest === undefined ? {} : { largest }) })
  const outline = outlineWith(document, shapeId)
  if (!outline) return failed('This outline is open. Close it first, so there is a piece to cut')
  const cuts = spreadCuts(outline, exit, pivot, Math.max(1, Math.round(request.cuts)))
  if ('reason' in cuts) return failed(cuts.reason)
  const cutLines = cuts.map(cutLine)
  const wanted = 'gainMm' in amount ? amount.gainMm : amount.angleDeg
  if (!Number.isFinite(wanted) || Math.abs(wanted) < 0.01) return failed('Set how far it opens', cutLines)

  const main = openCuts(document, outline, cuts, amount, moves)
  if ('reason' in main) {
    // The same with less, until it fits.
    const scaled = (size: number) => ('gainMm' in amount ? { gainMm: size } : { angleDeg: size })
    let [works, fails] = [0, Math.abs(wanted)]
    for (let step = 0; step < 12 && fails - works > 0.05; step += 1) {
      const middle = (works + fails) / 2
      if ('reason' in openCuts(document, outline, cuts, scaled(Math.sign(wanted) * middle), moves)) fails = middle
      else works = middle
    }
    const largest = Math.floor(works * 10) / 10
    return failed(main.reason, cutLines, largest >= 0.1 ? Math.sign(wanted) * largest : undefined)
  }

  const places = cuts.map((cut) => outline.path.nearest(cut.exit).s)
  // Turning about a stitch hole closes the edge behind it a little, which may be sewn too.
  const behind = Math.abs(main.backGainMm) < 0.01 ? [] : cuts.flatMap((cut) => {
    const found = cutThrough(outline, cut.exit, cut.pivot)
    return 'cut' in found ? [found.cut.back] : []
  })
  const { document: after, partners } = followSeams(document, main.document, outline, [
    ...places.map((s) => ({ s, gainMm: main.gainMm / places.length })),
    ...behind.map((s) => ({ s, gainMm: main.backGainMm / behind.length })),
  ], moves, request.partner)

  const edge = edgeAround(outline, places[0])
  return {
    ok: true,
    document: after,
    gainMm: main.gainMm,
    angleDeg: (Math.abs(main.angleRad) * 180) / Math.PI,
    edgeBeforeMm: edge.to - edge.from,
    cutLines,
    addedHoles: main.addedHoles,
    removedHoles: main.removedHoles,
    partners,
    overlaps: newOverlap(document, after),
  }
}

/** Name of a piece that another one has grown over on the drawing. */
export function newOverlap(before: PieceDocument, after: PieceDocument): string | null {
  const pairs = (document: PieceDocument) => {
    const pieces = documentOutlines(document).closed.filter((entry) => entry.piece)
    return pieces.flatMap((first, index) => pieces.slice(index + 1)
      .filter((second) => outlinesCross(first.chain.polygon.slice(0, -1), second.chain.polygon.slice(0, -1)))
      .map((second) => ({ key: `${first.piece!.id}:${second.piece!.id}`, names: `${first.piece!.name} and ${second.piece!.name}` })))
  }
  const had = new Set(pairs(before).map(({ key }) => key))
  return pairs(after).find(({ key }) => !had.has(key))?.names ?? null
}
