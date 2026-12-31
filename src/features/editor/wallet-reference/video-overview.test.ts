import { describe, expect, it } from 'vitest'
import { edgeScore, sampleWindows } from './video-overview'

describe('local video overview', () => {
  it('samples within the clip and limits seeks even on long inputs', () => {
    for (const duration of [0.14, 1, 3, 6.3, 19, 7200]) {
      const windows = sampleWindows(duration)
      const times = windows.flat()
      expect(windows.length).toBeLessThanOrEqual(8)
      expect(times).toHaveLength(3 * windows.length)
      expect(times).toEqual([...new Set(times)].sort((a, b) => a - b))
      expect(times[0]).toBeGreaterThan(0)
      expect(times.at(-1)).toBeLessThan(duration)
      expect(times.at(-1)).toBeGreaterThan(duration * 0.8)
    }
    for (const length of [NaN, Infinity, 0, -2]) expect(sampleWindows(length)).toEqual([])
  })

  it('ranks a crisp edge ahead of a gradual gradient or a uniform field', () => {
    function score(luma: (x: number) => number) {
      const data = new Uint8ClampedArray(20 * 20 * 4)
      for (let i = 0; i < 400; i++) data.fill(luma(i % 20), i * 4, i * 4 + 3)
      return edgeScore({ width: 20, height: 20, data })
    }
    expect(score(() => 255)).toBe(0)
    expect(score(x => x < 10 ? 0 : 255)).toBeGreaterThan(score(x => (x - 6) * 32))
  })
})
