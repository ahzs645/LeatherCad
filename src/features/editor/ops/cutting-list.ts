/**
 * Everything needed to make a pattern, counted off the drawing: what to cut, how much
 * leather and thread, which fittings, what to punch, and in which order it goes together.
 *
 * Rows of stitches that lie on each other once the pieces are sewn are one row to sew,
 * through as many layers as there are pieces. Two halves of a fastening are one fitting.
 */

import { distance } from '../cad/cad-geometry'
import type { DocFile, HardwareKind, HardwareMarker, PatternPiece, PieceEdgeFinish, Point, Shape, StitchHole } from '../cad/cad-types'
import { resolveFaceJoins } from '../assembly/face-join-spots'
import { resolveConnectionSide, seamSidePolyline } from '../assembly/seam-geometry'
import { distanceToPolyline, piecesLyingOn } from '../fit/pockets'
import { buildFinishedMeshes, joinedShapes, onFinished } from '../three/turned-mesh'
import type { PieceMeshData } from '../three/piece-mesh-data'
import { CLOTHS, clothColorName } from './piece-cloth'
import { colorName, edgeColor, edgeKey } from './edge-finish'
import { hardwareLabel, isBar } from './hardware-parts'
import { resolvePatternPieceChains } from './pattern-piece-ops'
import { documentOutlines, type PieceOutline } from './piece-outline'
import { placedOn, type Placing } from './piece-stretch'
import { pieceContents } from './piece-swing'

export type CutPiece = {
  id: string
  name: string
  count: number
  widthMm: number
  heightMm: number
  /** Leather one of them takes, cut-outs not taken off: what falls out of them is rarely any use. */
  areaMm2: number
  material: string
  /** What it is lined with. */
  cloth?: string
  notes: string[]
  outline: Point[]
  cutOuts: Point[][]
  holes: Point[]
  folds: Array<[Point, Point]>
}
/** Rows alike, such as those down both sides of a pocket, are one entry. Lengths and thread are for all of them. */
export type SewnRow = { id: string; pieceNames: string[]; rows: number; /** In one row. */ stitches: number; lengthMm: number; layers: number; threadMm: number; isDrawn: boolean }
/** Cut edges finished the same way. Edges that are sewn on each other are finished as one. */
export type FinishedEdge = { key: string; finish: PieceEdgeFinish; lengthMm: number }
export type Fitting = { key: string; label: string; count: number }
/** What to say, with {gaps} for the values, so that it can be translated. */
export type Said = { text: string; values: Record<string, string | string[]> }
export type Punch = Said & { count: number }

export type CuttingList = {
  pieces: CutPiece[]
  /** Pieces whose outline is open, so nothing can be said about them. */
  unmeasured: string[]
  leather: Array<{ material: string; areaMm2: number }>
  /** Fabric to line pieces with, a kind to an entry. It is glued on before the piece is cut to its line, so it takes the same area. */
  cloths: Array<{ label: string; areaMm2: number; colors: string[]; thicknessMm: number }>
  sewing: SewnRow[]
  threadMm: number
  fittings: Fitting[]
  edges: FinishedEdge[]
  punches: Punch[]
  folds: number
  steps: Said[]
}

export type CuttingListDocument = Pick<DocFile, 'objects' | 'lineTypes' | 'foldLines'> & Required<Pick<DocFile, 'patternPieces' | 'stitchHoles' | 'hardwareMarkers' | 'seamConnections' | 'faceJoins'>>

/** What is left hanging at both ends of a row to hold and to finish with. */
export const TAILS_MM = 300
/** A row without holes yet is counted at this pitch. */
const USUAL_PITCH_MM = 3.5
/** Two holes this near once laid on each other are one hole through both. */
const SAME_HOLE_MM = 0.8
const MATCH = 0.6
export const PLAIN_LEATHER = 'Leather'

/** Two needles: the thread runs along both faces and goes through every hole twice. */
export const threadFor = (lengthMm: number, stitches: number, layers: number, thicknessMm: number) =>
  2 * lengthMm + 2 * (stitches + 1) * layers * thicknessMm + TAILS_MM

const say = (text: string, values: Said['values'] = {}): Said => ({ text, values })

type Run = { pieceId: string; holes: StitchHole[]; at: Point[]; lengthMm: number; pitch: number }

export function buildCuttingList(document: CuttingListDocument, thicknessMm: number): CuttingList {
  const { patternPieces, hardwareMarkers, faceJoins, seamConnections, stitchHoles, foldLines, lineTypes } = document
  const shapes = document.objects
  const pieceMeshes = buildFinishedMeshes(patternPieces, resolvePatternPieceChains(shapes, lineTypes).byShapeId, foldLines)
  const meshById = new Map(pieceMeshes.map((mesh) => [mesh.pieceId, mesh]))
  const parts = { ...document, shapes, pieceInterfaces: [], pieceNotches: [], piecePlacementLabels: [], seamAllowances: [], dimensionLines: [] }
  const outlines = documentOutlines(parts).closed.filter((entry): entry is PieceOutline & { piece: PatternPiece } => entry.piece !== null)
  const contents = new Map(outlines.map((entry) => [entry.piece.id, pieceContents(parts, entry)]))
  const nameOf = (id: string) => patternPieces.find((piece) => piece.id === id)?.name || 'Piece'
  const countOf = (id: string) => { const piece = patternPieces.find((entry) => entry.id === id); return piece ? copiesOf(piece) : 1 }

  // Where each piece lies once sewn, on the largest one it hangs together with.
  const lying = piecesLyingOn({
    pieceMeshes, shapes, stitchHoles, seamConnections, faceJoins, foldLinesOf: () => [], sideOf: () => 'front',
    resolvedJoins: resolveFaceJoins(faceJoins, { patternPieces, shapes, hardwareMarkers, stitchHoles, ...joinedShapes(pieceMeshes) }),
  })
  /** Holes in an edge that is folded under end up below others of the piece. */
  const finishedOn = (pieceId: string, placing: Placing): Placing => {
    const mesh = meshById.get(pieceId)
    return mesh?.turned ? (point) => placing(onFinished(mesh, point)) : placing
  }
  const placed = new Map<string, { root: string; placing: Placing }>()
  for (const { id } of [...outlines].sort((a, b) => b.chain.area - a.chain.area).map(({ piece }) => piece)) {
    if (placed.has(id)) continue
    for (const [pieceId, placing] of placedOn(id, lying)) if (!placed.has(pieceId)) placed.set(pieceId, { root: id, placing: finishedOn(pieceId, placing) })
  }

  const runs = runsOf(document, outlines, contents, placed)
  const pieces = patternPieces.flatMap((piece): CutPiece[] => {
    const outline = outlines.find((entry) => entry.piece.id === piece.id)
    if (!outline) return []
    const { polygon, area } = outline.chain
    const [x, y] = [polygon.map((point) => point.x), polygon.map((point) => point.y)]
    const doubled = piece.onFold ? 2 : 1
    return [{
      id: piece.id, name: piece.name || 'Piece', count: copiesOf(piece), widthMm: Math.max(...x) - Math.min(...x), heightMm: Math.max(...y) - Math.min(...y),
      areaMm2: Math.abs(area) * doubled, material: piece.material?.trim() || PLAIN_LEATHER, ...(piece.cloth ? { cloth: CLOTHS[piece.cloth.kind].label } : {}), outline: polygon,
      cutOuts: contents.get(piece.id)!.cutOuts.map(({ chain }) => chain.polygon),
      holes: runs.filter(({ pieceId }) => pieceId === piece.id).flatMap(({ holes }) => holes.map(({ point }) => point)),
      folds: foldLines.filter((fold) => (fold.pieceId ? fold.pieceId === piece.id : contents.get(piece.id)!.holds({ x: (fold.start.x + fold.end.x) / 2, y: (fold.start.y + fold.end.y) / 2 }))).map(({ start, end }) => [start, end]),
      notes: [piece.onFold ? 'cut on the fold' : '', piece.mirrorPair ? 'half of them mirrored' : '', piece.notes?.trim() ?? ''].filter(Boolean),
    }]
  })
  const leather = new Map<string, number>()
  for (const { material, areaMm2, count } of pieces) leather.set(material, (leather.get(material) ?? 0) + areaMm2 * count)

  const cloths = new Map<string, CuttingList['cloths'][number]>()
  for (const { id, cloth: label, areaMm2, count } of pieces) {
    const cloth = patternPieces.find((piece) => piece.id === id)!.cloth
    if (!label || !cloth) continue
    const known = cloths.get(label)
    cloths.set(label, {
      label, areaMm2: (known?.areaMm2 ?? 0) + areaMm2 * count, colors: [...new Set([...(known?.colors ?? []), clothColorName(cloth.color)])], thicknessMm: Math.max(known?.thicknessMm ?? 0, cloth.thicknessMm),
    })
  }

  const sewing = sewnRows({ runs, meshById, document, placed, nameOf, countOf, thicknessMm })
  const { fittings, spots } = fittingsOf(document, contents, placed, countOf)
  const folds = foldLines.length
  const edges = edgesOf(outlines, placed)
  const punches = new Map<string, Punch>()
  const punch = (said: Said, count: number) => {
    const key = `${said.text}|${Object.values(said.values).join('|')}`
    punches.set(key, { ...said, count: (punches.get(key)?.count ?? 0) + count })
  }
  for (const run of runs) for (const hole of run.holes) punch(holeSaid(hole), countOf(run.pieceId))
  for (const marker of hardwareMarkers) {
    const pieceId = pieceUnder(marker, contents)
    if (pieceId && HOLED.includes(marker.kind)) punch(say('Hole for {fitting}, {size} mm', { fitting: marker.label, size: tidy(marker.holeDiameterMm) }), countOf(pieceId))
  }

  return {
    pieces, unmeasured: patternPieces.filter(({ id }) => !pieces.some((piece) => piece.id === id)).map(({ name }) => name || 'Piece'),
    leather: [...leather].map(([material, areaMm2]) => ({ material, areaMm2 })), cloths: [...cloths.values()], sewing, threadMm: sewing.reduce((sum, row) => sum + row.threadMm, 0),
    fittings, edges, punches: [...punches.values()], folds, steps: stepsFor({ lined: [...cloths.keys()].map((cloth) => ({ cloth, pieces: pieces.filter((piece) => piece.cloth === cloth).map(({ name }) => name) })), sewing, spots, folds, edges, nameOf, turned: pieceMeshes.filter((mesh) => mesh.turned).map(({ pieceId }) => pieceId), helpers: patternPieces.filter(({ goesWith }) => goesWith) }),
  }
}

export const copiesOf = ({ quantity, mirrorPair }: PatternPiece) => Math.max(mirrorPair ? 2 : 1, Math.round(quantity) || 1)
export const tidy = (value: number) => String(Number(value.toFixed(1)))
const HOLED: HardwareKind[] = ['snap', 'rivet', 'buckle', 'custom']

function holeSaid({ holeType, widthMm, heightMm, diameterMm }: StitchHole): Said {
  const isSlit = holeType === 'slit'
  const size = isSlit ? Math.max(heightMm ?? 0, widthMm ?? 0) : diameterMm ?? widthMm
  if (!size) return say(isSlit ? 'Slanted stitch slit' : 'Round stitch hole')
  return say(isSlit ? 'Slanted stitch slit, {size} mm' : 'Round stitch hole, {size} mm', { size: tidy(size) })
}

type Contents = ReadonlyMap<string, ReturnType<typeof pieceContents>>
type Placed = ReadonlyMap<string, { root: string; placing: Placing }>
const pieceUnder = (marker: HardwareMarker, contents: Contents) => [...contents].find(([, { holds }]) => holds(marker.point))?.[0]

/** Groups things that are to be counted as one. */
function together<T>(items: readonly T[], belongs: (a: T, b: T) => boolean): T[][] {
  const group = items.map((_, index) => index)
  const top = (index: number): number => { while (group[index] !== index) index = group[index] = group[group[index]]; return index }
  items.forEach((a, first) => {
    for (let second = first + 1; second < items.length; second += 1) if (top(first) !== top(second) && belongs(a, items[second])) group[top(second)] = top(first)
  })
  const groups = new Map<number, T[]>()
  items.forEach((item, index) => groups.set(top(index), [...(groups.get(top(index)) ?? []), item]))
  return [...groups.values()]
}

/** Unbroken rows of holes on each piece. A row goes on round a corner and from one line to the next. */
function runsOf({ stitchHoles }: CuttingListDocument, outlines: ReadonlyArray<PieceOutline & { piece: PatternPiece }>, contents: Contents, placed: Placed): Run[] {
  const holesOf = new Map<string, StitchHole[]>()
  for (const hole of stitchHoles) holesOf.set(hole.shapeId, [...(holesOf.get(hole.shapeId) ?? []), hole])
  return outlines.flatMap(({ piece, chain }) => {
    const rows = [...chain.shapeIds, ...contents.get(piece.id)!.shapes.map(({ id }) => id)].flatMap((id) => {
      const holes = holesOf.get(id)
      if (!holes) return []
      const sorted = [...holes].sort((a, b) => a.sequence - b.sequence)
      const steps = sorted.slice(1).map(({ point }, index) => distance(point, sorted[index].point)).sort((a, b) => a - b)
      return [{ holes: sorted, pitch: steps[Math.floor(steps.length / 2)] ?? USUAL_PITCH_MM, steps }]
    })
    const placing = placed.get(piece.id)?.placing ?? ((point: Point) => point)
    const ends = (row: (typeof rows)[number]) => [row.holes[0].point, row.holes[row.holes.length - 1].point]
    return together(rows, (a, b) => ends(a).some((point) => ends(b).some((other) => distance(point, other) < 1.7 * Math.max(a.pitch, b.pitch)))).map((group): Run => {
      const holes = group.flatMap((row) => row.holes)
      const pitch = Math.max(...group.map((row) => row.pitch))
      return {
        pieceId: piece.id, holes, at: holes.map(({ point }) => placing(point)), pitch,
        lengthMm: group.reduce((sum, row) => sum + row.steps.reduce((length, step) => length + step, 0), 0) + (group.length - 1) * pitch,
      }
    })
  })
}

function sewnRows({ runs, meshById, document, placed, nameOf, countOf, thicknessMm }: {
  runs: Run[]
  meshById: Map<string, PieceMeshData>
  document: CuttingListDocument
  placed: Placed
  nameOf: (id: string) => string
  countOf: (id: string) => number
  thicknessMm: number
}): SewnRow[] {
  const { seamConnections, faceJoins, objects } = document
  const sides = seamConnections.filter(({ kind }) => kind !== 'aligned').flatMap((seam) => {
    const [from, to] = (['from', 'to'] as const).map((side) => { const found = resolveConnectionSide(meshById, seam, side); return found && seamSidePolyline(found) })
    return from && to ? [{ seam, from, to }] : []
  })
  const along = (run: Run, line: readonly Point[]) => run.holes.filter(({ point }) => distanceToPolyline(point, line) <= 8).length >= run.holes.length * 0.3
  const sewnTogether = (a: Run, b: Run) => {
    if (a.pieceId === b.pieceId) return false
    if (placed.get(a.pieceId)?.root === placed.get(b.pieceId)?.root) {
      const [few, many] = a.at.length <= b.at.length ? [a, b] : [b, a]
      return few.at.filter((point) => many.at.some((other) => distance(point, other) <= SAME_HOLE_MM)).length >= few.at.length * MATCH
    }
    return sides.some(({ seam, from, to }) => (seam.from.pieceId === a.pieceId && seam.to.pieceId === b.pieceId && along(a, from) && along(b, to)) ||
      (seam.from.pieceId === b.pieceId && seam.to.pieceId === a.pieceId && along(b, from) && along(a, to)))
  }
  const drawn = together(runs, sewnTogether).map((group, index): SewnRow => {
    const longest = group.reduce((best, run) => (run.lengthMm > best.lengthMm ? run : best))
    const stitches = Math.max(1, longest.holes.length - 1)
    const ids = [...new Set(group.map(({ pieceId }) => pieceId))]
    const copies = Math.max(...ids.map(countOf))
    return {
      id: `row-${index}`, pieceNames: ids.map(nameOf), rows: copies, stitches, lengthMm: longest.lengthMm * copies, layers: ids.length,
      threadMm: threadFor(longest.lengthMm, stitches, ids.length, thicknessMm) * copies, isDrawn: true,
    }
  })

  // Joins that are to be sewn and have no holes yet.
  const holed = (id: string) => runs.filter(({ pieceId }) => pieceId === id)
  const byId = new Map(objects.map((shape) => [shape.id, shape]))
  const lengthOf = (points: readonly Point[]) => points.slice(1).reduce((sum, point, index) => sum + distance(point, points[index]), 0)
  const bare = [
    ...faceJoins.flatMap((join) => {
      if (join.kind !== 'sewn') return []
      const lines = join.lines.flatMap((line) => { const shape = byId.get(line.shapeId); return shape ? [pointsOf(shape)] : [] })
      return lines.some((points) => holed(join.pieceId).some((run) => run.holes.some(({ point }) => distanceToPolyline(point, points) <= 8)))
        ? [] : [{ ids: [join.ontoPieceId, join.pieceId], lengthMm: lines.reduce((sum, points) => sum + lengthOf(points), 0) }]
    }),
    ...sides.flatMap(({ seam, from, to }) => (holed(seam.from.pieceId).some((run) => along(run, from)) || holed(seam.to.pieceId).some((run) => along(run, to))
      ? [] : [{ ids: [seam.from.pieceId, seam.to.pieceId], lengthMm: Math.max(lengthOf(from), lengthOf(to)) }])),
  ]
  const joined = together(bare, (a, b) => [...a.ids].sort().join('|') === [...b.ids].sort().join('|')).map((group, index): SewnRow => {
    const lengthMm = group.reduce((sum, entry) => sum + entry.lengthMm, 0)
    const [stitches, ids] = [Math.max(1, Math.round(lengthMm / USUAL_PITCH_MM)), [...new Set(group[0].ids)]]
    const copies = Math.max(...ids.map(countOf))
    return {
      id: `bare-${index}`, pieceNames: ids.map(nameOf), rows: copies, stitches, lengthMm: lengthMm * copies, layers: 2,
      threadMm: threadFor(lengthMm, stitches, 2, thicknessMm) * copies, isDrawn: false,
    }
  })
  return together([...drawn, ...joined], (a, b) => a.isDrawn && b.isDrawn && a.stitches === b.stitches && a.pieceNames.join('|') === b.pieceNames.join('|'))
    .map((alike) => alike.reduce((all, row) => ({ ...all, rows: all.rows + row.rows, lengthMm: all.lengthMm + row.lengthMm, threadMm: all.threadMm + row.threadMm })))
    .sort((a, b) => a.layers - b.layers || a.lengthMm - b.lengthMm)
}

const pointsOf = (shape: Shape): Point[] => (shape.type === 'line' ? [shape.start, shape.end] : documentOutlines({ shapes: [shape], patternPieces: [], lineTypes: [] }).chains[0]?.polygon ?? [])

const MAIN_KIND: HardwareKind[] = ['clasp', 'magnet', 'snap', 'buckle', 'rivet', 'custom', 'trim', 'plate']

/** How far apart the outlines are looked at, and how near they are taken for one edge. */
const [EDGE_STEP_MM, ONE_EDGE_MM] = [1, 1]

function edgesOf(outlines: ReadonlyArray<PieceOutline & { piece: PatternPiece }>, placed: Placed): FinishedEdge[] {
  const edges = new Map<string, FinishedEdge>()
  /** Edges counted so far, on the piece they lie on, by whole millimetres. */
  const counted = new Set<string>()
  for (const { piece, chain } of [...outlines].sort((a, b) => b.chain.area - a.chain.area)) {
    if (!piece.edgeFinish?.enabled) continue
    const spot = placed.get(piece.id)
    const own: string[] = []
    let lengthMm = 0
    chain.polygon.forEach((from, index) => {
      const to = chain.polygon[(index + 1) % chain.polygon.length]
      const length = distance(from, to)
      const count = Math.max(1, Math.round(length / EDGE_STEP_MM))
      for (let step = 0; step < count; step += 1) {
        const share = (step + 0.5) / count
        const at = { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share }
        const { x, y } = spot ? spot.placing(at) : at
        const cell = (dx: number, dy: number) => `${spot?.root ?? piece.id}|${Math.round(x / ONE_EDGE_MM) + dx}|${Math.round(y / ONE_EDGE_MM) + dy}`
        const isShared = [-1, 0, 1].some((dx) => [-1, 0, 1].some((dy) => counted.has(cell(dx, dy))))
        own.push(cell(0, 0))
        if (!isShared) lengthMm += length / count
      }
    })
    own.forEach((cell) => counted.add(cell))
    const key = edgeKey(piece.edgeFinish)
    const known = edges.get(key)
    edges.set(key, { key, finish: piece.edgeFinish, lengthMm: (known?.lengthMm ?? 0) + lengthMm * copiesOf(piece) })
  }
  return [...edges.values()].filter(({ lengthMm }) => lengthMm > 0)
}

const SEAL_WITH = { none: '', wax: ', then seal them with wax', gum: ', then seal them with burnishing gum', acrylic: ', then seal them with clear acrylic' }

/** “Burnish the edges, then seal them with wax”. */
export function edgeSaid(finish: PieceEdgeFinish): Said {
  const color = edgeColor(finish)
  const work = finish.style === 'paint' ? 'Paint the edges ({color})' : color ? 'Dye the edges ({color}) and burnish them' : 'Burnish the edges'
  return say(`${work}${SEAL_WITH[finish.sealer ?? 'none']}`, color ? { color: colorName(color) } : {})
}

/** One place a fitting is set in, and the pieces it goes through there. */
type Spot = { pieceIds: string[]; label: string; isHidden: boolean; markerIds: string[] }

/** A cap over a facing goes through both, and a snap is a top and a bottom: each is one thing to buy. */
function fittingsOf({ faceJoins, hardwareMarkers }: CuttingListDocument, contents: Contents, placed: Placed, countOf: (id: string) => number): { fittings: Fitting[]; spots: Spot[] } {
  const known = hardwareMarkers.map((marker) => {
    const pieceId = pieceUnder(marker, contents)
    const spot = pieceId ? placed.get(pieceId) : undefined
    return { marker, pieceId, root: spot?.root, at: spot ? spot.placing(marker.point) : marker.point }
  })
  type Known = (typeof known)[number]
  const main = (set: Known[]) => set.reduce((best, entry) => (MAIN_KIND.indexOf(entry.marker.kind) < MAIN_KIND.indexOf(best.marker.kind) ? entry : best)).marker
  const labelOf = (marker: HardwareMarker) => {
    if (marker.kind === 'clasp' || marker.kind === 'magnet') return hardwareLabel({ ...marker, half: undefined }).replace(/, [^(]*\(/, ' (')
    return isBar(marker.kind) ? hardwareLabel(marker) : marker.label
  }
  const pairs = new Set(faceJoins.flatMap((join) => (join.kind === 'fixing' ? [`${join.markerId}|${join.ontoMarkerId}`, `${join.ontoMarkerId}|${join.markerId}`] : [])))
  const isPair = (a: Known, b: Known) => pairs.has(`${a.marker.id}|${b.marker.id}`)
  const spots = together(known, (a, b) => !isPair(a, b) && a.root !== undefined && a.root === b.root && a.pieceId !== b.pieceId &&
    !isBar(a.marker.kind) && !isBar(b.marker.kind) && distance(a.at, b.at) < 1.5)
  const fittings = new Map<string, Fitting>()
  for (const set of together(spots, (a, b) => a.some((one) => b.some((other) => isPair(one, other)))).map((group) => group.flat())) {
    const marker = main(set)
    const [label, key] = [labelOf(marker), `${marker.kind}:${labelOf(marker)}`]
    fittings.set(key, { key, label, count: (fittings.get(key)?.count ?? 0) + Math.max(1, ...set.flatMap(({ pieceId }) => (pieceId ? [countOf(pieceId)] : []))) })
  }
  return {
    fittings: [...fittings.values()],
    spots: spots.map((set) => ({ label: labelOf(main(set)), isHidden: main(set).kind === 'plate', markerIds: set.map(({ marker }) => marker.id), pieceIds: [...new Set(set.flatMap(({ pieceId }) => pieceId ?? []))] })),
  }
}

/** From the flat pieces to the finished thing: what is easier while a piece lies flat comes first. */
function stepsFor({ lined, sewing, spots, folds, edges, nameOf, turned, helpers }: { lined: { cloth: string; pieces: string[] }[]; sewing: SewnRow[]; spots: Spot[]; folds: number; edges: FinishedEdge[]; nameOf: (id: string) => string; turned: string[]; helpers: PatternPiece[] }): Said[] {
  const set = (through: boolean, isHidden = false) => {
    const labels = new Map<string, { label: string; pieceIds: Set<string> }>()
    for (const { label, pieceIds, ...spot } of spots) {
      if (pieceIds.length > 1 !== through || spot.isHidden !== isHidden) continue
      const key = through ? `${label}|${pieceIds.join('|')}` : label
      const entry = labels.get(key) ?? { label, pieceIds: new Set() }
      pieceIds.forEach((id) => entry.pieceIds.add(id))
      labels.set(key, entry)
    }
    return [...labels.values()].map(({ label, pieceIds }) => {
      const pieces = [...pieceIds].map(nameOf)
      return pieces.length === 0 ? say('Set: {fitting}', { fitting: label })
        : isHidden ? say('Glue under what is sewn over it, on {pieces}: {fitting}', { fitting: label, pieces })
        : say(through ? 'Set through {pieces}: {fitting}' : 'Set on {pieces}: {fitting}', { fitting: label, pieces })
    })
  }
  // Wrapped first, and then let into its filler.
  const hiding = (['wrapper', 'filler'] as const).flatMap((as) => helpers.filter(({ goesWith }) => goesWith!.as === as).flatMap(({ name, goesWith }) => {
    const labels = [...new Set(spots.filter(({ markerIds }) => markerIds.some((id) => goesWith!.markerIds.includes(id))).map(({ label }) => label))]
    if (labels.length === 0) return []
    return [say(as === 'wrapper' ? 'Fold {piece} round it and glue it shut: {fitting}' : 'Glue {piece} round it, so that no edge shows: {fitting}', { piece: name, fitting: labels })]
  }))
  return [
    ...lined.map(({ cloth, pieces }) => say('Glue to the leather for {pieces}: {cloth}', { cloth, pieces })),
    say('Cut the pieces and punch the holes'),
    ...(folds > 0 ? [folds === 1 ? say('Crease the fold') : say('Crease the {count} folds', { count: String(folds) })] : []),
    ...set(false),
    ...hiding,
    ...set(false, true),
    ...(turned.length > 0 ? [say('Fold the edge of {pieces} under, before it is sewn', { pieces: turned.map(nameOf) })] : []),
    ...sewing.map(({ pieceNames, rows, stitches, isDrawn }) => {
      const values = { pieces: pieceNames, stitches: String(stitches), rows: String(rows) }
      if (!isDrawn) return say('Sew {pieces} together (about {stitches} stitches)', values)
      const many = rows > 1 ? '{rows} rows of {stitches} stitches' : '{stitches} stitches'
      return say(pieceNames.length === 1 ? `Sew {pieces} (${many})` : `Sew {pieces} together (${many})`, values)
    }),
    ...set(true),
    ...(edges.length === 0 ? [say('Finish the edges')] : edges.map(({ finish }) => edgeSaid(finish))),
  ]
}
