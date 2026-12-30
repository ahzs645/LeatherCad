/** Where on the leather a magnet can go: a closed area, or a line it stands beside, and how many of them fit there. */

import type { HardwareMarker, LineType, PatternPiece, Point, Shape } from '../cad/cad-types'
import { sampleShapePoints } from '../cad/cad-geometry'
import { contains, distanceToLoop } from '../three/face-join-placement'
import { joinedAreas, type EnclosedArea } from './enclosed-areas'
import { footprintOf, isBox, partOf } from './hardware-parts'

type Drawing = { shapes: Shape[]; lineTypes: LineType[]; patternPieces: readonly PatternPiece[] }
export type ClosureArea = { kind: 'area'; shapeIds: string[]; layerId: string; polygon: Point[]; holes: Point[][]; /** The piece it is, when it is a whole one. */ piece: PatternPiece | null }
export type ClosureLine = { kind: 'line'; shapeIds: string[]; layerId: string; points: Point[]; /** The leather beside it, for a line that is an edge. */ inside: Point[] | null }
export type ClosureSpot = ClosureArea | ClosureLine
/** A magnet laid down: where its middle is and how it is turned. */
export type Laid = Pick<HardwareMarker, 'point' | 'rotationDeg'>

/** Stitches run 3 mm in from an edge, and a magnet keeps 2 mm clear of them. */
export const PIECE_ROOM_MM = 5
const GRID = 15

/** What the selected lines stand for: the area they close, and the line itself. */
export function spotsOf({ shapes, lineTypes, patternPieces }: Drawing, selected: readonly string[]): ClosureSpot[] {
  const chosen = shapes.filter(({ id }) => selected.includes(id))
  if (chosen.length === 0) return []
  const areas = joinedAreas(shapes, lineTypes)
  const [first] = chosen
  const around = areas.filter((area) => chosen.every(({ id }) => area.shapeIds.includes(id))).sort((a, b) => a.area - b.area)[0]
  const within = (area: EnclosedArea) => areas.filter((other) => other !== area && other.area < area.area && contains(area.polygon, other.at)).map(({ polygon }) => polygon)
  const spots: ClosureSpot[] = []
  if (around) {
    const piece = patternPieces.find(({ boundaryShapeId }) => around.shapeIds.includes(boundaryShapeId)) ?? null
    spots.push({ kind: 'area', shapeIds: around.shapeIds, layerId: first.layerId, polygon: around.polygon, holes: within(around), piece })
  }
  if (chosen.length === 1 && first.type !== 'text' && (!around || around.shapeIds.length > 1)) {
    spots.push({ kind: 'line', shapeIds: [first.id], layerId: first.layerId, points: sampleShapePoints(first, 48), inside: around?.polygon ?? null })
  }
  // A window is picked by one of its arcs, and nothing goes along those.
  if (around && patternPieces.some(({ internalShapeIds }) => internalShapeIds?.includes(first.id))) return spots.slice(0, 1)
  // With one line of an outline picked, that line is what is meant.
  return around && chosen.length < around.shapeIds.length ? spots.reverse() : spots
}

/** The way the area is longest, about its middle: from the tightest box round it. */
function boxAlong(polygon: readonly Point[]) {
  let best: { angle: number; long: number; wide: number; middle: Point } | null = null
  // The short chords of a curve say nothing. A round shape has nothing else, and lies level.
  const sides = polygon.map((a, index) => ({ a, b: polygon[(index + 1) % polygon.length] })).filter(({ a, b }) => Math.hypot(b.x - a.x, b.y - a.y) >= 0.5)
  ;[0, ...sides.map(({ a, b }) => Math.atan2(b.y - a.y, b.x - a.x))].forEach((turn) => {
    const [c, s] = [Math.cos(turn), Math.sin(turn)]
    const [xs, ys] = [polygon.map(({ x, y }) => x * c + y * s), polygon.map(({ x, y }) => y * c - x * s)]
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    const [w, h] = [x1 - x0, y1 - y0]
    if (best && w * h > best.long * best.wide - 1e-6) return
    const [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2]
    const angle = w >= h ? turn : turn + Math.PI / 2
    // The same line either way round. The one that reads level comes first.
    best = { angle: Math.atan(Math.tan(angle)), long: Math.max(w, h), wide: Math.min(w, h), middle: { x: mx * c - my * s, y: mx * s + my * c } }
  })
  return best as { angle: number; long: number; wide: number; middle: Point } | null
}

const degrees = (angle: number) => Math.round(((angle * 180) / Math.PI) * 100) / 100
const tidy = ({ x, y }: Point): Point => ({ x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 })

/** Lays magnets out over one spot. Made once for the spot, and then asked for every magnet of a list. */
export function layerOver(spot: ClosureSpot, roomMm: number): (magnet: Partial<HardwareMarker>, count: number) => Laid[] | null {
  if (spot.kind === 'line') return (magnet, count) => alongLine(spot, magnet, count, roomMm)
  const { polygon, holes } = spot
  const box = boxAlong(polygon)
  if (!box) return () => null
  const [c, s] = [Math.cos(box.angle), Math.sin(box.angle)]
  const at = (along: number, across: number): Point => ({ x: box.middle.x + along * c - across * s, y: box.middle.y + along * s + across * c })
  const clearAt = (point: Point) => (!contains(polygon, point) || holes.some((hole) => contains(hole, point)) ? -1 : Math.min(...[polygon, ...holes].map((loop) => distanceToLoop(loop, point))) - roomMm)
  // Nearest to the middle first, so that one is not put aside without need.
  const places = Array.from({ length: GRID * GRID }, (_, index) => ({
    along: ((index % GRID) / (GRID - 1) - 0.5) * box.long, across: (Math.floor(index / GRID) / (GRID - 1) - 0.5) * box.wide,
  })).map((place) => ({ ...place, clear: clearAt(at(place.along, place.across)) })).filter(({ clear }) => clear >= 0).sort((a, b) => Math.hypot(a.along, a.across) - Math.hypot(b.along, b.across))
  const rows = [0, ...new Set(places.map(({ across }) => Math.round(across * 100) / 100))].sort((a, b) => Math.abs(a) - Math.abs(b))
  return (magnet, count) => {
    const laid = (point: Point): HardwareMarker => ({ ...(magnet as HardwareMarker), kind: 'magnet', point, rotationDeg: degrees(box.angle) })
    const { lengthMm, widthMm } = partOf(laid({ x: 0, y: 0 }))
    const across = magnet.sleeve?.acrossMm ?? Math.min(lengthMm, widthMm)
    const fits = (point: Point) => (isBox({ kind: 'magnet', outline: magnet.outline }) || magnet.sleeve?.round === false
      ? clearAt(point) >= across / 2 - 1e-6 && footprintOf(laid(point)).every((corner) => clearAt(corner) >= -1e-6)
      : clearAt(point) >= Math.max(across, lengthMm) / 2 - 1e-6)
    const all = (points: Point[]): Laid[] | null => (points.every(fits) ? points.map((point) => ({ point: tidy(point), rotationDeg: degrees(box.angle) })) : null)
    if (count === 1) {
      const middle = all([box.middle])
      if (middle) return middle
      const place = places.find((entry) => entry.clear >= across / 2 - 1e-6 && fits(at(entry.along, entry.across)))
      return place ? all([at(place.along, place.across)]) : null
    }
    const pitch = box.long / count
    if (pitch < (magnet.sleeve?.acrossMm ?? lengthMm)) return null
    for (const row of rows) {
      const found = all(Array.from({ length: count }, (_, index) => at((index - (count - 1) / 2) * pitch, row)))
      if (found) return found
    }
    return null
  }
}

/** Evenly along a line, half a gap in from its ends, each turned the way the line runs there. */
function alongLine({ points, inside }: ClosureLine, magnet: Partial<HardwareMarker>, count: number, inMm: number): Laid[] | null {
  const lengths = points.slice(1).map((point, index) => Math.hypot(point.x - points[index].x, point.y - points[index].y))
  const total = lengths.reduce((sum, length) => sum + length, 0)
  const part = partOf({ ...magnet, kind: 'magnet' })
  const [long, wide] = magnet.sleeve ? [magnet.sleeve.acrossMm, magnet.sleeve.acrossMm] : [part.lengthMm, part.widthMm]
  if (total < count * long) return null
  const laid = Array.from({ length: count }, (_, index): Laid | null => {
    let left = ((index + 0.5) / count) * total
    let segment = 0
    while (segment < lengths.length - 1 && left > lengths[segment]) { left -= lengths[segment]; segment += 1 }
    const [a, b] = [points[segment], points[segment + 1]]
    const length = lengths[segment] || 1
    const [x, y] = [(b.x - a.x) / length, (b.y - a.y) / length]
    const on = { x: a.x + x * left, y: a.y + y * left }
    const rotationDeg = degrees(Math.atan(y / x))
    // Beside an edge, on the leather. On a line that is no edge, right on it.
    const aside = (mm: number) => ({ x: on.x - y * mm, y: on.y + x * mm })
    if (!inside) return { point: tidy(on), rotationDeg }
    const point = aside((contains(inside, aside(0.5)) ? 1 : -1) * (inMm + wide / 2))
    const lies = { ...(magnet as HardwareMarker), kind: 'magnet' as const, point, rotationDeg }
    return footprintOf(lies).every((corner) => contains(inside, corner)) ? { point: tidy(point), rotationDeg } : null
  })
  return laid.every((entry) => entry !== null) ? laid : null
}
