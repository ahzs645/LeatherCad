import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { HardwareMarker } from '../cad/cad-types'
import { parseHardwareMarker } from '../editor-parsers'
import { isSideways, markerOf, NO_FILTER, readClosures, searchLibrary, sizeText, WAYS } from './closure-library'
import { footprintOf, hardwareLabel, hardwareShapes, ownMagnet } from './hardware-parts'
import { updateMarker } from './hardware-ops'

const items = readClosures(readFileSync('src/features/editor/data/closures.csv', 'utf8'))
const byModel = (model: string) => items.find((item) => item.model === model)!
const put = (model: string, more: Partial<HardwareMarker> = {}): HardwareMarker => ({ id: 'm', layerId: 'l', kind: 'magnet', label: '', point: { x: 0, y: 0 }, holeDiameterMm: 0, spacingMm: 0, visible: true, half: 'flap', reachMm: 0, rotationDeg: 0, face: 'back', ...markerOf(byModel(model)), ...more })
const span = (points: { x: number; y: number }[]) => (['x', 'y'] as const).map((axis) => Math.max(...points.map((point) => point[axis])) - Math.min(...points.map((point) => point[axis])))

describe('the magnet library', () => {
  it('holds every row, each with a size, a kind that can be looked for and a page it comes from', () => {
    expect(items).toHaveLength(375)
    expect(new Set(items.map(({ id }) => id)).size).toBe(375)
    const known = Object.values(WAYS).flatMap(({ families }) => [...families] as string[])
    for (const item of items) {
      expect(known).toContain(item.family)
      expect(item.longMm).toBeGreaterThan(0)
      expect(item.source).toMatch(/^https:\/\//)
      expect(item.source).not.toMatch(/utm_|;|\s/)
    }
    expect(items.filter(({ isStarter }) => isStarter)).toHaveLength(19)
    expect(items.filter(isSideways)).toHaveLength(5)
  })

  it('finds by size, grade, shop and limits', () => {
    const find = (patch: Partial<typeof NO_FILTER>) => searchLibrary(items, { ...NO_FILTER, ...patch })
    expect(find({ text: '12x2' }).map(({ model }) => model)).toContain('S-12-02-N')
    expect(find({ text: '12 × 2 supermagnete' }).map(({ model }) => model)).toContain('S-12-02-N')
    expect(find({ text: 'n52 gold' }).every(({ grade, finish }) => grade === 'N52' && finish === 'Gold')).toBe(true)
    const small = find({ mostLongMm: 12, mostThickMm: 1, leastKgf: 0.5 })
    expect(small.length).toBeGreaterThan(0)
    expect(small.every(({ longMm, thickMm, pullKgf }) => longMm <= 12 && thickMm! <= 1 && pullKgf! >= 0.5)).toBe(true)
    // A sew-in magnet takes the room of its sleeve.
    expect(find({ way: 'sewn', mostLongMm: 20 }).map(({ model }) => model)).not.toContain('M-SEW-01')
  })

  it('draws each kind the way it is', () => {
    expect(span(footprintOf(put('Q-20-10-02-N')))).toEqual([20, 10])
    expect(span(footprintOf(put('Q-20-10-02-N', { rotationDeg: 90 }))).map(Math.round)).toEqual([10, 20])
    expect(span(footprintOf(put('M-SEW-01')))).toEqual([28, 28])
    const marks = (model: string) => hardwareShapes(put(model), { cut: 'c', mark: 'm' })
    expect(marks('MAG-RD-PR 14')).toMatchObject({ cuts: [], marks: [{ type: 'ellipse' }, { type: 'line', start: { x: -3.5 } }, { type: 'line', start: { x: 3.5 } }] })
    expect(marks('R54X46X15MMN52-5PK').marks.map((shape) => (shape.type === 'ellipse' ? shape.radiusX : 0))).toEqual([27.05, 23])
    expect(hardwareLabel(put('Q-20-10-02-N'))).toBe('Q-20-10-02-N, on the flap (20 × 10 × 2 mm)')
    expect(sizeText(byModel('M-SEW-01'))).toBe('⌀12 × 2 mm in 28 mm')
  })

  it('comes back from a file as it was', () => {
    for (const model of ['Q-20-10-02-N', 'M-SEW-01', 'MAG-RD-PR 14', 'R54X46X15MMN52-5PK', '1/2 in steel disc']) {
      const marker = put(model, { inArea: ['a', 'b'] })
      expect(parseHardwareMarker(JSON.parse(JSON.stringify(marker)))).toMatchObject(JSON.parse(JSON.stringify(marker)) as object)
    }
    expect(parseHardwareMarker({ ...put('M-SEW-01'), prongs: 'two', sleeve: { acrossMm: -1 }, product: { id: 'x' }, inArea: [3] })).not.toHaveProperty('product')
  })

  it('no longer goes by its name once it has another size, unless it is tape cut to length', () => {
    expect(ownMagnet(put('S-12-02-N'), { lengthMm: 14, widthMm: 14 })).toMatchObject({ product: undefined, label: 'Hidden magnets' })
    expect(ownMagnet(put('S-12-02-N'), { face: 'front' })).toEqual({ face: 'front' })
    expect(ownMagnet(put('NMT-10-STIC'), { lengthMm: 90 })).toEqual({ lengthMm: 90 })
  })

  it('changes both halves, but steel only one', () => {
    const pair = [put('S-12-02-N', { id: 'a' }), put('S-12-02-N', { id: 'b', half: 'body' })]
    const joins = [{ id: 'j', kind: 'fixing', markerId: 'a', ontoMarkerId: 'b' }] as never
    const both = updateMarker(pair, joins, 'a', markerOf(byModel('Q-20-10-02-N')))
    expect(both.map(({ outline, lengthMm, half, product }) => [outline, lengthMm, half, product?.model])).toEqual([['bar', 20, 'flap', 'Q-20-10-02-N'], ['bar', 20, 'body', 'Q-20-10-02-N']])
    const steel = updateMarker(both, joins, 'b', markerOf(byModel('1/2 in steel disc')))
    expect(steel.map((marker) => [marker.steel ?? false, marker.lengthMm])).toEqual([[false, 20], [true, 12.7]])
    // And the steel stays while the magnet is changed.
    expect(updateMarker(steel, joins, 'a', markerOf(byModel('S-10-02-N'))).map(({ lengthMm }) => lengthMm)).toEqual([10, 12.7])
  })
})
