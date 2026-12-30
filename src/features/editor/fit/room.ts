/**
 * Whether it still closes with that in it.
 *
 * Seen along a line through the closed piece, there is some air between two parts
 * of the leather that a spine or a gusset keeps apart, less the layers lying in
 * between. What is carried has to go into that air. Lines are taken through every
 * stack, and the tightest one counts. Leather gives a little, so there is a
 * stretch where it closes and bulges; how long that is depends on the leather.
 */

import { meshSheet, pointInPolygon } from '@atelier/geometry'
import { Vector3 } from 'three'
import type { SeamGap } from '../assembly/seam-gaps'
import type { FoldLine, PieceFace, Point, SeamConnection } from '../cad/cad-types'
import { splitPieceByFolds } from '../three/assembled-fold-regions'
import { clothMm } from '../ops/piece-cloth'
import type { PieceMeshData } from '../three/piece-mesh-data'
import { turningFolds } from '../three/piece-pose'
import { onCarrier, outsideStack, type Stack } from './contents'
import type { Lying, Pocket } from './pockets'

/** Too thick by less than this, veg-tan of the usual weight still snaps shut, bulging. */
export const GIVE_MM = 2.5

export type ClosedLeather = { point: (at: Point, height?: number) => Vector3; normal: (at: Point) => Vector3 }

export type Room = {
  /** Air for contents at the tightest place, and what is in it there. */
  airMm: number
  filledMm: number
  /** The strip that sets it, where there is one strip to make wider. */
  spine?: { pieceId: string; foldNames: [string, string]; foldLineIds: [string, string]; widthMm: number }
  /** The pieces on both sides, one name when it is one piece folded round. */
  between: string[]
}

/** Something stiff that sticks out of its pocket to where other leather comes down. No strip is wide enough for that. */
export type InTheWay = { pocketId: string; pocketName: string; itemId: string; itemLabel: string; count: number; outMm: number; foldLineIds: string[] }

export type ClosingReport = { verdict: 'flat' | 'bulges' | 'open'; overMm: number; rooms: Room[]; inTheWay: InTheWay[] }

/**
 * Closures that stand off the empty leather only because its strips were made for
 * what goes in. They meet once it is in: it closes flat, and there is that much of it.
 */
export function closedWhenFilled(gaps: readonly SeamGap[], closing: ClosingReport | null, closureIds: ReadonlySet<string>): readonly SeamGap[] {
  if (closing?.verdict !== 'flat') return gaps
  const filledMm = Math.max(0, ...closing.rooms.filter(({ spine }) => spine).map((room) => room.filledMm))
  if (filledMm === 0) return gaps
  return gaps.map((gap) => (!gap.closed && closureIds.has(gap.seamId) && gap.gapMm <= filledMm ? { ...gap, closed: true, filled: true } : gap))
}

/** What the thickness alone says. */
export const verdictOf = (overMm: number): ClosingReport['verdict'] => (overMm <= 0.05 ? 'flat' : overMm <= GIVE_MM ? 'bulges' : 'open')

/** How high above its carrier a pocket's own leather lies when all is empty and shut. */
export function pocketHeight(pocket: Pocket, leatherOf: (pieceId: string) => ClosedLeather | null, thicknessMm: number) {
  const [carrier, own] = [leatherOf(pocket.ontoPieceId), leatherOf(pocket.pieceId)]
  const [x, y] = [pocket.mouthMm[0] / 2, 0]
  const on = onCarrier(pocket, { x, y })
  if (!carrier || !own) return thicknessMm
  const from = backOnto(pocket.onto, on)
  const above = own.point(from).sub(carrier.point(on)).dot(carrier.normal(on)) * outward(pocket.side)
  return Math.max(thicknessMm, above)
}

/** The same for a piece that is no pocket, at its stitches. */
export function lyingHeight({ walls, onto, ontoPieceId, pieceId, side }: Lying, leatherOf: (pieceId: string) => ClosedLeather | null, thicknessMm: number) {
  const [carrier, own] = [leatherOf(ontoPieceId), leatherOf(pieceId)]
  const on = walls[0]?.points[Math.floor(walls[0].points.length / 2)]
  if (!carrier || !own || !on) return thicknessMm
  return Math.max(thicknessMm, own.point(backOnto(onto, on)).sub(carrier.point(on)).dot(carrier.normal(on)) * outward(side))
}

const outward = (side: PieceFace) => (side === 'front' ? 1 : -1)

/** A flat move has an inverse; three points say what it is. */
export function backOnto(onto: (point: Point) => Point, target: Point): Point {
  const [o, a, b] = [onto({ x: 0, y: 0 }), onto({ x: 1, y: 0 }), onto({ x: 0, y: 1 })]
  const [ax, ay, bx, by] = [a.x - o.x, a.y - o.y, b.x - o.x, b.y - o.y]
  const [dx, dy] = [target.x - o.x, target.y - o.y]
  const determinant = ax * by - ay * bx
  return { x: (dx * by - dy * bx) / determinant, y: (ax * dy - ay * dx) / determinant }
}

/** Less than this past the edge of the leather is not in the way of anything. */
const LEAST_OUT_MM = 1.5

/** Stands for a turned edge among the parts of a piece. It fills room and holds nothing apart. */
const TURNED = -1

type Panel = { pieceId: string; region: number; corners: Vector3[]; /** Which way its front faces. */ front: Vector3 }

/** Sees the leather once, and then says for any contents whether it closes round them. */
export function closingRoom(params: {
  pieceMeshes: readonly PieceMeshData[]
  leatherOf: (pieceId: string) => ClosedLeather | null
  foldLinesOf: (pieceId: string) => readonly FoldLine[]
  seamConnections: readonly SeamConnection[]
  /** Pieces that lie on others. They fill room and do not make any. */
  laid: ReadonlySet<string>
  pockets: readonly Pocket[]
  thicknessMm: number
}): (stacks: readonly Stack[]) => ClosingReport {
  const { pieceMeshes, leatherOf, foldLinesOf, laid, pockets, thicknessMm } = params
  const nameOf = new Map(pieceMeshes.map(({ pieceId, name }) => [pieceId, name]))
  const panels: Panel[] = []
  const regionsOf = new Map<string, ReturnType<typeof splitPieceByFolds>>()
  for (const mesh of pieceMeshes) {
    const leather = leatherOf(mesh.pieceId)
    if (!leather) continue
    const folds = turningFolds(foldLinesOf(mesh.pieceId))
    const regions = splitPieceByFolds(mesh.outer, [...folds])
    regionsOf.set(mesh.pieceId, regions)
    regions.forEach(({ polygon }, region) => {
      const middle = { x: polygon.reduce((sum, { x }) => sum + x / polygon.length, 0), y: polygon.reduce((sum, { y }) => sum + y / polygon.length, 0) }
      // A hair inside, so that a corner on a crease is read on its own side of it.
      const inside = polygon.map(({ x, y }) => ({ x: x + (middle.x - x) * 1e-4, y: y + (middle.y - y) * 1e-4 }))
      const size = Math.max(...polygon.map(({ x, y }) => Math.hypot(x - middle.x, y - middle.y)))
      const { rest, triangles } = meshSheet({ outer: inside, spacing: Math.max(8, size / 4), tolerance: 0.5 })
      const at = Array.from({ length: rest.length / 2 }, (_, index) => leather.point({ x: rest[index * 2], y: rest[index * 2 + 1] }))
      panels.push({ pieceId: mesh.pieceId, region, corners: Array.from(triangles, (corner) => at[corner]), front: leather.normal(middle) })
    })
    // A turned edge is one more layer, just under the leather it belongs to.
    for (const { start, end, way, depthMm, under } of mesh.turned?.edges ?? []) {
      const [a, b, c, d] = [[start, 0], [end, 0], [end, depthMm], [start, depthMm]].map(([point, mm]) => {
        const { x, y } = point as Point
        return leather.point({ x: x + way.x * (mm as number), y: y + way.y * (mm as number) }, (under === 'back' ? -1 : 1) * thicknessMm * 0.4)
      })
      panels.push({ pieceId: mesh.pieceId, region: TURNED, corners: [a, b, c, a, c, d], front: leather.normal(start) })
    }
  }
  const heightOf = new Map(pockets.map((pocket) => [pocket.id, pocketHeight(pocket, leatherOf, thicknessMm)]))

  /** Two parts of one piece a strip holds apart, or two pieces a gusset does. */
  const heldApart = (a: Panel, b: Panel, between: readonly Panel[], onLine: readonly Panel[]): Room['spine'] | true | null => {
    if (laid.has(a.pieceId) || laid.has(b.pieceId) || a.region === TURNED || b.region === TURNED) return null
    if (a.pieceId !== b.pieceId) {
      return between.every(({ pieceId }) => laid.has(pieceId)) && bodyOf(a.pieceId) === bodyOf(b.pieceId) ? true : null
    }
    const regions = regionsOf.get(a.pieceId)!
    const [first, second] = [a, b].map(({ region }) => regions[region].hinges.map(({ foldLineId }) => foldLineId))
    const shared = first.findIndex((id, index) => second[index] !== id)
    const meet = shared < 0 ? first.length : shared
    const path = [...first.slice(meet).reverse(), ...second.slice(meet)]
    // Joined by one crease, two parts lie flat on each other and nothing says how far apart they may go.
    if (path.length < 2) return null
    // Two parts that both hang from a third one on this line are held by that one, each on its own.
    const passes = regions.findIndex(({ hinges }, index) => index !== a.region && index !== b.region &&
      onLine.some(({ pieceId, region }) => pieceId === a.pieceId && region === index) &&
      hinges.length >= meet && [first, second].some((chain) => hinges.every(({ foldLineId }, at) => chain[at] === foldLineId)))
    if (passes >= 0) return null
    if (path.length > 2) return true
    const folds = path.map((id) => foldLinesOf(a.pieceId).find((fold) => fold.id === id)!)
    const [one, two] = folds
    const length = Math.hypot(one.end.x - one.start.x, one.end.y - one.start.y)
    const middle = { x: (two.start.x + two.end.x) / 2, y: (two.start.y + two.end.y) / 2 }
    const widthMm = Math.abs((one.end.x - one.start.x) * (middle.y - one.start.y) - (one.end.y - one.start.y) * (middle.x - one.start.x)) / length
    return { pieceId: a.pieceId, foldNames: [one.name, two.name], foldLineIds: [one.id, two.id], widthMm }
  }
  const bodies = bodiesOf(pieceMeshes, params.seamConnections)
  const meshById = new Map(pieceMeshes.map((mesh) => [mesh.pieceId, mesh]))
  /** A turned edge was counted as leather already, and its cloth is on the leather it belongs to. */
  const clothed = ({ pieceId, region }: Panel) => (region === TURNED ? undefined : meshById.get(pieceId))
  const clothFacing = (panel: Panel, way: Vector3) => clothMm(clothed(panel), panel.front.dot(way) > 0 ? 'front' : 'back')
  const bodyOf = (pieceId: string) => bodies.get(pieceId)

  /** Every panel a line out of the leather goes through. The leather stays put whatever is in it. */
  const hitsFrom = (on: Point, pieceId: string, start: Vector3, way: Vector3) => {
    const key = `${pieceId}|${on.x.toFixed(3)}|${on.y.toFixed(3)}`
    const before = seen.get(key)
    if (before) return before
    const hits = panels.flatMap((panel) => {
      const height = crossing(panel.corners, start, way)
      return height === null ? [] : [{ panel, height }]
    }).sort((a, b) => a.height - b.height)
    seen.set(key, hits)
    return hits
  }
  const seen = new Map<string, Array<{ panel: (typeof panels)[number]; height: number }>>()

  /** Straight on past the edge of the leather it lies on, does it meet any other leather once all is shut? */
  const stickingInto = ({ pocket, item, count, from, to, baseMm }: Stack): InTheWay | null => {
    const outMm = to.x - pocket.leatherMm
    const carrier = leatherOf(pocket.ontoPieceId)
    if (item.soft || outMm < LEAST_OUT_MM || !carrier) return null
    const up = outward(pocket.side) * (heightOf.get(pocket.id)! - thicknessMm / 2 + baseMm)
    for (const w of [0.5, 0.2, 0.8]) {
      const [near, far] = [0.05, 1.05].map((back) => carrier.point(onCarrier(pocket, { x: pocket.leatherMm - back, y: from.y + (to.y - from.y) * w }), up))
      const met = panels.flatMap((panel) => {
        if (panel.pieceId === pocket.pieceId || panel.region === TURNED) return []
        const away = crossing(panel.corners, near, near.clone().sub(far).normalize())
        return away !== null && away > LEAST_OUT_MM && away < outMm ? [{ panel, away }] : []
      }).sort((a, b) => a.away - b.away)[0]
      if (!met) continue
      const foldsTo = ({ pieceId, region }: Panel) => regionsOf.get(pieceId)?.[region].hinges.map(({ foldLineId }) => foldLineId) ?? []
      return { pocketId: pocket.id, pocketName: pocket.name, itemId: item.id, itemLabel: item.label, count, outMm, foldLineIds: foldsTo(met.panel) }
    }
    return null
  }
  return (stacks) => {
    // A bill that goes over a crease lies on both sides of it, and takes up room on both.
    const partsOf = new Map(stacks.map((stack) => [stack, partsAcross(stack, regionsOf.get(stack.pocket.ontoPieceId) ?? [], foldLinesOf(stack.pocket.ontoPieceId))]))
    const rooms = new Map<string, Room>()
    for (const pocket of pockets) {
      const carrier = leatherOf(pocket.ontoPieceId)
      if (!carrier) continue
      const own = stacks.filter((stack) => stack.pocket === pocket)
      const areas = own.length > 0 ? own.map(({ from, to }) => [from, to] as const) : [[{ x: 0, y: -pocket.widthMm * 0.35 }, { x: pocket.mouthMm[0], y: pocket.widthMm * 0.35 }] as const]
      for (const [from, to] of areas) {
        for (const s of [0.12, 0.3, 0.5, 0.7, 0.88]) {
          for (const w of [0.15, 0.5, 0.85]) {
            const on = onCarrier(pocket, { x: from.x + (to.x - from.x) * s, y: from.y + (to.y - from.y) * w })
            const [start, way] = [carrier.point(on), carrier.normal(on)]
            const hits = hitsFrom(on, pocket.ontoPieceId, start, way)
            if (!hits.some(({ height }) => Math.abs(height) < 0.01)) continue
            // Every stack this line goes through, at the height it lies.
            const fill = stacks.flatMap((stack) => {
              return heightsOnLine(stack, start, way, leatherOf, heightOf.get(stack.pocket.id)!, thicknessMm, partsOf.get(stack)!)
                .map((height) => ({ height, thickMm: stack.thickMm }))
            })
            hits.forEach((low, first) => hits.slice(first + 1).forEach((high, past) => {
              const between = hits.slice(first + 1, first + 1 + past)
              const strip = heldApart(low.panel, high.panel, between.map(({ panel }) => panel), hits.map(({ panel }) => panel))
              if (!strip) return
              const clothInside = clothFacing(low.panel, way) + clothFacing(high.panel, way.clone().negate()) + between.reduce((sum, { panel }) => sum + clothMm(clothed(panel)), 0)
              const airMm = high.height - low.height - thicknessMm * (between.length + 1) - clothInside
              const filledMm = fill.reduce((sum, { height, thickMm }) => sum + (height > low.height && height < high.height ? thickMm : 0), 0)
              const names = [...new Set([low, high].map(({ panel }) => nameOf.get(panel.pieceId) ?? ''))]
              const key = strip === true ? `${[low, high].map(({ panel }) => `${panel.pieceId}#${panel.region}`).sort().join('|')}` : [...strip.foldLineIds].sort().join('|')
              const before = rooms.get(key)
              if (!before || filledMm - airMm > before.filledMm - before.airMm + 1e-6) rooms.set(key, { airMm, filledMm, between: names, ...(strip === true ? {} : { spine: strip }) })
            }))
          }
        }
      }
    }
    const all = [...rooms.values()].sort((a, b) => b.filledMm - b.airMm - (a.filledMm - a.airMm))
    const overMm = all.length > 0 ? all[0].filledMm - all[0].airMm : -Infinity
    const inTheWay = stacks.flatMap((stack) => stickingInto(stack) ?? [])
    return { verdict: inTheWay.length > 0 ? 'open' : verdictOf(overMm), overMm, rooms: all, inTheWay }
  }
}

type Part = { middle: Point; polygon: Point[] | null }

/** The parts of a stack that lie on different sides of a crease running up the pocket. */
function partsAcross(stack: Stack, regions: ReturnType<typeof splitPieceByFolds>, folds: readonly FoldLine[]): Part[] {
  const { pocket, from, to } = stack
  const nextCrease = pocket.creasesMm.find((reach) => reach > from.x + 1) ?? Infinity
  // Past a crease across the pocket contents go on flat, near enough to say what they are over.
  const x = (from.x + Math.min(to.x, nextCrease)) / 2
  const whole = [{ middle: onCarrier(pocket, { x, y: (from.y + to.y) / 2 }), polygon: null }]
  const isCrossed = turningFolds(folds).some(({ start, end }) => {
    const [along, up] = [(end.x - start.x) * pocket.across.x + (end.y - start.y) * pocket.across.y, (end.x - start.x) * pocket.out.x + (end.y - start.y) * pocket.out.y]
    const off = (start.x - pocket.floor.x) * pocket.across.x + (start.y - pocket.floor.y) * pocket.across.y
    return Math.abs(up) > Math.abs(along) * 3 && off > from.y + 1 && off < to.y - 1
  })
  // A note that is held at both ends goes round every crease with the leather.
  if (pocket.passesUnder) {
    const [along, sideways] = [Math.ceil((to.x - from.x) / 2), 9]
    const spots = Array.from({ length: along * sideways }, (_, index) => onCarrier(pocket, {
      x: from.x + ((to.x - from.x) * (Math.floor(index / sideways) + 0.5)) / along, y: from.y + ((to.y - from.y) * ((index % sideways) + 0.5)) / sideways,
    }))
    const parts = regions.flatMap(({ polygon }): Part[] => {
      const here = spots.filter((spot) => pointInPolygon(spot, polygon))
      return here.length < sideways ? [] : [{ polygon, middle: { x: here.reduce((sum, { x: at }) => sum + at / here.length, 0), y: here.reduce((sum, { y: at }) => sum + at / here.length, 0) } }]
    })
    if (parts.length > 0) return parts
  }
  if (!isCrossed) return whole
  const steps = 60
  const inside = Array.from({ length: steps }, (_, index) => from.y + ((to.y - from.y) * (index + 0.5)) / steps)
  const parts = regions.flatMap(({ polygon }): Part[] => {
    const here = inside.filter((y) => pointInPolygon(onCarrier(pocket, { x, y }), polygon))
    return here.length === 0 ? [] : [{ middle: onCarrier(pocket, { x, y: (here[0] + here[here.length - 1]) / 2 }), polygon }]
  })
  return parts.length > 0 ? parts : whole
}

/** Heights along the line at which it goes through a stack: none where it passes it by, two where that is folded over. */
function heightsOnLine(stack: Stack, start: Vector3, way: Vector3, leatherOf: (pieceId: string) => ClosedLeather | null, pocketMm: number, thicknessMm: number, parts: readonly Part[]) {
  const { pocket } = stack
  const carrier = leatherOf(pocket.ontoPieceId)
  if (!carrier) return []
  return parts.flatMap(({ middle, polygon }) => {
    const [origin, normal] = [carrier.point(middle), carrier.normal(middle)]
    const slope = way.dot(normal)
    if (Math.abs(slope) < 0.5) return []
    const reach = origin.clone().sub(start).dot(normal) / slope
    const foot = start.clone().addScaledVector(way, reach)
    const step = 1
    const [alongX, alongY] = [{ x: middle.x + step, y: middle.y }, { x: middle.x, y: middle.y + step }].map((point) => carrier.point(point).sub(origin))
    const off = foot.sub(origin)
    const flat = { x: middle.x + off.dot(alongX) / alongX.lengthSq(), y: middle.y + off.dot(alongY) / alongY.lengthSq() }
    if (outsideStack(stack, flat) > 0 || (polygon && !pointInPolygon(flat, polygon))) return []
    return [reach + Math.sign(slope) * (pocket.side === 'front' ? 1 : -1) * (pocketMm - thicknessMm / 2)]
  })
}

function crossing(corners: readonly Vector3[], start: Vector3, way: Vector3): number | null {
  for (let at = 0; at < corners.length; at += 3) {
    const [a, b, c] = [corners[at], corners[at + 1], corners[at + 2]]
    const [ab, ac] = [b.clone().sub(a), c.clone().sub(a)]
    const p = way.clone().cross(ac)
    const determinant = ab.dot(p)
    if (Math.abs(determinant) < 1e-9) continue
    const t = start.clone().sub(a)
    const u = t.dot(p) / determinant
    const q = t.cross(ab)
    const v = way.dot(q) / determinant
    if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue
    return ac.dot(q) / determinant
  }
  return null
}

function bodiesOf(pieceMeshes: readonly PieceMeshData[], seams: readonly SeamConnection[]) {
  const bodies = new Map(pieceMeshes.map(({ pieceId }) => [pieceId, pieceId]))
  for (const { from, to, kind } of seams) {
    const [a, b] = [bodies.get(from.pieceId), bodies.get(to.pieceId)]
    if (kind === 'aligned' || !a || !b || a === b) continue
    for (const [pieceId, body] of bodies) if (body === b) bodies.set(pieceId, a)
  }
  return bodies
}
