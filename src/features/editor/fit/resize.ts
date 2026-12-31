/** Makes a pattern the right size for what goes in it: strips wide enough to close over it, and panels as tall as the money. */

import { resolveFaceJoins } from '../assembly/face-join-spots'
import type { FoldLine, PiecePlacement3D, PocketContent, Point, Shape } from '../cad/cad-types'
import { sampleShapePoints } from '../cad/cad-geometry'
import { footprintOf, isPart } from '../ops/hardware-parts'
import { resolvePatternPieceChains } from '../ops/pattern-piece-ops'
import { documentOutlines } from '../ops/piece-outline'
import { placedOn, stretchPiece, type LiesOn, type Stretched, type Placing, type StretchBand, type StretchDocument } from '../ops/piece-stretch'
import { pieceContents } from '../ops/piece-swing'
import { foldLinesForPiece } from '../three/assembled-fold-regions'
import { buildPieceMeshes } from '../three/piece-mesh'
import { buildFinishedMeshes, joinedShapes } from '../three/turned-mesh'
import { turningFolds } from '../three/piece-pose'
import { moneyOf, pocketItem, type MoneyId, type PocketItem } from './pocket-items'
import { fitItem, PLAY_MM, type Pocket } from './pockets'
import type { Room } from './room'
import { whatFits, type WhatFits } from './what-fits'
import { sayNow, translateNow } from '../ops/fill-text'

type Spine = NonNullable<Room['spine']>
export type ResizeSettings = { thicknessMm: number; placements: PiecePlacement3D[]; contents: readonly PocketContent[] }
export type WidenedStrip = { foldNames: [string, string]; fromMm: number; toMm: number }
export type ResizeFailure = { ok: false; reason: string }

/** Sizes on a pattern go in halves of a millimetre, never too small. */
const roundUp = (mm: number) => Math.ceil(mm * 2 - 1e-6) / 2 + 0
const MOST_ROUNDS = 8

export function whatFitsIn(document: StretchDocument, { thicknessMm, placements, contents }: ResizeSettings): WhatFits {
  const { patternPieces, shapes, lineTypes, stitchHoles, foldLines, seamConnections, faceJoins, hardwareMarkers } = document
  const pieceMeshes = buildFinishedMeshes(patternPieces, resolvePatternPieceChains(shapes, lineTypes).byShapeId, foldLines)
  return whatFits({
    patternPieces, pieceMeshes, shapes, stitchHoles, foldLines, piecePlacements3d: placements, seamConnections, faceJoins, thicknessMm, contents,
    resolvedJoins: resolveFaceJoins(faceJoins, { patternPieces, shapes, hardwareMarkers, stitchHoles, ...joinedShapes(pieceMeshes) }),
  })
}

const dot = (a: Point, b: Point) => a.x * b.x + a.y * b.y

/** Widens every strip that is too narrow for what is inside, until it closes flat. */
export function widenToClose(document: StretchDocument, settings: ResizeSettings): { ok: true; document: StretchDocument; strips: WidenedStrip[]; unmatched: string[] } | ResizeFailure {
  const empty = { ...settings, contents: [] }
  const before = fixingsApart(document, whatFitsIn(document, empty))
  /** How far the fastenings are pressed into what they fasten to, against how they were drawn. */
  const pressedIn = (after: StretchDocument) => Math.max(0, ...[...fixingsApart(after, whatFitsIn(after, empty))].map(([id, { apartMm }]) => {
    const drawn = before.get(id)?.apartMm ?? 0
    return drawn < 0 ? apartMm - drawn : drawn - apartMm
  }))
  let next = document
  const strips = new Map<string, WidenedStrip>()
  const unmatched = new Set<string>()
  const widen = ({ pieceId, foldLineIds }: Spine, byMm: number, lying: readonly LiesOn[]) => {
    const [one, two] = foldLineIds.map((id) => next.foldLines.find((fold) => fold.id === id)!)
    const along = acrossFold(one, two)
    return stretchPiece(next, { pieceId, along, bands: [{ from: dot(one.start, along), to: dot(two.start, along), byMm }] }, lying)
  }
  const keep = (stretched: Stretched, { foldLineIds, foldNames, widthMm }: Spine, byMm: number) => {
    next = stretched.document
    stretched.unmatched.forEach((name) => unmatched.add(name))
    const key = [...foldLineIds].sort().join('|')
    strips.set(key, { foldNames, fromMm: strips.get(key)?.fromMm ?? widthMm, toMm: widthMm + byMm })
  }

  for (let round = 0; round < MOST_ROUNDS; round += 1) {
    const { closing, lying } = whatFitsIn(next, settings)
    if (closing.inTheWay.length > 0) return { ok: false, reason: sayNow('{item} sticks out of {pocket}, and a wider strip does not help with that', { item: translateNow(closing.inTheWay[0].itemLabel), pocket: closing.inTheWay[0].pocketName }) }
    if (closing.verdict !== 'flat') {
      // The tightest first. Widening an inner strip can fill an outer one, so all is looked at again after each.
      const [{ spine, between }] = closing.rooms
      if (!spine) return { ok: false, reason: sayNow('The side pieces hold {pieces} too close. Make those wider', { pieces: between.reduce((first, last) => sayNow('{first} and {last}', { first, last })) }) }
      const byMm = roundUp(closing.overMm)
      const stretched = widen(spine, byMm, lying)
      if (!stretched.ok) return stretched
      keep(stretched, spine, byMm)
      continue
    }
    if (strips.size === 0) return { ok: false, reason: 'It closes flat as it is' }
    // An inner strip that gained more than the one round it brings the halves of a fastening too close.
    const pressed = pressedIn(next)
    const byMm = roundUp(pressed)
    const outer = pressed <= 0.05 ? [] : closing.rooms.flatMap(({ spine }) => spine ?? []).sort((a, b) => b.widthMm - a.widthMm)
    const eased = outer.flatMap((spine) => {
      const stretched = widen(spine, byMm, lying)
      return stretched.ok && pressedIn(stretched.document) < pressed - 0.05 ? [{ stretched, spine }] : []
    })[0]
    if (!eased) return { ok: true, document: next, strips: [...strips.values()], unmatched: [...unmatched] }
    keep(eased.stretched, eased.spine, byMm)
  }
  return { ok: false, reason: 'No width of these strips closes flat over it' }
}

/** Square to a fold, towards the other one. */
function acrossFold(fold: FoldLine, towards: FoldLine): Point {
  const [dx, dy] = [fold.end.x - fold.start.x, fold.end.y - fold.start.y]
  const length = Math.hypot(dx, dy) || 1
  const way = { x: -dy / length, y: dx / length }
  return dot({ x: towards.start.x - fold.start.x, y: towards.start.y - fold.start.y }, way) >= 0 ? way : { x: -way.x, y: -way.y }
}

/** The notes of a country can differ in size. A wallet has to take the widest and the tallest. */
export function largestNote(money: MoneyId): PocketItem {
  const { notes } = moneyOf(money)!
  const [longMm, shortMm] = [Math.max(...notes.map((note) => note.longMm)), Math.max(...notes.map((note) => note.shortMm))]
  return { ...notes.reduce((best, note) => (note.longMm * note.shortMm > best.longMm * best.shortMm ? note : best)), longMm, shortMm }
}

/** The pocket the notes are in, or the one that covers them best. */
function notePocket(pockets: readonly Pocket[], note: PocketItem, contents: readonly PocketContent[]): Pocket | null {
  const holds = contents.find(({ itemId, count }) => count > 0 && pocketItem(itemId)?.soft)
  const holding = pockets.find(({ id }) => id === holds?.pocketId)
  if (holding && fitItem(holding, note).fits) return holding
  return pockets.filter((pocket) => fitItem(pocket, note).fits)
    .sort((a, b) => Number(a.slidesThrough) - Number(b.slidesThrough) || b.mouthMm[0] * b.widthMm - a.mouthMm[0] * a.widthMm)[0] ?? null
}

/**
 * How much of a pocket a note takes, across it and out of it: upright where there is
 * room, the way notes are carried, and folded only if it has to be.
 */
function noteLies(pocket: Pocket, note: PocketItem): ((other: PocketItem) => [number, number]) {
  const { layers } = fitItem(pocket, note)
  return note.longMm / layers + PLAY_MM <= pocket.widthMm
    ? ({ longMm, shortMm }) => [longMm / layers, shortMm]
    : ({ longMm, shortMm }) => [shortMm, longMm / layers]
}

export type MoneySize = {
  ok: true
  document: StretchDocument
  contents: PocketContent[]
  pocketName: string
  tallerMm: number
  widerMm: number
  pieceNames: string[]
  /** Where it did not work out as well as before. */
  warnings: string[]
}

/**
 * The same pattern for the money of another country: as much room round the largest
 * note as there was. Panels that lie over the one with the notes change with it, so
 * that edges and fastenings still meet. The width stays where cards already set it.
 */
export function sizeForMoney(document: StretchDocument, from: MoneyId, to: MoneyId, settings: ResizeSettings): MoneySize | ResizeFailure {
  const [was, is] = [largestNote(from), largestNote(to)]
  const before = whatFitsIn(document, settings)
  const pocket = notePocket(before.pockets, was, settings.contents)
  if (!pocket) return { ok: false, reason: sayNow('No pocket here takes the money it was drawn for ({size} mm)', { size: `${was.longMm} × ${was.shortMm}` }) }
  const lies = noteLies(pocket, was)
  const [[acrossWas, alongWas], [across, along]] = [lies(was), lies(is)]

  const placed = placedOn(pocket.ontoPieceId, before.lying)
  const cards = before.pockets.filter(({ ontoPieceId }) => placed.has(ontoPieceId)).flatMap((entry) => {
    const fit = fitItem(entry, pocketItem('card')!)
    return fit.fits ? [fit.acrossMm] : []
  })
  const least = Math.max(0, ...cards)
  const tallerMm = roundUp(along - alongWas)
  const widerMm = roundUp(Math.max(across, least) - Math.max(acrossWas, least))
  const contents = settings.contents.map((entry) => ({ ...entry, itemId: sameIn(entry.itemId, from, to) }))
  const same = { ok: true as const, document, contents, pocketName: pocket.name, tallerMm, widerMm, pieceNames: [], warnings: [] }
  if (tallerMm === 0 && widerMm === 0) return same

  let next = document
  const pieces = new Set<string>()
  const unmatched = new Set<string>()
  for (const [way, byMm, isWidth] of [[pocket.out, tallerMm, false], [pocket.across, widerMm, true]] as const) {
    if (byMm === 0) continue
    const lying = isWidth ? whatFitsIn(next, settings).lying : before.lying
    const bands = isWidth ? bandsAcross(next, pocket, way, byMm) : bandsAlong(next, pocket, before, way, byMm)
    const stretched = stretchPiece(next, { pieceId: pocket.ontoPieceId, along: way, bands }, lying)
    if (!stretched.ok) return stretched
    next = stretched.document
    stretched.pieces.forEach((id) => pieces.add(id))
    stretched.unmatched.forEach((name) => unmatched.add(name))
  }

  const after = whatFitsIn(next, { ...settings, contents })
  const warnings = [...unmatched].map((name) => sayNow('{names} is sewn on there and still has its old length', { names: name }))
  const now = after.pockets.find(({ id }) => id === pocket.id)
  if (!now || !fitItem(now, is).fits) warnings.push(sayNow('The largest note still does not fit in {pocket}', { pocket: pocket.name }))
  for (const entry of before.pockets) {
    const later = after.pockets.find(({ id }) => id === entry.id)
    if (fitItem(entry, pocketItem('card')!).fits && (!later || !fitItem(later, pocketItem('card')!).fits)) warnings.push(sayNow('A card no longer fits in {pocket}', { pocket: entry.name }))
  }
  const [gapsBefore, gapsAfter] = [fixingsApart(document, before), fixingsApart(next, after)]
  for (const [id, { name, gapMm }] of gapsAfter) {
    const off = gapMm - (gapsBefore.get(id)?.gapMm ?? gapMm)
    if (off > 1) warnings.push(sayNow('{seam} is now {size} mm further from closing', { seam: name, size: off.toFixed(1) }))
  }
  return {
    ...same, document: next, warnings,
    pieceNames: next.patternPieces.filter(({ id }) => pieces.has(id)).map(({ name }) => name),
  }
}

/** The note or coin of another country that takes the place of this one. */
function sameIn(itemId: string, from: MoneyId, to: MoneyId): string {
  const item = pocketItem(itemId)
  if (!item || item.group !== (from.startsWith('note:') ? 'listed' : from)) return itemId
  if (item.soft) return largestNote(to).id
  return moneyOf(to)!.coins.sort((a, b) => Math.abs(a.longMm - item.longMm) - Math.abs(b.longMm - item.longMm))[0]?.id ?? itemId
}

/** How far apart the halves of each fastening are when all is folded shut: in all, and square to the leather. */
function fixingsApart(document: StretchDocument, { leatherOf }: WhatFits) {
  return new Map(document.faceJoins.flatMap((join) => {
    if (join.kind !== 'fixing') return []
    const [a, b] = [join.markerId, join.ontoMarkerId].map((id) => document.hardwareMarkers.find((marker) => marker.id === id))
    const [own, onto] = [leatherOf(join.pieceId), leatherOf(join.ontoPieceId)]
    if (!a || !b || !own || !onto) return []
    const between = own.point(a.point).sub(onto.point(b.point))
    return [[join.id, { name: join.name ?? a.label, gapMm: between.length(), apartMm: between.dot(onto.normal(b.point)) }] as const]
  }))
}

/** Folds within this of square to the way it stretches divide it into panels. */
const SQUARE = 0.05
/** A panel at least this tall beside the one with the notes lies over it and changes with it. */
const LIKE = 0.7
const EDGE_MM = 5

/** The parts of a piece between the folds that cross a way over it, in the order that way goes. */
function panelsAlong(document: StretchDocument, pieceId: string, way: Point) {
  const outline = documentOutlines(document).closed.find(({ piece }) => piece?.id === pieceId)!
  const at = outline.chain.polygon.map((point) => dot(point, way))
  const [low, high] = [Math.min(...at), Math.max(...at)]
  const folds = turningFolds(foldLinesOn(document, pieceId)).filter(({ start, end }) =>
    Math.abs(dot({ x: end.x - start.x, y: end.y - start.y }, way)) < SQUARE * Math.hypot(end.x - start.x, end.y - start.y))
  const lines = [low, ...folds.map(({ start }) => dot(start, way)).filter((line) => line > low + 1 && line < high - 1).sort((a, b) => a - b), high]
  return lines.slice(1).map((end, index) => ({ from: lines[index], to: end }))
}

/** Spread over the wide panels, so that what was in the middle of one stays there. */
function bandsAcross(document: StretchDocument, pocket: Pocket, way: Point, byMm: number): StretchBand[] {
  const panels = panelsAlong(document, pocket.ontoPieceId, way)
  const widest = Math.max(...panels.map(({ from, to }) => to - from))
  const wide = panels.filter(({ from, to }) => to - from >= widest * LIKE)
  return wide.map(({ from, to }) => ({ from: from + EDGE_MM, to: to - EDGE_MM, byMm: byMm / wide.length }))
}

/**
 * The panel with the notes, and what has to change with it. A fastening between two
 * other panels only meets when the leather that comes back between its halves grows as
 * much, so there one of them does. Without a fastening every panel as tall as the first does.
 */
function bandsAlong(document: StretchDocument, pocket: Pocket, { lying, leatherOf }: WhatFits, way: Point, byMm: number): StretchBand[] {
  const panels = panelsAlong(document, pocket.ontoPieceId, way)
  const middle = dot(pocket.floor, way) + pocket.mouthMm[0] / 2
  const main = Math.max(0, panels.findIndex(({ from, to }) => middle >= from && middle <= to))
  const size = ({ from, to }: { from: number; to: number }) => to - from
  const side = dot(pocket.floor, { x: -way.y, y: way.x })
  const leather = leatherOf(pocket.ontoPieceId)
  const facing = panels.map((panel) => {
    const at = (panel.from + panel.to) / 2
    return leather?.normal({ x: way.x * at - way.y * side, y: way.y * at + way.x * side })
  })
  /** 1 for a panel that faces as the first does, -1 for one folded back over it, about 0 for a spine. */
  const turned = facing.map((normal) => (normal && facing[main] ? normal.dot(facing[main]) : 1))
  const { drawn, fixings, reachOf } = drawnAcross(document, pocket.ontoPieceId, lying, way)
  const limits = panels.map((panel, index) => ({ ...panel, grows: index === main || (size(panel) >= size(panels[main]) * LIKE && Math.abs(turned[index]) > 0.9) }))

  for (const join of document.faceJoins) {
    if (join.kind !== 'fixing') continue
    const halves = [reachOf.get(join.markerId), reachOf.get(join.ontoMarkerId)]
    if (!halves[0] || !halves[1]) continue
    const [first, last] = (halves as Array<[number, number]>).sort((a, b) => a[0] - b[0])
    const on = ([a, b]: [number, number]) => panels.findIndex(({ from, to }) => (a + b) / 2 >= from && (a + b) / 2 <= to)
    const [start, end] = [on(first), on(last)]
    if (start === end || start < 0 || end < 0) continue
    const between = (index: number) => ({ from: Math.max(panels[index].from, first[1]), to: Math.min(panels[index].to, last[0]) })
    const outside = (index: number) => (index === start ? { from: panels[index].from, to: first[0] } : { from: last[1], to: panels[index].to })
    if (main <= start || main >= end) {
      // It fastens onto the first panel itself, or beside it: what is between its halves stays as it is.
      if (main === start || main === end) Object.assign(limits[main], outside(main))
      continue
    }
    const back = panels.map((_, index) => index).filter((index) => index >= start && index <= end && turned[index] < -0.9)
      .sort((a, b) => size(panels[b]) - size(panels[a]))
    back.forEach((index, place) => Object.assign(limits[index], place === 0 ? { ...between(index), grows: true } : { grows: false }))
  }
  return limits.flatMap(({ from, to, grows }) => (grows && to - from > 1 ? [{ ...quietest(from, to, [...drawn, ...fixings], byMm), byMm }] : []))
}

function foldLinesOn(document: StretchDocument, pieceId: string): FoldLine[] {
  const piece = document.patternPieces.find(({ id }) => id === pieceId)!
  const [mesh] = buildPieceMeshes([piece], resolvePatternPieceChains(document.shapes, document.lineTypes).byShapeId)
  return mesh ? foldLinesForPiece(piece, document.foldLines, mesh) : []
}

/** What is drawn on a piece and on all that lies on it, as stretches along the way. */
function drawnAcross(document: StretchDocument, pieceId: string, lying: readonly LiesOn[], way: Point) {
  const { closed, byId } = documentOutlines(document)
  const drawn: Array<[number, number]> = []
  const fixings: Array<[number, number]> = []
  const reachOf = new Map<string, [number, number]>()
  for (const [id, placing] of placedOn(pieceId, lying)) {
    const outline = closed.find(({ piece }) => piece?.id === id)
    if (!outline) continue
    const contents = pieceContents(document, outline)
    for (const shape of [...outline.chain.shapeIds.map((shapeId) => byId.get(shapeId)!), ...contents.shapes]) drawn.push(...extents(shape, placing, way))
    for (const marker of document.hardwareMarkers) {
      if (!contents.holds(marker.point)) continue
      // The cap of a snap or a rivet is a good deal wider than its hole.
      const reach = isPart(marker.kind) ? 1 : 7
      const at = (isPart(marker.kind) ? footprintOf(marker) : [marker.point]).map((point) => dot(placing(point), way))
      const taken: [number, number] = [Math.min(...at) - reach, Math.max(...at) + reach]
      fixings.push(taken)
      if (!reachOf.has(marker.id)) reachOf.set(marker.id, taken)
    }
  }
  return { drawn, fixings, reachOf }
}

/** A straight line can get longer anywhere, so only its ends count. A curve counts whole. */
function extents(shape: Shape, placing: Placing, way: Point): Array<[number, number]> {
  const at = sampleShapePoints(shape, shape.type === 'line' ? 1 : 16).map((point) => dot(placing(point), way))
  return shape.type === 'line' ? at.map((end) => [end, end]) : [[Math.min(...at), Math.max(...at)]]
}

/** The widest stretch with nothing in it but lines running through. All of the panel when there is none to speak of. */
function quietest(from: number, to: number, taken: ReadonlyArray<[number, number]>, byMm: number): { from: number; to: number } {
  let best = { from, to: from }
  let at = from
  for (const [a, b] of [...taken.filter(([low, high]) => high >= from && low <= to).sort((x, y) => x[0] - y[0]), [to, to]]) {
    if (a - at > best.to - best.from) best = { from: at, to: a }
    at = Math.max(at, b)
  }
  const enough = Math.max(4, byMm < 0 ? -byMm * 1.5 : 0)
  if (best.to - best.from >= enough) return best
  const inset = Math.min(EDGE_MM, (to - from) / 4)
  return { from: from + inset, to: to - inset }
}

