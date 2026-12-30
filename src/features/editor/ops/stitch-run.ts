import { distance, sampleShapePoints, uid } from '../cad/cad-geometry'
import type { Point, Shape, StitchHole, StitchHoleDefaults, StitchHoleRenderShape } from '../cad/cad-types'
import type { OutlineChain } from './outline-detection'
import { createStitchHole } from './stitch-hole-ops'

export const HOLE_SHAPES: Array<{ value: StitchHoleRenderShape; label: string }> = [
  { value: 'round', label: 'Round' },
  { value: 'diamond', label: 'Diamond' },
  { value: 'french', label: 'European' },
  { value: 'flat', label: 'Flat' },
  { value: 'slit', label: 'Slit' },
]

export const STITCH_PITCHES_MM = [2, 2.5, 3, 25.4 / 8, 3.38, 3.5, 3.85, (25.4 * 5) / 32, 4, 4.5, 5, 5.5, 6, 8, 10]

/**
 * How holes are spaced along a line:
 * `fit` adjusts the pitch slightly so a hole lands on every end and corner,
 * `exact` keeps the pitch and leaves the remainder at the far end,
 * `count` spreads a chosen number evenly.
 */
export type StitchSpacing = 'fit' | 'exact' | 'count'

export type StitchRunSettings = {
  pitchMm: number
  spacing: StitchSpacing
  count: number
  /** Put a hole on every sharp corner and start the spacing again from it. */
  corners: boolean
}

/** Sides meeting at less than this get a hole of their own. */
const CORNER_ANGLE_DEG = 150
const MAX_HOLES = 20_000
/** Joined lines may miss each other by less than this; the step across is not part of the path. */
const JOIN_STEP_MM = 1e-3

type PathPoint = { point: Point; at: number; shapeId: string; angle: number }
type Path = { points: PathPoint[]; length: number }

/** The whole run as one path with distances, keeping the shape each part came from. */
function buildPath(chain: OutlineChain, shapesById: Map<string, Shape>): Path {
  const points: PathPoint[] = []
  let at = 0
  for (const segment of chain.segments) {
    const shape = shapesById.get(segment.shapeId)
    if (!shape) continue
    const samples = sampleShapePoints(shape, 200)
    if (segment.reversed) samples.reverse()
    for (let index = 1; index < samples.length; index += 1) {
      const from = samples[index - 1]
      const to = samples[index]
      const step = distance(from, to)
      if (step < JOIN_STEP_MM) continue
      const angle = Math.atan2(to.y - from.y, to.x - from.x)
      points.push({ point: from, at, shapeId: shape.id, angle })
      at += step
      if (index === samples.length - 1) points.push({ point: to, at, shapeId: shape.id, angle })
    }
  }
  return { points, length: at }
}

const turn = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from))

/** Distances along the path where the direction changes sharply. */
function cornerDistances(path: Path, closed: boolean): Array<{ at: number; angle: number }> {
  const limit = ((180 - CORNER_ANGLE_DEG) * Math.PI) / 180
  const corners: Array<{ at: number; angle: number }> = []
  for (let index = 1; index < path.points.length; index += 1) {
    const before = path.points[index - 1]
    const after = path.points[index]
    const bend = turn(before.angle, after.angle)
    if (Math.abs(bend) > limit) corners.push({ at: after.at, angle: before.angle + bend / 2 })
  }
  if (closed && path.points.length > 1) {
    const last = path.points[path.points.length - 1]
    const bend = turn(last.angle, path.points[0].angle)
    if (Math.abs(bend) > limit) corners.unshift({ at: 0, angle: last.angle + bend / 2 })
  }
  return corners
}

function placeAt(path: Path, at: number): PathPoint {
  let low = 0
  let high = path.points.length - 1
  while (low < high) {
    const middle = Math.ceil((low + high) / 2)
    if (path.points[middle].at <= at + 1e-9) low = middle
    else high = middle - 1
  }
  const base = path.points[low]
  const rest = at - base.at
  return { ...base, at, point: { x: base.point.x + Math.cos(base.angle) * rest, y: base.point.y + Math.sin(base.angle) * rest } }
}

/** Hole distances between two fixed points, without the far end. */
function spaceSection(from: number, to: number, settings: StitchRunSettings, openEnd = false): number[] {
  const length = to - from
  if (settings.spacing === 'exact') {
    const steps = Math.floor(length / settings.pitchMm + 1e-6)
    const holes = Array.from({ length: Math.min(steps, MAX_HOLES) + 1 }, (_, index) => from + index * settings.pitchMm)
    // The next fixed point has its own hole; one crowding it would tear the leather.
    while (!openEnd && holes.length > 1 && to - holes[holes.length - 1] < settings.pitchMm / 2) holes.pop()
    return holes
  }
  const gaps = Math.min(MAX_HOLES, Math.max(1, Math.round(length / settings.pitchMm)))
  return Array.from({ length: gaps }, (_, index) => from + (length * index) / gaps)
}

export type StitchRunResult = {
  holes: StitchHole[]
  /** Shortest and longest distance between neighbours along the line. */
  pitchRangeMm: [number, number]
  lengthMm: number
  /** Left out because another line's hole is already there. */
  skipped: number
}

export function stitchRun(
  chain: OutlineChain,
  shapes: Shape[],
  settings: StitchRunSettings,
  defaults: StitchHoleDefaults,
  existing: StitchHole[] = [],
): StitchRunResult | null {
  const path = buildPath(chain, new Map(shapes.map((shape) => [shape.id, shape])))
  if (path.length < 1e-3 || !(settings.pitchMm > 0)) return null
  const closed = chain.isClosed
  const corners = settings.corners && settings.spacing !== 'count' ? cornerDistances(path, closed) : []

  let distances: number[]
  if (settings.spacing === 'count') {
    const count = Math.max(2, Math.min(MAX_HOLES, Math.round(settings.count)))
    distances = Array.from({ length: count }, (_, index) => (path.length * index) / (closed ? count : count - 1))
  } else if (closed && corners.length > 0) {
    distances = corners.flatMap((corner, index) =>
      spaceSection(corner.at, corners[index + 1]?.at ?? corners[0].at + path.length, settings))
  } else {
    const stops = [0, ...corners.map((corner) => corner.at), path.length]
    distances = stops.slice(1).flatMap((stop, index) => spaceSection(stops[index], stop, settings, !closed && index === stops.length - 2))
    if (!closed && settings.spacing === 'fit') distances.push(path.length)
  }

  const cornerAngles = new Map(corners.map((corner) => [corner.at, corner.angle]))
  const own = new Set(chain.shapeIds)
  const others = existing.filter((hole) => !own.has(hole.shapeId))
  const clearance = Math.max(0.15, settings.pitchMm / 2)
  const chainId = chain.shapeIds.length > 1 ? `run-${uid()}` : undefined
  const holes: StitchHole[] = []
  let skipped = 0
  for (const at of distances) {
    const place = placeAt(path, at >= path.length - 1e-9 && closed ? at - path.length : at)
    if (others.some((hole) => distance(hole.point, place.point) < clearance)) {
      skipped += 1
      continue
    }
    const angleDeg = ((cornerAngles.get(at) ?? place.angle) * 180) / Math.PI
    holes.push({ ...createStitchHole({ shapeId: place.shapeId, point: place.point, angleDeg }, defaults), chainId, sequence: holes.length })
  }
  const gaps = distances.slice(1).map((at, index) => at - distances[index])
  if (closed) gaps.push(distances[0] + path.length - distances[distances.length - 1])
  const range: [number, number] = gaps.length > 0 ? [Math.min(...gaps), Math.max(...gaps)] : [path.length, path.length]
  return { holes, pitchRangeMm: range, lengthMm: path.length, skipped }
}
