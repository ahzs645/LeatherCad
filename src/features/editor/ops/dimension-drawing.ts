import type { DimensionLine, Layer, LineType, Point, Shape, TextShape } from '../cad/cad-types'
import { measuresOnly } from './dimension-links'
import { formatDisplayDistance, toDisplayValue, type DisplayUnit } from './unit-ops'

/**
 * The one description of how a dimension looks. The canvas, the preview while
 * placing one, print and every export draw from it, so the number is the same
 * everywhere.
 */
export type DimensionDrawing = {
  dimension: DimensionLine
  extensionStart: Point
  extensionEnd: Point
  measureStart: Point
  measureEnd: Point
  /** The line stops here and goes on at `secondMeasureStart` to leave room for the number. */
  firstMeasureEnd: Point | null
  secondMeasureStart: Point | null
  /** A radius has one arrow, on the arc. */
  arrowStart?: boolean
  label: {
    point: Point
    text: string
    fontSizeMm: number
    rotationDeg: number
    center: boolean
    /** Under a number that was typed instead of measured. */
    underline?: [Point, Point]
  } | null
}

export const DEFAULT_DIMENSION_GAP_MM = 2
const ARROW_MM = 2

/** Letter widths over the type size, close enough for the sans faces used here. */
export function dimensionTextWidthMm(text: string, fontSizeMm: number) {
  let width = 0
  for (const char of text) width += char === '.' || char === ',' || char === ' ' || char === 'i' ? 0.278 : char === 'm' ? 0.833 : char === 'R' || char === '⌀' ? 0.75 : 0.556
  return width * fontSizeMm
}

const along = (start: Point, end: Point, mm: number): Point => {
  const length = Math.hypot(end.x - start.x, end.y - start.y) || 1
  return { x: start.x + ((end.x - start.x) / length) * mm, y: start.y + ((end.y - start.y) / length) * mm }
}

/** What the dimension measures, in mm. */
export function measuredMm(dim: DimensionLine): number {
  if (dim.kind === 'horizontal') return Math.abs(dim.end.x - dim.start.x)
  if (dim.kind === 'vertical') return Math.abs(dim.end.y - dim.start.y)
  return Math.hypot(dim.end.x - dim.start.x, dim.end.y - dim.start.y)
}

/** The measured number as shown, whatever was typed over it. */
export function measuredText(dim: DimensionLine, unit: DisplayUnit): string {
  const mm = measuredMm(dim)
  const set = typeof dim.precision === 'number' && Number.isFinite(dim.precision) && dim.precision >= 0 ? Math.min(6, Math.floor(dim.precision)) : null
  if (!dim.kind) return formatDisplayDistance(mm, unit, set ?? (unit === 'in' ? 3 : 1))
  // An inch is 25 times a millimetre, so the same fineness takes two more decimals.
  const decimals = unit === 'in' ? Math.min(6, (set ?? 2) + 2) : set ?? 2
  const sign = dim.kind === 'diameter' ? '⌀' : dim.kind === 'radius' ? 'R' : ''
  return `${sign}${toDisplayValue(mm, unit).toFixed(decimals)}${unit === 'in' ? 'in' : ''}`
}

export const dimensionText = (dim: DimensionLine, unit: DisplayUnit) => dim.text ?? measuredText(dim, unit)

/** Turns a direction so that text along it is read from below or from the right. */
function readableDeg(dx: number, dy: number) {
  const deg = (Math.atan2(dy, dx) * 180) / Math.PI
  return deg > 90 - 1e-6 ? deg - 180 : deg <= -90 - 1e-6 ? deg + 180 : deg
}

/** `shownSizeMm` is the size the screen shows small text at, so that the line leaves room for it. */
export function drawDimension(dim: DimensionLine, unit: DisplayUnit, shownSizeMm: (sizeMm: number) => number = (size) => size): DimensionDrawing | null {
  if (measuredMm(dim) < 0.01) return null
  return dim.kind ? drawLinked(dim, dim.kind, unit, shownSizeMm(dim.fontSizeMm ?? 3)) : drawPlain(dim, unit)
}

/** Dimensions from older files: the look they were saved with. */
function drawPlain(dim: DimensionLine, unit: DisplayUnit): DimensionDrawing {
  const dx = dim.end.x - dim.start.x
  const dy = dim.end.y - dim.start.y
  const len = Math.hypot(dx, dy)
  const nx = (-dy / len) * dim.offsetMm
  const ny = (dx / len) * dim.offsetMm
  const measureStart = { x: dim.start.x + nx, y: dim.start.y + ny }
  const measureEnd = { x: dim.end.x + nx, y: dim.end.y + ny }
  const mx = (measureStart.x + measureEnd.x) / 2
  const my = (measureStart.y + measureEnd.y) / 2
  const text = dimensionText(dim, unit)
  const size = dim.fontSizeMm ?? 3.5
  const room = Math.min(Math.max(0, len - 2), Math.max(size * 2.4, text.length * size * 0.62 + size * 1.2))
  const textInside = dim.textInside !== false
  const split = dim.singleLine !== true && dim.arrowOnly !== true && textInside && len > room + 2
  const placed = Boolean(dim.labelPoint)
  const outside = size * 1.4
  const labelPoint = !textInside && !placed
    ? {
        x: mx + (-dy / len) * (dim.offsetMm > 0 ? outside : -outside),
        y: my + (dx / len) * (dim.offsetMm > 0 ? outside : -outside),
      }
    : dim.labelPoint ?? { x: mx, y: my }
  return {
    dimension: dim,
    extensionStart: dim.start,
    extensionEnd: dim.end,
    measureStart,
    measureEnd,
    firstMeasureEnd: split ? along(measureStart, measureEnd, len / 2 - room / 2) : null,
    secondMeasureStart: split ? along(measureStart, measureEnd, len / 2 + room / 2) : null,
    label: dim.arrowOnly ? null : {
      point: labelPoint,
      text,
      fontSizeMm: size,
      rotationDeg: (dim.labelRotationDeg ?? 0) + (dim.textReverse ? 180 : 0),
      center: !placed || dim.labelPlacement === 'center',
    },
  }
}

function drawLinked(dim: DimensionLine, kind: NonNullable<DimensionLine['kind']>, unit: DisplayUnit, size: number): DimensionDrawing {
  const { start, end, offsetMm } = dim
  const round = kind === 'diameter' || kind === 'radius'
  const length = Math.hypot(end.x - start.x, end.y - start.y) || 1
  const normal = kind === 'horizontal' ? { x: 0, y: 1 } : kind === 'vertical' ? { x: 1, y: 0 } : { x: -(end.y - start.y) / length, y: (end.x - start.x) / length }
  const text = dimensionText(dim, unit)
  const width = dimensionTextWidthMm(text, size)

  const room = width + size * 0.6
  // A number too long for a small circle stands outside it.
  const crowded = length <= room + ARROW_MM * 2
  const beyond = round && (offsetMm > 0 || crowded) ? Math.max(offsetMm, DEFAULT_DIMENSION_GAP_MM) : 0
  const measureStart = round ? start : kind === 'horizontal' ? { x: start.x, y: start.y + offsetMm } : kind === 'vertical' ? { x: start.x + offsetMm, y: start.y } : { x: start.x + normal.x * offsetMm, y: start.y + normal.y * offsetMm }
  const measureEnd = round ? end : kind === 'horizontal' ? { x: end.x, y: start.y + offsetMm } : kind === 'vertical' ? { x: start.x + offsetMm, y: end.y } : { x: end.x + normal.x * offsetMm, y: end.y + normal.y * offsetMm }
  const span = Math.hypot(measureEnd.x - measureStart.x, measureEnd.y - measureStart.y) || 1
  const way = { x: (measureEnd.x - measureStart.x) / span, y: (measureEnd.y - measureStart.y) / span }
  const rotationDeg = readableDeg(way.x, way.y)
  const middle = { x: (measureStart.x + measureEnd.x) / 2, y: (measureStart.y + measureEnd.y) / 2 }
  // A number without room stands on the far side of its line, away from what is measured.
  const outward = offsetMm < 0 ? -1 : 1

  const showsText = dim.arrowOnly !== true
  const fits = span > room + ARROW_MM * 2
  const inLine = showsText && dim.textInside !== false && dim.singleLine !== true && fits && beyond === 0
  let point = middle
  // A pointer that runs out past the rim carries its number at the end.
  if (beyond > 0) point = { x: end.x + way.x * (beyond + width / 2 + size * 0.3), y: end.y + way.y * (beyond + width / 2 + size * 0.3) }
  else if (!inLine) {
    const across = { x: normal.x * outward, y: normal.y * outward }
    point = { x: middle.x + across.x * size * 0.85, y: middle.y + across.y * size * 0.85 }
  }
  const turn = (rotationDeg * Math.PI) / 180
  const right = { x: Math.cos(turn), y: Math.sin(turn) }
  const down = { x: -right.y, y: right.x }
  const under = (side: number): Point => ({
    x: point.x + right.x * (width / 2) * side + down.x * size * 0.55,
    y: point.y + right.y * (width / 2) * side + down.y * size * 0.55,
  })
  return {
    dimension: dim,
    extensionStart: start,
    extensionEnd: beyond > 0 ? along(end, { x: end.x + way.x, y: end.y + way.y }, beyond) : end,
    measureStart,
    measureEnd,
    firstMeasureEnd: inLine ? along(measureStart, measureEnd, span / 2 - room / 2) : null,
    secondMeasureStart: inLine ? along(measureStart, measureEnd, span / 2 + room / 2) : null,
    ...(kind === 'radius' ? { arrowStart: false } : {}),
    label: showsText ? {
      point,
      text,
      fontSizeMm: size,
      rotationDeg: rotationDeg + (dim.textReverse ? 180 : 0),
      center: true,
      ...(dim.textByHand ? { underline: [under(-1), under(1)] } : {}),
    } : null,
  }
}

/** Dimensions go out of view with their layer, on screen and in every output. */
export function shownDimensions(dims: DimensionLine[], layers: ReadonlyArray<Pick<Layer, 'id' | 'visible'>>): DimensionLine[] {
  const hidden = new Set(layers.filter((layer) => !layer.visible).map((layer) => layer.id))
  return hidden.size === 0 ? dims : dims.filter((dim) => !hidden.has(dim.layerId))
}

/** The dimension whose number is at `point`. */
export function dimensionNumberAt(dims: DimensionLine[], point: Point, unit: DisplayUnit, scale: number): DimensionLine | null {
  // Small numbers are shown larger on screen, about 11 px high.
  const shown = (size: number) => Math.max(size, 11 / scale)
  return [...dims].reverse().find((dim) => {
    const label = drawDimension(dim, unit, shown)?.label
    if (!label) return false
    const turn = (-label.rotationDeg * Math.PI) / 180
    const dx = point.x - label.point.x
    const dy = point.y - label.point.y
    const x = dx * Math.cos(turn) - dy * Math.sin(turn)
    const y = dx * Math.sin(turn) + dy * Math.cos(turn)
    const width = dimensionTextWidthMm(label.text, shown(label.fontSizeMm))
    return Math.abs(label.center ? x : x - width / 2) <= width / 2 + 2 / scale && Math.abs(y) <= shown(label.fontSizeMm) * 0.75
  }) ?? null
}

/** Ids of the lines and numbers a dimension is exported as. */
export const DIMENSION_SHAPE_PREFIX = 'dimension-'

type DimensionShapeOptions = {
  dimensions: DimensionLine[]
  unit: DisplayUnit
  /** Only dimensions of these shapes, when just a selection goes out. */
  onlyShapeIds?: ReadonlySet<string> | null
  lineTypesById: Readonly<Record<string, LineType | undefined>>
  /** Used where a dimension sits on a line type that a machine would cut, stitch or fold. */
  markLineTypeId: string
}

/** Dimensions as plain lines and text, for print, SVG, DXF and PDF. */
export function dimensionShapes({ dimensions, unit, onlyShapeIds, lineTypesById, markLineTypeId }: DimensionShapeOptions): Shape[] {
  return dimensions.flatMap((dim): Shape[] => {
    if (onlyShapeIds && !measuresOnly(dim, onlyShapeIds)) return []
    const drawing = drawDimension(dim, unit)
    if (!drawing) return []
    const role = lineTypesById[dim.lineTypeId]?.role
    const style = { layerId: dim.layerId, lineTypeId: role === 'mark' || role === 'guide' ? dim.lineTypeId : markLineTypeId, strokeWidthOverride: 0.2 }
    const shapes: Shape[] = []
    const line = (start: Point, end: Point) => {
      if (Math.hypot(end.x - start.x, end.y - start.y) > 1e-6) shapes.push({ id: `${DIMENSION_SHAPE_PREFIX}${dim.id}-${shapes.length}`, type: 'line', ...style, start, end })
    }
    const arrow = (tip: Point, from: Point) => {
      const back = along(tip, from, Math.min(ARROW_MM, Math.hypot(tip.x - from.x, tip.y - from.y) / 2))
      const half = { x: -(back.y - tip.y) * 0.25, y: (back.x - tip.x) * 0.25 }
      line(tip, { x: back.x + half.x, y: back.y + half.y })
      line(tip, { x: back.x - half.x, y: back.y - half.y })
    }
    line(drawing.extensionStart, drawing.measureStart)
    line(drawing.measureEnd, drawing.extensionEnd)
    if (drawing.firstMeasureEnd && drawing.secondMeasureStart) {
      line(drawing.measureStart, drawing.firstMeasureEnd)
      line(drawing.secondMeasureStart, drawing.measureEnd)
    } else line(drawing.measureStart, drawing.measureEnd)
    if (drawing.arrowStart !== false) arrow(drawing.measureStart, drawing.measureEnd)
    arrow(drawing.measureEnd, drawing.measureStart)
    const { label } = drawing
    if (label) {
      if (label.underline) line(...label.underline)
      shapes.push(labelShape(`${DIMENSION_SHAPE_PREFIX}${dim.id}-text`, style, label))
    }
    return shapes
  })
}

function labelShape(id: string, style: { layerId: string; lineTypeId: string }, label: NonNullable<DimensionDrawing['label']>): TextShape {
  const turn = (label.rotationDeg * Math.PI) / 180
  const right = { x: Math.cos(turn), y: Math.sin(turn) }
  const width = dimensionTextWidthMm(label.text, label.fontSizeMm)
  // Text shapes start at the left of the baseline; the label is given by its middle.
  const back = label.center ? width / 2 : 0
  const drop = label.center ? label.fontSizeMm * 0.36 : 0
  const start = { x: label.point.x - right.x * back - right.y * drop, y: label.point.y - right.y * back + right.x * drop }
  return {
    id, type: 'text', layerId: style.layerId, lineTypeId: style.lineTypeId,
    start, end: { x: start.x + right.x * width, y: start.y + right.y * width },
    text: label.text, fontFamily: 'Arial', fontSizeMm: label.fontSizeMm, transform: 'none', radiusMm: 0, sweepDeg: 0,
  }
}
