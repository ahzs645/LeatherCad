import { isNativeCurve, nativeCurveBounds, nativeCurveToEditable } from '../cad/native-curve-ops'
import type { CubicShape } from '../cad/cad-types'
import { sampleShapePoints } from '../cad/cad-geometry'
import type { LineTypeStyle, Shape, StitchHole } from '../cad/cad-types'
import { textRuns } from '../ops/text-shape-ops'
import { createStitchHolePrimitive, type StitchHoleRenderMode } from '../ops/stitch-hole-render'

const MM_TO_PT = 72 / 25.4
const DEFAULT_MARGIN_MM = 10
const DEFAULT_LINE_WIDTH_PT = 0.8
/** Mean letter width over size: in Helvetica, and in the estimate text is sampled with. */
const HELVETICA_WIDTH_RATIO = 0.5
const TEXT_ESTIMATE_RATIO = 0.62

type PdfExportOptions = {
  marginMm?: number
  lineWidthPt?: number
  lineTypeColors?: Record<string, string>
  lineTypeStyles?: Record<string, LineTypeStyle>
  lineTypeStrokeWidthsMm?: Record<string, number>
  forceSolidLineStyle?: boolean
  stitchHoles?: StitchHole[]
  stitchHoleRenderMode?: StitchHoleRenderMode
  stitchDotRadiusMm?: number
}

type StrokeSegment = {
  opacity?: number
  cubic?: CubicShape
  points: Array<{ x: number; y: number }>
  colorHex: string
  style: LineTypeStyle
  lineWidthPt: number
  fill?: boolean
  text?: { runs: ReturnType<typeof textRuns>; sizeMm: number }
}

function clampMin(value: number, minimum: number) {
  if (!Number.isFinite(value)) {
    return minimum
  }
  return Math.max(minimum, value)
}

function toFixedPdf(value: number) {
  return Number.isFinite(value) ? value.toFixed(3) : '0.000'
}

function normalizeHex(hex: string | undefined, fallback = '#0f172a') {
  if (typeof hex !== 'string') {
    return fallback
  }
  const trimmed = hex.trim()
  return /^#[0-9a-f]{6}$/i.test(trimmed) ? trimmed.toLowerCase() : fallback
}

function hexToRgbUnit(hex: string) {
  const safe = normalizeHex(hex)
  const red = Number.parseInt(safe.slice(1, 3), 16) / 255
  const green = Number.parseInt(safe.slice(3, 5), 16) / 255
  const blue = Number.parseInt(safe.slice(5, 7), 16) / 255
  return { red, green, blue }
}

/** Latin text as a PDF string; the built-in font has no other letters. */
function pdfString(text: string) {
  // The built-in font has no diameter sign; the letter Ø is the usual stand-in.
  return [...text.replaceAll('⌀', 'Ø')].map((char) => {
    const code = char.charCodeAt(0)
    if (code < 32 || code > 255 || char.length > 1) return '?'
    return code > 126 || '\\()'.includes(char) ? `\\${code.toString(8).padStart(3, '0')}` : char
  }).join('')
}

function dashPattern(style: LineTypeStyle) {
  if (style === 'center') {
    return '[15 4 4 4] 0 d'
  }
  if (style === 'dash-dot') {
    return '[9 4 1.2 4] 0 d'
  }
  if (style === 'dash-dot-dot') {
    return '[9 4 1.2 3 1.2 3] 0 d'
  }
  if (style === 'dashed') {
    return '[8 5] 0 d'
  }
  if (style === 'dotted') {
    return '[1.2 3.2] 0 d'
  }
  return '[] 0 d'
}

function resolveShapeLineWidthPt(
  shape: Shape,
  lineTypeStrokeWidthsMm: Record<string, number>,
  fallbackLineWidthPt: number,
) {
  const shapeStrokeWidthMm =
    'strokeWidthOverride' in shape && typeof shape.strokeWidthOverride === 'number'
      ? shape.strokeWidthOverride
      : undefined
  const lineTypeStrokeWidthMm = shapeStrokeWidthMm ?? lineTypeStrokeWidthsMm[shape.lineTypeId]
  if (typeof lineTypeStrokeWidthMm !== 'number' || !Number.isFinite(lineTypeStrokeWidthMm)) {
    return fallbackLineWidthPt
  }
  return clampMin(lineTypeStrokeWidthMm * MM_TO_PT, 0.1)
}

function approximateCirclePoints(center: { x: number; y: number }, radius: number, steps = 24) {
  return Array.from({ length: steps }, (_, index) => {
    const angle = (index / steps) * Math.PI * 2
    return {
      x: center.x + Math.cos(angle) * radius,
      y: center.y + Math.sin(angle) * radius,
    }
  })
}

function buildFilledPath(points: Array<{ x: number; y: number }>) {
  if (points.length < 2) {
    return points
  }
  return [...points, points[0]]
}

function buildSegments(
  shapes: Shape[],
  options: Required<
    Pick<
      PdfExportOptions,
      'lineTypeColors' | 'lineTypeStyles' | 'lineTypeStrokeWidthsMm' | 'forceSolidLineStyle' | 'stitchHoles' | 'stitchHoleRenderMode' | 'stitchDotRadiusMm' | 'lineWidthPt'
    >
  >,
) {
  const segments: StrokeSegment[] = []
  const shapesById = Object.fromEntries(shapes.map((shape) => [shape.id, shape] as const))

  for (const shape of shapes) {
    const bounds = isNativeCurve(shape) ? nativeCurveBounds(shape) : null
    const sampled = shape.type === 'cubic' && bounds ? [{ x: bounds.minX, y: bounds.minY }, { x: bounds.maxX, y: bounds.maxY }] : shape.type === 'ellipse' ? nativeCurveToEditable(shape, 0.01).flatMap(line => [line.start, line.end]) : sampleShapePoints(shape, shape.type === 'line' ? 1 : 72)
    if (sampled.length < 2) {
      continue
    }
    if (shape.type === 'text' && shape.transform === 'none') {
      // Only the page size reads these; the letters are set as text.
      const [start, end] = [sampled[0], sampled[sampled.length - 1]]
      const share = HELVETICA_WIDTH_RATIO / TEXT_ESTIMATE_RATIO
      sampled[sampled.length - 1] = { x: start.x + (end.x - start.x) * share, y: start.y + (end.y - start.y) * share }
      sampled.splice(1, sampled.length - 2)
    }

    const style = options.forceSolidLineStyle ? 'solid' : options.lineTypeStyles[shape.lineTypeId] ?? 'solid'
    segments.push({
      points: sampled,
      cubic: shape.type === 'cubic' ? shape : undefined,
      text: shape.type === 'text' ? { runs: textRuns(shape), sizeMm: shape.fontSizeMm } : undefined,
      opacity: shape.opacity ?? 1,
      colorHex: normalizeHex(options.lineTypeColors[shape.lineTypeId]),
      style,
      lineWidthPt: resolveShapeLineWidthPt(shape, options.lineTypeStrokeWidthsMm, options.lineWidthPt),
    })
  }

  for (const stitchHole of options.stitchHoles) {
    const parentShape = shapesById[stitchHole.shapeId]
    if (!parentShape) {
      continue
    }
    const primitive = createStitchHolePrimitive(stitchHole, {
      mode: options.stitchHoleRenderMode,
      dotRadiusMm: options.stitchDotRadiusMm,
    })
    const colorHex = normalizeHex(options.lineTypeColors[parentShape.lineTypeId])
    if (primitive.kind === 'circle') {
      segments.push({
        points: buildFilledPath(approximateCirclePoints(primitive.center, primitive.radiusMm)),
        colorHex,
        opacity: parentShape.opacity ?? 1,
        style: 'solid',
        lineWidthPt: options.lineWidthPt,
        fill: true,
      })
      continue
    }
    if (primitive.kind === 'segment') {
      segments.push({
        points: [primitive.start, primitive.end],
        colorHex,
        opacity: parentShape.opacity ?? 1,
        style: 'solid',
        lineWidthPt: clampMin(primitive.strokeWidthMm * MM_TO_PT, 0.1),
      })
      continue
    }
    segments.push({
      points: buildFilledPath(primitive.points),
      colorHex,
      opacity: parentShape.opacity ?? 1,
      style: 'solid',
      lineWidthPt: clampMin((stitchHole.widthMm ?? 0.9) * MM_TO_PT, 0.1),
    })
  }

  return segments
}

function buildBounds(segments: StrokeSegment[]) {
  let minX = Number.POSITIVE_INFINITY
  let minY = Number.POSITIVE_INFINITY
  let maxX = Number.NEGATIVE_INFINITY
  let maxY = Number.NEGATIVE_INFINITY

  for (const segment of segments) {
    for (const point of segment.points) {
      minX = Math.min(minX, point.x)
      minY = Math.min(minY, point.y)
      maxX = Math.max(maxX, point.x)
      maxY = Math.max(maxY, point.y)
    }
  }

  if (!Number.isFinite(minX) || !Number.isFinite(minY) || !Number.isFinite(maxX) || !Number.isFinite(maxY)) {
    return null
  }

  return { minX, minY, maxX, maxY }
}

function makePdf(stream: string, pageWidthPt: number, pageHeightPt: number, opacities: number[] = []) {
  const resources = `/Font << /Text << /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >> >> ${opacities.length ? `/ExtGState << ${opacities.map((opacity, index) => `/Opacity${index} << /Type /ExtGState /CA ${toFixedPdf(opacity)} /ca ${toFixedPdf(opacity)} >>`).join(' ')} >>` : ''}`
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Count 1 /Kids [3 0 R] >>\nendobj\n',
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${toFixedPdf(pageWidthPt)} ${toFixedPdf(pageHeightPt)}] /Contents 4 0 R /Resources << ${resources} >> >>\nendobj\n`,
    `4 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}endstream\nendobj\n`,
  ]

  let output = '%PDF-1.4\n%\n'
  const offsets: number[] = [0]

  for (const object of objects) {
    offsets.push(output.length)
    output += object
  }

  const xrefStart = output.length
  output += `xref\n0 ${objects.length + 1}\n`
  output += '0000000000 65535 f \n'
  for (const offset of offsets.slice(1)) {
    output += `${offset.toString().padStart(10, '0')} 00000 n \n`
  }
  output += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`
  return output
}

export function buildPdfFromShapes(shapes: Shape[], options: PdfExportOptions = {}) {
  const lineTypeColors = options.lineTypeColors ?? {}
  const lineTypeStyles = options.lineTypeStyles ?? {}
  const lineTypeStrokeWidthsMm = options.lineTypeStrokeWidthsMm ?? {}
  const forceSolidLineStyle = options.forceSolidLineStyle ?? false
  const stitchHoles = options.stitchHoles ?? []
  const stitchHoleRenderMode = options.stitchHoleRenderMode ?? 'native'
  const stitchDotRadiusMm = options.stitchDotRadiusMm ?? 0.6
  const lineWidthPt = clampMin(options.lineWidthPt ?? DEFAULT_LINE_WIDTH_PT, 0.1)
  const marginMm = clampMin(options.marginMm ?? DEFAULT_MARGIN_MM, 1)

  const segments = buildSegments(shapes, {
    lineTypeColors,
    lineTypeStyles,
    lineTypeStrokeWidthsMm,
    forceSolidLineStyle,
    stitchHoles,
    stitchHoleRenderMode,
    stitchDotRadiusMm,
    lineWidthPt,
  })

  const bounds = buildBounds(segments)
  if (!bounds) {
    return makePdf('0 0 m 1 0 l S\n', 30, 30)
  }

  const marginPt = marginMm * MM_TO_PT
  const widthMm = Math.max(10, bounds.maxX - bounds.minX)
  const heightMm = Math.max(10, bounds.maxY - bounds.minY)
  const pageWidthPt = widthMm * MM_TO_PT + marginPt * 2
  const pageHeightPt = heightMm * MM_TO_PT + marginPt * 2

  const toPdfPoint = (point: { x: number; y: number }) => ({
    x: (point.x - bounds.minX) * MM_TO_PT + marginPt,
    y: pageHeightPt - ((point.y - bounds.minY) * MM_TO_PT + marginPt),
  })

  const commands: string[] = [
    '1 J',
    '1 j',
    `${toFixedPdf(lineWidthPt)} w`,
  ]

  const opacityOf = (segment: StrokeSegment) => Math.min(1, Math.max(0, segment.opacity ?? 1))
  const opacities = [...new Set(segments.map(opacityOf))]
  let activeOpacity = -1
  let activeColor = ''
  let activeFillColor = ''
  let activeDash = ''
  let activeLineWidth = `${toFixedPdf(lineWidthPt)} w`

  for (const segment of segments) {
    const opacity = opacities.indexOf(opacityOf(segment))
    if (opacity !== activeOpacity) { commands.push(`/Opacity${opacity} gs`); activeOpacity = opacity }
    const lineWidth = `${toFixedPdf(segment.lineWidthPt)} w`
    if (lineWidth !== activeLineWidth) {
      commands.push(lineWidth)
      activeLineWidth = lineWidth
    }

    const dash = dashPattern(segment.style)
    if (dash !== activeDash) {
      commands.push(dash)
      activeDash = dash
    }

    const { red, green, blue } = hexToRgbUnit(segment.colorHex)
    const colorCommand = `${toFixedPdf(red)} ${toFixedPdf(green)} ${toFixedPdf(blue)} RG`
    if (colorCommand !== activeColor) {
      commands.push(colorCommand)
      activeColor = colorCommand
    }
    if (segment.fill || segment.text) {
      const fillColorCommand = `${toFixedPdf(red)} ${toFixedPdf(green)} ${toFixedPdf(blue)} rg`
      if (fillColorCommand !== activeFillColor) {
        commands.push(fillColorCommand)
        activeFillColor = fillColorCommand
      }
    }

    if (segment.text) {
      for (const run of segment.text.runs) {
        const at = toPdfPoint(run)
        const angle = (-run.rotationDeg * Math.PI) / 180
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)].map(toFixedPdf)
        commands.push(`BT /Text ${toFixedPdf(segment.text.sizeMm * MM_TO_PT)} Tf ${cos} ${sin} ${toFixedPdf(-Math.sin(angle))} ${cos} ${toFixedPdf(at.x)} ${toFixedPdf(at.y)} Tm (${pdfString(run.text)}) Tj ET`)
      }
      continue
    }
    if (segment.cubic) {
      const [start, c1, c2, end] = [segment.cubic.start, segment.cubic.control1, segment.cubic.control2, segment.cubic.end].map(toPdfPoint)
      commands.push(`${toFixedPdf(start.x)} ${toFixedPdf(start.y)} m`, `${toFixedPdf(c1.x)} ${toFixedPdf(c1.y)} ${toFixedPdf(c2.x)} ${toFixedPdf(c2.y)} ${toFixedPdf(end.x)} ${toFixedPdf(end.y)} c`, 'S')
      continue
    }
    const first = toPdfPoint(segment.points[0])
    commands.push(`${toFixedPdf(first.x)} ${toFixedPdf(first.y)} m`)
    for (let index = 1; index < segment.points.length; index += 1) {
      const point = toPdfPoint(segment.points[index])
      commands.push(`${toFixedPdf(point.x)} ${toFixedPdf(point.y)} l`)
    }
    commands.push(segment.fill ? 'f' : 'S')
  }

  const stream = `${commands.join('\n')}\n`
  return makePdf(stream, pageWidthPt, pageHeightPt, opacities)
}
