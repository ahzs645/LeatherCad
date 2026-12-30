import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import type { DocFile, HardwareMarker, StitchHole } from '../cad/cad-types'
import { parseImportedJsonDocument } from '../editor-json-import'
import { facesFromDisk } from '../../../test/document-faces'
import { layOutCuttingList, type SheetOptions } from '../preview/cutting-list-document'
import { saidText } from '../preview/cutting-list-sheet'
import { trifoldWallet } from '../three/face-join-fixtures'
import { buildCuttingList, TAILS_MM, threadFor, type CuttingListDocument } from './cutting-list'
import { layoutOf } from './leather-needed'
import { costsOf, loadPrices, NO_PRICES, savePrices } from './material-prices'

const open = (doc: DocFile): CuttingListDocument => ({
  objects: doc.objects, lineTypes: doc.lineTypes, foldLines: doc.foldLines, patternPieces: doc.patternPieces ?? [], stitchHoles: doc.stitchHoles ?? [],
  hardwareMarkers: doc.hardwareMarkers ?? [], seamConnections: doc.seamConnections ?? [], faceJoins: doc.faceJoins ?? [],
})
const line = (id: string, x1: number, y1: number, x2: number, y2: number) => ({ id, type: 'line', layerId: 'l', lineTypeId: 't', start: { x: x1, y: y1 }, end: { x: x2, y: y2 } }) as const
const box = (id: string, x: number, y: number, width: number, height: number) => [
  line(`${id}-top`, x, y, x + width, y), line(`${id}-right`, x + width, y, x + width, y + height), line(`${id}-bottom`, x + width, y + height, x, y + height), line(`${id}-left`, x, y + height, x, y),
]
const piece = (id: string, more: object = {}) => ({ id, name: id, boundaryShapeId: `${id}-top`, internalShapeIds: [], quantity: 1, onFold: false, mirrorPair: false, includeInLayout: true, layerId: 'l', ...more })
const row = (shapeId: string, at: (index: number) => { x: number; y: number }, count: number) =>
  Array.from({ length: count }, (_, index) => ({ id: `${shapeId}-${index}`, shapeId, point: at(index), angleDeg: 0, holeType: 'round', diameterMm: 1, sequence: index })) as StitchHole[]
const snap = (id: string, x: number, y: number) => ({ id, layerId: 'l', point: { x, y }, kind: 'snap', label: 'Snap', holeDiameterMm: 4, spacingMm: 0 }) as unknown as HardwareMarker
const said = (list: ReturnType<typeof buildCuttingList>) => list.steps.map((step) => saidText(step.said, (text) => text))

/** A 100 × 80 back and a 100 × 50 pocket drawn beside it, sewn down both sides and along the bottom. */
function pouch(more: { back?: object; pocket?: object; holes?: boolean; hardware?: HardwareMarker[] } = {}): CuttingListDocument {
  const lines = (id: string, x: number, y: number) => [line(`${id}-down`, x + 4, y, x + 4, y + 45), line(`${id}-along`, x + 4, y + 45, x + 96, y + 45), line(`${id}-up`, x + 96, y + 45, x + 96, y)]
  const holes = (id: string, x: number, y: number) => [
    ...row(`${id}-down`, (index) => ({ x: x + 4, y: y + 1 + index * 4 }), 12), ...row(`${id}-along`, (index) => ({ x: x + 8 + index * 4, y: y + 45 }), 22), ...row(`${id}-up`, (index) => ({ x: x + 96, y: y + 45 - index * 4 }), 12),
  ]
  return {
    objects: [...box('back', 0, 0, 100, 80), ...box('pocket', 200, 0, 100, 50), ...lines('b', 0, 30), ...lines('p', 200, 0)], lineTypes: [{ id: 't', name: 'Cut', role: 'cut', style: 'solid', color: '#000', visible: true }], foldLines: [],
    patternPieces: [piece('back', more.back), piece('pocket', more.pocket)], hardwareMarkers: more.hardware ?? [], seamConnections: [],
    stitchHoles: more.holes === false ? [] : [...holes('b', 0, 30), ...holes('p', 200, 0)],
    faceJoins: [{ id: 'j', name: 'Pocket', kind: 'sewn', pieceId: 'pocket', ontoPieceId: 'back', side: 'front', lines: ['down', 'along', 'up'].map((part) => ({ shapeId: `p-${part}` })), ontoLines: ['down', 'along', 'up'].map((part) => ({ shapeId: `b-${part}` })) }],
  } as unknown as CuttingListDocument
}

describe('counting off a drawing', () => {
  it('measures the pieces and adds up the leather by material', () => {
    const list = buildCuttingList(pouch({ pocket: { quantity: 2, material: 'Goat' } }), 2)
    expect(list.pieces.map(({ name, count, widthMm, heightMm, areaMm2 }) => [name, count, widthMm, heightMm, areaMm2])).toEqual([['back', 1, 100, 80, 8000], ['pocket', 2, 100, 50, 5000]])
    expect(list.leather).toEqual([{ material: 'Leather', areaMm2: 8000 }, { material: 'Goat', areaMm2: 10000 }])
  })

  it('takes a piece cut on the fold as twice its outline and a mirrored pair as two', () => {
    const list = buildCuttingList(pouch({ back: { onFold: true }, pocket: { mirrorPair: true } }), 2)
    expect(list.pieces.map(({ areaMm2, count }) => areaMm2 * count)).toEqual([16000, 10000])
    expect(list.pieces.map(({ notes }) => notes)).toEqual([['cut on the fold'], ['half of them mirrored']])
  })

  it('sews holes that meet as one row through both pieces, round the corners', () => {
    const { sewing, threadMm, punches } = buildCuttingList(pouch(), 2)
    expect(sewing).toHaveLength(1)
    expect(sewing[0]).toMatchObject({ pieceNames: ['back', 'pocket'], rows: 1, stitches: 45, layers: 2, isDrawn: true })
    // 11 + 21 + 11 gaps of 4 mm on the lines and two of 4 mm at the corners.
    expect(sewing[0].lengthMm).toBeCloseTo(180, 6)
    expect(threadMm).toBeCloseTo(2 * 180 + 2 * 46 * 2 * 2 + TAILS_MM, 6)
    expect(punches).toMatchObject([{ text: 'Round stitch hole, {size} mm', values: { size: '1' }, count: 92 }])
  })

  it('needs more thread for more layers, thicker leather and longer rows', () => {
    expect(threadFor(100, 25, 3, 2)).toBeGreaterThan(threadFor(100, 25, 2, 2))
    expect(threadFor(100, 25, 2, 3)).toBeGreaterThan(threadFor(100, 25, 2, 2))
    expect(threadFor(120, 25, 2, 2)).toBeGreaterThan(threadFor(100, 25, 2, 2))
  })

  it('estimates rows that have no holes yet and says so', () => {
    const list = buildCuttingList(pouch({ holes: false }), 2)
    expect(list.sewing).toMatchObject([{ isDrawn: false, layers: 2, stitches: Math.round(182 / 3.5) }])
    expect(said(list)).toContain('Sew back and pocket together (about 52 stitches)')
  })

  it('counts a fitting through two layers once, and sets it when they are sewn', () => {
    // On the back at (50, 50) and on the pocket, which lies 30 down on it, at (250, 20).
    const list = buildCuttingList(pouch({ hardware: [snap('a', 50, 50), snap('b', 250, 20)] }), 2)
    expect(list.fittings).toMatchObject([{ label: 'Snap', count: 1 }])
    expect(said(list)).toEqual([
      'Cut out the pieces', 'Punch the holes for the fittings', 'Punch the stitch holes in back and pocket', 'Finish the edges of pocket that are out of reach later',
      'Lay the pieces on each other without glue, and check that they line up', 'Glue pocket onto back', 'Sew back and pocket together (45 stitches)', 'Set through back and pocket: Snap',
      'Finish the edges', 'Open the pockets with a bone folder',
    ])
    const apart = buildCuttingList(pouch({ hardware: [snap('a', 50, 10), snap('b', 250, 20)] }), 2)
    expect(apart.fittings).toMatchObject([{ count: 2 }])
    // Each on its own piece, so while that still lies flat.
    expect(said(apart).indexOf('Set on back and pocket: Snap')).toBeGreaterThan(said(apart).indexOf('Punch the holes for the fittings'))
    expect(said(apart).indexOf('Set on back and pocket: Snap')).toBeLessThan(said(apart).indexOf('Glue pocket onto back'))
  })

  it('glues a hidden plate in before the leather over it is sewn on', () => {
    const plate = { ...snap('p', 50, 50), kind: 'plate' as const, label: 'Hidden plate', holeDiameterMm: 0, lengthMm: 40, widthMm: 6, thicknessMm: 0.5, face: 'front' as const }
    const list = buildCuttingList(pouch({ hardware: [plate] }), 2)
    expect(list.fittings).toMatchObject([{ label: 'Hidden plate (40 × 6 mm)', count: 1 }])
    const order = ['Glue under what is sewn over it, on back: Hidden plate (40 × 6 mm)', 'Glue pocket onto back', 'Sew back and pocket together (45 stitches)']
    expect(said(list).filter((step) => order.includes(step))).toEqual(order)
  })

  it('finishes edges that are sewn on each other as one, and says how', () => {
    const paint = { enabled: true, style: 'paint', color: '#1b1917', sealer: 'wax' }
    const list = buildCuttingList(pouch({ back: { edgeFinish: paint }, pocket: { edgeFinish: paint } }), 2)
    // All round the back, and the mouth of the pocket.
    expect(list.edges).toHaveLength(1)
    expect(list.edges[0].lengthMm).toBeGreaterThan(360 + 94)
    expect(list.edges[0].lengthMm).toBeLessThan(360 + 101)
    expect(said(list).slice(-2)).toEqual(['Paint the edges (Black), then seal them with wax', 'Open the pockets with a bone folder'])
    const natural = buildCuttingList(pouch({ back: { edgeFinish: { enabled: true, style: 'burnish' } } }), 2)
    expect(natural.edges.map(({ lengthMm }) => Math.round(lengthMm))).toEqual([360])
    expect(said(natural).slice(-2)).toEqual(['Burnish the edges', 'Open the pockets with a bone folder'])
    expect(buildCuttingList(pouch(), 2).edges).toEqual([])
  })

  it('names pieces it cannot measure', () => {
    const document = pouch()
    const list = buildCuttingList({ ...document, objects: document.objects.filter(({ id }) => id !== 'pocket-left') }, 2)
    expect(list.unmeasured).toEqual(['pocket'])
    expect(list.pieces.map(({ name }) => name)).toEqual(['back'])
  })

  it('takes the two halves of the wallet’s snap as one', () => {
    const list = buildCuttingList(open(trifoldWallet(90)), 1.2)
    expect(list.pieces).toHaveLength(5)
    expect(list.fittings).toMatchObject([{ count: 1 }])
    expect(list.unmeasured).toEqual([])
  })

  it('reads the published patterns without fault', () => {
    for (const name of ['round-pencil-case']) {
      const { doc } = parseImportedJsonDocument(readFileSync(`docs/fixtures/published-patterns/${name}.doc.json`, 'utf8'))
      const list = buildCuttingList(open(doc), 2)
      expect(list.pieces.length, name).toBeGreaterThan(0)
      expect(list.leather.every(({ areaMm2 }) => areaMm2 > 0), name).toBe(true)
      expect(Number.isFinite(list.threadMm), name).toBe(true)
    }
  })
})

describe('what it costs', () => {
  const list = buildCuttingList(pouch({ hardware: [snap('a', 50, 10)] }), 2)

  it('adds up only what has a price', () => {
    expect(costsOf(list, NO_PRICES)).toMatchObject({ total: 0, isComplete: false })
    const priced = costsOf(list, { currency: '€', wastePercent: 50, leather: { Leather: 2 }, threadPerM: 0.5, fittings: {} })
    expect(priced.lines[0].amount).toBeCloseTo(1.3 * 1.5, 9)
    expect(priced.lines[0].cost).toBeCloseTo(1.3 * 1.5 * 2, 9)
    expect(priced.lines[2]).toMatchObject({ label: 'Snap', cost: null })
    expect(priced.total).toBeCloseTo(3.9 + (list.threadMm / 1000) * 0.5, 9)
    // However little is said to be lost, it is never less than the pieces lie on.
    const { widthMm, heightMm } = layoutOf(list, 'Leather')!
    expect(costsOf(list, { ...NO_PRICES, wastePercent: 0 }).lines[0].amount).toBeCloseTo((widthMm * heightMm) / 1e4, 9)
    expect(costsOf(list, { ...NO_PRICES, leather: { Leather: 0 }, threadPerM: 1, fittings: { [list.fittings[0].key]: 1 } }).isComplete).toBe(true)
  })

  describe('kept prices', () => {
    beforeEach(() => localStorage.clear())
    it('come back, and anything odd in them is left out', () => {
      const prices = { currency: 'kr', wastePercent: 30, leather: { Goat: 4.5 }, threadPerM: 0.2, fittings: { 'snap:Snap': 1 } }
      savePrices(prices)
      expect(loadPrices()).toEqual(prices)
      localStorage.setItem(Object.keys(localStorage)[0], '{"wastePercent":-4,"leather":{"a":"x","b":2},"threadPerM":null}')
      expect(loadPrices()).toEqual({ ...NO_PRICES, leather: { b: 2 } })
      localStorage.setItem(Object.keys(localStorage)[0], 'null')
      expect(loadPrices()).toEqual(NO_PRICES)
    })
  })
})

describe('the page', () => {
  const options: SheetOptions = { title: 'Pouch <1>', thicknessMm: 2, unit: 'mm', paper: 'a4', prices: NO_PRICES, date: 'today', t: (key) => key, own: new Set() }
  const list = buildCuttingList(pouch(), 2)
  const read = async (more: Partial<SheetOptions> = {}) => (await layOutCuttingList(list, { ...options, ...more }, facesFromDisk().load)).pageText.join('\n')

  it('leaves the cost out until there is a price, and takes names as they are', async () => {
    const page = await read()
    expect(page).toContain('Pouch <1>')
    expect(page).not.toContain('Total')
    expect(page).not.toContain('Cost')
    expect(await read({ prices: { ...NO_PRICES, threadPerM: 1 } })).toContain('Total so far')
  })

  it('says it in inches, square feet and yards', async () => {
    const page = await read({ unit: 'in' })
    expect(page).toContain('3.94 × 3.15 in')
    // 1.3 dm² and a quarter more.
    expect(page).toContain('0.18 ft²')
    expect(page).toMatch(/[\d.]+ yd/)
    expect(page).not.toMatch(/\d m$/m)
  })
})
