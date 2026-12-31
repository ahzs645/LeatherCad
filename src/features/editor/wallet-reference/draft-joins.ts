import { faceLineRuns, pointAlong, polylineLengthMm } from '../assembly/face-join-spots'
import { resolveSeamSpans } from '../assembly/seam-spans'
import type { DocFile, PieceEdgeSpan, Point } from '../cad/cad-types'
import { resolvePatternPieceChains } from '../ops/pattern-piece-ops'

type Side = { id: string; focus: Point; paths: Point[][]; lengthMm: number }
export type DraftJoin = { id: string; name: string; first: Side; second: Side }

function sewn(id: string, paths: Point[][]): Side | undefined {
  if (!paths.length) return
  const lengths = paths.map(polylineLengthMm)
  const longest = lengths.indexOf(Math.max(...lengths))
  return { id, paths, focus: pointAlong(paths[longest], lengths[longest] / 2), lengthMm: lengths.reduce((a, b) => a + b, 0) }
}

/** Inspect the actual matching stitch runs and snap centres, including
 * self-fixings. A named edge span follows the boundary walk of the piece. */
export function draftJoins(doc: DocFile): DraftJoin[] {
  const shapes = new Map(doc.objects.map(shape => [shape.id, shape]))
  const markers = new Map(doc.hardwareMarkers?.map(marker => [marker.id, marker.point]))
  const fixed = (id: string, markerId: string) => {
    const focus = markers.get(markerId)
    return focus && { id, focus, paths: [], lengthMm: 0 }
  }
  const joins: DraftJoin[] = []
  for (const join of doc.faceJoins ?? []) {
    const first = join.kind === 'fixing' ? fixed(join.pieceId, join.markerId)
      : sewn(join.pieceId, faceLineRuns(join.lines, shapes))
    const second = join.kind === 'fixing' ? fixed(join.ontoPieceId, join.ontoMarkerId)
      : sewn(join.ontoPieceId, faceLineRuns(join.ontoLines, shapes))
    const name = join.name ?? (join.kind === 'fixing' ? 'Snap' : 'Face seam')
    if (first && second) joins.push({ id: join.id, name, first, second })
  }
  if (!doc.seamConnections?.length) return joins

  const { byShapeId } = resolvePatternPieceChains(doc.objects, doc.lineTypes)
  function edge(spans: PieceEdgeSpan[]) {
    const lines = spans.flatMap(({ boundaryShapeId: shapeId, t0, t1 }) => {
      if (!shapeId) return []
      const reverse = byShapeId.get(shapeId)?.segments.find(s => s.shapeId === shapeId)?.reversed
      const start = Math.min(t0, t1), end = Math.max(t0, t1)
      return [{ shapeId, from: reverse ? 1 - end : start, to: reverse ? 1 - start : end }]
    })
    return sewn(spans[0].pieceId, faceLineRuns(lines, shapes))
  }
  for (const seam of doc.seamConnections) {
    const first = edge(resolveSeamSpans(seam, 'from')), second = edge(resolveSeamSpans(seam, 'to'))
    if (first && second) joins.push({ id: seam.id, name: seam.name ?? 'Edge seam', first, second })
  }
  return joins
}
