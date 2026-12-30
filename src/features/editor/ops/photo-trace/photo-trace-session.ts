import {
  separateObject,
  separateStrokes,
  snapQuad,
  traceOutlines,
  traceStrokes,
  warpImage,
  type Homography,
  type RgbaImage,
  type SeparatedImage,
  type TracedPath,
} from '@atelier/geometry'
import type { Point } from '../../cad/cad-types'
import { flatToPhoto, pixelsPerMmAt, usableArea } from './photo-size'
import type { FlatArea, FlatView, LoadedPhoto, PhotoSize, PhotoTraceRequest, PhotoTraceResult } from './photo-trace-types'

/**
 * How many pixels the tracing works on. Edges are found to a tenth of a pixel or so, so
 * over a sheet of A4 this is far finer than the leather can be cut; more only takes longer.
 */
export const WORKING_PIXELS = 3_200_000
const VIEW_PIXELS = 1_600_000

/** Keeps the last answer to a question, for as long as the same one is asked. */
function remember<Result>() {
  let key = ''
  let last: Result | null = null
  return (nextKey: string, work: () => Result): Result => {
    if (last === null || nextKey !== key) {
      last = work()
      key = nextKey
    }
    return last
  }
}

/** One photo and the stages it goes through. Each stage is redone only when what it depends on changes. */
export class PhotoTraceSession {
  private readonly photo: RgbaImage
  private readonly loaded: LoadedPhoto
  private readonly flat = remember<{ picture: RgbaImage; mmPerPixel: number }>()
  private readonly separated = remember<SeparatedImage>()

  constructor(photo: RgbaImage, loaded: LoadedPhoto) {
    this.photo = photo
    this.loaded = loaded
  }

  /** From flat millimetres to the pixels that were kept. */
  private projection(size: PhotoSize): Homography {
    const h = flatToPhoto(size)
    if (!h) throw new Error('The size of the photo is not known yet')
    const k = 1 / this.loaded.shrink
    return [h[0] * k, h[1] * k, h[2] * k, h[3] * k, h[4] * k, h[5] * k, h[6], h[7], h[8]]
  }

  private straighten(size: PhotoSize, area: FlatArea, mostPixels: number): { picture: RgbaImage; mmPerPixel: number } {
    const toPhoto = this.projection(size)
    // As fine as the photo is in the middle, and no finer; coarser when that would be too much to work on.
    const own = 1 / pixelsPerMmAt(toPhoto, { x: area.x + area.width / 2, y: area.y + area.height / 2 })
    const mm = Math.max(own, Math.sqrt((area.width * area.height) / mostPixels))
    const [a, b, c, d, e, f, g, h, i] = toPhoto
    const fromPixel: Homography = [
      a * mm, b * mm, a * area.x + b * area.y + c,
      d * mm, e * mm, d * area.x + e * area.y + f,
      g * mm, h * mm, g * area.x + h * area.y + i,
    ]
    const width = Math.max(8, Math.round(area.width / mm))
    const height = Math.max(8, Math.round(area.height / mm))
    return { picture: warpImage(this.photo, fromPixel, width, height), mmPerPixel: mm }
  }

  /** The whole usable photo, laid flat, for looking at and choosing a part of. */
  view(size: PhotoSize): FlatView {
    const area = usableArea(size, flatToPhoto(size)!, this.loaded.width, this.loaded.height)
    return { area, picture: this.straighten(size, area, VIEW_PIXELS).picture }
  }

  /** A part of the photo, laid flat, to keep in the drawing. */
  picture(size: PhotoSize, area: FlatArea, mostPixels: number): { picture: RgbaImage; mmPerPixel: number } {
    return this.straighten(size, area, mostPixels)
  }

  /** Corners picked by eye, moved onto the edges of the sheet they are on. */
  snap(corners: readonly Point[]): { corners: Point[]; found: boolean[] } {
    const { shrink } = this.loaded
    const reach = Math.max(8, Math.min(60, Math.hypot(this.photo.width, this.photo.height) * 0.012))
    const { corners: snapped, found } = snapQuad(this.photo, corners.map((p) => ({ x: p.x / shrink, y: p.y / shrink })), reach)
    return { corners: snapped.map((p) => ({ x: p.x * shrink, y: p.y * shrink })), found }
  }

  trace({ size, area, settings }: PhotoTraceRequest): PhotoTraceResult {
    const { mode, dark, signal, evenLight } = settings
    const flatKey = JSON.stringify([size, area])
    const { picture, mmPerPixel } = this.flat(flatKey, () => this.straighten(size, area, WORKING_PIXELS))
    const parted = this.separated(flatKey + JSON.stringify([mode, evenLight, mode === 'outline' ? [dark, signal] : null]), () =>
      mode === 'outline' ? separateObject(picture, { signal, dark, evenLight }) : separateStrokes(picture, { evenLight }))
    const options = {
      level: settings.level,
      unitsPerPixel: mmPerPixel,
      tolerance: settings.toleranceMm,
      minSize: settings.speckMm,
      // Ends closer than half a millimetre are taken for one point elsewhere, so nothing may be that short.
      minLength: Math.max(1, settings.toleranceMm * 2),
    }
    const traced = mode === 'outline'
      ? { ...traceOutlines(parted.field, { ...options, holes: settings.holes, edges: picture, blur: parted.blur }), strokeWidth: 0 }
      : traceStrokes(parted.field, { ...options, joinGap: settings.gapMm })
    const moved = traced.paths.map((path) => movePath(path, area))
    const paths = size.kind === 'corners' && settings.skipReference
      ? moved.filter((path) => !isReference(path, size.widthMm, size.heightMm))
      : moved
    return {
      paths,
      specks: traced.specks,
      leftOut: traced.leftOut,
      skippedReference: paths.length < moved.length,
      mmPerPixel,
      dark: parted.dark,
      signal: parted.signal,
      clarity: parted.clarity,
      strokeWidthMm: traced.strokeWidth,
    }
  }
}

function movePath(path: TracedPath, by: Point): TracedPath {
  const move = (p: Point): Point => ({ x: p.x + by.x, y: p.y + by.y })
  return {
    ...path,
    maxErrorAt: move(path.maxErrorAt),
    circle: path.circle && { ...path.circle, center: move(path.circle.center) },
    pieces: path.pieces.map((piece) => {
      const from = move(piece.from)
      const to = move(piece.to)
      if (piece.kind === 'line') return { ...piece, from, to }
      if (piece.kind === 'arc') return { ...piece, from, to, mid: move(piece.mid), center: move(piece.center) }
      return { ...piece, from, to, control1: move(piece.control1), control2: move(piece.control2) }
    }),
  }
}

/** Is this the sheet or card itself, which lies at the origin? */
function isReference(path: TracedPath, width: number, height: number): boolean {
  if (path.circle || !path.closed) return false
  const xs = path.pieces.map((piece) => piece.from.x)
  const ys = path.pieces.map((piece) => piece.from.y)
  const slack = Math.max(1.5, Math.min(width, height) * 0.04)
  return Math.abs(Math.min(...xs)) < slack && Math.abs(Math.min(...ys)) < slack
    && Math.abs(Math.max(...xs) - width) < slack && Math.abs(Math.max(...ys) - height) < slack
}
