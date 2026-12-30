/**
 * Metal and magnets hidden between two layers of leather: how large a one the space
 * between them takes, and the pieces that keep it from showing through.
 *
 * A filler is leather as thick as the metal with the shape of it cut out, so that the
 * leather over both lies level. A wrapper is thin leather folded round the metal.
 */

import type { FaceJoin, FoldLine, HardwareMarker, HiddenHelper, PatternPiece, Point, Shape, StitchHole } from '../cad/cad-types'
import { sampleShapePoints, uid } from '../cad/cad-geometry'
import { documentOutlines, type PieceDocument } from '../ops/piece-outline'
import { footprintOf, HARDWARE_SIZES, isBox, isPart, partOf } from '../ops/hardware-parts'
import { createDefaultPatternPiece, resolvePatternPieceChains } from '../ops/pattern-piece-ops'
import { translateShape } from '../ops/pattern-ops'
import { splitPieceByFolds } from '../three/assembled-fold-regions'
import { contains, distanceToLoop } from '../three/face-join-placement'
import type { PieceMeshData } from '../three/piece-mesh-data'
import { buildFinishedMeshes, joinedShapes } from '../three/turned-mesh'
import { coversAt, placedHardware, PLATE_CLEARANCE_MM, type PlacedHardware } from './hardware-checks'
import { resolveFaceJoins, type ResolvedFaceJoin } from './face-join-spots'

/** Stitches usually run 3 mm in from an edge, and metal keeps clear of them. */
const EDGE_MM = 3 + PLATE_CLEARANCE_MM
/** Cut out this much wider all round, so that the metal drops in. */
const PLAY_MM = 0.25
const STEP_MM = 1
/** A wrapper is about this thick, laps over itself this far, and is turned in at both ends. */
const WRAPPER_MM = 0.5
const LAP_MM = 6
const BESIDE_MM = 15

export type HardwareScene = { joins: readonly ResolvedFaceJoin[]; meshes: readonly PieceMeshData[]; placed: readonly PlacedHardware[] }

/** The hardware on the pieces as they lie on each other, read off the drawing. */
export function hardwareSceneOf(document: Pick<PieceDocument, 'shapes' | 'lineTypes' | 'patternPieces' | 'hardwareMarkers' | 'stitchHoles' | 'foldLines'> & { faceJoins: readonly FaceJoin[] }): HardwareScene {
  const { patternPieces, shapes, hardwareMarkers, stitchHoles } = document
  const meshes = buildFinishedMeshes(patternPieces, resolvePatternPieceChains(shapes, document.lineTypes).byShapeId, document.foldLines)
  const joins = resolveFaceJoins(document.faceJoins, { patternPieces, shapes, hardwareMarkers, stitchHoles, ...joinedShapes(meshes) })
  return { joins, meshes, placed: placedHardware(hardwareMarkers, joins, meshes) }
}

export type HidingPlace = {
  pieceId: string
  /** The piece over it, and the way from the one it lies on to that. */
  cover: { pieceId: string; carry: (point: Point) => Point }
  /** How far metal could reach round a point of the piece it lies on. Below nothing where none can lie. */
  clearAt: (point: Point) => number
  /** Lies in the same hollow, itself included. */
  metal: HardwareMarker[]
}

/** Where a hidden piece of metal lies, or null while nothing covers it. */
export function hidingPlace(scene: HardwareScene, marker: HardwareMarker, { foldLines, stitchHoles }: { foldLines: readonly FoldLine[]; stitchHoles: readonly Pick<StitchHole, 'point'>[] }): HidingPlace | null {
  const { joins, meshes, placed } = scene
  const pieceId = placed.find((entry) => entry.marker.id === marker.id)?.pieceId
  const mesh = meshes.find((entry) => entry.pieceId === pieceId)
  if (!pieceId || !mesh || !isPart(marker.kind)) return null
  const { face } = partOf(marker)
  const covers = coversAt(joins, meshes, pieceId, face, marker.point)
  if (covers.length === 0) return null
  const areaOf = (id: string) => { const { width, height } = meshes.find((entry) => entry.pieceId === id)!.bounds; return width * height }
  const cover = covers.reduce((small, entry) => (areaOf(entry.pieceId) < areaOf(small.pieceId) ? entry : small))
  const folds = foldLines.filter((fold) => (fold.pieceId ? fold.pieceId === pieceId : contains(mesh.outer, middleOf(fold))))
  const panel = splitPieceByFolds(mesh.outer, folds).find(({ polygon }) => contains(polygon, marker.point))?.polygon ?? mesh.outer
  const loops = [
    { carry: (point: Point) => point, outer: panel, holes: mesh.holes },
    ...covers.map((entry) => { const over = meshes.find(({ pieceId: id }) => id === entry.pieceId)!; return { carry: entry.carry, outer: over.outer, holes: over.holes } }),
  ]
  const others = placed.filter((entry) => entry.pieceId === pieceId && entry.marker.id !== marker.id && isPart(entry.marker.kind) && partOf(entry.marker).face === face)
  const inTheWay = others.map((entry) => footprintOf(entry.marker))
  const clearAt = (point: Point) => {
    let clear = Infinity
    for (const { carry, outer, holes } of loops) {
      const at = carry(point)
      if (!contains(outer, at) || holes.some((hole) => contains(hole, at))) return -1
      clear = Math.min(clear, ...[outer, ...holes].map((loop) => distanceToLoop(loop, at) - EDGE_MM))
      if (clear < 0) return clear
      for (const { point: hole } of stitchHoles) clear = Math.min(clear, Math.hypot(hole.x - at.x, hole.y - at.y) - PLATE_CLEARANCE_MM)
    }
    for (const outline of inTheWay) clear = Math.min(clear, contains(outline, point) ? -1 : distanceToLoop(outline, point) - PLATE_CLEARANCE_MM)
    return clear
  }
  const coverMesh = meshes.find((entry) => entry.pieceId === cover.pieceId)!
  const metal = [marker, ...others.map((entry) => entry.marker).filter((other) => contains(panel, other.point) && contains(coverMesh.outer, cover.carry(other.point)))]
  return { pieceId, cover, clearAt, metal }
}

const middleOf = ({ start, end }: Pick<FoldLine, 'start' | 'end'>) => ({ x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 })

/** Whether a piece of metal lies clear of everything there. */
export const liesClear = (place: HidingPlace, marker: HardwareMarker) => place.clearAt(marker.point) >= 0 &&
  (isBox(marker) || marker.sleeve ? footprintOf(marker).every((corner) => place.clearAt(corner) >= 0) : place.clearAt(marker.point) >= partOf(marker).lengthMm / 2 - 1e-6)

export type MostMetal = Pick<HardwareMarker, 'point'> & { lengthMm: number; widthMm: number }

/**
 * The longest bar as wide and turned as this one that the space takes, and the largest
 * plate of any shape. For a magnet the largest that is sold, and that would go in, where it is.
 */
export function mostMetal(place: HidingPlace, marker: HardwareMarker, wrapped = false): { same: MostMetal | null; largest: MostMetal | null } {
  const part = partOf(marker)
  const extra = wrapped ? WRAPPER_MM : 0
  if (marker.kind === 'magnet') {
    // It stays where it is: the other half has to find it.
    const across = Math.floor((place.clearAt(marker.point) - extra) * 2 + 1e-6)
    const sold = HARDWARE_SIZES.magnet.map(({ lengthMm }) => lengthMm).filter((size) => size <= across).sort((a, b) => b - a)[0]
    const round = (size: number) => ({ point: marker.point, lengthMm: size, widthMm: size })
    return { same: sold ? round(sold) : null, largest: across > 0 ? round(across) : null }
  }
  const angle = (part.rotationDeg * Math.PI) / 180
  const [c, s] = [Math.cos(angle), Math.sin(angle)]
  const onPage = (x: number, y: number): Point => ({ x: marker.point.x + x * c - y * s, y: marker.point.y + x * s + y * c })
  // Out from where it is now, as far as there is anything in any direction.
  const reach = (dx: number, dy: number) => {
    let far = 0
    for (let step = 1; step <= 400; step += 1) if (place.clearAt(onPage(dx * step, dy * step)) >= extra) far = step
    return far
  }
  const [left, right, up, down] = [reach(-1, 0), reach(1, 0), reach(0, -1), reach(0, 1)].map((far) => Math.ceil(far) + 40)
  const [columns, rows] = [left + right + 1, up + down + 1]
  const at = (column: number, row: number) => ({ x: (column - left) * STEP_MM, y: (row - up) * STEP_MM })
  const clear = new Float64Array(columns * rows)
  for (let row = 0; row < rows; row += 1) for (let column = 0; column < columns; column += 1) {
    const { x, y } = at(column, row)
    clear[row * columns + column] = place.clearAt(onPage(x, y)) - extra
  }

  /** Free cells upwards from each one, so that every rectangle can be read off row by row. */
  const heights = new Int32Array(columns)
  const best = { same: null as Found | null, largest: null as Found | null }
  const wanted = Math.max(1, Math.ceil(part.widthMm / STEP_MM - 1e-6))
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) heights[column] = clear[row * columns + column] >= 0 ? heights[column] + 1 : 0
    const open: Array<{ from: number; height: number }> = []
    for (let column = 0; column <= columns; column += 1) {
      const height = column < columns ? heights[column] : 0
      let from = column
      while (open.length > 0 && open[open.length - 1].height > height) {
        const past = open.pop()!
        from = past.from
        const found: Found = { from: past.from, to: column - 1, top: row - past.height + 1, bottom: row }
        const [long, wide] = [column - 1 - past.from, past.height - 1]
        if (long > 0 && wide > 0 && (!best.largest || long * wide > areaIn(best.largest))) best.largest = found
        if (wide < wanted || long < 2) continue
        // Of all the bars as long, the one nearest to where it lies already.
        const top = Math.min(found.bottom - wanted, Math.max(found.top, up - Math.round(wanted / 2)))
        const bar: Found = { ...found, top, bottom: top + wanted }
        const [before, off] = [best.same, (entry: Found) => Math.abs((entry.top + entry.bottom) / 2 - up)]
        if (!before || long > before.to - before.from || (long === before.to - before.from && off(bar) < off(before))) best.same = bar
      }
      if (height > 0 && (open.length === 0 || open[open.length - 1].height < height)) open.push({ from, height })
    }
  }
  const measured = (found: Found | null, widthMm?: number): MostMetal | null => {
    if (!found) return null
    const [a, b] = [at(found.from, found.top), at(found.to, found.bottom)]
    return { point: rounded(onPage((a.x + b.x) / 2, (a.y + b.y) / 2)), lengthMm: b.x - a.x, widthMm: widthMm ?? b.y - a.y }
  }
  // Named the way it lies now: its length along its own turn.
  return { same: measured(best.same, part.widthMm), largest: measured(best.largest) }
}
type Found = { from: number; to: number; top: number; bottom: number }
const areaIn = ({ from, to, top, bottom }: Found) => (to - from) * (bottom - top)
const rounded = ({ x, y }: Point): Point => ({ x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 })

export const helperOf = (pieces: readonly PatternPiece[], markerId: string, as: HiddenHelper['as']) =>
  pieces.find((piece) => piece.goesWith?.as === as && piece.goesWith.markerIds.includes(markerId)) ?? null

type Helped = Pick<PieceDocument, 'shapes' | 'patternPieces' | 'lineTypes' | 'foldLines' | 'seamAllowances'>

/** Take away a filler or a wrapper, lines and all. */
export function withoutHelper<Doc extends Helped>(document: Doc, piece: PatternPiece): Doc {
  const { closed } = documentOutlines(document)
  const outline = closed.find((entry) => entry.piece?.id === piece.id)
  const gone = new Set([piece.boundaryShapeId, ...piece.internalShapeIds, ...(outline?.chain.shapeIds ?? [])])
  return {
    ...document,
    shapes: document.shapes.filter(({ id }) => !gone.has(id)),
    patternPieces: document.patternPieces.filter(({ id }) => id !== piece.id),
    ...(document.seamAllowances.some(({ pieceId }) => pieceId === piece.id) ? { seamAllowances: document.seamAllowances.filter(({ pieceId }) => pieceId !== piece.id) } : {}),
  }
}

const line = (start: Point, end: Point, like: Pick<Shape, 'layerId' | 'lineTypeId'>): Shape => ({ ...like, id: uid(), type: 'line', start, end })
const loopOf = (points: readonly Point[], like: Pick<Shape, 'layerId' | 'lineTypeId'>) => points.map((point, index) => line(point, points[(index + 1) % points.length], like))

/** Without the points that only divide a straight line. */
function corners(polygon: readonly Point[]) {
  return polygon.filter((point, index) => {
    const [a, b] = [polygon[(index + polygon.length - 1) % polygon.length], polygon[(index + 1) % polygon.length]]
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1
    return Math.hypot(point.x - a.x, point.y - a.y) > 0.01 && Math.abs((point.x - a.x) * (b.y - a.y) - (point.y - a.y) * (b.x - a.x)) / length > 0.01
  })
}

/** Beside everything that is drawn, level with its top. */
function moveBeside(shapes: readonly Shape[], own: Shape[]): Shape[] {
  const [all, mine] = [shapes, own].map((list) => list.flatMap((shape) => sampleShapePoints(shape, 16)))
  const [dx, dy] = [Math.max(...all.map(({ x }) => x)) + BESIDE_MM - Math.min(...mine.map(({ x }) => x)), Math.min(...all.map(({ y }) => y)) - Math.min(...mine.map(({ y }) => y))]
  return own.map((shape) => translateShape(shape, dx, dy))
}

/** Where the last one lay, or beside the drawing. */
function put<Doc extends Helped>(document: Doc, marker: HardwareMarker, as: HiddenHelper['as'], make: (like: Pick<Shape, 'layerId' | 'lineTypeId'>) => { outline: Shape[]; cutOuts: Shape[] }, piece: Partial<PatternPiece>, markerIds: string[], layerId: string): Doc {
  const before = helperOf(document.patternPieces, marker.id, as)
  const rest = before ? withoutHelper(document, before) : document
  const cutType = document.lineTypes.find(({ role }) => role === 'cut')?.id ?? document.lineTypes[0].id
  const { outline, cutOuts } = make({ layerId, lineTypeId: cutType })
  const placed = moveBeside(rest.shapes, [...outline, ...cutOuts])
  const [edge, inside] = [placed.slice(0, outline.length), placed.slice(outline.length)]
  return {
    ...rest,
    shapes: [...rest.shapes, ...placed],
    patternPieces: [...rest.patternPieces, {
      ...createDefaultPatternPiece(edge[0].id, layerId, ''), ...piece, internalShapeIds: inside.map(({ id }) => id), goesWith: { markerIds, as },
    }],
  }
}

/** Leather as thick as the metal, the shape of the piece over it, with the metal cut out. */
export function cutFiller<Doc extends Helped>(document: Doc, scene: HardwareScene, marker: HardwareMarker, place: HidingPlace): Doc {
  const { cover, metal } = place
  const mesh = scene.meshes.find(({ pieceId }) => pieceId === cover.pieceId)!
  const covering = document.patternPieces.find(({ id }) => id === cover.pieceId)
  const outline = documentOutlines(document).closed.find((entry) => entry.piece?.id === cover.pieceId)
  // It stops at the creases of what it lies on, which should not have to bend one more layer.
  const creases = document.foldLines.filter((fold) => (fold.pieceId ? fold.pieceId === place.pieceId : contains(scene.meshes.find(({ pieceId }) => pieceId === place.pieceId)!.outer, middleOf(fold))))
  const parts = splitPieceByFolds(mesh.outer, creases.map((fold) => ({ ...fold, start: cover.carry(fold.start), end: cover.carry(fold.end) })))
  const spot = cover.carry(marker.point)
  const part = parts.find(({ polygon }) => contains(polygon, spot))?.polygon ?? mesh.outer
  const thicknessMm = Math.max(...metal.map((entry) => partOf(entry).thicknessMm))
  const cutOut = (entry: HardwareMarker, like: Pick<Shape, 'layerId' | 'lineTypeId'>): Shape[] => {
    const size = partOf(entry)
    if (entry.kind === 'magnet' && !isBox(entry) && !entry.sleeve) {
      const radius = size.lengthMm / 2 + PLAY_MM
      return [{ ...like, id: uid(), type: 'ellipse', center: cover.carry(entry.point), radiusX: radius, radiusY: radius, rotationDeg: 0, startAngleDeg: 0, sweepDeg: 360 }]
    }
    const sleeve = entry.sleeve && { ...entry.sleeve, acrossMm: entry.sleeve.acrossMm + 2 * PLAY_MM }
    return loopOf(corners(footprintOf({ ...entry, sleeve, lengthMm: size.lengthMm + 2 * PLAY_MM, widthMm: size.widthMm + 2 * PLAY_MM })).map(cover.carry), like)
  }
  return put(document, marker, 'filler', (like) => ({
    outline: parts.length === 1 && outline
      ? outline.chain.shapeIds.map((id) => ({ ...document.shapes.find((shape) => shape.id === id)!, ...like, id: uid(), groupId: undefined }))
      : loopOf(corners(part), like),
    cutOuts: metal.flatMap((entry) => cutOut(entry, like)),
  }), {
    name: `Filler for ${marker.label}`, material: `Leather skived to ${tidy(thicknessMm)} mm`, quantity: covering?.quantity ?? 1, mirrorPair: covering?.mirrorPair ?? false,
  }, metal.map(({ id }) => id), covering?.layerId ?? marker.layerId)
}

/** Thin leather to go once round the metal, lap over itself, and be turned in at its ends. */
export function cutWrapper<Doc extends Helped>(document: Doc, marker: HardwareMarker, layerId: string): Doc {
  const { lengthMm, widthMm, thicknessMm } = partOf(marker)
  const [long, wide] = [lengthMm + 2 * LAP_MM, 2 * (widthMm + thicknessMm + 2 * WRAPPER_MM) + LAP_MM]
  return put(document, marker, 'wrapper', (like) => ({
    outline: loopOf([{ x: 0, y: 0 }, { x: long, y: 0 }, { x: long, y: wide }, { x: 0, y: wide }], like),
    cutOuts: [],
  }), { name: `Wrapper for ${marker.label}`, material: `Thin leather, about ${WRAPPER_MM} mm` }, [marker.id], layerId)
}

/** Leather glued to both sides of a magnet reaches this far out past it, to be sewn or glued down. */
const COVER_LIP_MM = 8

/** Two thin discs with the magnet between them, to show through a round opening as leather and not as metal. */
export function cutCover<Doc extends Helped>(document: Doc, marker: HardwareMarker, layerId: string): Doc {
  const { lengthMm, widthMm } = partOf(marker)
  const [radius, wide] = [lengthMm / 2 + COVER_LIP_MM, widthMm / 2 + COVER_LIP_MM]
  return put(document, marker, 'cover', (like) => ({
    outline: isBox(marker) ? loopOf([{ x: -radius, y: -wide }, { x: radius, y: -wide }, { x: radius, y: wide }, { x: -radius, y: wide }], like) : [{ ...like, id: uid(), type: 'ellipse', center: { x: 0, y: 0 }, radiusX: radius, radiusY: radius, rotationDeg: 0, startAngleDeg: 0, sweepDeg: 360 }],
    cutOuts: [],
  }), { name: `${isBox(marker) ? 'Cover' : 'Disc'} for ${marker.label}`, material: `Thin leather, about ${WRAPPER_MM} mm`, quantity: 2 }, [marker.id], layerId)
}

const tidy = (value: number) => String(Number(value.toFixed(1)))

/** From this thick the edges are likely to show through wallet leather with no filler beside them. A judgement. */
export const RIDGE_FROM_MM = 0.4
