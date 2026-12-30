import { MeasuredPath, type PathCurve } from '@atelier/geometry'

import type {
  DimensionLine,
  FoldLine,
  HardwareMarker,
  LineType,
  PatternPiece,
  PieceEdgeSpan,
  PieceInterface,
  PieceNotch,
  PiecePlacementLabel,
  PieceSeamAllowance,
  SeamConnection,
  Shape,
  StitchHole,
} from '../cad/cad-types'
import { resolveSeamSpans, withMirroredSingleRefs, type SeamSide } from '../assembly/seam-spans'
import { evaluateShapeAt } from './geometry/path-core'
import { chainsByShape, detectOutlines, type OutlineChain } from './outline-detection'

/** Everything of a document that belongs to a piece of leather and moves with it. */
export type PieceDocument = {
  shapes: Shape[]
  lineTypes: LineType[]
  foldLines: FoldLine[]
  stitchHoles: StitchHole[]
  patternPieces: PatternPiece[]
  seamConnections: SeamConnection[]
  pieceInterfaces: PieceInterface[]
  pieceNotches: PieceNotch[]
  piecePlacementLabels: PiecePlacementLabel[]
  seamAllowances: PieceSeamAllowance[]
  hardwareMarkers: HardwareMarker[]
  dimensionLines: DimensionLine[]
}

/** A closed outline, and the piece it is the edge of when it has been made one. */
export type PieceOutline = {
  piece: PatternPiece | null
  chain: OutlineChain
  path: MeasuredPath
}

/** The curves of a chain in the order it is walked, each in its own shape's direction or against it. */
export function pathOfChain(chain: Pick<OutlineChain, 'segments' | 'isClosed'>, shapesById: ReadonlyMap<string, Shape>): MeasuredPath {
  return new MeasuredPath(chain.segments.map(({ shapeId, reversed }): PathCurve => {
    const shape = shapesById.get(shapeId)!
    return { straight: shape.type === 'line', at: (t) => evaluateShapeAt(shape, reversed ? 1 - t : t) }
  }), chain.isClosed)
}

export type DocumentOutlines = { closed: PieceOutline[]; open: OutlineChain[]; chains: OutlineChain[]; byId: Map<string, Shape> }

const known = new WeakMap<Shape[], { pieces: PatternPiece[]; lineTypes: LineType[]; found: DocumentOutlines }>()

export function documentOutlines({ shapes, patternPieces, lineTypes }: Pick<PieceDocument, 'shapes' | 'patternPieces' | 'lineTypes'>): DocumentOutlines {
  const cached = known.get(shapes)
  if (cached && cached.pieces === patternPieces && cached.lineTypes === lineTypes) return cached.found
  const chains = detectOutlines(shapes, lineTypes)
  const byChain = chainsByShape(chains)
  const byId = new Map(shapes.map((shape) => [shape.id, shape]))
  const pieceOf = new Map(patternPieces.flatMap((piece) => {
    const chain = byChain.get(piece.boundaryShapeId)
    return chain ? [[chain, piece] as const] : []
  }))
  const found: DocumentOutlines = {
    chains,
    byId,
    closed: chains.filter((chain) => chain.isClosed).map((chain) => ({ chain, piece: pieceOf.get(chain) ?? null, path: pathOfChain(chain, byId) })),
    open: chains.filter((chain) => !chain.isClosed),
  }
  known.set(shapes, { pieces: patternPieces, lineTypes, found })
  return found
}

export const outlineWith = (document: PieceDocument, shapeId: string): PieceOutline | null =>
  documentOutlines(document).closed.find(({ chain }) => chain.shapeIds.includes(shapeId)) ?? null

/**
 * Part of a changed outline: the old stretch it stands for, as distances along the old
 * outline. An empty stretch is new leather put in at that place; without one the part
 * has no counterpart, as the sides of a dart have not.
 */
export type OutlinePart = {
  shapeId: string
  from?: number
  to?: number
  /** For a part that opened or closed: where the cut was, and how long the part is now. */
  cut?: { at: number; lengthMm: number }
  /** For a part that did not change evenly: how far along it, 0 to 1, a place of the old outline is now. */
  shareOf?: (s: number) => number
}

const TINY = 1e-6

/**
 * How far along a part a place of the old outline is now, 0 to 1. What a cut opened or
 * closed lies at the cut itself, so the leather on either side keeps its measure.
 */
function shareAlong({ from = 0, to = 0, cut, shareOf }: OutlinePart, s: number): number {
  if (shareOf) return shareOf(s)
  if (!cut) return to - from < TINY ? 0 : (s - from) / (to - from)
  const { at, lengthMm } = cut
  const lost = Math.max(0, to - from - lengthMm) / 2
  return s < at - TINY
    ? Math.max(0, Math.min(s, at - lost) - from) / lengthMm
    : 1 - Math.max(0, to - Math.max(s, at + lost)) / lengthMm
}

/** Chain edge and position along it, as a distance along the outline, and back. */
function edgeMeasure(chain: OutlineChain, path: MeasuredPath) {
  const lengths = chain.polygon.map((point, index) => {
    const next = chain.polygon[index + 1]
    return next ? Math.hypot(next.x - point.x, next.y - point.y) : 0
  })
  const run = (from: number, to: number) => lengths.slice(from, to).reduce((sum, length) => sum + length, 0)
  return {
    distance(edgeIndex: number, t: number): number | null {
      const at = chain.segments.findIndex(({ startIndex, endIndex }) => edgeIndex >= startIndex && edgeIndex < endIndex)
      const segment = chain.segments[at]
      if (!segment) return null
      const total = run(segment.startIndex, segment.endIndex) || 1
      const share = (run(segment.startIndex, edgeIndex) + lengths[edgeIndex] * Math.max(0, Math.min(1, t))) / total
      return path.starts[at] + (path.starts[at + 1] - path.starts[at]) * share
    },
    edge(shapeId: string, share: number): { edgeIndex: number; t: number } | null {
      const segment = chain.segments.find((entry) => entry.shapeId === shapeId)
      if (!segment) return null
      let left = run(segment.startIndex, segment.endIndex) * Math.max(0, Math.min(1, share))
      for (let index = segment.startIndex; index < segment.endIndex; index += 1) {
        if (left <= lengths[index] || index === segment.endIndex - 1) {
          return { edgeIndex: index, t: lengths[index] > 0 ? Math.min(1, left / lengths[index]) : 0 }
        }
        left -= lengths[index]
      }
      return null
    },
    shapeRange(shapeId: string): [number, number] | null {
      const at = chain.segments.findIndex((entry) => entry.shapeId === shapeId)
      return at < 0 ? null : [path.starts[at], path.starts[at + 1]]
    },
  }
}

/** The stretch of outline a span of a seam covers. */
export function spanRange(outline: PieceOutline, span: PieceEdgeSpan): [number, number] | null {
  const measure = edgeMeasure(outline.chain, outline.path)
  const range = span.boundaryShapeId ? measure.shapeRange(span.boundaryShapeId) : null
  const [start, end] = range ?? [measure.distance(span.edgeIndex, 0), measure.distance(span.edgeIndex, 1)]
  if (start === null || end === null) return null
  const [low, high] = [Math.min(span.t0, span.t1), Math.max(span.t0, span.t1)]
  return [start + (end - start) * low, start + (end - start) * high]
}

/** Spans in the order the outline is walked, starting after the longest way without any. */
function inWalkOrder<T>(entries: Array<{ range: [number, number]; value: T }>, length: number) {
  const sorted = [...entries].sort((a, b) => a.range[0] - b.range[0])
  let first = 0
  let widest = -1
  sorted.forEach(({ range }, index) => {
    const before = sorted[(index + sorted.length - 1) % sorted.length].range[1]
    const gap = index === 0 ? range[0] + length - before : range[0] - before
    if (gap > widest + TINY) [first, widest] = [index, gap]
  })
  return [...sorted.slice(first), ...sorted.slice(0, first)]
}

/**
 * Points everything that names an edge of the piece at the same stretch of leather on its
 * changed outline: seams, interfaces, notches, labels and allowances set by edge.
 */
export function remapPieceEdges(after: PieceDocument, outline: PieceOutline, parts: OutlinePart[]): PieceDocument {
  const { piece, path: oldPath } = outline
  if (!piece) return after
  const anchor = parts.find((part) => part.from !== undefined && part.to !== undefined && part.to - part.from > TINY)!.shapeId
  const patternPieces = parts.some((part) => part.shapeId === piece.boundaryShapeId)
    ? after.patternPieces
    : after.patternPieces.map((entry) => (entry.id === piece.id ? { ...entry, boundaryShapeId: anchor } : entry))
  const chain = documentOutlines({ ...after, patternPieces }).closed.find((entry) => entry.chain.shapeIds.includes(anchor))
  if (!chain) return { ...after, patternPieces }
  const old = edgeMeasure(outline.chain, oldPath)
  const now = edgeMeasure(chain.chain, chain.path)
  const { length } = oldPath
  type Kept = OutlinePart & { from: number; to: number }
  const kept = parts.filter((part): part is Kept => part.from !== undefined && part.to !== undefined)

  /** The parts a stretch covers, each with the share of it covered. */
  const covering = (from: number, to: number, joinsEnd: boolean): PieceEdgeSpan[] => {
    const covered: Array<{ at: number; empty: boolean; span: PieceEdgeSpan }> = []
    for (const part of kept) {
      const { shapeId, from: start, to: end } = part
      for (const lap of [-length, 0, length]) {
        const [low, high] = [start + lap, end + lap]
        const empty = high - low < TINY
        let [t0, t1] = [0, 1]
        if (empty) {
          const inside = low > from + TINY && low < to - TINY
          if (!inside && !(joinsEnd && Math.abs(low - to) < TINY)) continue
        } else {
          if (Math.min(high, to) - Math.max(low, from) < TINY) continue
          t0 = shareAlong(part, Math.max(start, from - lap))
          t1 = shareAlong(part, Math.min(end, to - lap))
          if (t1 - t0 < TINY) continue
          if (t0 < TINY) t0 = 0
          if (t1 > 1 - TINY) t1 = 1
        }
        const edge = now.edge(shapeId, 0)
        if (edge) covered.push({ at: low, empty, span: { pieceId: piece.id, edgeIndex: edge.edgeIndex, boundaryShapeId: shapeId, t0, t1 } })
      }
    }
    // New leather goes in ahead of what follows the place it was put in at.
    return covered
      .sort((a, b) => (Math.abs(a.at - b.at) < TINY ? Number(b.empty) - Number(a.empty) : a.at - b.at))
      .map(({ span }) => span)
  }

  const remapSpans = (spans: PieceEdgeSpan[]): PieceEdgeSpan[] => {
    if (!spans.some((span) => span.pieceId === piece.id)) return spans
    const ranges = spans.map((span) => (span.pieceId === piece.id ? spanRange(outline, span) : null))
    if (ranges.some((range) => range === null)) return spans
    const ordered = inWalkOrder(spans.map((span, index) => ({ range: ranges[index]!, value: span })), length)
    return ordered.flatMap(({ range: [from, to], value }, index) => {
      // A corner that opened into a side of its own is sewn when both its neighbours are.
      const next = ordered[(index + 1) % ordered.length].range[0]
      const joinsEnd = ordered.length > 1 && (Math.abs(next - to) < TINY || Math.abs(next + length - to) < TINY)
      return covering(from, to, joinsEnd).map((span) => (value.reversed === undefined ? span : { ...span, reversed: value.reversed }))
    })
  }

  const seamConnections = after.seamConnections.map((seam) => {
    const sides: SeamSide[] = ['from', 'to']
    if (!sides.some((side) => resolveSeamSpans(seam, side).some((span) => span.pieceId === piece.id))) return seam
    const [from, to] = sides.map((side) => remapSpans(resolveSeamSpans(seam, side)))
    return from.length > 0 && to.length > 0 ? withMirroredSingleRefs(seam, from, to) : seam
  })

  const moveEdge = <T extends { pieceId: string; edgeIndex: number; t: number }>(entry: T): T => {
    if (entry.pieceId !== piece.id) return entry
    const s = old.distance(entry.edgeIndex, entry.t)
    if (s === null) return entry
    const away = ({ from, to }: Kept) => Math.min(...[-length, 0, length].map((lap) => Math.max(from + lap - s, s - to - lap, 0)))
    const part = kept.filter(({ from, to }) => to - from > TINY).reduce((best, next) => (away(next) < away(best) - TINY ? next : best))
    const lap = [-length, 0, length].find((shift) => s >= part.from + shift - TINY && s <= part.to + shift + TINY) ?? 0
    const place = now.edge(part.shapeId, shareAlong(part, s - lap))
    return place ? { ...entry, ...place } : entry
  }

  const remapOverrides = (allowance: PieceSeamAllowance): PieceSeamAllowance => {
    if (allowance.pieceId !== piece.id || allowance.edgeOverrides.length === 0) return allowance
    const offsets = new Map(allowance.edgeOverrides.map(({ edgeIndex, offsetMm }) => [edgeIndex, offsetMm]))
    const oldEdgeAt = (s: number) => {
      const at = oldPath.wrap(s)
      const curve = oldPath.starts.findIndex((_, index) => at <= oldPath.starts[index + 1] + TINY)
      const [start, end] = [oldPath.starts[curve], oldPath.starts[curve + 1]]
      return old.edge(outline.chain.segments[curve].shapeId, (at - start) / (end - start))?.edgeIndex
    }
    const edgeOverrides = kept.flatMap(({ shapeId, from, to }) => {
      const segment = chain.chain.segments.find((entry) => entry.shapeId === shapeId)
      if (!segment) return []
      const count = segment.endIndex - segment.startIndex
      return Array.from({ length: count }, (_, index) => {
        const offsetMm = offsets.get(oldEdgeAt(from + ((to - from) * (index + 0.5)) / count) ?? -1)
        return offsetMm === undefined ? [] : [{ edgeIndex: segment.startIndex + index, offsetMm }]
      }).flat()
    })
    return { ...allowance, edgeOverrides }
  }

  return {
    ...after,
    patternPieces,
    seamConnections,
    pieceInterfaces: after.pieceInterfaces.map((entry) => (entry.pieceId === piece.id ? { ...entry, spans: remapSpans(entry.spans) } : entry)),
    pieceNotches: after.pieceNotches.map(moveEdge),
    piecePlacementLabels: after.piecePlacementLabels.map((label) => (label.anchor === 'edge' ? moveEdge(label) : label)),
    seamAllowances: after.seamAllowances.map(remapOverrides),
  }
}
