import { describe, expect, it } from 'vitest'

import { resolveConnectionSide } from '../assembly/seam-geometry'
import { distance } from '../cad/cad-geometry'
import type { FoldLine, LineShape, LineType, PatternPiece, Point, SeamConnection, Shape, StitchHole, TextShape } from '../cad/cad-types'
import { HARD_SEAM_PATTERNS } from '../data/hard-seam-patterns'
import { SEAMED_PATTERN_PRESETS } from '../data/seamed-sample-patterns'
import { buildPieceMeshes } from '../three/piece-mesh-data'
import { chainsByShape, detectOutlines } from './outline-detection'
import { pointAlongPolyline } from './pattern-piece-ops'
import { documentOutlines, type PieceDocument } from './piece-outline'
import { spreadPiece, type SpreadRequest, type SpreadResult } from './piece-spread'

const lineTypes = [{ id: 'cut', role: 'cut' }, { id: 'stitch', role: 'stitch' }] as LineType[]
const base = { layerId: 'layer', lineTypeId: 'cut' }
const line = (id: string, start: [number, number], end: [number, number], more: Partial<LineShape> = {}): LineShape =>
  ({ id, type: 'line', ...base, start: { x: start[0], y: start[1] }, end: { x: end[0], y: end[1] }, ...more })
const box = (id: string, x: number, y: number, width: number, height: number): LineShape[] => [
  line(`${id}-top`, [x, y], [x + width, y]),
  line(`${id}-right`, [x + width, y], [x + width, y + height]),
  line(`${id}-bottom`, [x + width, y + height], [x, y + height]),
  line(`${id}-left`, [x, y + height], [x, y]),
]
const piece = (id: string, internalShapeIds: string[] = []): PatternPiece => ({
  id, name: id, boundaryShapeId: `${id}-top`, internalShapeIds, layerId: 'layer', quantity: 1, onFold: false, orientation: 'any', allowFlip: true, includeInLayout: true, locked: false,
})
const seam = (id: string, from: [string, string], to: [string, string], more: Partial<SeamConnection> = {}): SeamConnection => ({
  id, kind: 'sewn', from: { pieceId: from[0], edgeIndex: 0, boundaryShapeId: `${from[0]}-${from[1]}` }, to: { pieceId: to[0], edgeIndex: 0, boundaryShapeId: `${to[0]}-${to[1]}` }, ...more,
})
const document = (more: Partial<PieceDocument> = {}): PieceDocument => ({
  shapes: box('front', 0, 0, 200, 100), lineTypes, foldLines: [], stitchHoles: [], patternPieces: [piece('front')], seamConnections: [], pieceInterfaces: [],
  pieceNotches: [], piecePlacementLabels: [], seamAllowances: [], hardwareMarkers: [], dimensionLines: [], ...more,
})
const spread = (doc: PieceDocument, more: Partial<SpreadRequest> = {}) => spreadPiece({
  document: doc, shapeId: 'front-top', exit: { x: 80, y: 0 }, pivot: { x: 80, y: 100 }, amount: { gainMm: 10 }, cuts: 1, moves: 'smaller', partner: false, ...more,
})
const done = (result: ReturnType<typeof spreadPiece>): SpreadResult => {
  if (!result.ok) throw new Error(result.reason)
  return result
}
const seamLengths = (doc: PieceDocument, id = doc.seamConnections[0].id) => {
  const meshes = new Map(buildPieceMeshes(doc.patternPieces, chainsByShape(detectOutlines(doc.shapes, lineTypes))).map((mesh) => [mesh.pieceId, mesh]))
  const found = doc.seamConnections.find((entry) => entry.id === id)!
  return [resolveConnectionSide(meshes, found, 'from')!.lengthMm, resolveConnectionSide(meshes, found, 'to')!.lengthMm]
}
const outlineOf = (doc: PieceDocument, id = 'front') => documentOutlines(doc).closed.find((entry) => entry.piece?.id === id)!
const hole = (id: string, shapeId: string, x: number, y: number, sequence: number): StitchHole => ({ id, shapeId, point: { x, y }, angleDeg: 0, holeType: 'round', sequence })

describe('slash and spread', () => {
  it('makes the edge longer by exactly what was asked, with lines and one arc', () => {
    const result = done(spread(document()))
    expect(result.gainMm).toBeCloseTo(10, 6)
    const { path, chain } = outlineOf(result.document)
    expect(chain.isClosed).toBe(true)
    expect(path.length).toBeCloseTo(610, 2)
    expect(result.document.shapes.map((shape) => shape.type).sort()).toEqual(['arc', 'line', 'line', 'line', 'line', 'line', 'line'])
    // The larger part, on the right, has not moved and keeps the ids.
    expect(result.document.shapes.find((shape) => shape.id === 'front-right')).toEqual(document().shapes[1])
    expect(result.document.shapes.find((shape) => shape.id === 'front-top')).toMatchObject({ start: { x: 80, y: 0 }, end: { x: 200, y: 0 } })
  })

  it('closes by a negative length, and by an angle', () => {
    expect(outlineOf(done(spread(document(), { amount: { gainMm: -8 } })).document).path.length).toBeCloseTo(592, 2)
    const turned = done(spread(document(), { amount: { angleDeg: 5 } }))
    expect(turned.gainMm).toBeCloseTo((100 * 5 * Math.PI) / 180, 6)
    expect(turned.angleDeg).toBeCloseTo(5, 9)
  })

  it('leaves the leather where it was on average when both sides move', () => {
    const { document: after } = done(spread(document(), { moves: 'both', exit: { x: 100, y: 0 }, pivot: { x: 100, y: 100 } }))
    const corners = outlineOf(after).chain.polygon
    expect(Math.min(...corners.map(({ x }) => x)) + Math.max(...corners.map(({ x }) => x))).toBeCloseTo(200, 3)
  })

  it('changes the piece it is sewn to by the same length', () => {
    const doc = document({
      shapes: [...box('front', 0, 0, 200, 100), ...box('back', 0, -130, 200, 110)],
      patternPieces: [piece('front'), piece('back')],
      seamConnections: [seam('s', ['front', 'top'], ['back', 'bottom'])],
    })
    const alone = done(spread(doc))
    expect(alone.partners).toEqual([{ name: 'back', changed: false }])
    expect(seamLengths(alone.document)).toEqual([expect.closeTo(210, 2), expect.closeTo(200, 6)])
    const both = done(spread(doc, { partner: true }))
    expect(both.partners).toEqual([{ name: 'back', changed: true }])
    const [from, to] = seamLengths(both.document)
    expect(from).toBeCloseTo(210, 2)
    expect(to).toBeCloseTo(from, 2)
    // The cut lands at the same place of the seam on both.
    const [, opened] = both.document.seamConnections[0].toSpans!
    const join = both.document.shapes.find((shape) => shape.id === opened.boundaryShapeId) as LineShape
    expect(Math.min(distance(join.start, { x: 80, y: -20 }), distance(join.end, { x: 80, y: -20 }))).toBeLessThan(0.01)
  })

  it('bends a narrow strip evenly instead of kinking it, and leaves its other seam alone', () => {
    const doc = document({
      shapes: [...box('front', 0, 0, 200, 100), ...box('strip', 0, -60, 200, 20), ...box('back', 0, -200, 200, 100)],
      patternPieces: [piece('front'), piece('strip'), piece('back')],
      seamConnections: [seam('s', ['front', 'top'], ['strip', 'bottom']), seam('t', ['strip', 'top'], ['back', 'bottom'])],
    })
    const result = done(spread(doc, { partner: true }))
    const [from, to] = seamLengths(result.document, 's')
    expect(to).toBeCloseTo(from, 1)
    expect(seamLengths(result.document, 't')).toEqual([expect.closeTo(200, 1), expect.closeTo(200, 6)])
    expect(result.document.shapes.filter((shape) => shape.type === 'arc').length).toBeGreaterThan(3)
  })

  it('spreads several cuts evenly along the edge', () => {
    const result = done(spread(document(), { cuts: 4, amount: { gainMm: 20 } }))
    expect(result.cutLines.map((cut) => cut.end.x)).toEqual([25, 75, 125, 175])
    expect(outlineOf(result.document).path.length).toBeCloseTo(620, 2)
    const arcs = result.document.shapes.filter((shape) => shape.type === 'arc') as Array<{ start: Point; end: Point }>
    expect(arcs).toHaveLength(4)
    for (const arc of arcs) expect(distance(arc.start, arc.end)).toBeCloseTo(5, 1)
  })

  it('takes along what is on the moving side and joins up what the cut goes through', () => {
    const circle = (id: string, x: number, y: number): Shape => ({ id, type: 'ellipse', ...base, center: { x, y }, radiusX: 5, radiusY: 5, rotationDeg: 0, startAngleDeg: 0, sweepDeg: 360 })
    const text: TextShape = { id: 'mark', type: 'text', ...base, start: { x: 20, y: 60 }, end: { x: 40, y: 60 }, text: 'A', fontFamily: 'x', fontSizeMm: 8, transform: 'none', radiusMm: 0, sweepDeg: 0 }
    const fold: FoldLine = { id: 'fold', name: 'fold', pieceId: 'front', start: { x: 0, y: 50 }, end: { x: 200, y: 50 }, angleDeg: 90, maxAngleDeg: 180 }
    const doc = document({
      shapes: [...box('front', 0, 0, 200, 100), circle('hole', 30, 30), circle('still', 150, 30), line('sewing', [4, 4], [196, 4], { lineTypeId: 'stitch' }), text],
      patternPieces: [piece('front', ['hole', 'still', 'sewing'])],
      stitchHoles: Array.from({ length: 49 }, (_, index) => hole(`h${index}`, 'sewing', 4 + index * 4, 4, index)),
      foldLines: [fold],
      pieceNotches: [
        { id: 'moved', pieceId: 'front', edgeIndex: 0, t: 0.1, style: 'single', lengthMm: 3, widthMm: 2, angleMode: 'normal', showOnSeam: false },
        { id: 'stays', pieceId: 'front', edgeIndex: 0, t: 0.75, style: 'single', lengthMm: 3, widthMm: 2, angleMode: 'normal', showOnSeam: false },
      ],
      hardwareMarkers: [{ id: 'snap', layerId: 'layer', point: { x: 40, y: 40 }, kind: 'snap', label: '', holeDiameterMm: 4, spacingMm: 0, visible: true }],
      seamAllowances: [{ id: 'a', pieceId: 'front', enabled: true, defaultOffsetMm: 3, edgeOverrides: [{ edgeIndex: 0, offsetMm: 9 }] }],
    })
    const { document: after, addedHoles } = done(spread(doc))
    const angle = -0.1
    const turned = ({ x, y }: Point) => ({
      x: 80 + (x - 80) * Math.cos(angle) - (y - 100) * Math.sin(angle), y: 100 + (x - 80) * Math.sin(angle) + (y - 100) * Math.cos(angle),
    })
    const close = (point: Point) => ({ x: expect.closeTo(point.x, 6), y: expect.closeTo(point.y, 6) })
    const byId = new Map(after.shapes.map((shape) => [shape.id, shape]))
    expect(byId.get('hole')).toMatchObject({ center: close(turned({ x: 30, y: 30 })) })
    expect(byId.get('still')).toMatchObject({ center: { x: 150, y: 30 } })
    expect(byId.get('mark')).toMatchObject({ start: close(turned(text.start)), end: close(turned(text.end)) })
    expect(after.hardwareMarkers[0].point).toEqual(close(turned({ x: 40, y: 40 })))
    expect(after.foldLines[0]).toMatchObject({ id: 'fold', start: close(turned(fold.start)), end: fold.end })

    // The stitch line is three lines of one run now, with holes as far apart as before.
    const sewing = after.shapes.filter((shape) => shape.lineTypeId === 'stitch')
    expect(sewing.map((shape) => shape.type).sort()).toEqual(['arc', 'line', 'line'])
    expect(after.patternPieces[0].internalShapeIds).toHaveLength(5)
    expect(addedHoles).toBe(2)
    const holes = [...after.stitchHoles].sort((a, b) => a.sequence - b.sequence)
    expect(holes).toHaveLength(51)
    for (let index = 1; index < holes.length; index += 1) {
      expect(distance(holes[index].point, holes[index - 1].point)).toBeGreaterThan(3.5)
      expect(distance(holes[index].point, holes[index - 1].point)).toBeLessThan(5)
    }

    const { chain } = outlineOf(after)
    const place = (id: string) => {
      const notch = after.pieceNotches.find((entry) => entry.id === id)!
      return pointAlongPolyline(chain.polygon, notch.edgeIndex, notch.t)!.point
    }
    expect(place('moved')).toEqual(close(turned({ x: 20, y: 0 })))
    expect(place('stays')).toEqual(close({ x: 150, y: 0 }))
    const wide = after.seamAllowances[0].edgeOverrides.map(({ edgeIndex }) => chain.polygon[edgeIndex].y)
    expect(wide.length).toBeGreaterThan(2)
    expect(Math.max(...wide)).toBeLessThan(10)
  })

  it('takes out holes in leather that goes when it closes', () => {
    const doc = document({ stitchHoles: Array.from({ length: 41 }, (_, index) => hole(`h${index}`, 'front-top', index * 5, 0, index)) })
    const { document: after, removedHoles } = done(spread(doc, { amount: { gainMm: -10 } }))
    expect(removedHoles).toBe(2)
    const holes = [...after.stitchHoles].sort((a, b) => a.sequence - b.sequence)
    for (let index = 1; index < holes.length; index += 1) {
      expect(distance(holes[index].point, holes[index - 1].point)).toBeCloseTo(5, 0)
    }
  })

  it('turns about a stitch hole inside, closing up the edge behind it', () => {
    const { document: after } = done(spread(document(), { pivot: { x: 80, y: 90 }, amount: { gainMm: 9 } }))
    // Opens 9 at the top and closes 1 at the bottom.
    expect(outlineOf(after).path.length).toBeCloseTo(608, 1)
  })

  it('keeps a seam behind the turning point equal too', () => {
    const doc = document({
      shapes: [...box('front', 0, 0, 200, 100), ...box('back', 0, 120, 200, 110)],
      patternPieces: [piece('front'), piece('back')],
      seamConnections: [seam('s', ['front', 'bottom'], ['back', 'top'])],
    })
    const { document: after, partners } = done(spread(doc, { pivot: { x: 80, y: 90 }, amount: { gainMm: 18 }, partner: true }))
    const [from, to] = seamLengths(after)
    expect(partners).toEqual([{ name: 'back', changed: true }])
    expect(from).toBeCloseTo(198, 1)
    expect(to).toBeCloseTo(from, 2)
  })

  it('says why it cannot, and how much would work', () => {
    const cutOut: Shape = { id: 'hole', type: 'ellipse', ...base, center: { x: 80, y: 50 }, radiusX: 5, radiusY: 5, rotationDeg: 0, startAngleDeg: 0, sweepDeg: 360 }
    expect(spread(document({ shapes: [...box('front', 0, 0, 200, 100), cutOut] }))).toMatchObject({ ok: false, reason: expect.stringContaining('cut-out') })
    expect(spread(document({ shapes: box('front', 0, 0, 200, 100).slice(0, 3) }))).toMatchObject({ ok: false, reason: expect.stringContaining('open') })
    const far = spread(document(), { amount: { gainMm: -190 } })
    expect(far).toMatchObject({ ok: false, reason: expect.stringContaining('close') })
    const { largest } = far as { largest: number }
    expect(largest).toBeLessThan(-20)
    expect(spread(document(), { amount: { gainMm: largest } }).ok).toBe(true)
    // A U: swinging one arm runs it into the other.
    const u = [[0, 0], [60, 0], [60, 80], [70, 80], [70, 0], [130, 0], [130, 120], [0, 120]] as Array<[number, number]>
    const shapes = u.map((point, index) => line(index === 0 ? 'front-top' : `u${index}`, point, u[(index + 1) % u.length]))
    const arms = spreadPiece({ document: document({ shapes }), shapeId: 'front-top', exit: { x: 65, y: 120 }, pivot: { x: 65, y: 80 }, amount: { gainMm: 30 }, cuts: 1, moves: 'smaller', partner: false })
    expect(arms).toMatchObject({ ok: false, reason: expect.stringContaining('fold over itself'), largest: expect.any(Number) })
    expect((arms as { largest: number }).largest).toBeLessThan(6)
  })

  it('works on curved outlines without turning curves into lines', () => {
    const shapes: Shape[] = [
      { id: 'front-top', type: 'arc', ...base, start: { x: 0, y: 40 }, mid: { x: 60, y: 0 }, end: { x: 120, y: 40 } },
      { id: 'side', type: 'cubic', ...base, start: { x: 120, y: 40 }, control1: { x: 150, y: 60 }, control2: { x: 140, y: 110 }, end: { x: 110, y: 120 } },
      line('low', [110, 120], [0, 120]), line('left', [0, 120], [0, 40]),
    ]
    const doc = document({ shapes })
    const before = outlineOf(doc).path.length
    const { document: after } = done(spreadPiece({ document: doc, shapeId: 'low', exit: { x: 70, y: 0.8 }, pivot: { x: 60, y: 120 }, amount: { gainMm: 6 }, cuts: 1, moves: 'smaller', partner: false }))
    expect(outlineOf(after).path.length - before).toBeCloseTo(6, 1)
    expect(after.shapes.filter((shape) => shape.type === 'line')).toHaveLength(3)
    expect(after.shapes.length).toBe(7)
  })

  it('keeps every seam of the shipped patterns as equal as it was, wherever it is cut', () => {
    // The same places every run.
    let seed = 7
    const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    let opened = 0
    for (const { doc: source } of [...HARD_SEAM_PATTERNS, ...SEAMED_PATTERN_PRESETS]) {
      const doc = document({ ...source, shapes: source.objects } as unknown as Partial<PieceDocument>)
      const outlines = documentOutlines(doc).closed.filter((entry) => entry.piece)
      const gaps = (at: PieceDocument) => at.seamConnections.map(({ id }) => { const [from, to] = seamLengths(at, id); return Math.abs(from - to) })
      const before = gaps(doc)
      for (let index = 0; index < 8; index += 1) {
        const outline = outlines[Math.floor(chance() * outlines.length)]
        const s = chance() * outline.path.length
        const gainMm = (chance() - 0.4) * 30
        const result = spreadPiece({
          document: doc, shapeId: outline.chain.shapeIds[0], exit: outline.path.at(s), pivot: outline.path.at(s + outline.path.length * (0.3 + 0.4 * chance())),
          amount: { gainMm }, cuts: index % 4 === 0 ? 3 : 1, moves: index % 2 === 0 ? 'smaller' : 'both', partner: true,
        })
        if (!result.ok) continue
        opened += 1
        expect(result.gainMm).toBeCloseTo(gainMm, 3)
        expect(outlineOf(result.document, outline.piece!.id)).toBeDefined()
        if (result.partners.some((partner) => !partner.changed)) continue
        gaps(result.document).forEach((gap, seamIndex) => expect(gap).toBeLessThan(before[seamIndex] + 0.35))
      }
    }
    expect(opened).toBeGreaterThan(60)
  })
})
