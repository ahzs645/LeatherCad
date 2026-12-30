import { describe, expect, it } from 'vitest'
import type { RgbaImage } from '@atelier/geometry'
import type { Point, TracingOverlay } from '../../cad/cad-types'
import { createDefaultLineTypes } from '../../cad/line-types'
import { parseTracingOverlay } from '../../editor-overlay-parsers'
import { detectOutlines } from '../outline-detection'
import { offsetChain } from '../outline-offset'
import { shapeToPolyline } from '../polygon-ops'
import { stitchRun } from '../stitch-run'
import { newLayer, photoTraceChange, placeBeside, suggestedLineType } from './photo-trace-commit'
import { PhotoTraceSession } from './photo-trace-session'
import { overlayPlacement, placePoint, tracedPathData } from './photo-trace-shapes'
import { DEFAULT_PHOTO_TRACE_SETTINGS, type PhotoSize } from './photo-trace-types'

// A brown panel of 120 × 80 mm with a corner cut off and a hole of 16 mm, on a sheet of A4
// on a dark table, seen at a tilt. Drawn here, so that the true shape is known.
const PHOTO = { width: 1200, height: 900 }
const tilt = { sine: 0.3, cosine: Math.sqrt(1 - 0.09), away: 700, lens: 1900 }
const seen = (p: Point): Point => {
  const depth = tilt.away - (p.y - 105) * tilt.sine
  return { x: 600 + (tilt.lens * (p.x - 148.5)) / depth, y: 450 + (tilt.lens * (p.y - 105) * tilt.cosine) / depth }
}
const flat = (p: Point): Point => {
  const v = (p.y - 450) / tilt.lens
  const y = (v * tilt.away) / (tilt.cosine + v * tilt.sine)
  return { x: 148.5 + ((p.x - 600) * (tilt.away - y * tilt.sine)) / tilt.lens, y: 105 + y }
}
const onPanel = ({ x, y }: Point) => x > 90 && x < 210 && y > 60 && y < 140 && x - 90 + (y - 60) > 25 && Math.hypot(x - 170, y - 100) > 8
const onSheet = ({ x, y }: Point) => x > 0 && x < 297 && y > 0 && y < 210
const TRUE_AREA = 120 * 80 - 25 * 25 / 2

function photograph(): RgbaImage {
  const data = new Uint8ClampedArray(PHOTO.width * PHOTO.height * 4)
  const fine = 3
  for (let y = 0; y < PHOTO.height; y += 1) {
    for (let x = 0; x < PHOTO.width; x += 1) {
      let light = [0, 0, 0]
      for (let k = 0; k < fine * fine; k += 1) {
        const p = flat({ x: x + ((k % fine) + 0.5) / fine, y: y + (Math.floor(k / fine) + 0.5) / fine })
        const colour = onPanel(p) ? [0.24, 0.1, 0.035] : onSheet(p) ? [0.8, 0.79, 0.75] : [0.05, 0.045, 0.04]
        light = light.map((sum, c) => sum + colour[c] / (fine * fine))
      }
      light.forEach((value, c) => {
        data[(y * PHOTO.width + x) * 4 + c] = 255 * value ** (1 / 2.2)
      })
      data[(y * PHOTO.width + x) * 4 + 3] = 255
    }
  }
  return { ...PHOTO, data }
}

const session = new PhotoTraceSession(photograph(), { ...PHOTO, shrink: 1 })
const corners = [{ x: 0, y: 0 }, { x: 297, y: 0 }, { x: 297, y: 210 }, { x: 0, y: 210 }].map(seen)
const sheet = { kind: 'corners', corners, widthMm: 297, heightMm: 210 } satisfies PhotoSize
const inside = { x: 4, y: 4, width: 289, height: 202 }
const lineTypes = createDefaultLineTypes()
const cut = lineTypes.find((type) => type.role === 'cut')!.id
const trace = (settings = {}, area = inside, size: PhotoSize = sheet) => session.trace({ size, area, settings: { ...DEFAULT_PHOTO_TRACE_SETTINGS, ...settings } })

describe('from a photo to shapes', () => {
  it('traces a tilted panel at its real size, in the shapes it is made of', () => {
    const { paths, dark, mmPerPixel } = trace()
    expect(dark).toBe(true)
    expect(mmPerPixel).toBeGreaterThan(0.3)
    expect(paths.map((path) => path.circle ? 'circle' : path.pieces.map((piece) => piece.kind).join())).toEqual(['line,line,line,line,line', 'circle'])
    expect(paths[1].circle!.radius).toBeCloseTo(8, 1)
    const ends = paths[0].pieces.map((piece) => piece.from)
    for (const corner of [{ x: 115, y: 60 }, { x: 210, y: 60 }, { x: 210, y: 140 }, { x: 90, y: 140 }, { x: 90, y: 85 }]) {
      expect(Math.min(...ends.map((p) => Math.hypot(p.x - corner.x, p.y - corner.y)))).toBeLessThan(0.1)
    }
  }, 20000)

  it('puts corners picked by eye on the edges of the sheet', () => {
    const found = session.snap(corners.map((p, k) => ({ x: p.x + [6, -7, 5, -6][k], y: p.y + [5, 6, -7, -4][k] })))
    expect(found.found).toEqual([true, true, true, true])
    found.corners.forEach((p, k) => expect(Math.hypot(p.x - corners[k].x, p.y - corners[k].y)).toBeLessThan(0.3))
  })

  it('leaves the sheet out of the whole photo, unless it is asked for', () => {
    const { area } = session.view(sheet)
    const without = trace({}, area)
    expect(without.skippedReference).toBe(true)
    const biggest = (result: ReturnType<typeof trace>) => Math.max(0, ...result.paths.filter((path) => !path.circle).map((path) => Math.max(...path.pieces.map((piece) => piece.from.x)) - Math.min(...path.pieces.map((piece) => piece.from.x))))
    expect(biggest(without)).toBeLessThan(130)
    expect(biggest(trace({ skipReference: false }, area))).toBeCloseTo(297, 0)
  }, 20000)

  it('leaves holes out when they are not wanted, and says so when the part is cut off', () => {
    expect(trace({ holes: false }).paths).toHaveLength(1)
    const cropped = trace({}, { ...inside, width: 150 })
    expect(cropped.paths.some((path) => path.touchesBorder)).toBe(true)
  }, 20000)

  it('makes closed outlines that can be offset, stitched and used as pieces', () => {
    const { paths } = trace()
    const change = photoTraceChange({
      paths, area: inside, layerId: 'layer', lineTypeId: cut, overlays: [], source: null, keepsOverlay: false, mmPerPixel: 0,
      picture: null, placement: placeBeside(inside, { maxX: 500, minY: 10 }),
    })
    expect(change.shapes.map((shape) => shape.type)).toEqual(['line', 'line', 'line', 'line', 'line', 'ellipse'])
    const sides = change.shapes.filter((shape) => shape.type === 'line')
    sides.forEach((side, k) => expect(sides[(k + 1) % sides.length].start).toEqual(side.end))
    const [outline, hole] = detectOutlines(change.shapes, lineTypes).sort((a, b) => Math.abs(b.area) - Math.abs(a.area))
    expect(outline.isClosed && hole.isClosed).toBe(true)
    expect(Math.abs(Math.abs(outline.area) / TRUE_AREA - 1)).toBeLessThan(0.002)
    const xs = outline.polygon.map((p) => p.x)
    // To the right of the drawing, clear of it.
    expect(Math.min(...xs)).toBeGreaterThan(520)
    const allowance = offsetChain(outline, change.shapes, 3, -1, { layerId: 'layer', lineTypeId: cut })!
    expect(allowance.closed).toBe(true)
    expect(allowance.created).toHaveLength(5)
    const stitches = stitchRun(outline, change.shapes, { pitchMm: 4, spacing: 'fit', count: 20, corners: true }, { holeType: 'round', diameterMm: 1 })!
    expect(stitches.lengthMm).toBeCloseTo(120 + 80 + 95 + 55 + Math.hypot(25, 25), 0)
  }, 20000)

  it('keeps the straightened photo exactly under the lines, and that survives a save', () => {
    const { paths } = trace()
    const kept = session.picture(sheet, inside, 200_000)
    const tilted: TracingOverlay = { id: 'old', name: 'old', kind: 'image', sourceUrl: 'data:,', visible: true, locked: true, opacity: 1, scale: 1, rotationDeg: 0, offsetX: 0, offsetY: 0, width: 1200, height: 900 }
    const change = photoTraceChange({
      paths, area: inside, layerId: 'layer', lineTypeId: cut, overlays: [tilted], source: tilted, keepsOverlay: false, mmPerPixel: 0,
      picture: { name: 'panel', sourceUrl: 'data:image/jpeg;base64,AA==', width: kept.picture.width, height: kept.picture.height, mmPerPixel: kept.mmPerPixel },
      placement: placeBeside(inside, null),
    })
    expect(change.overlays.map((overlay) => overlay.visible)).toEqual([true, false])
    const overlay = parseTracingOverlay(JSON.parse(JSON.stringify(change.overlays[0])))!
    expect(change.activeOverlayId).toBe(overlay.id)
    // Half way out from the hole to its edge the picture is paper, and half as far again outside it, leather.
    const circle = change.shapes.find((shape) => shape.type === 'ellipse')!
    if (circle.type !== 'ellipse') return
    const redAt = (p: Point) => {
      const x = Math.floor((p.x - overlay.offsetX) / overlay.scale + overlay.width / 2)
      const y = Math.floor((p.y - overlay.offsetY) / overlay.scale + overlay.height / 2)
      return kept.picture.data[(y * overlay.width + x) * 4]
    }
    for (let k = 0; k < 8; k += 1) {
      const at = (radius: number) => ({ x: circle.center.x + radius * Math.cos(k), y: circle.center.y + radius * Math.sin(k) })
      expect(redAt(at(7))).toBeGreaterThan(200)
      expect(redAt(at(9.2))).toBeLessThan(160)
    }
  }, 20000)

  it('lays lines over a turned tracing that is already in the drawing, and sets it to its real size', () => {
    const overlay: TracingOverlay = { id: 'scan', name: 'scan', kind: 'image', sourceUrl: 'data:,', visible: true, locked: true, opacity: 1, scale: 1, rotationDeg: 90, offsetX: 50, offsetY: 20, width: 1200, height: 900 }
    const size: PhotoSize = { kind: 'scale', mmPerPixel: 0.02 }
    const change = photoTraceChange({
      paths: trace({}, { x: 0, y: 0, width: 24, height: 18 }, size).paths, area: { x: 0, y: 0, width: 24, height: 18 }, layerId: 'layer', lineTypeId: cut,
      overlays: [overlay], source: overlay, keepsOverlay: true, mmPerPixel: 0.02, picture: null, placement: placeBeside(inside, null),
    })
    expect(change.overlays).toHaveLength(1)
    expect(change.overlays[0]).toMatchObject({ id: 'scan', scale: 0.02, dpi: 1270, rotationDeg: 90, offsetX: 50, offsetY: 20 })
    // Finer than a tracing could be before; a reopened drawing has to keep it.
    expect(parseTracingOverlay(change.overlays[0])!.scale).toBe(0.02)
    // The top left pixel of a picture turned a quarter to the right is at the top right.
    const topLeft = placePoint({ x: 0, y: 0 }, overlayPlacement(overlay, 0.02))
    expect(topLeft.x).toBeCloseTo(59)
    expect(topLeft.y).toBeCloseTo(8)
  }, 20000)

  it('draws the preview in the shapes that will be made', () => {
    const half = Math.SQRT1_2 * 10
    const arc = (mid: Point) => tracedPathData({
      closed: false, circle: null, hole: false, touchesBorder: false, maxError: 0, maxErrorAt: { x: 0, y: 0 },
      pieces: [{ kind: 'arc', from: { x: 10, y: 0 }, mid, to: { x: 0, y: 10 }, center: { x: 0, y: 0 }, radius: 10 }],
    })
    expect(arc({ x: half, y: half })).toBe('M10 0A10 10 0 0 1 0 10')
    expect(arc({ x: -half, y: -half })).toBe('M10 0A10 10 0 1 0 0 10')
    expect(shapeToPolyline({ id: 'a', type: 'arc', layerId: 'l', lineTypeId: 't', start: { x: 10, y: 0 }, mid: { x: -half, y: -half }, end: { x: 0, y: 10 } }).some((p) => p.x < -9)).toBe(true)
  })

  it('cuts outlines and keeps the line type in use for drawn lines', () => {
    const fold = lineTypes.find((type) => type.role !== 'cut')!.id
    expect(suggestedLineType('outline', lineTypes, fold)).toBe(cut)
    expect(suggestedLineType('lines', lineTypes, fold)).toBe(fold)
    expect(newLayer([{ id: 'a', name: 'a', visible: true, locked: false, stackLevel: 4 }], 'panel')).toMatchObject({ name: 'panel', stackLevel: 5, locked: false })
  })
})
