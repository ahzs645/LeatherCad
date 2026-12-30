/** What a film of the finished piece shows, frame by frame: it opens, stands open, shuts, and turns a little all the while. */

import { Vector3 } from 'three'

export type FilmFrame = { closed: number; turn: number }
export type FilmShape = 'square' | 'tall' | 'wide' | 'small'

export const FILM_SIZES: Record<FilmShape, { label: string; width: number; height: number }> = {
  square: { label: 'Square, for a listing', width: 1080, height: 1080 },
  tall: { label: 'Tall, for a phone', width: 1080, height: 1920 },
  wide: { label: 'Wide', width: 1920, height: 1080 },
  small: { label: 'Small square, for a message', width: 540, height: 540 },
}
export const FILM_LOOKS = { light: { label: 'Light', color: '#f3f1ed' }, dark: { label: 'Dark', color: '#17191d' } } as const
export type FilmLook = keyof typeof FILM_LOOKS

export const FILM_FPS = 30
const [SHUT_S, STEP_S, OPEN_S, END_S] = [0.8, 1.1, 1.4, 0.5]
/** To either side, so that the thickness shows. */
const TURN_RAD = (13 * Math.PI) / 180

const eased = (share: number) => share * share * (3 - 2 * share)

/** The last frame leads into the first, so it can play round and round. */
export function filmFrames(stepCount: number): FilmFrame[] {
  const swing = stepCount * STEP_S
  const length = SHUT_S + swing + OPEN_S + swing + END_S
  const count = Math.round(length * FILM_FPS)
  /** One crease after another, each starting and stopping gently. */
  const through = (seconds: number) => {
    const at = Math.max(0, Math.min(stepCount, seconds / STEP_S))
    const step = Math.min(stepCount - 1, Math.floor(at))
    return (step + eased(at - step)) / stepCount
  }
  return Array.from({ length: count }, (_, index) => {
    const at = (index / count) * length
    const opened = through(at - SHUT_S)
    const shut = through(at - SHUT_S - swing - OPEN_S)
    return { closed: 1 - opened + shut, turn: -TURN_RAD * Math.cos((2 * Math.PI * index) / count) }
  })
}

const REACH = FILM_FPS / 2

/** Takes the jumps out of values that follow the leather, looking half a second either way, round the end into the start. */
export function smoothed(values: readonly number[], reach = REACH): number[] {
  const weights = Array.from({ length: 2 * reach + 1 }, (_, index) => Math.exp(-(((index - reach) / (reach / 2)) ** 2) / 2))
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  return values.map((_, at) => weights.reduce((sum, weight, index) => sum + weight * values[(at + index - reach + values.length * 2) % values.length], 0) / total)
}

/** Room round the piece, as a share of the picture. */
const MARGIN = 0.1

/** Across and up, for a camera at the end of `toCamera`. */
function axesOf(toCamera: Vector3) {
  const right = new Vector3(0, 1, 0).cross(toCamera)
  if (right.lengthSq() < 1e-9) right.set(1, 0, 0)
  right.normalize()
  return { right, up: toCamera.clone().cross(right).normalize() }
}

/** The nearest a camera looking at `center` can stand and still have all of these points in the picture. */
export function distanceFor(points: readonly Vector3[], center: Vector3, toCamera: Vector3, fovDeg: number, aspect: number) {
  const { right, up } = axesOf(toCamera)
  const tall = Math.tan((fovDeg * Math.PI) / 360) * (1 - 2 * MARGIN)
  return Math.max(...points.map((point) => {
    const from = point.clone().sub(center)
    return from.dot(toCamera) + Math.max(Math.abs(from.dot(up)) / tall, Math.abs(from.dot(right)) / (tall * aspect))
  }))
}

/** Where to look and from how far, to have the piece in the middle and as large as it goes. */
export function viewOf(points: readonly Vector3[], toCamera: Vector3, fovDeg: number, aspect: number) {
  const { right, up } = axesOf(toCamera)
  const center = new Vector3()
  for (const axis of [right, up, toCamera]) {
    const along = points.map((point) => point.dot(axis))
    center.addScaledVector(axis, (Math.min(...along) + Math.max(...along)) / 2)
  }
  // What is nearer looks larger, so the middle of the box is not the middle of the picture.
  for (let round = 0; round < 6; round += 1) {
    const distance = distanceFor(points, center, toCamera, fovDeg, aspect)
    for (const axis of [right, up]) {
      const seen = points.map((point) => { const from = point.clone().sub(center); return from.dot(axis) / (distance - from.dot(toCamera)) })
      center.addScaledVector(axis, ((Math.min(...seen) + Math.max(...seen)) / 2) * distance * 0.8)
    }
  }
  return { center, distance: distanceFor(points, center, toCamera, fovDeg, aspect) }
}

/** Where the camera stands for each frame: it draws back as the piece opens and comes in again as it shuts. */
export function filmViews(frames: readonly FilmFrame[], cornersAt: (closed: number) => readonly Vector3[], toCamera: Vector3, fovDeg: number, aspect: number) {
  const ways = frames.map(({ turn }) => toCamera.clone().applyAxisAngle(new Vector3(0, 1, 0), turn).normalize())
  const views = frames.map(({ closed }, index) => viewOf(cornersAt(closed), ways[index], fovDeg, aspect).center)
  const [x, y, z] = [views.map((view) => view.x), views.map((view) => view.y), views.map((view) => view.z)].map((values) => smoothed(values))
  const centers = frames.map((_, index) => new Vector3(x[index], y[index], z[index]))
  const needed = frames.map(({ closed }, index) => distanceFor(cornersAt(closed), centers[index], ways[index], fovDeg, aspect))
  // Smoothing the furthest it has to be for a while either way never brings it nearer than it may be.
  const distances = smoothed(needed.map((_, index) => Math.max(...Array.from({ length: 2 * REACH + 1 }, (__, step) => needed[(index + step - REACH + 2 * needed.length) % needed.length]))))
  return frames.map((_, index) => ({ center: centers[index], position: centers[index].clone().addScaledVector(ways[index], distances[index]) }))
}
