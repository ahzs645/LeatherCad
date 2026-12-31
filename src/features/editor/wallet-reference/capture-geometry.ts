import { applyHomography, invertHomography, type Homography } from '@atelier/geometry'
import type { Point } from '../cad/cad-types'
import { flatToPhoto, sizeProblem } from '../ops/photo-trace/photo-size'
import type { PhotoSize } from '../ops/photo-trace/photo-trace-types'

export type ReferenceScale = {
  method: 'scale' | 'plane'
  points: Point[]
  knownMm: number
  knownHeightMm: number
}

type Projection = {
  size: Exclude<PhotoSize, { kind: 'scale' }>
  toPhoto: Homography
  toMm: Homography
}

type Calibration = { projection: Projection; error?: never } | { error: string; projection?: never }

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const finite = (p: Point) => Number.isFinite(p.x) && Number.isFinite(p.y)
const validLength = (n: number) => Number.isFinite(n) && n > 0

/** Keep the chosen order. The first two marks explicitly define the known width. */
export function calibrateReference({ method, points, knownMm, knownHeightMm }: ReferenceScale): Calibration {
  const rectangle = method === 'plane'
  const validMm = (n: number) => n >= 0.001 && n <= 100000
  if (!validMm(knownMm) || (rectangle && !validMm(knownHeightMm))) {
    return { error: 'Enter a reference size from 0.001 to 100000 mm.' }
  }
  if (points.length !== (rectangle ? 4 : 2) || !points.every(finite)) {
    return { error: rectangle ? 'Mark all four corners in order.' : 'Mark both ends of the known edge.' }
  }
  const size = rectangle
    ? { kind: 'corners' as const, corners: points, widthMm: knownMm, heightMm: knownHeightMm }
    : { kind: 'distance' as const, from: points[0], to: points[1], mm: knownMm }
  const issue = sizeProblem(size)
  if (issue === 'not-four-corners') return { error: 'Mark a rectangle in order, without crossing its sides.' }
  if (issue || points.some((p, i) => distance(p, points[(i + 1) % points.length]) < 10)) {
    return { error: 'The reference is too small. Pick a longer edge or a closer view.' }
  }
  const toPhoto = flatToPhoto(size)
  const toMm = toPhoto && invertHomography(toPhoto)
  if (!toPhoto || !toMm || !toMm.every(Number.isFinite)) return { error: 'Choose a less tilted reference.' }
  return { projection: { toPhoto, toMm, size } }
}

/** A projected rectangular grid gives a direct visual check on which surface has been calibrated. */
export function referenceGrid({ toPhoto, size }: Projection): Point[][] {
  if (size.kind !== 'corners') return []
  const at = (x: number, y: number) => applyHomography(toPhoto, { x: x * size.widthMm, y: y * size.heightMm })
  return [0.25, 0.5, 0.75].flatMap((v) => [[at(0, v), at(1, v)], [at(v, 0), at(v, 1)]])
}

/** A point across the vanishing line maps to the back of the plane. Reject it and its unstable vicinity. */
function projectedLength({ toMm: h, size }: Projection, ends: Point[]): number | null {
  if (ends.length !== 2 || !ends.every(finite)) return null
  if (size.kind === 'corners') {
    const depth = (p: Point) => h[6] * p.x + h[7] * p.y + h[8]
    const base = depth(size.corners[0])
    if (ends.some((p) => !(depth(p) / base > 0.1))) return null
  }
  const [a, b] = ends.map((p) => applyHomography(h, p))
  const length = distance(a, b)
  return validLength(length) ? length : null
}

/** Largest absolute change from moving any single mark one image pixel along X or Y.
 * This is a sensitivity check, not an uncertainty bound. It cannot account for depth or lens distortion.
 */
export function measureReference(scale: ReferenceScale, ends: Point[], intervals = 1) {
  const { projection } = calibrateReference(scale)
  if (!projection || !Number.isSafeInteger(intervals) || intervals < 1) return null
  const length = projectedLength(projection, ends)
  if (length === null || distance(ends[0], ends[1]) < 2) return null

  const marks = [...scale.points, ...ends]
  let change = 0
  for (const [index, p] of marks.entries()) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const moved = marks.slice()
      moved[index] = { x: p.x + dx, y: p.y + dy }
      const next = index < scale.points.length
        ? calibrateReference({ ...scale, points: moved.slice(0, -2) }).projection
        : projection
      const revised = next && projectedLength(next, moved.slice(-2))
      if (!revised) return null
      change = Math.max(change, Math.abs(revised - length))
    }
  }
  return { valueMm: length / intervals, sensitivityMm: change / intervals }
}

/** Extend segment AB in millimetres before projecting its design length back into the reference. */
export function designGuide(projection: Projection, ends: Point[], lengthMm: number) {
  const length = projectedLength(projection, ends)
  if (!length || !validLength(lengthMm)) return null
  const [a, b] = ends.map((p) => applyHomography(projection.toMm, p))
  const to = applyHomography(projection.toPhoto, {
    x: a.x + (b.x - a.x) * (lengthMm / length),
    y: a.y + (b.y - a.y) * (lengthMm / length),
  })
  return projectedLength(projection, [ends[0], to]) ? to : null
}
