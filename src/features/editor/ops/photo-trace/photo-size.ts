import { applyHomography, homographyFromQuads, invertHomography, isConvexQuad, rectangleAspect, type Homography } from '@atelier/geometry'
import type { Point } from '../../cad/cad-types'
import type { FlatArea, PhotoSize } from './photo-trace-types'

export const MM_PER_INCH = 25.4

/** Flat things most people have at hand, long side first. */
export const KNOWN_SHEETS = [
  { id: 'a4', label: 'A4 sheet (297 × 210 mm)', longMm: 297, shortMm: 210 },
  { id: 'letter', label: 'Letter sheet (11 × 8.5 in)', longMm: 279.4, shortMm: 215.9 },
  { id: 'card', label: 'Bank card (85.6 × 54 mm)', longMm: 85.6, shortMm: 53.98 },
] as const

/** Going round from the top left, whichever order the corners were left in, so that nothing comes out mirrored. */
export function orderCorners(corners: readonly Point[]): Point[] {
  const middle = {
    x: corners.reduce((sum, p) => sum + p.x, 0) / corners.length,
    y: corners.reduce((sum, p) => sum + p.y, 0) / corners.length,
  }
  const round = [...corners].sort((a, b) => Math.atan2(a.y - middle.y, a.x - middle.x) - Math.atan2(b.y - middle.y, b.x - middle.x))
  const first = round.reduce((best, p, k) => (p.x + p.y < round[best].x + round[best].y ? k : best), 0)
  return [...round.slice(first), ...round.slice(0, first)]
}

/** Which way round a sheet lies, judged by its shape once the camera's tilt is allowed for. */
export function sheetLiesWide(corners: readonly Point[], photoWidth: number, photoHeight: number): boolean {
  const aspect = rectangleAspect(corners, photoWidth, photoHeight)
  if (aspect !== null) return aspect >= 1
  const side = (a: number, b: number) => Math.hypot(corners[b].x - corners[a].x, corners[b].y - corners[a].y)
  return side(0, 1) + side(2, 3) >= side(1, 2) + side(3, 0)
}

/** How far the corners are from the shape that was named: 1 is a match, 1.2 is a fifth too wide. Null when it cannot be told. */
export function shapeMismatch(size: Extract<PhotoSize, { kind: 'corners' }>, photoWidth: number, photoHeight: number): number | null {
  const aspect = rectangleAspect(size.corners, photoWidth, photoHeight)
  return aspect === null ? null : aspect / (size.widthMm / size.heightMm)
}

export type SizeProblem = 'too-close' | 'no-length' | 'not-four-corners'

export function sizeProblem(size: PhotoSize): SizeProblem | null {
  if (size.kind === 'scale') return size.mmPerPixel > 0 && Number.isFinite(size.mmPerPixel) ? null : 'no-length'
  if (size.kind === 'distance') {
    if (!(size.mm > 0)) return 'no-length'
    return Math.hypot(size.to.x - size.from.x, size.to.y - size.from.y) < 10 ? 'too-close' : null
  }
  if (!(size.widthMm > 0 && size.heightMm > 0)) return 'no-length'
  return isConvexQuad(size.corners) ? null : 'not-four-corners'
}

/** From millimetres on the flat picture to pixels of the photo. Null when the size does not say. */
export function flatToPhoto(size: PhotoSize): Homography | null {
  if (sizeProblem(size)) return null
  if (size.kind === 'corners') {
    const { widthMm: w, heightMm: h } = size
    return homographyFromQuads([{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }], size.corners)
  }
  const pixelsPerMm = size.kind === 'scale' ? 1 / size.mmPerPixel : Math.hypot(size.to.x - size.from.x, size.to.y - size.from.y) / size.mm
  return [pixelsPerMm, 0, 0, 0, pixelsPerMm, 0, 0, 0, 1]
}

/** How many photo pixels a millimetre takes at a place on the flat picture, in its poorer direction. */
export function pixelsPerMmAt(toPhoto: Homography, at: Point): number {
  const here = applyHomography(toPhoto, at)
  const right = applyHomography(toPhoto, { x: at.x + 0.5, y: at.y })
  const down = applyHomography(toPhoto, { x: at.x, y: at.y + 0.5 })
  return 2 * Math.min(Math.hypot(right.x - here.x, right.y - here.y), Math.hypot(down.x - here.x, down.y - here.y))
}

/**
 * The part of the plane the photo shows well enough to use. A tilted photo runs off
 * to the horizon, so this stops where things are three times smaller than on the sheet.
 */
export function usableArea(size: PhotoSize, toPhoto: Homography, photoWidth: number, photoHeight: number): FlatArea {
  if (size.kind !== 'corners') return { x: 0, y: 0, width: photoWidth / toPhoto[0], height: photoHeight / toPhoto[4] }
  const back = invertHomography(toPhoto)
  let left = 0
  let top = 0
  let right = size.widthMm
  let bottom = size.heightMm
  if (back) {
    const best = pixelsPerMmAt(toPhoto, { x: right / 2, y: bottom / 2 })
    const depthAt = (p: Point) => toPhoto[6] * p.x + toPhoto[7] * p.y + toPhoto[8]
    const depthSign = Math.sign(depthAt({ x: right / 2, y: bottom / 2 }))
    const steps = 40
    for (let i = 0; i <= steps; i += 1) {
      for (let j = 0; j <= steps; j += 1) {
        const p = applyHomography(back, { x: (photoWidth * i) / steps, y: (photoHeight * j) / steps })
        if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || Math.sign(depthAt(p)) !== depthSign) continue
        if (pixelsPerMmAt(toPhoto, p) < best / 3) continue
        left = Math.min(left, p.x)
        right = Math.max(right, p.x)
        top = Math.min(top, p.y)
        bottom = Math.max(bottom, p.y)
      }
    }
  }
  return { x: left, y: top, width: right - left, height: bottom - top }
}

/** The corners of the photo on the flat picture; past them there is nothing to see. Null when it runs off to the horizon. */
export function photoOnFlat(size: PhotoSize, photoWidth: number, photoHeight: number): Point[] | null {
  const toPhoto = flatToPhoto(size)
  const back = toPhoto && invertHomography(toPhoto)
  if (!toPhoto || !back) return null
  const corners = [{ x: 0, y: 0 }, { x: photoWidth, y: 0 }, { x: photoWidth, y: photoHeight }, { x: 0, y: photoHeight }].map((p) => applyHomography(back, p))
  const depths = corners.map((p) => Math.sign(toPhoto[6] * p.x + toPhoto[7] * p.y + toPhoto[8]))
  return corners.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)) && depths.every((sign) => sign === depths[0]) && isConvexQuad(corners) ? corners : null
}

/** What part of a length one pixel of slip at each end of a picked distance makes. */
export function distanceSlip(size: Extract<PhotoSize, { kind: 'distance' }>): number {
  return 1 / Math.max(1, Math.hypot(size.to.x - size.from.x, size.to.y - size.from.y))
}

/**
 * The resolution written in a scan. Cameras write 72 or 96 into every photo, which
 * says nothing about size, so only what a scanner would write counts.
 */
export function readScanDpi(bytes: Uint8Array): number | null {
  const dpi = readPngDpi(bytes) ?? readJpegDpi(bytes)
  return dpi !== null && dpi >= 100 && dpi <= 4800 ? Math.round(dpi * 10) / 10 : null
}

function readPngDpi(bytes: Uint8Array): number | null {
  if (bytes[0] !== 0x89 || bytes[1] !== 0x50) return null
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  for (let at = 8; at + 12 <= bytes.length;) {
    const length = view.getUint32(at)
    const name = String.fromCharCode(...bytes.subarray(at + 4, at + 8))
    if (name === 'IDAT') return null
    if (name === 'pHYs' && length === 9 && at + 17 <= bytes.length) {
      return bytes[at + 16] === 1 ? view.getUint32(at + 8) * 0.0254 : null
    }
    at += length + 12
  }
  return null
}

function readJpegDpi(bytes: Uint8Array): number | null {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null
  for (let at = 2; at + 16 <= bytes.length && bytes[at] === 0xff;) {
    const marker = bytes[at + 1]
    if (marker === 0xda) return null
    if (marker === 0xe0 && String.fromCharCode(...bytes.subarray(at + 4, at + 8)) === 'JFIF') {
      const across = bytes[at + 12] * 256 + bytes[at + 13]
      if (bytes[at + 11] === 1) return across
      return bytes[at + 11] === 2 ? across * 2.54 : null
    }
    at += 2 + bytes[at + 2] * 256 + bytes[at + 3]
  }
  return null
}
