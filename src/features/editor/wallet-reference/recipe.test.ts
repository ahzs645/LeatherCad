import { describe, expect, it } from 'vitest'
import { walletDocument } from './compile'
import { initialFrame, studies } from './evidence'
import { applyPixelMeasurement } from './pixel-measurement'
import { applyMeasurement, dimensionSource, parseWalletRecipe, updateRecipe, walletRecipe } from './recipe'
import { walletRanges, type WalletMeasurement, type WalletSpec } from './spec'

const marked: WalletMeasurement = {
  field: 'widthMm', valueMm: 102.75, source: 'Test photo.png', timeSec: 4, method: 'scale', knownMm: 85.6,
}

describe('wallet recipe', () => {
  it('keeps measured values separate from assumptions and removes stale attributions', () => {
    const base = walletRecipe('trifold')
    expect(dimensionSource(base, 'widthMm')).toBe('Maker')
    expect(dimensionSource(base, 'thicknessMm')).toBe('Maker')
    expect(dimensionSource(walletRecipe('book'), 'thicknessMm')).toBe('Estimated')
    const owner = applyMeasurement(base, marked)
    expect(dimensionSource(owner, 'widthMm')).toBe('Measured')
    const second = applyMeasurement(owner, { ...marked, valueMm: 101.1 })
    const left = updateRecipe(second, { hand: 'left' })
    expect(left.measurements).toHaveLength(1)
    expect(left.measurements[0].valueMm).toBe(101.1)
    expect(parseWalletRecipe(JSON.stringify(left))).toEqual(left)
    const edited = updateRecipe(left, { widthMm: 100 })
    expect(dimensionSource(edited, 'widthMm')).toBe('Edited')
    expect(edited.measurements).toHaveLength(0)
    expect(base.spec.widthMm).toBe(102)
    expect(JSON.stringify(walletDocument(owner.spec))).not.toContain('Test photo')
  })
  it('opens a recipe from before there was a second leather as it looked then', () => {
    const spec: Partial<WalletSpec> = { ...walletRecipe('book').spec, leatherColor: '#27282a' }
    delete spec.liningColor
    delete spec.metal
    const old = parseWalletRecipe(JSON.stringify({ ...walletRecipe('book'), spec }))
    expect(old.spec).toMatchObject({ leatherColor: '#27282a', liningColor: '#27282a', metal: 'nickel' })
    expect(() => parseWalletRecipe(JSON.stringify({ ...old, spec: { ...old.spec, metal: 'gold' } }))).toThrow(/nickel or brass/)
  })
  it('rejects corrupt, excessive, out-of-range, misattributed and unexpected input', () => {
    const base = applyMeasurement(walletRecipe('book'), marked)
    const read = (patch: Record<string, unknown>) => () => parseWalletRecipe(JSON.stringify({ ...base, ...patch }))
    expect(() => parseWalletRecipe('x'.repeat(50_000))).toThrow(/48 KB/)
    expect(() => parseWalletRecipe('[bad')).toThrow(/valid JSON/)
    expect(read({ format: 'random' })).toThrow()
    expect(read({ version: 42 })).toThrow()
    expect(read({ spec: { ...base.spec, extra: [] } })).toThrow()
    expect(read({ spec: { ...base.spec, leatherColor: 'url(#invalid)' } })).toThrow()
    expect(read({ spec: { ...base.spec, widthMm: 98 } })).toThrow(/disagrees/)
    expect(read({ measurements: [marked, marked] })).toThrow(/Duplicate/)
    for (const patch of [
      { method: 'plane' }, { source: '/private/test.png' }, { timeSec: -1 }, { marks: [] },
      { intervals: 1.25 }, { source: 'x'.repeat(140) }, { field: 'madeUp' },
      { marks: Array.from({ length: 4 }, () => ({ x: 32, y: 40 })) },
    ]) expect(read({ measurements: [{ ...marked, ...patch }] })).toThrow()
    for (const [field, range] of Object.entries(walletRanges)) {
      for (const value of [null, '105', range.max + 0.01, range.min - 0.01]) {
        expect(read({ spec: { ...base.spec, [field]: value } })).toThrow()
      }
    }
  })
  it.each([['trifold', 102.75], ['book', 78.92]] as const)('replays the %s study marks from pixels, with no media', (design, expected) => {
    const { calibration } = studies[design]
    const sample = initialFrame(design, calibration.id, { [design]: { [calibration.id]: 'data:image/png;base64,aaa' } })
    const next = applyPixelMeasurement(walletRecipe(design), JSON.stringify({
      field: sample.initialField, source: sample.initialName, timeSec: sample.initialTimeSec,
      widthPx: 720, heightPx: 1280, knownMm: sample.initialKnownMm, marksPx: calibration.points,
    }))
    expect(next.spec[calibration.field]).toBe(expected)
    expect(next.measurements[0].marks).toEqual(sample.initialMarks)
    expect(next.measurements[0].sensitivityMm).toBeGreaterThan(0)
    expect(JSON.stringify(next)).not.toContain('base64')
    expect(parseWalletRecipe(JSON.stringify(next))).toEqual(next)
  })
  it('replays a known plane and rejects a crossed rectangle or off-frame mark', () => {
    const plane = {
      field: 'widthMm', source: 'panel.png', knownMm: 120, knownHeightMm: 100, widthPx: 800, heightPx: 600,
      marksPx: [[10, 10], [610, 10], [610, 510], [10, 510], [20, 120], [520, 120]],
    }
    const base = walletRecipe('book')
    const next = applyPixelMeasurement(base, JSON.stringify(plane))
    expect(next.spec.widthMm).toBe(100)
    expect(parseWalletRecipe(JSON.stringify(next)).measurements[0].method).toBe('plane')
    for (const changes of [
      { marksPx: plane.marksPx.slice(0, 5) }, { widthPx: 600 },
      { marksPx: [plane.marksPx[0], plane.marksPx[2], plane.marksPx[1], ...plane.marksPx.slice(3)] },
      { intervals: 0 }, { format: 'cannot override the recipe in this file' },
    ]) expect(() => applyPixelMeasurement(base, JSON.stringify({ ...plane, ...changes }))).toThrow()
  })
})
