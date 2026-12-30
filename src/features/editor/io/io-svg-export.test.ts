import { describe, expect, it } from 'vitest'
import type { LineShape, LineType, Point, Shape, StitchHole } from '../cad/cad-types'
import { insideOut, joinTouching } from '../ops/cutter-plan'
import { buildCutterSvg, buildDrawingSvg, type SvgExportInput } from './io-svg-export'
import { importSvgAsShapes } from './io-svg'

const type = (id: string, role: LineType['role']): LineType => ({ id, name: id, role, style: 'solid', color: '#123456', visible: true })
const types = { cut: type('cut', 'cut'), stitch: type('stitch', 'stitch'), mark: type('mark', 'mark') }
const line = (id: string, a: [number, number], b: [number, number], lineTypeId = 'cut'): LineShape => ({ id, type: 'line', layerId: 'l', lineTypeId, start: { x: a[0], y: a[1] }, end: { x: b[0], y: b[1] } })
const box = (id: string, x: number, y: number, w: number, h: number): Shape[] => [
  // Drawn in no particular order or direction.
  line(`${id}1`, [x, y], [x + w, y]), line(`${id}3`, [x, y + h], [x + w, y + h]), line(`${id}2`, [x + w, y + h], [x + w, y]), line(`${id}4`, [x, y], [x, y + h]),
]
const circle = (id: string, x: number, y: number, radius: number): Shape => ({ id, type: 'ellipse', layerId: 'l', lineTypeId: 'cut', center: { x, y }, radiusX: radius, radiusY: radius, rotationDeg: 0, startAngleDeg: 0, sweepDeg: 360 })
const input = (shapes: Shape[], more: Partial<SvgExportInput> = {}): SvgExportInput => ({ shapes, foldLines: [], stitchHoles: [], lineTypesById: types, stitchHoleRenderMode: 'native', stitchDotRadiusMm: 0.6, unit: 'mm', ...more })
const parse = (svg: string | null) => new DOMParser().parseFromString(svg!, 'image/svg+xml').documentElement
const hole: StitchHole = { id: 'h', shapeId: 's', point: { x: 5, y: 5 }, angleDeg: 0, holeType: 'round', sequence: 0 }

describe('joining touching shapes', () => {
  it('makes one closed path of a rectangle of four lines', () => {
    for (const svg of [buildCutterSvg(input(box('a', 0, 0, 40, 20))), buildDrawingSvg(input(box('a', 0, 0, 40, 20)), { solidStrokes: false })]) {
      const paths = parse(svg).querySelectorAll('path')
      expect(paths).toHaveLength(1)
      expect(paths[0].getAttribute('d')).toBe('M 0 0 L 40 0 L 40 20 L 0 20 L 0 0 Z')
    }
  })
  it('follows arcs and curves either way round and stops where three lines meet', () => {
    const arc: Shape = { id: 'arc', type: 'arc', layerId: 'l', lineTypeId: 'cut', start: { x: 0, y: 20 }, mid: { x: -10, y: 10 }, end: { x: 0, y: 0 } }
    const curve: Shape = { id: 'curve', type: 'cubic', layerId: 'l', lineTypeId: 'cut', start: { x: 40, y: 20 }, control1: { x: 30, y: 30 }, control2: { x: 10, y: 10 }, end: { x: 0, y: 20 } }
    const shapes = [line('top', [0, 0], [40, 0]), arc, curve, line('side', [40, 0.03], [40, 20])]
    const [run, ...rest] = joinTouching(shapes)
    expect(rest).toHaveLength(0)
    expect(run.closed).toBe(true)
    expect(run.parts.map(({ shape, reversed }) => [shape.id, reversed])).toEqual([['top', false], ['side', false], ['curve', false], ['arc', false]])
    expect(joinTouching([...shapes, line('spur', [40, 0], [60, 0])]).filter((entry) => entry.closed)).toHaveLength(0)
  })
  it('cuts what lies inside a piece before the piece', () => {
    const order = insideOut(joinTouching([...box('piece', 0, 0, 100, 60), circle('slot', 50, 30, 10), line('slit', [10, 10], [20, 10])]))
    expect(order.map((run) => run.parts[0].shape.id)).toEqual(['slit', 'slot', 'piece1'])
  })
})

describe('SVG for a cutter', () => {
  const fold = { id: 'f', name: 'Fold', start: { x: 20, y: 0 }, end: { x: 20, y: 20 }, angleDeg: 90, maxAngleDeg: 180 }
  const shapes = [...box('a', 0, 0, 40, 20), line('s', [3, 3], [37, 3], 'stitch'), line('m', [5, 8], [9, 8], 'mark')]
  it('gives every job its own layer, the cuts last, and leaves out lines that only carry holes', () => {
    const root = parse(buildCutterSvg(input(shapes, { foldLines: [fold], stitchHoles: [hole] })))
    expect([...root.children].map((group) => group.id)).toEqual(['Marks', 'Folds', 'Holes', 'Cuts'])
    expect(new Set([...root.children].map((group) => group.firstElementChild!.getAttribute('stroke'))).size).toBe(4)
    expect([...parse(buildCutterSvg(input(shapes))).children].map((group) => group.id)).toContain('Stitch-lines')
  })
  it('is exactly the size of the drawing, with no page behind it', () => {
    const root = parse(buildCutterSvg(input(shapes)))
    expect([root.getAttribute('width'), root.getAttribute('viewBox')]).toEqual(['40mm', '0 0 40 20'])
    const plain = parse(buildDrawingSvg(input(shapes), { solidStrokes: false }))
    expect(plain.querySelector('rect')).toBeNull()
    expect(parseFloat(plain.getAttribute('width')!)).toBeLessThan(43)
  })
})

describe('SVG round trip', () => {
  it('opens again with the same size', () => {
    const drawn: Shape[] = [...box('a', 0, 0, 40, 20), circle('c', 20, 10, 4), { id: 'arc', type: 'arc', layerId: 'l', lineTypeId: 'cut', start: { x: 50, y: 0 }, mid: { x: 60, y: 10 }, end: { x: 50, y: 20 } }]
    const { shapes } = importSvgAsShapes(buildDrawingSvg(input(drawn), { solidStrokes: false })!, { targetLayerId: 'l', targetLineTypeId: 'cut' } as never)
    const points: Point[] = shapes.flatMap((shape) => ('start' in shape ? [shape.start, shape.end] : [shape.center]))
    expect(Math.max(...points.map((point) => point.x)) - Math.min(...points.map((point) => point.x))).toBeCloseTo(50, 1)
  })
})
