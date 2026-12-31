import { describe, expect, it } from 'vitest'
import { spine, walletPose } from './preview-pose'

describe('Rounded wallet folds', () => {
  it('registers closed snaps and meets the crease-to-crease rise for different stack heights', () => {
    for (const height of [1, 3, 8, 20]) {
      const section = spine(80, 80 + height, 1, 4)
      const mark = section.at(132 + height, 0.25)
      expect(mark.along).toBeCloseTo(28)
      expect(mark.height).toBeCloseTo(height - 0.25)
      expect(mark.angle).toBeCloseTo(Math.PI)
    }
  })
  it('preserves neutral length and sheet gauge throughout opening', () => {
    for (const closed of [0, 0.05, 0.5, 0.92, 1]) {
      const section = spine(40, 55, closed, 3)
      let sum = 0
      let previous = section.at(30, 0)
      for (let i = 1; i <= 4000; i++) {
        const s = 30 + i / 100
        const p = section.at(s, 0)
        sum += Math.hypot(p.height - previous.height, p.along - previous.along)
        previous = p
      }
      expect(sum).toBeCloseTo(40, 4)
      for (const s of section.cuts) {
        const a = section.at(s, -0.6)
        const b = section.at(s, 0.6)
        expect(Math.hypot(a.along - b.along, a.height - b.height)).toBeCloseTo(1.2)
      }
    }
  })
  it('releases both outer leaves before moving the pouch and page', () => {
    expect(walletPose({ open: 0.5, page: 1, pocket: 1 })).toEqual({ open: 0.5, page: 0, pocket: 0, explode: 0 })
    expect(walletPose({ open: 1, page: 1, pocket: 1 }).pocket).toBeCloseTo(1)
  })
})
