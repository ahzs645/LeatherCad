import { describe, expect, it } from 'vitest'
import { parseImportedJsonDocument } from '../editor-json-import'
import { walletDocument } from './compile'
import { walletReport } from './report'
import { walletDefaults } from './spec'

describe.each(['trifold', 'book'] as const)('wallet review · %s', (design) => {
  const spec = walletDefaults(design)
  it.each(['right', 'left'] as const)('preserves connections and single-item checks on import, %s side', (hand) => {
    const settings = { ...spec, hand }
    const doc = parseImportedJsonDocument(JSON.stringify(walletDocument(settings))).doc
    const result = walletReport(doc, settings)
    expect(result.errors).toEqual([])
    expect(result.warnings).toEqual([])
    expect(result.counts.snapPairs).toBe(2)
    expect(result.counts.connectedPieces).toBe(design === 'book' ? 12 : 10)
    expect(result.counts.connectedPieces).toBe(result.counts.meshes)
    expect(result.dimensions.openLengthMm).toBe(design === 'book' ? 226.5 : 200)
    expect(result.dimensions.emptyClosedPreviewMm).toEqual(design === 'book' ? [96.03, 85.21, 21.57] : [102, 77.14, 10.57])
    expect(doc.stitchHoles?.every(({ point, angleDeg }) =>
      [point.x, point.y, angleDeg].every((v) => v === Number(v.toFixed(9))))).toBe(true)
    expect(result.pockets.map(({ id }) => id).sort()).toEqual(design === 'book'
      ? ['band-seam', 'bill-seam', 'id-seam'] : ['bill-seam', 'card-seam', 'transit-seam'])
    const bill = result.pockets.find(({ id }) => id === 'bill-seam')
    expect(bill?.items.find(({ longMm }) => longMm === (design === 'book' ? 160 : 154)))
      .toMatchObject({ fits: true, layers: 1, overhangMm: 0 })
    expect(result.boxTest.clears).toBe(true)
    expect(result.emptyClosure.verdict).toBe('flat')
    expect(JSON.parse(JSON.stringify(result))).toEqual(result)
  })

  it('does not count snap-only contact as sewn assembly', () => {
    const doc = walletDocument(spec)
    doc.faceJoins = doc.faceJoins?.filter(({ kind }) => kind !== 'sewn')
    const result = walletReport(doc, spec)
    expect(result.errors.join(' ')).toContain('No sewn path')
    expect(result.dimensions.emptyClosedPreviewMm).toBeNull()
    expect(result.counts.connectedPieces).toBe(1)
    expect(result.warnings.join(' ')).toContain('card test')
  })
  it('makes potential fit problems visible for a tight custom size', () => {
    const small = { ...spec, widthMm: 92, heightMm: 68, seamInsetMm: 4 }
    const result = walletReport(walletDocument(small), small)
    expect(result.warnings).not.toHaveLength(0)
  })
})
