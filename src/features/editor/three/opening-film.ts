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

export const FILM_MOVES = { both: 'Opens and shuts', open: 'Only opens', close: 'Only shuts' } as const
/** Seconds for each fold. */
export const FILM_PACES = { slow: { label: 'Slow', foldS: 1.9 }, normal: { label: 'Normal', foldS: 1.1 }, quick: { label: 'Quick', foldS: 0.6 } } as const
/** How far the camera goes round, to either side. A little shows the thickness. */
export const FILM_TURNS = { still: { label: 'Stands still', deg: 0 }, little: { label: 'A little', deg: 13 }, more: { label: 'Further round', deg: 40 }, round: { label: 'All the way round', deg: 360 } } as const
/** From the piece to the camera. None is where it is looked at from now. */
export const FILM_VIEWS = {
  now: { label: 'As I look at it now', from: null },
  corner: { label: 'From a corner', from: [0.55, 0.65, 0.85] },
  front: { label: 'From the front', from: [0, 0.45, 1] },
  side: { label: 'From the side', from: [1, 0.3, 0] },
  above: { label: 'From above', from: [0, 1, 0.12] },
} as const
export const FILM_RATES = [24, 30, 60] as const
export const FILM_QUALITIES = { small: 'Small file', good: 'Good', best: 'Best' } as const
export const FILM_HOLD_S = { min: 0, max: 10 } as const

export type FilmSettings = {
  shape: FilmShape
  look: FilmLook
  moves: keyof typeof FILM_MOVES
  pace: keyof typeof FILM_PACES
  /** Seconds it stands open. */
  holdS: number
  turn: keyof typeof FILM_TURNS
  view: keyof typeof FILM_VIEWS
  fps: (typeof FILM_RATES)[number]
  quality: keyof typeof FILM_QUALITIES
}
export const DEFAULT_FILM: FilmSettings = { shape: 'square', look: 'light', moves: 'both', pace: 'normal', holdS: 1.4, turn: 'little', view: 'now', fps: 30, quality: 'good' }

/** Whatever was kept from before, with the usual where that is missing or makes no sense. */
export function readFilmSettings(kept: unknown): FilmSettings {
  const from = (typeof kept === 'object' && kept !== null ? kept : {}) as Partial<Record<keyof FilmSettings, unknown>>
  const one = <Key extends string>(choices: Record<Key, unknown>, value: unknown, usual: Key) => (typeof value === 'string' && Object.hasOwn(choices, value) ? (value as Key) : usual)
  return {
    shape: one(FILM_SIZES, from.shape, DEFAULT_FILM.shape),
    look: one(FILM_LOOKS, from.look, DEFAULT_FILM.look),
    moves: one(FILM_MOVES, from.moves, DEFAULT_FILM.moves),
    pace: one(FILM_PACES, from.pace, DEFAULT_FILM.pace),
    holdS: typeof from.holdS === 'number' && Number.isFinite(from.holdS) ? Math.min(FILM_HOLD_S.max, Math.max(FILM_HOLD_S.min, from.holdS)) : DEFAULT_FILM.holdS,
    turn: one(FILM_TURNS, from.turn, DEFAULT_FILM.turn),
    view: one(FILM_VIEWS, from.view, DEFAULT_FILM.view),
    fps: FILM_RATES.find((rate) => rate === from.fps) ?? DEFAULT_FILM.fps,
    quality: one(FILM_QUALITIES, from.quality, DEFAULT_FILM.quality),
  }
}

const [SHUT_S, END_S] = [0.8, 0.5]

const eased = (share: number) => share * share * (3 - 2 * share)

type FilmPlan = Pick<FilmSettings, 'moves' | 'pace' | 'holdS'>

/** The parts of a film, in seconds: before it opens, opening, open, shutting, and after. */
function partsOf(stepCount: number, { moves, pace, holdS }: FilmPlan) {
  const swing = stepCount * FILM_PACES[pace].foldS
  return moves === 'both' ? [SHUT_S, swing, holdS, swing, END_S] : moves === 'open' ? [SHUT_S, swing, holdS, 0, 0] : [0, 0, holdS, swing, SHUT_S]
}

export const filmSeconds = (stepCount: number, plan: FilmPlan) => partsOf(stepCount, plan).reduce((sum, part) => sum + part, 0)

/** Where it opens and shuts the last frame leads into the first, so it can play round and round. */
export function filmFrames(stepCount: number, settings: FilmPlan & Pick<FilmSettings, 'fps' | 'turn'> = DEFAULT_FILM): FilmFrame[] {
  const { fps, moves, pace, turn } = settings
  const [shutS, openingS, openS] = partsOf(stepCount, settings)
  const length = filmSeconds(stepCount, settings)
  const count = Math.max(2, Math.round(length * fps))
  const loops = moves === 'both'
  /** One crease after another, each starting and stopping gently. */
  const through = (seconds: number) => {
    const at = Math.max(0, Math.min(stepCount, seconds / FILM_PACES[pace].foldS))
    const step = Math.min(stepCount - 1, Math.floor(at))
    return (step + eased(at - step)) / stepCount
  }
  return Array.from({ length: count }, (_, index) => {
    const share = loops ? index / count : index / (count - 1)
    const at = share * length
    const opened = moves === 'close' ? 1 : through(at - shutS)
    const shut = moves === 'open' ? 0 : through(at - shutS - openingS - openS)
    const reach = (FILM_TURNS[turn].deg * Math.PI) / 180
    return { closed: 1 - opened + shut, turn: turn === 'round' ? reach * share : -reach * Math.cos((loops ? 2 : 1) * Math.PI * share) }
  })
}

/** The place in a list beyond its end: round into the start for a film that goes round, else the last. */
const placeIn = (count: number, at: number, loops: boolean) => (loops ? ((at % count) + count) % count : Math.min(count - 1, Math.max(0, at)))

/** Takes the jumps out of values that follow the leather, looking half a second either way. */
export function smoothed(values: readonly number[], reach: number = DEFAULT_FILM.fps / 2, loops = true): number[] {
  const weights = Array.from({ length: 2 * reach + 1 }, (_, index) => Math.exp(-(((index - reach) / (reach / 2)) ** 2) / 2))
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  return values.map((_, at) => weights.reduce((sum, weight, index) => sum + weight * values[placeIn(values.length, at + index - reach, loops)], 0) / total)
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
export function filmViews(frames: readonly FilmFrame[], cornersAt: (closed: number) => readonly Vector3[], toCamera: Vector3, fovDeg: number, aspect: number, { fps, moves }: Pick<FilmSettings, 'fps' | 'moves'> = DEFAULT_FILM) {
  const [reach, loops] = [fps / 2, moves === 'both']
  const ways = frames.map(({ turn }) => toCamera.clone().applyAxisAngle(new Vector3(0, 1, 0), turn).normalize())
  const views = frames.map(({ closed }, index) => viewOf(cornersAt(closed), ways[index], fovDeg, aspect).center)
  const [x, y, z] = [views.map((view) => view.x), views.map((view) => view.y), views.map((view) => view.z)].map((values) => smoothed(values, reach, loops))
  const centers = frames.map((_, index) => new Vector3(x[index], y[index], z[index]))
  const needed = frames.map(({ closed }, index) => distanceFor(cornersAt(closed), centers[index], ways[index], fovDeg, aspect))
  // Smoothing the furthest it has to be for a while either way never brings it nearer than it may be.
  const distances = smoothed(needed.map((_, index) => Math.max(...Array.from({ length: 2 * reach + 1 }, (__, step) => needed[placeIn(needed.length, index + step - reach, loops)]))), reach, loops)
  return frames.map((_, index) => ({ center: centers[index], position: centers[index].clone().addScaledVector(ways[index], distances[index]) }))
}
