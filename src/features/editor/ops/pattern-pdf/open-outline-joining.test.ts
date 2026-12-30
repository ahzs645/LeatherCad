import { describe, expect, it } from 'vitest'

import type { Point } from '../../cad/cad-types'
import { joinOpenOutlines } from './open-outline-joining'
import { separatePatternPaths } from './pattern-separation'
import type { PdfVectorPath } from './pdf-vector-paths'

let count = 0
const line = (x1: number, y1: number, x2: number, y2: number): PdfVectorPath => {
  const [from, to]: Point[] = [{ x: x1, y: y1 }, { x: x2, y: y2 }]
  return { id: `line-${count += 1}`, paint: 'stroke', strokeColor: null, fillColor: null, subpaths: [{ segments: [{ kind: 'line', from, to }], polyline: [from, to], closed: false }] }
}

describe('outlines drawn stroke by stroke', () => {
  it('go together over small gaps, whichever way each side was drawn', () => {
    const paths = joinOpenOutlines([line(0, 0, 100, 0), line(100.04, 60, 100, 0.03), line(99.98, 60, 0, 60.02), line(0, 0.02, 0, 60)])
    expect(paths).toHaveLength(1)
    const [{ closed, segments, polyline }] = paths[0].subpaths
    expect(closed).toBe(true)
    segments.forEach((segment, index) => expect(segment.to).toEqual(segments[(index + 1) % 4].from))
    expect(polyline[0]).toEqual(polyline.at(-1))
    expect(separatePatternPaths(paths).pieces[0].outline.areaMm2).toBeCloseTo(6000, -1)
  })

  it('takes a side drawn as strokes that run over each other as one', () => {
    const paths = joinOpenOutlines([
      line(0, 0, 100, 0), line(100, 0, 100, 60), line(100, 60, 0, 60),
      line(0, 0, 0, 25), line(0, 45, 0, 60), line(0, 20, 0, 50),
    ])
    expect(paths).toHaveLength(1)
    expect(paths[0].subpaths[0].segments).toHaveLength(4)
  })

  it('leaves dashes, open runs and shared edges as they are', () => {
    const dashes = [line(0, 0, 5, 0), line(8, 0, 13, 0), line(16, 0, 21, 0)]
    expect(joinOpenOutlines(dashes)).toBe(dashes)
    const open = [line(0, 0, 100, 0), line(100, 0, 100, 60), line(100, 60, 0, 60)]
    expect(joinOpenOutlines(open)).toBe(open)
    const shared = [line(0, 0, 50, 0), line(50, 0, 50, 50), line(50, 50, 0, 50), line(0, 50, 0, 0), line(50, 0, 100, 0), line(100, 0, 100, 50), line(100, 50, 50, 50)]
    expect(joinOpenOutlines(shared)).toBe(shared)
  })
})
