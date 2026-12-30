import { describe, expect, it } from 'vitest'
import { pullShare, pullThrough } from './magnet-pull'

const disc = (across: number, thick: number, more = {}) => ({ kind: 'magnet' as const, lengthMm: across, widthMm: across, thicknessMm: thick, ...more })

describe('pull through leather', () => {
  it('is all there on bare metal and falls off with every layer', () => {
    const shares = [0, 0.5, 1, 2, 4].map((gap) => pullShare(disc(12, 2), gap))
    expect(shares[0]).toBe(1)
    shares.slice(1).forEach((share, index) => expect(share).toBeLessThan(shares[index]))
    expect(shares[4]).toBeGreaterThan(0)
  })

  it('counts leather twice where the other half is plain steel', () => {
    expect(pullShare(disc(12, 2), 1, true)).toBeCloseTo(pullShare(disc(12, 2), 2), 6)
  })

  it('gives a square nearly what a disc of the same size keeps, and a slim bar less', () => {
    const [round, square, slim] = [disc(12, 2), disc(12, 2, { outline: 'bar' }), { ...disc(12, 2, { outline: 'bar' }), widthMm: 4 }].map((magnet) => pullShare(magnet, 1))
    expect(Math.abs(square - round)).toBeLessThan(0.06)
    expect(slim).toBeLessThan(square)
  })

  it('takes the weaker of two and says nothing without a figure on steel', () => {
    const product = (pullKgf?: number) => ({ product: { id: 'x', supplier: 's', model: 'm', family: 'Loose magnet', ...(pullKgf ? { pullKgf } : {}) } })
    const both = pullThrough([disc(12, 2, product(1.7)), disc(10, 1, product(0.54))], 1)!
    expect(both.bareKgf).toBe(0.54)
    expect(both.kgf).toBeLessThan(0.54)
    expect(pullThrough([disc(12, 2, product()), disc(12, 2, product(1.7))], 1)).toBeNull()
    expect(pullThrough([disc(12, 2, product(1.7)), disc(12, 1, { ...product(), steel: true })], 1)!.kgf).toBeLessThan(pullThrough([disc(12, 2, product(1.7)), disc(12, 2, product(1.7))], 1)!.kgf)
  })
})
