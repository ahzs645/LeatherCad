/**
 * Joins outlines that a sheet draws stroke by stroke.
 *
 * Many templates draw a panel as four sides and four corners, each a path of its own that
 * ends a few hundredths of a millimetre from the next, and some sides as two strokes that
 * run over each other. On paper that is one outline; as paths nothing in it is closed.
 *
 * Only what can be meant one way is joined: strokes go together where exactly two ends
 * meet. A cross mark, a dashed line or two panels sharing an edge stay as they are.
 */

import type { Point } from '../../cad/cad-types'
import type { PdfPathSegment, PdfVectorPath } from './pdf-vector-paths'

/** Ends this close are one corner: less than the width of the line that is printed. */
const MEETS_MM = 0.15

type Stroke = { segments: PdfPathSegment[]; polyline: Point[]; paths: Set<string> }

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const startOf = ({ polyline }: Stroke) => polyline[0]
const endOf = ({ polyline }: Stroke) => polyline[polyline.length - 1]

function turned({ segments, polyline, paths }: Stroke): Stroke {
  return {
    segments: [...segments].reverse().map((segment) => (segment.kind === 'line'
      ? { kind: 'line', from: segment.to, to: segment.from }
      : { kind: 'cubic', from: segment.to, c1: segment.c2, c2: segment.c1, to: segment.from })),
    polyline: [...polyline].reverse(),
    paths,
  }
}

const isStraight = ({ segments }: Stroke) => segments.length === 1 && segments[0].kind === 'line'

/** The one line that two lines running over each other draw, or nothing when they do not. */
function overlapped(a: Stroke, b: Stroke): Stroke | null {
  if (!isStraight(a) || !isStraight(b)) return null
  const from = startOf(a)
  const length = apart(from, endOf(a))
  if (length === 0) return null
  const along = { x: (endOf(a).x - from.x) / length, y: (endOf(a).y - from.y) / length }
  const on = (point: Point) => ({
    at: (point.x - from.x) * along.x + (point.y - from.y) * along.y,
    off: Math.abs((point.x - from.x) * along.y - (point.y - from.y) * along.x),
    point,
  })
  const [first, last] = [on(startOf(b)), on(endOf(b))].sort((one, other) => one.at - other.at)
  if (first.off > MEETS_MM || last.off > MEETS_MM) return null
  if (Math.min(length, last.at) - Math.max(0, first.at) <= MEETS_MM) return null
  const start = first.at < 0 ? first.point : from
  const end = last.at > length ? last.point : endOf(a)
  return { segments: [{ kind: 'line', from: start, to: end }], polyline: [start, end], paths: new Set([...a.paths, ...b.paths]) }
}

function withoutOverlaps(strokes: Stroke[]): Stroke[] {
  const kept: Stroke[] = []
  for (const stroke of strokes) {
    let merged = stroke
    for (let index = 0; index < kept.length;) {
      const both = overlapped(merged, kept[index])
      if (!both) { index += 1; continue }
      merged = both
      kept.splice(index, 1)
      // The longer line can reach one that the shorter did not.
      index = 0
    }
    kept.push(merged)
  }
  return kept
}

/** The strokes as one closed run, each starting exactly where the one before it ends. */
function closed(strokes: Stroke[], like: PdfVectorPath): PdfVectorPath {
  const segments: PdfPathSegment[] = []
  const polyline: Point[] = []
  const first = startOf(strokes[0])
  strokes.forEach((stroke, index) => {
    const from = polyline[polyline.length - 1] ?? first
    const to = index === strokes.length - 1 ? first : endOf(stroke)
    stroke.segments.forEach((segment, at) => segments.push({
      ...segment,
      from: at === 0 ? from : segment.from,
      to: at === stroke.segments.length - 1 ? to : segment.to,
    }))
    polyline.push(...(index === 0 ? [first] : []), ...stroke.polyline.slice(1, -1), to)
  })
  return { ...like, id: `${like.id}-joined`, subpaths: [{ segments, polyline, closed: true }] }
}

/** `paths` with outlines drawn in separate strokes as closed ones, after what was closed already. */
export function joinOpenOutlines(paths: PdfVectorPath[]): PdfVectorPath[] {
  const open = paths.filter(({ paint, subpaths }) => paint === 'stroke' && subpaths.length === 1
    && !subpaths[0].closed && subpaths[0].polyline.length > 1
    && apart(subpaths[0].polyline[0], subpaths[0].polyline[subpaths[0].polyline.length - 1]) > MEETS_MM)
  if (open.length < 2) return paths
  const strokes = withoutOverlaps(open.map(({ id, subpaths: [{ segments, polyline }] }) => ({ segments, polyline, paths: new Set([id]) })))

  // Ends by where they lie, so that a sheet of thousands of strokes stays quick.
  type End = { stroke: number; point: Point }
  const cells = new Map<string, End[]>()
  const cell = (value: number) => Math.floor(value / MEETS_MM)
  strokes.forEach((stroke, index) => {
    for (const point of [startOf(stroke), endOf(stroke)]) {
      const key = `${cell(point.x)},${cell(point.y)}`
      cells.set(key, [...(cells.get(key) ?? []), { stroke: index, point }])
    }
  })
  const near = (point: Point) => {
    const found: End[] = []
    for (let x = -1; x <= 1; x += 1) for (let y = -1; y <= 1; y += 1) {
      for (const end of cells.get(`${cell(point.x) + x},${cell(point.y) + y}`) ?? []) if (apart(end.point, point) <= MEETS_MM) found.push(end)
    }
    return found
  }

  const used = new Set<string>()
  const taken = new Set<number>()
  const outlines: PdfVectorPath[] = []
  strokes.forEach((stroke, index) => {
    if (taken.has(index)) return
    const run = [stroke]
    const members = [index]
    for (;;) {
      const last = run[run.length - 1]
      const meeting = near(endOf(last))
      if (meeting.length !== 2) break
      const next = meeting.find(({ stroke: other }) => other !== members[members.length - 1])
      if (!next) break
      if (next.stroke === index) {
        // Back at the first stroke, and at its beginning: it has gone all the way round.
        if (run.length > 1 && apart(startOf(stroke), endOf(last)) <= MEETS_MM) {
          outlines.push(closed(run, open.find(({ id }) => stroke.paths.has(id))!))
          members.forEach((member) => { taken.add(member); strokes[member].paths.forEach((id) => used.add(id)) })
        }
        break
      }
      if (members.includes(next.stroke)) break
      const other = strokes[next.stroke]
      run.push(next.point === startOf(other) ? other : turned(other))
      members.push(next.stroke)
    }
  })
  return outlines.length === 0 ? paths : [...paths.filter(({ id }) => !used.has(id)), ...outlines]
}
