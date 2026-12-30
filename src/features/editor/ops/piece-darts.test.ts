import { describe, expect, it } from 'vitest'

import { resolveConnectionSide } from '../assembly/seam-geometry'
import { distance } from '../cad/cad-geometry'
import type { ArcShape, LineShape, LineType, PatternPiece, SeamConnection, Shape, StitchHole } from '../cad/cad-types'
import { HARD_SEAM_PATTERNS } from '../data/hard-seam-patterns'
import { SEAMED_PATTERN_PRESETS } from '../data/seamed-sample-patterns'
import { buildPieceMeshes } from '../three/piece-mesh-data'
import { chainsByShape, detectOutlines } from './outline-detection'
import { normalizeDartSettings, type DartSettings } from './piece-command-settings'
import { addDarts, type DartRequest, type DartResult } from './piece-darts'
import { documentOutlines, type PieceDocument } from './piece-outline'

const lineTypes = [{ id: 'cut', role: 'cut' }, { id: 'stitch', role: 'stitch' }] as LineType[]
const base = { layerId: 'layer', lineTypeId: 'cut' }
const line = (id: string, start: [number, number], end: [number, number], more: Partial<LineShape> = {}): LineShape =>
  ({ id, type: 'line', ...base, start: { x: start[0], y: start[1] }, end: { x: end[0], y: end[1] }, ...more })
const box = (id: string, y: number): LineShape[] => [
  line(`${id}-top`, [0, y], [200, y]), line(`${id}-right`, [200, y], [200, y + 100]), line(`${id}-bottom`, [200, y + 100], [0, y + 100]), line(`${id}-left`, [0, y + 100], [0, y]),
]
const piece = (id: string, internalShapeIds: string[] = []): PatternPiece => ({
  id, name: id, boundaryShapeId: `${id}-top`, internalShapeIds, layerId: 'layer', quantity: 1, onFold: false, orientation: 'any', allowFlip: true, includeInLayout: true, locked: false,
})
const seam: SeamConnection = {
  id: 's', kind: 'sewn', from: { pieceId: 'front', edgeIndex: 0, boundaryShapeId: 'front-top' }, to: { pieceId: 'back', edgeIndex: 2, boundaryShapeId: 'back-bottom' },
}
const document = (more: Partial<PieceDocument> = {}): PieceDocument => ({
  shapes: [...box('front', 0), ...box('back', -130)], lineTypes, foldLines: [], stitchHoles: [], patternPieces: [piece('front'), piece('back')], seamConnections: [seam],
  pieceInterfaces: [], pieceNotches: [], piecePlacementLabels: [], seamAllowances: [], hardwareMarkers: [], dimensionLines: [], ...more,
})
const cut = (doc: PieceDocument, settings: Partial<DartSettings> = {}, more: Partial<DartRequest> = {}) => addDarts({
  document: doc, shapeId: 'front-top', at: { x: 80, y: 0 }, holeDefaults: { holeType: 'round' }, settings: { ...normalizeDartSettings(null), ...settings }, ...more,
})
const done = (result: ReturnType<typeof addDarts>): DartResult => {
  if (!result.ok) throw new Error(result.reason)
  return result
}
const sides = (doc: PieceDocument, id: string) => {
  const meshes = new Map(buildPieceMeshes(doc.patternPieces, chainsByShape(detectOutlines(doc.shapes, lineTypes))).map((mesh) => [mesh.pieceId, mesh]))
  const found = doc.seamConnections.find((entry) => entry.id === id)!
  return [resolveConnectionSide(meshes, found, 'from')!.lengthMm, resolveConnectionSide(meshes, found, 'to')!.lengthMm]
}
const shapeOf = <T extends Shape>(doc: PieceDocument, id: string | undefined) => doc.shapes.find((shape) => shape.id === id) as T

describe('darts', () => {
  it('cuts a V with equal sides, sews them together and leaves the seam on the rest of the edge', () => {
    const { document: after, holesPerSide, edgeAfterMm } = done(cut(document(), { partner: false }))
    expect(edgeAfterMm).toBe(188)
    const [dart, rest] = after.seamConnections
    expect(rest.id).toBe('s')
    expect(dart).toMatchObject({ kind: 'sewn', name: 'Dart', from: { pieceId: 'front' }, to: { pieceId: 'front' } })
    const [down, up] = [shapeOf<LineShape>(after, dart.from.boundaryShapeId), shapeOf<LineShape>(after, dart.to.boundaryShapeId)]
    expect(down.start).toEqual({ x: 74, y: 0 })
    expect(up.end).toEqual({ x: 86, y: 0 })
    expect(distance(down.start, down.end)).toBeCloseTo(distance(up.start, up.end), 9)
    // A small bend between them, touching both.
    const tip = after.shapes.find((shape) => shape.type === 'arc') as ArcShape
    expect(tip.start).toEqual(down.end)
    expect(tip.end).toEqual(up.start)
    expect(tip.mid).toEqual({ x: 80, y: 30 })
    expect(documentOutlines(after).closed.find((entry) => entry.piece?.id === 'front')!.chain.segments).toHaveLength(8)
    expect(sides(after, 's')).toEqual([expect.closeTo(188, 6), expect.closeTo(200, 6)])

    // As many holes down one side as up the other, each pair facing across the cut.
    const rowIds = [...new Set(after.stitchHoles.map((hole) => hole.shapeId))]
    const [first, second] = rowIds.map((id) => after.stitchHoles.filter((hole) => hole.shapeId === id))
    expect([rowIds.length, first.length, second.length]).toEqual([2, holesPerSide, holesPerSide])
    expect(holesPerSide).toBeGreaterThan(4)
    first.forEach((hole, index) => {
      expect(hole.point.x - 80).toBeCloseTo(80 - second[index].point.x, 6)
      expect(hole.point.y).toBeCloseTo(second[index].point.y, 6)
      expect(hole.sequence).toBe(second[index].sequence)
    })
    expect(after.patternPieces[0].internalShapeIds.sort()).toEqual(rowIds.sort())
  })

  it('shortens the piece sewn to the edge to match', () => {
    const { document: after, partners } = done(cut(document()))
    expect(partners).toEqual([{ name: 'back', changed: true }])
    const [from, to] = sides(after, 's')
    expect(from).toBeCloseTo(188, 6)
    expect(to).toBeCloseTo(188, 1)
  })

  it('keeps the edge its length when asked, with the partner left alone', () => {
    for (const count of [1, 3]) {
      const { document: after, edgeAfterMm } = done(cut(document(), { keepLength: true, count, depthMm: 25 }))
      expect(edgeAfterMm).toBe(200)
      expect(after.shapes.filter((shape) => shape.id.startsWith('back-'))).toEqual(document().shapes.slice(4))
      const [from, to] = sides(after, 's')
      expect(from).toBeCloseTo(200, 1)
      expect(to).toBe(200)
      // The darts took out just the leather that was put in.
      const { chain } = documentOutlines(after).closed.find((entry) => entry.piece?.id === 'front')!
      expect(chain.shapeIds.map((id) => shapeOf(after, id)).filter((shape) => shape.type === 'arc')).toHaveLength(count)
      for (const dart of after.seamConnections.slice(0, count)) {
        const [down, up] = sides(after, dart.id)
        expect(down).toBeCloseTo(up, 6)
      }
    }
  })

  it('spreads several evenly between the corners, up to nine', () => {
    const middles = (count: number) => done(cut(document(), { count, widthMm: 6, partner: false, holes: count < 9 })).document.shapes
      .filter((shape): shape is ArcShape => shape.type === 'arc').map((tip) => Math.round(tip.mid.x))
    expect(middles(3)).toEqual([50, 100, 150])
    expect(middles(9)).toEqual([20, 40, 60, 80, 100, 120, 140, 160, 180])
    expect(cut(document(), { count: 9, widthMm: 18 })).toMatchObject({ reason: expect.stringContaining('run into each other') as string })
    expect(cut(document(), { count: 0 })).toMatchObject({ ok: false, reason: expect.stringContaining('how many') as string })
  })

  it('takes what is drawn there out of the way', () => {
    const doc = document({
      shapes: [...document().shapes, line('sewing', [4, 4], [196, 4], { lineTypeId: 'stitch' })],
      patternPieces: [piece('front', ['sewing']), piece('back')],
      stitchHoles: Array.from({ length: 49 }, (_, index): StitchHole => ({ id: `h${index}`, shapeId: 'sewing', point: { x: 4 + index * 4, y: 4 }, angleDeg: 0, holeType: 'round', sequence: index })),
    })
    const { document: after } = done(cut(doc, { partner: false }))
    const sewing = after.shapes.filter((shape) => shape.lineTypeId === 'stitch' && Math.abs((shape as LineShape).start.y - 4) < 1e-9 && Math.abs((shape as LineShape).end.y - 4) < 1e-9) as LineShape[]
    // Up to the sides of the dart, which have drawn in a little by there.
    expect(sewing.map(({ start, end }) => [start.x, end.x].map((x) => Number(x.toFixed(2))))).toEqual([[4, 74.63], [85.37, 196]])
    const left = after.stitchHoles.filter((hole) => hole.id.startsWith('h'))
    expect(left.some((hole) => hole.point.x > 73 && hole.point.x < 87)).toBe(false)
    expect(new Set(left.map((hole) => hole.shapeId)).size).toBe(2)
    // Nor do the new holes land on old ones.
    const apart = after.stitchHoles.flatMap((hole, index) => after.stitchHoles.slice(index + 1).map((other) => distance(hole.point, other.point)))
    expect(Math.min(...apart)).toBeGreaterThan(2.39)
    expect(new Set(left.map((hole) => hole.chainId)).size).toBe(1)
  })

  it('drills the tip or leaves it a point', () => {
    const drilled = done(cut(document(), { tip: 'drilled', tipRadiusMm: 2 })).document.shapes.find((shape) => shape.type === 'arc') as ArcShape
    expect(drilled.mid.y).toBeCloseTo(32, 6)
    const pointed = done(cut(document(), { tip: 'point', partner: false })).document
    expect(pointed.shapes.some((shape) => shape.type === 'arc')).toBe(false)
  })

  it('goes all the way round an outline without corners', () => {
    const round: Shape = { id: 'front-top', type: 'ellipse', ...base, center: { x: 0, y: 0 }, radiusX: 80, radiusY: 80, rotationDeg: 0, startAngleDeg: 0, sweepDeg: 360 }
    const doc = document({ shapes: [round], patternPieces: [piece('front')], seamConnections: [] })
    for (const count of [1, 2, 3, 6]) {
      for (const at of [{ x: 80, y: 0 }, { x: 0, y: 80 }, { x: -56, y: -57 }]) {
        const { document: after } = done(cut(doc, { count }, { at }))
        const { path } = documentOutlines(after).closed.find((entry) => entry.piece)!
        expect(after.seamConnections).toHaveLength(count)
        const [down, up] = sides(after, after.seamConnections[0].id)
        const tip = after.shapes.find((shape) => shape.type === 'arc') as ArcShape
        const around = Math.PI * 160 - count * 12 + count * (down + up)
        expect(path.length - around).toBeGreaterThan(count * distance(tip.start, tip.end))
        expect(path.length - around).toBeLessThan(count * 6)
      }
    }
  })

  it('says why it cannot, and what would work', () => {
    expect(cut(document(), { depthMm: 150 })).toMatchObject({ reason: expect.stringContaining('other side') as string, most: { what: 'depth' } })
    const { most } = cut(document(), { depthMm: 150 }) as { most: { mm: number } }
    expect(most.mm).toBeGreaterThan(90)
    expect(cut(document(), { depthMm: most.mm }).ok).toBe(true)
    const wide = cut(document(), { count: 9, widthMm: 30 }) as { most: { mm: number } }
    expect(wide.most).toEqual({ what: 'width', mm: 18 })
    expect(cut(document(), { count: 9, widthMm: 18, holes: false }).ok).toBe(true)
    const cutOut: Shape = { id: 'hole', type: 'ellipse', ...base, center: { x: 80, y: 28 }, radiusX: 5, radiusY: 5, rotationDeg: 0, startAngleDeg: 0, sweepDeg: 360 }
    expect(cut(document({ shapes: [...document().shapes, cutOut] }))).toMatchObject({ reason: 'The dart runs into a cut-out', most: { what: 'depth' } })
    expect(cut(document({ shapes: box('front', 0).slice(0, 3) }))).toMatchObject({ reason: expect.stringContaining('open') as string })
  })

  it('cuts an outline that is no piece, without a seam', () => {
    const result = done(cut(document({ patternPieces: [], seamConnections: [] })))
    expect(result.sewn).toBe(false)
    expect(result.document.seamConnections).toEqual([])
  })

  it('keeps the seams of the shipped patterns equal, wherever darts are cut', () => {
    // The same places every run.
    let seed = 11
    const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    let made = 0
    for (const { doc: source } of [...HARD_SEAM_PATTERNS, ...SEAMED_PATTERN_PRESETS]) {
      const doc = document({ ...source, shapes: source.objects } as unknown as Partial<PieceDocument>)
      const asItWas = JSON.stringify(doc)
      const outlines = documentOutlines(doc).closed.filter((entry) => entry.piece)
      const gapOf = (at: PieceDocument, id: string) => { const [from, to] = sides(at, id); return Math.abs(from - to) }
      for (let index = 0; index < 8; index += 1) {
        const outline = outlines[Math.floor(chance() * outlines.length)]
        const keepLength = index % 2 === 1
        const result = cut(doc, { count: 1 + (index % 3), widthMm: 3 + chance() * 5, depthMm: 6 + chance() * 12, keepLength, tip: (['round', 'point', 'drilled'] as const)[index % 3], tipRadiusMm: 1 }, {
          shapeId: outline.chain.shapeIds[0], at: outline.path.at(chance() * outline.path.length),
        })
        if (!result.ok) continue
        made += 1
        const after = result.document
        expect(after.seamConnections).toHaveLength(doc.seamConnections.length + result.darts)
        for (const dart of after.seamConnections.slice(0, result.darts)) expect(gapOf(after, dart.id)).toBeLessThan(0.001)
        if (result.partners.some((partner) => !partner.changed)) continue
        for (const { id } of doc.seamConnections) expect(gapOf(after, id)).toBeLessThan(gapOf(doc, id) + 0.35)
      }
      expect(JSON.stringify(doc)).toBe(asItWas)
    }
    expect(made).toBeGreaterThan(50)
  })
})
