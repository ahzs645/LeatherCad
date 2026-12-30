import { describe, expect, it } from 'vitest'
import { applyHomography } from '@atelier/geometry'
import { distanceSlip, flatToPhoto, orderCorners, photoOnFlat, readScanDpi, shapeMismatch, sheetLiesWide, sizeProblem, usableArea } from './photo-size'
import type { PhotoSize } from './photo-trace-types'

// An A4 sheet lying wide, seen at a tilt by a camera at (0, -260, 700) mm looking at its middle.
const PHOTO = { width: 1600, height: 1200 }
function look(p: { x: number; y: number }) {
  const [x, y] = [p.x - 148.5, p.y - 105]
  const length = Math.hypot(260, 700)
  const depth = length - (y * 260) / length
  return { x: 800 + (1500 * x) / depth, y: 600 + (1500 * y * 700) / length / depth }
}
const corners = [{ x: 0, y: 0 }, { x: 297, y: 0 }, { x: 297, y: 210 }, { x: 0, y: 210 }].map(look)
const sheet: Extract<PhotoSize, { kind: 'corners' }> = { kind: 'corners', corners, widthMm: 297, heightMm: 210 }

describe('the size of what is in a photo', () => {
  it('takes corners in any order, starting at the top left and never mirrored', () => {
    expect(orderCorners([corners[2], corners[0], corners[3], corners[1]])).toEqual(corners)
  })

  it('tells which way a sheet lies, and when it is not the sheet that was named', () => {
    expect(sheetLiesWide(corners, PHOTO.width, PHOTO.height)).toBe(true)
    // Tilted one way only, the lens has to be guessed, which leaves a percent or two open.
    expect(Math.abs(shapeMismatch(sheet, PHOTO.width, PHOTO.height)! - 1)).toBeLessThan(0.03)
    expect(shapeMismatch({ ...sheet, widthMm: 85.6, heightMm: 53.98 }, PHOTO.width, PHOTO.height)).toBeLessThan(0.93)
  })

  it('puts every place on the sheet where it is seen', () => {
    const toPhoto = flatToPhoto(sheet)!
    for (const p of [{ x: 40, y: 30 }, { x: 250, y: 190 }, { x: 148.5, y: 105 }]) {
      const seen = applyHomography(toPhoto, p)
      expect(seen.x).toBeCloseTo(look(p).x, 6)
      expect(seen.y).toBeCloseTo(look(p).y, 6)
    }
  })

  it('shows the table round the sheet but not the way to the horizon', () => {
    const area = usableArea(sheet, flatToPhoto(sheet)!, PHOTO.width, PHOTO.height)
    expect(area.x).toBeLessThan(-50)
    expect(area.x + area.width).toBeGreaterThan(347)
    expect(area.width).toBeLessThan(2000)
    const seen = photoOnFlat(sheet, PHOTO.width, PHOTO.height)!
    expect(applyHomography(flatToPhoto(sheet)!, seen[2]).x).toBeCloseTo(PHOTO.width, 6)
  })

  it('says what is wrong with a size', () => {
    expect(sizeProblem(sheet)).toBeNull()
    expect(sizeProblem({ ...sheet, corners: [corners[0], corners[1], { x: 800, y: 400 }, corners[3]] })).toBe('not-four-corners')
    expect(sizeProblem({ ...sheet, widthMm: Number.NaN })).toBe('no-length')
    expect(sizeProblem({ kind: 'distance', from: { x: 5, y: 5 }, to: { x: 8, y: 5 }, mm: 100 })).toBe('too-close')
    expect(sizeProblem({ kind: 'distance', from: { x: 5, y: 5 }, to: { x: 505, y: 5 }, mm: 0 })).toBe('no-length')
    expect(sizeProblem({ kind: 'scale', mmPerPixel: Number.NaN })).toBe('no-length')
    expect(distanceSlip({ kind: 'distance', from: { x: 0, y: 0 }, to: { x: 500, y: 0 }, mm: 100 })).toBeCloseTo(0.002)
  })

  it('reads the resolution of a scan, and does not believe a camera', () => {
    const jpeg = (unit: number, density: number) => new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, unit, density >> 8, density & 255, density >> 8, density & 255, 0, 0])
    expect(readScanDpi(jpeg(1, 300))).toBe(300)
    expect(readScanDpi(jpeg(2, 118))).toBeCloseTo(299.7, 1)
    expect(readScanDpi(jpeg(1, 72))).toBeNull()
    expect(readScanDpi(jpeg(0, 300))).toBeNull()
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, 0, 0, 0, 9, 0x70, 0x48, 0x59, 0x73, 0, 0, 0x2e, 0x23, 0, 0, 0x2e, 0x23, 1, 0, 0, 0, 0])
    expect(readScanDpi(png)).toBeCloseTo(300, 0)
    expect(readScanDpi(new Uint8Array([1, 2, 3]))).toBeNull()
  })
})
