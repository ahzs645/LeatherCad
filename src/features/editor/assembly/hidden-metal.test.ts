import { describe, expect, it } from 'vitest'
import type { DocFile, HardwareMarker } from '../cad/cad-types'
import { parsePatternPiece } from '../editor-parsers'
import { buildCuttingList } from '../ops/cutting-list'
import { HARDWARE_PART_DEFAULTS, hardwareLabel, parsePart, stiffnessOf } from '../ops/hardware-parts'
import { documentOutlines } from '../ops/piece-outline'
import { pieceContents } from '../ops/piece-swing'
import { billfold, trifoldWallet } from '../three/face-join-fixtures'
import { cutFiller, cutWrapper, hardwareSceneOf, helperOf, hidingPlace, mostMetal, withoutHelper } from './hidden-metal'

const hidden = (id: string, at: [number, number], over: Partial<HardwareMarker> = {}): HardwareMarker => ({
  ...HARDWARE_PART_DEFAULTS.plate, id, layerId: 'layer-1', kind: 'plate', label: 'Hidden plate', point: { x: at[0], y: at[1] }, holeDiameterMm: 0, spacingMm: 0, visible: true, ...over,
})

function scened(doc: DocFile, markers: HardwareMarker[]) {
  const document = {
    shapes: doc.objects, lineTypes: doc.lineTypes, foldLines: doc.foldLines, stitchHoles: doc.stitchHoles!, patternPieces: doc.patternPieces!, hardwareMarkers: markers,
    seamConnections: doc.seamConnections!, faceJoins: doc.faceJoins!, pieceInterfaces: [], pieceNotches: [], piecePlacementLabels: [], seamAllowances: [], dimensionLines: [],
  }
  const scene = hardwareSceneOf(document)
  return { document, scene, place: hidingPlace(scene, markers[0], document) }
}

describe('the room for metal between two layers', () => {
  it('is none where nothing lies over it', () => {
    expect(scened(trifoldWallet(), [hidden('plate', [51, 140], { face: 'front' })]).place).toBeNull()
  })

  it('stops short of the edges and of the crease beside it', () => {
    // The lining covers all of the outside; the half it lies on is 95 by 104 mm.
    const marker = hidden('plate', [40, 40], { face: 'front', rotationDeg: 0 })
    const { place } = scened(billfold(), [marker])
    const { same, largest } = mostMetal(place!, marker)
    expect(largest!.lengthMm).toBeGreaterThanOrEqual(83)
    expect(largest!.lengthMm).toBeLessThanOrEqual(85)
    expect(largest!.widthMm).toBeGreaterThanOrEqual(92)
    expect(largest!.widthMm).toBeLessThanOrEqual(94)
    expect(largest!.point.y).toBeCloseTo(52, 0)
    // As wide as it is, and as near to where it is as it can be.
    expect(same).toMatchObject({ widthMm: 8 })
    expect(same!.lengthMm).toBeGreaterThanOrEqual(83)
    expect(Math.abs(same!.point.y - 40)).toBeLessThanOrEqual(1)
  })

  it('reads the length along the bar, however it is turned', () => {
    const marker = hidden('plate', [40, 40], { face: 'front', rotationDeg: 90 })
    const { same } = mostMetal(scened(billfold(), [marker]).place!, marker)
    expect(same!.lengthMm).toBeGreaterThanOrEqual(92)
    expect(same!.point.y).toBeCloseTo(52, 0)
  })

  it('keeps clear of stitch holes, of other metal, and leaves room for a wrapper', () => {
    const marker = hidden('plate', [47, 52], { face: 'front' })
    const plain = mostMetal(scened(billfold(), [marker]).place!, marker).largest!
    const other = hidden('other', [47, 80], { face: 'front' })
    expect(mostMetal(scened(billfold(), [marker, other]).place!, marker).largest!.widthMm).toBeLessThan(plain.widthMm - 20)
    const holed = billfold()
    holed.stitchHoles = [20, 40, 60, 80].map((x, sequence) => ({ id: `hole-${x}`, shapeId: 'body-0', point: { x, y: 30 }, angleDeg: 0, holeType: 'round', sequence }))
    expect(mostMetal(scened(holed, [marker]).place!, marker).largest!.widthMm).toBeLessThanOrEqual(70)
    expect(mostMetal(scened(billfold(), [marker]).place!, marker, true).largest!.widthMm).toBeLessThan(plain.widthMm)
  })

  it('names the largest magnet that is sold and leaves it where it is', () => {
    const magnet = hidden('magnet', [16, 40], { ...HARDWARE_PART_DEFAULTS.magnet, kind: 'magnet', face: 'front' })
    const { same, largest } = mostMetal(scened(billfold(), [magnet]).place!, magnet)
    // 16 mm from the edge, five of them for the stitches.
    expect(largest).toMatchObject({ lengthMm: 22, point: { x: 16, y: 40 } })
    expect(same).toMatchObject({ lengthMm: 18 })
  })
})

describe('what goes round hidden metal', () => {
  it('is a filler like the piece over it, up to the crease, with every piece of metal cut out', () => {
    const [marker, magnet] = [hidden('plate', [40, 40], { face: 'front' }), hidden('magnet', [70, 80], { ...HARDWARE_PART_DEFAULTS.magnet, kind: 'magnet', face: 'front' })]
    const { document, scene, place } = scened(billfold(), [marker, magnet])
    const after = cutFiller(document, scene, marker, place!)
    const piece = helperOf(after.patternPieces, 'plate', 'filler')!
    expect(piece).toMatchObject({ goesWith: { as: 'filler', markerIds: ['plate', 'magnet'] }, material: 'Leather skived to 2 mm' })
    const outline = documentOutlines(after).closed.find((entry) => entry.piece?.id === piece.id)!
    expect(outline.chain.area).toBeCloseTo(95 * 104, -1)
    expect(outline.chain.shapeIds).toHaveLength(4)
    const { cutOuts } = pieceContents(after, outline)
    const [round, bar] = cutOuts.map(({ chain }) => Math.abs(chain.area)).sort((a, b) => a - b)
    expect(round).toBeCloseTo(Math.PI * 6.25 ** 2, -1)
    expect(bar).toBeCloseTo(50.5 * 8.5, 1)
    // Beside the drawing, and over nothing.
    expect(Math.min(...outline.chain.polygon.map(({ x }) => x))).toBeGreaterThan(418)
    // Cut again there is still one, and taken away the drawing is as it was.
    const again = cutFiller(after, scene, marker, place!)
    expect(again.patternPieces).toHaveLength(after.patternPieces.length)
    expect(again.shapes).toHaveLength(after.shapes.length)
    const gone = withoutHelper(again, helperOf(again.patternPieces, 'plate', 'filler')!)
    expect(gone.shapes).toEqual(document.shapes)
    expect(gone.patternPieces).toEqual(document.patternPieces)
  })

  it('keeps the curves of the piece it is made after', () => {
    const marker = hidden('plate', [51, 19], { lengthMm: 30, face: 'back' })
    const { document, scene, place } = scened(trifoldWallet(), [marker])
    expect(place!.cover.pieceId).toBe('facing')
    const after = cutFiller(document, scene, marker, place!)
    const added = after.shapes.slice(document.shapes.length)
    expect(added.filter(({ type }) => type === 'arc')).toHaveLength(2)
  })

  it('is on the cutting list with a step of its own', () => {
    const marker = hidden('plate', [40, 40], { face: 'front', metal: 'stainless' })
    const { document, scene, place } = scened(billfold(), [marker])
    const after = cutWrapper(cutFiller(document, scene, marker, place!), marker, 'layer-1')
    const list = buildCuttingList({ ...after, objects: after.shapes }, 1.2)
    expect(list.pieces.map(({ name }) => name)).toEqual(expect.arrayContaining(['Filler for Hidden plate', 'Wrapper for Hidden plate']))
    expect(list.pieces.find(({ name }) => name.startsWith('Wrapper'))).toMatchObject({ widthMm: 62, heightMm: 25 })
    const steps = list.steps.map(({ said: { text, values } }) => text.replace(/\{(\w+)\}/g, (_, key: string) => [values[key]].flat().join(' and ')))
    const label = 'Hidden plate (50 × 8 × 0.5 mm, Stainless steel)'
    const first = steps.findIndex((step) => step.startsWith('Fold Wrapper'))
    expect(steps.slice(first, first + 3)).toEqual([
      `Fold Wrapper for Hidden plate round it and glue it shut: ${label}`,
      `Glue Filler for Hidden plate round it, so that no edge shows: ${label}`,
      `Glue under what is sewn over it, on Outside: ${label}`,
    ])
    expect(list.leather.map(({ material }) => material)).toEqual(expect.arrayContaining(['Leather skived to 0.5 mm', 'Thin leather, about 0.5 mm']))
  })

  it('comes back from a file, and so does the metal', () => {
    const goesWith = { markerIds: ['plate'], as: 'filler' }
    expect(parsePatternPiece({ id: 'a', boundaryShapeId: 'b', layerId: 'c', goesWith })).toMatchObject({ goesWith })
    expect(parsePatternPiece({ id: 'a', boundaryShapeId: 'b', layerId: 'c', goesWith: { as: 'hat' } })).not.toHaveProperty('goesWith')
    expect(parsePart({ metal: 'brass' }, 'plate')).toMatchObject({ metal: 'brass' })
    expect(parsePart({ metal: 'gold' }, 'plate')).not.toHaveProperty('metal')
    expect(hardwareLabel(hidden('a', [0, 0]))).toBe('Hidden plate (50 × 8 mm)')
    expect(stiffnessOf({ thicknessMm: 0.5 })).toBe(1)
    expect(stiffnessOf({ metal: 'aluminium', thicknessMm: 0.8 })).toBeCloseTo(1.46, 1)
  })
})
