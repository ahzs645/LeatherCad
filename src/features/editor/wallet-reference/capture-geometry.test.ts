import { describe, expect, it, vi } from 'vitest'
import type { Point } from '../cad/cad-types'
import { calibrateReference, designGuide, measureReference, referenceGrid, type ReferenceScale } from './capture-geometry'
import { referenceKind, sourceName, stillDimensions, swatchAt } from './capture-files'

const scale: ReferenceScale = {
  method: 'scale',
  knownMm: 85.6,
  knownHeightMm: 53.98,
  points: [{ x: 221, y: 438 }, { x: 526, y: 414 }],
}

describe('wallet measurements', () => {
  it('compares two parallel edges in the trifold reference and reports one-pixel sensitivity', () => {
    const ends = [{ x: 191, y: 441 }, { x: 555, y: 412 }]
    const reading = measureReference(scale, ends)!
    expect(reading.valueMm).toBeCloseTo(102.17, 2)
    expect(reading.sensitivityMm).toBeCloseTo(0.334, 3)
    const larger = (p: Point) => ({ x: 2 * p.x, y: 2 * p.y })
    const doubled = measureReference({ ...scale, points: scale.points.map(larger) }, ends.map(larger))!
    expect(doubled.valueMm).toBeCloseTo(reading.valueMm, 6)
    expect(doubled.sensitivityMm).toBeLessThan(reading.sensitivityMm)
  })

  it('uses both directions for scale and averages pitch over the gaps between holes', () => {
    const reference = { ...scale, knownMm: 100, points: [{ x: 50, y: 50 }, { x: 350, y: 450 }] }
    const ends = [{ x: 0, y: 0 }, { x: 0, y: 160 }]
    expect(measureReference(reference, ends, 10)?.valueMm).toBeCloseTo(3.2)
    expect(measureReference(reference, ends, 0)).toBeNull()
    expect(measureReference(reference, ends, 1.5)).toBeNull()
  })

  it('corrects perspective outside the reference and reprojects a target at the right distance', () => {
    // Independent pinhole camera. A 100 mm square projects to a trapezoid.
    const seen = (x: number, y: number) => ({
      x: 400 + (4 * x - 200) / (1 + y / 200),
      y: 150 + 4 * y / (1 + y / 200),
    })
    const plane: ReferenceScale = {
      method: 'plane', knownMm: 100, knownHeightMm: 100,
      points: [seen(0, 0), seen(100, 0), seen(100, 100), seen(0, 100)],
    }
    const ends = [seen(-10, 10), seen(80, 130)]
    expect(measureReference(plane, ends)?.valueMm).toBeCloseTo(150, 6)
    const projection = calibrateReference(plane).projection!
    expect(referenceGrid(projection)).toHaveLength(6)
    const mid = designGuide(projection, ends, 75)!
    expect(mid.x).toBeCloseTo(seen(35, 70).x, 6)
    expect(mid.y).toBeCloseTo(seen(35, 70).y, 6)
    expect(measureReference(plane, [ends[0], { x: 200, y: 950 }])).toBeNull()
    expect(measureReference(plane, [ends[0], { x: 200, y: 990 }])).toBeNull()
    expect(designGuide(projection, ends.reverse(), 1000)).toBeNull()
  })

  it('refuses crossed, missing, tiny, nonfinite, or invalid calibration marks', () => {
    const ends = [{ x: 10, y: 30 }, { x: 100, y: 30 }]
    const crossed = [{ x: 0, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }, { x: 100, y: 0 }]
    expect(measureReference({ ...scale, method: 'plane', points: crossed }, ends)).toBeNull()
    expect(measureReference({ ...scale, points: [{ x: 0, y: 0 }, { x: 1, y: 0 }] }, ends)).toBeNull()
    expect(measureReference({ ...scale, points: [] }, ends)).toBeNull()
    expect(measureReference({ ...scale, points: [ends[0], { x: Infinity, y: 0 }] }, ends)).toBeNull()
    for (const knownMm of [0, -1, Number.NaN, 100001, Number.POSITIVE_INFINITY]) {
      expect(measureReference({ ...scale, knownMm }, ends)).toBeNull()
    }
    expect(measureReference(scale, [])).toBeNull()
    expect(measureReference(scale, [ends[0], ends[0]])).toBeNull()
  })
})

describe('local capture inputs', () => {
  it('samples one pixel or averages a patch clipped to the frame, without darkening the edge', () => {
    const getImageData = vi.fn((_x: number, _y: number, w: number, h: number) => {
      const data = new Uint8ClampedArray(w * h * 4)
      data.set([255, 9, 72, 255])
      return { data } as ImageData
    })
    const image = { width: 400, height: 225 }
    expect(swatchAt({ getImageData }, image, { x: 400, y: 0 }, 1)).toEqual('#ff0948')
    expect(getImageData).toHaveBeenLastCalledWith(399, 0, 1, 1)
    expect(swatchAt({ getImageData }, image, { x: 0, y: 0 }, 5)).toEqual('#1c0108')
    expect(getImageData).toHaveBeenLastCalledWith(0, 0, 3, 3)
  })

  it('classifies local media with a missing MIME type and declines unrelated files', () => {
    expect(referenceKind({ name: 'example.MP4', type: '' })).toBe('video')
    expect(referenceKind({ name: 'example', type: 'video/webm' })).toBe('video')
    expect(referenceKind({ name: 'example.JPG', type: '' })).toBe('image')
    expect(referenceKind({ name: 'example.txt', type: 'text/plain' })).toBeNull()
  })

  it('only keeps a short, clean filename in exported data', () => {
    expect(sourceName('folder\\sample\n.mp4')).toBe('sample.mp4')
    const name = sourceName('/data/' + '長いファイル名'.repeat(50) + '🤎.mp4')
    expect(name).toHaveLength(128)
    expect(name.endsWith('🤎.mp4')).toBe(true)
    expect(sourceName('')).toBe('Reference')
  })

  it('bounds the working image and keeps common portrait dimensions unchanged', () => {
    expect(stillDimensions(720, 1280)).toEqual({ width: 720, height: 1280 })
    expect(stillDimensions(8000, 8000)).toEqual({ width: 2000, height: 2000 })
    expect(stillDimensions(16400, 100)?.width).toBe(4096)
    expect(stillDimensions(0, 0)).toBeNull()
  })
})
