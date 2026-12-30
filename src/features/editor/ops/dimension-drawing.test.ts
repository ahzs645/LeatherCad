import { describe, expect, it } from 'vitest'
import type { DimensionLine, LineType, Shape } from '../cad/cad-types'
import { dimensionShapes, drawDimension, measuredText } from './dimension-drawing'

const dim = (extra: Partial<DimensionLine>): DimensionLine => ({ id: 'd', kind: 'aligned', start: { x: 0, y: 0 }, end: { x: 100, y: 0 }, offsetMm: 2, precision: 2, layerId: 'l', lineTypeId: 'mark', ...extra })
const types = { mark: { id: 'mark', role: 'mark' }, cut: { id: 'cut', role: 'cut' } } as unknown as Record<string, LineType>
const out = (entry: DimensionLine): Shape[] => dimensionShapes({ dimensions: [entry], unit: 'mm', lineTypesById: types, markLineTypeId: 'mark' })
const words = (shapes: Shape[]) => shapes.flatMap((shape) => (shape.type === 'text' ? [shape.text] : []))

describe('dimension numbers', () => {
  it('writes lengths, diameters and radii', () => {
    expect(measuredText(dim({}), 'mm')).toBe('100.00')
    expect(measuredText(dim({}), 'in')).toBe('3.9370in')
    expect(measuredText(dim({ kind: 'diameter', end: { x: 50, y: 0 } }), 'mm')).toBe('⌀50.00')
    expect(measuredText(dim({ kind: 'radius', end: { x: 25, y: 0 } }), 'mm')).toBe('R25.00')
    expect(measuredText(dim({ kind: 'horizontal', end: { x: 30, y: 40 } }), 'mm')).toBe('30.00')
    expect(measuredText(dim({ kind: 'vertical', end: { x: 30, y: 40 } }), 'mm')).toBe('40.00')
  })

  it('writes dimensions of older files as before', () => {
    expect(measuredText({ ...dim({ precision: undefined }), kind: undefined }, 'mm')).toBe('100.0mm')
  })
})

describe('dimension drawing', () => {
  it('stands the gap away from the line, square to it or level', () => {
    expect(drawDimension(dim({}), 'mm')).toMatchObject({ measureStart: { x: 0, y: 2 }, measureEnd: { x: 100, y: 2 } })
    const level = drawDimension(dim({ kind: 'horizontal', end: { x: 100, y: 30 }, offsetMm: -5 }), 'mm')
    expect(level).toMatchObject({ measureStart: { x: 0, y: -5 }, measureEnd: { x: 100, y: -5 }, extensionEnd: { x: 100, y: 30 } })
    const upright = drawDimension(dim({ kind: 'vertical', end: { x: 30, y: 60 }, offsetMm: 40 }), 'mm')
    expect(upright).toMatchObject({ measureStart: { x: 40, y: 0 }, measureEnd: { x: 40, y: 60 } })
    expect(upright?.label?.rotationDeg).toBe(-90)
  })

  it('leaves room for the number, or puts it beside a short line', () => {
    expect(drawDimension(dim({}), 'mm')?.firstMeasureEnd).not.toBeNull()
    const short = drawDimension(dim({ end: { x: 4, y: 0 } }), 'mm')
    expect(short?.firstMeasureEnd).toBeNull()
    expect(short?.label?.point.y).toBeGreaterThan(2)
  })

  it('has nothing to draw when it measures nothing', () => {
    expect(drawDimension(dim({ kind: 'vertical' }), 'mm')).toBeNull()
  })

  it('goes out as lines and the same text, on a line type that is not cut', () => {
    const shapes = out(dim({ lineTypeId: 'cut' }))
    expect(words(shapes)).toEqual(['100.00'])
    expect(new Set(shapes.map((shape) => shape.lineTypeId))).toEqual(new Set(['mark']))
    const text = shapes.find((shape) => shape.type === 'text')
    expect(text?.type === 'text' && (text.start.x + text.end.x) / 2).toBeCloseTo(50)
  })

  it('underlines a number that was typed', () => {
    const typed = out(dim({ text: 'about 10', textByHand: true }))
    expect(words(typed)).toEqual(['about 10'])
    expect(typed.length).toBe(out(dim({ text: 'about 10' })).length + 1)
  })
})
