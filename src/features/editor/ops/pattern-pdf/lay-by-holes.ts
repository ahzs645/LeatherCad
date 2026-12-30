/**
 * Lays the pieces of an imported pattern on each other where their stitch holes meet.
 *
 * A pocket and the panel under it are drawn beside each other, with the same row of holes
 * in both. An edge seam between them swings the pocket round to the panel's edge; what is
 * meant is that it lies on the panel and the thread goes through both. For that each row of
 * holes gets a stitch line of its own, instead of hanging on the cut outline.
 */

import type { DocFile, FaceJoin, Point, Shape, StitchHole } from '../../cad/cad-types'
import { STITCH_LINE_TYPE_ID } from '../../cad/line-types'
import { suggestFaceJoins } from '../../assembly/face-join-suggestions'
import { getPatternPieceChain, resolvePatternPieceChains } from '../pattern-piece-ops'

/** Holes this little out of line are punched along one straight line. */
const STRAIGHT_MM = 0.08

function offLine(point: Point, from: Point, to: Point) {
  const length = Math.hypot(to.x - from.x, to.y - from.y)
  return length === 0 ? 0 : Math.abs((point.x - from.x) * (to.y - from.y) - (point.y - from.y) * (to.x - from.x)) / length
}

/** Where a row of holes turns: its first and last hole, and every one a straight line cannot pass. */
function bends(points: readonly Point[]): number[] {
  const found = [0]
  let from = 0
  for (let to = 2; to < points.length; to += 1) {
    if (points.slice(from + 1, to).every((point) => offLine(point, points[from], points[to]) <= STRAIGHT_MM)) continue
    from = to - 1
    found.push(from)
  }
  return [...found, points.length - 1]
}

/** The document with every row of holes on stitch lines that run through them. */
function withStitchLines(doc: DocFile): DocFile {
  const layerOf = new Map(doc.objects.map((shape) => [shape.id, shape.layerId]))
  const rows = new Map<string, StitchHole[]>()
  for (const hole of doc.stitchHoles ?? []) {
    const row = hole.chainId ?? hole.shapeId
    rows.set(row, [...(rows.get(row) ?? []), hole])
  }
  const lines: Shape[] = []
  const lineOf = new Map<string, string>()
  for (const [row, holes] of rows) {
    if (holes.length < 2) continue
    const turns = bends(holes.map(({ point }) => point))
    turns.slice(1).forEach((to, index) => {
      const from = turns[index]
      const id = `${row}-stitch-${index + 1}`
      lines.push({ id, type: 'line', layerId: layerOf.get(holes[0].shapeId) ?? doc.activeLayerId, lineTypeId: STITCH_LINE_TYPE_ID, start: holes[from].point, end: holes[to].point })
      holes.slice(index === 0 ? from : from + 1, to + 1).forEach((hole) => lineOf.set(hole.id, id))
    })
  }
  return {
    ...doc,
    objects: [...doc.objects, ...lines],
    stitchHoles: (doc.stitchHoles ?? []).map((hole) => ({ ...hole, shapeId: lineOf.get(hole.id) ?? hole.shapeId })),
    stitchAlwaysShapeIds: [],
  }
}

/** `doc` with its pieces lying on each other, and which pieces those are; the seams between them go. */
export function layByHoles(doc: DocFile): { doc: DocFile; laidPieceIds: string[] } {
  const lined = withStitchLines(doc)
  const patternPieces = lined.patternPieces ?? []
  const { byShapeId } = resolvePatternPieceChains(lined.objects, lined.lineTypes)
  const outlines = new Map(patternPieces.flatMap((piece) => {
    const chain = getPatternPieceChain(piece, byShapeId)
    return chain ? [[piece.id, chain.polygon] as const] : []
  }))
  const faceJoins = suggestFaceJoins({
    patternPieces, outlines, shapes: lined.objects, lineTypes: lined.lineTypes, stitchHoles: lined.stitchHoles ?? [], seamConnections: [], faceJoins: [],
  }).map((join, index): FaceJoin => ({ ...join, id: `laid-${index + 1}` }))
  const between = new Set(faceJoins.flatMap(({ pieceId, ontoPieceId }) => [`${pieceId} ${ontoPieceId}`, `${ontoPieceId} ${pieceId}`]))
  return {
    doc: {
      ...lined,
      faceJoins,
      seamConnections: (doc.seamConnections ?? []).filter(({ from, to }) => !between.has(`${from.pieceId} ${to.pieceId}`)),
      // Where the pieces lie now follows from the joins.
      piecePlacements3d: undefined,
    },
    laidPieceIds: [...new Set(faceJoins.flatMap(({ pieceId, ontoPieceId }) => [pieceId, ontoPieceId]))],
  }
}
