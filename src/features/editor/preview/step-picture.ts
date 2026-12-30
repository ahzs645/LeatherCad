/** A step as a line drawing: the pieces it is about, and marked on them what is done. */

import type { Point } from '../cad/cad-types'
import type { CuttingList, CuttingListDocument } from '../ops/cutting-list'
import { distanceToPolyline } from '../fit/pockets'
import { bodiesAfter, ringOf, standingAfter } from '../ops/making-steps'
import { contains } from '../three/face-join-placement'
import { drawing, numberMark, ring, round, shelved, type Drawing } from './cutting-list-sheet'

const INK = { leather: '#f0e4d4', line: '#5b4630', worked: '#d9480f', glue: '#f2b705' }
type Placing = (point: Point) => Point
type Drawn = { id: string; at: Placing; height: number; order: number }
const identity: Placing = (point) => point

/** Which piece everything drawn on one is on. The same for all the pictures of a drawing. */
export function thingsOnPieces({ study: { contents } }: CuttingList, { foldLines, hardwareMarkers, stitchHoles }: CuttingListDocument) {
  const under = (point: Point) => [...contents].find(([, { holds }]) => holds(point))?.[0]
  return {
    holes: stitchHoles.map(({ id, point }) => ({ id, point, on: under(point) })),
    markers: hardwareMarkers.map(({ id, point, holeDiameterMm }) => ({ id, point, holeDiameterMm, on: under(point) })),
    folds: foldLines.map(({ id, start, end, pieceId }) => ({ id, start, end, on: pieceId ?? under({ x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 }) })),
  }
}

/** Null where there is nothing in particular to see. */
export function stepPicture({ steps, study, pieces }: CuttingList, index: number, { holes, markers, folds: foldLines }: ReturnType<typeof thingsOnPieces>, width: number, height: number): Drawing | null {
  const step = steps[index]
  const { parts, glue } = step
  if (parts.pieceIds.length === 0) return null
  const { placed, lying, contents, meshById } = study
  const done = steps.slice(0, index + 1).filter(({ isHidden }) => !isHidden)
  const standing = standingAfter(steps, index + 1)
  const known = study.outlines.map(({ piece }) => piece.id)
  const isJoined = step.stage === 'join' || step.stage === 'finish'
  const together = step.id === 'dry-fit' ? parts.pieceIds : bodiesAfter(done, known)(parts.pieceIds)
  const shown = known.filter((id) => (isJoined ? together : parts.pieceIds).includes(id))
  // On its own a piece is drawn as it was cut, until its edges have been folded under.
  const isLaid = isJoined && (shown.length > 1 || (standing.turns.has(shown[0]) && !step.does.turns))
  const ringShown = (id: string) => { const turned = isLaid && meshById.get(id); return turned && turned.turned ? [...turned.outer, turned.outer[0]] : ringOf(id, study) }

  // What lies on what, seen from the root: a piece that is turned over has its front down.
  const upOf = (id: string) => { const at = placed.get(id)?.placing ?? identity; const [o, a, b] = [at({ x: 0, y: 0 }), at({ x: 1, y: 0 }), at({ x: 0, y: 1 })]; return Math.sign((a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x)) || 1 }
  const heightOf = (id: string, seen: readonly string[] = []): number => {
    if (placed.get(id)?.root === id) return 0
    for (const { pieceId, ontoPieceId, side } of lying) {
      const other = pieceId === id ? ontoPieceId : ontoPieceId === id ? pieceId : null
      if (other === null || seen.includes(other)) continue
      const step = upOf(ontoPieceId) * (side === 'front' ? 1 : -1)
      return heightOf(other, [...seen, id]) + (pieceId === id ? step : -step)
    }
    return 0
  }
  const own = lying.find(({ pieceId, ontoPieceId }) => parts.pieceIds.includes(pieceId) && parts.pieceIds.includes(ontoPieceId))
  const lastGlue = [...done].reverse().find((one) => one.glue && shown.includes(one.glue.ontoPieceId))?.glue
  const seenFrom = glue ?? (step.does.sews || step.does.punches ? own : undefined) ?? lastGlue
  const from = isLaid && seenFrom ? Math.sign(heightOf(seenFrom.pieceId) - heightOf(seenFrom.ontoPieceId)) || 1 : 1
  const gluedAt = (id: string) => steps.findIndex((one) => one.glue?.pieceId === id)
  const view = (id: string): Drawn => {
    const at = isLaid ? placed.get(id)?.placing ?? identity : identity
    return { id, at: from < 0 ? (point) => { const { x, y } = at(point); return { x: -x, y } } : at, height: heightOf(id) * from, order: gluedAt(id) }
  }
  const groups = new Map<string, Drawn[]>()
  for (const id of shown) {
    const key = isLaid ? placed.get(id)?.root ?? id : id
    groups.set(key, [...(groups.get(key) ?? []), view(id)])
  }
  const boxes = [...groups.values()].map((drawn) => {
    const points = drawn.flatMap(({ id, at }) => ringShown(id).map(at))
    const [xs, ys] = [points.map(({ x }) => x), points.map(({ y }) => y)]
    const [x, y] = [Math.min(...xs), Math.min(...ys)]
    return { drawn: drawn.sort((a, b) => a.height - b.height || a.order - b.order), x, y, widthMm: Math.max(...xs) - x, heightMm: Math.max(...ys) - y }
  }).filter(({ widthMm, heightMm }) => widthMm > 0 && heightMm > 0)
  if (boxes.length === 0) return null

  const { at: spots, wide, high, scale } = shelved(boxes, width, height)
  const mm = (paper: number) => round(paper / scale)
  const path = (points: readonly Point[]) => `M${points.map(({ x, y }) => `${round(x)} ${round(y)}`).join('L')}`
  const body = spots.map(({ box, left, top }) => {
    const on = (id: string | undefined) => box.drawn.find((one) => one.id === id)
    const outlineOf = ({ id, at }: Drawn) => ringShown(id).map(at)
    const leather = box.drawn.map((one) => {
      const own = holes.filter(({ id, on: piece }) => piece === one.id && standing.punches.has(id))
      return `<path d="${[ringShown(one.id).slice(0, -1), ...(contents.get(one.id)?.cutOuts ?? []).map(({ chain }) => chain.polygon)].map((points) => ring(points.map(one.at))).join('')}" fill="${INK.leather}" fill-rule="evenodd"${one.id === glue?.pieceId ? ' fill-opacity="0.8"' : ''} stroke="${INK.line}" stroke-width="${mm(0.25)}"/>`
        + own.map(({ point }) => one.at(point)).map(({ x, y }) => `<circle cx="${round(x)}" cy="${round(y)}" r="${mm(0.16)}" fill="${INK.line}"/>`).join('')
    })
    const line = (points: readonly Point[], color: string, thick: number, more = '') => `<path d="${path(points)}" fill="none" stroke="${color}" stroke-width="${mm(thick)}" stroke-linecap="round" stroke-linejoin="round"${more}/>`
    const lines = parts.lines.flatMap(({ pieceId, points }) => { const one = on(pieceId); return one ? [glue ? line(points.map(one.at), INK.glue, 1.7) : line(points.map(one.at), INK.worked, 0.55)] : [] })
    const folds = foldLines.filter(({ id, on: piece }) => parts.foldIds.includes(id) || (step.does.closes && !meshById.get(piece ?? '')?.turned?.edges.some(({ foldId }) => foldId === id))).flatMap((fold) => {
      const one = on(fold.on)
      return one ? [line([fold.start, fold.end].map(one.at), INK.worked, 0.45, ` stroke-dasharray="${mm(1.6)} ${mm(1.2)}"`)] : []
    })
    const marked = holes.filter(({ id }) => parts.holeIds.includes(id)).flatMap(({ point, on: piece }) => { const one = on(piece); return one ? [one.at(point)] : [] })
    const fittings = markers.filter(({ id }) => parts.markerIds.includes(id)).flatMap(({ point, holeDiameterMm, on: piece }) => { const one = on(piece); return one ? [{ ...one.at(point), radius: Math.max(holeDiameterMm / 2, 0.9 / scale) }] : [] })
    // The numbers go where most of the piece is still seen.
    const numbers = box.drawn.flatMap((one, at) => {
      const own = outlineOf(one)
      const above = box.drawn.slice(at + 1).map(outlineOf)
      const [xs, ys] = [own.map(({ x }) => x), own.map(({ y }) => y)]
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
      const best = Array.from({ length: 169 }, (_, cell) => ({ x: x0 + ((x1 - x0) * ((cell % 13) + 0.5)) / 13, y: y0 + ((y1 - y0) * (Math.floor(cell / 13) + 0.5)) / 13 }))
        .filter((point) => contains(own, point) && !above.some((other) => contains(other, point)))
        .map((point) => ({ point, room: Math.min(...[own, ...above].map((other) => distanceToPolyline(point, other)), ...fittings.map(({ x, y, radius }) => Math.hypot(x - point.x, y - point.y) - radius)) - Math.hypot(point.x - (x0 + x1) / 2, point.y - (y0 + y1) / 2) * 0.02 }))
        .sort((a, b) => b.room - a.room)[0]
      const number = pieces.findIndex(({ id }) => id === one.id) + 1
      return best && number > 0 && best.room * scale > 1.2 ? [numberMark(best.point.x, best.point.y, number, mm, Math.min(1.9, best.room * scale))] : []
    })
    return `<g transform="translate(${round(left - box.x)} ${round(top - box.y)})">${leather.join('')}${lines.join('')}${folds.join('')}${
      marked.map(({ x, y }) => `<circle cx="${round(x)}" cy="${round(y)}" r="${mm(0.32)}" fill="${INK.worked}"/>`).join('')}${
      fittings.map(({ x, y, radius }) => `<circle cx="${round(x)}" cy="${round(y)}" r="${round(radius)}" fill="none" stroke="${INK.worked}" stroke-width="${mm(0.45)}"/>`).join('')}${numbers.join('')}</g>`
  })
  return drawing(body.join(''), { wide, high, scale })
}
