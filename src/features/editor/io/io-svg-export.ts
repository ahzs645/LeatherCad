import { arcPath, getBounds, round } from '../cad/cad-geometry'
import type { FoldLine, LineType, Shape, StitchHole, TextShape } from '../cad/cad-types'
import { lineTypeStrokeDasharray, resolveLineTypeStrokeWidthMm } from '../cad/line-types'
import { isNativeCurve, nativeCurvePath } from '../cad/native-curve-ops'
import { CUTTER_STEPS, cutterStep, insideOut, joinTouching, type CutterStep, type JoinedRun } from '../ops/cutter-plan'
import { createStitchHolePrimitive, type StitchHoleRenderMode } from '../ops/stitch-hole-render'
import { buildTextGlyphPlacements, normalizeTextShape, sampleTextShapePoints, textBaselineAngleDeg } from '../ops/text-shape-ops'
import { MM_PER_INCH, type DisplayUnit } from '../ops/unit-ops'

export type SvgExportInput = {
  shapes: Shape[]
  foldLines: FoldLine[]
  stitchHoles: StitchHole[]
  lineTypesById: Record<string, LineType>
  stitchHoleRenderMode: StitchHoleRenderMode
  stitchDotRadiusMm: number
  unit: DisplayUnit
}

const NAMESPACES = 'xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape"'

const ENTITIES: Record<string, string> = { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }
const escapeXml = (value: string) => value.replace(/[<>&"]/g, (char) => ENTITIES[char])

function reversedShape(shape: Shape): Shape {
  if (shape.type === 'text') return shape
  if (shape.type === 'ellipse') return { ...shape, startAngleDeg: shape.startAngleDeg + shape.sweepDeg, sweepDeg: -shape.sweepDeg }
  if (shape.type === 'cubic') return { ...shape, start: shape.end, control1: shape.control2, control2: shape.control1, end: shape.start }
  return { ...shape, start: shape.end, end: shape.start }
}

function pathData(shape: Exclude<Shape, TextShape>): string {
  if (isNativeCurve(shape)) return nativeCurvePath(shape).replace(/-?\d+\.\d+(?:e-?\d+)?/g, (number) => String(Number(Number(number).toFixed(4))))
  if (shape.type === 'arc') return arcPath(shape.start, shape.mid, shape.end)
  const start = `M ${round(shape.start.x)} ${round(shape.start.y)}`
  const end = `${round(shape.end.x)} ${round(shape.end.y)}`
  return shape.type === 'bezier' ? `${start} Q ${round(shape.control.x)} ${round(shape.control.y)} ${end}` : `${start} L ${end}`
}

/** One path for shapes that touch, going on from each to the next without lifting. */
export function runPath(run: JoinedRun): string {
  const pieces = run.parts.map(({ shape, reversed }) => pathData((reversed ? reversedShape(shape) : shape) as Exclude<Shape, TextShape>))
  const data = pieces.map((piece, index) => (index === 0 ? piece : piece.replace(/^M \S+ \S+ /, ''))).join(' ')
  return run.closed ? `${data} Z` : data
}

function textMarkup(shape: TextShape, paint: string): string {
  const text = normalizeTextShape(shape)
  const common = `${paint} font-size="${Math.max(4, round(text.fontSizeMm))}" font-family="${escapeXml(text.fontFamily)}"`
  if (text.transform === 'none') {
    const x = round(text.start.x)
    const y = round(text.start.y)
    return `<text x="${x}" y="${y}" ${common} transform="rotate(${round(textBaselineAngleDeg(text))} ${x} ${y})">${escapeXml(text.text)}</text>`
  }
  return buildTextGlyphPlacements(text)
    .map((glyph) => `<text x="${round(glyph.x)}" y="${round(glyph.y)}" text-anchor="middle" dominant-baseline="middle" ${common} transform="rotate(${round(glyph.rotationDeg)} ${round(glyph.x)} ${round(glyph.y)})">${escapeXml(glyph.char)}</text>`)
    .join('')
}

function boundsOf({ shapes, foldLines, stitchHoles, stitchHoleRenderMode, stitchDotRadiusMm }: SvgExportInput, marginMm: number) {
  const box = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity }
  const include = (x: number, y: number, reach = 0) => {
    box.minX = Math.min(box.minX, x - reach)
    box.minY = Math.min(box.minY, y - reach)
    box.maxX = Math.max(box.maxX, x + reach)
    box.maxY = Math.max(box.maxY, y + reach)
  }
  const drawn = shapes.filter((shape) => shape.type !== 'text')
  if (drawn.length > 0) {
    const bounds = getBounds(drawn, 0)
    include(bounds.minX, bounds.minY)
    include(bounds.minX + bounds.width, bounds.minY + bounds.height)
  }
  for (const shape of shapes) {
    if (shape.type === 'text') for (const point of sampleTextShapePoints(normalizeTextShape(shape), 12)) include(point.x, point.y, shape.fontSizeMm)
  }
  for (const fold of foldLines) {
    include(fold.start.x, fold.start.y)
    include(fold.end.x, fold.end.y)
  }
  for (const hole of stitchHoles) {
    const primitive = createStitchHolePrimitive(hole, { mode: stitchHoleRenderMode, dotRadiusMm: stitchDotRadiusMm })
    if (primitive.kind === 'circle') include(primitive.center.x, primitive.center.y, primitive.radiusMm)
    else for (const point of primitive.kind === 'segment' ? [primitive.start, primitive.end] : primitive.points) include(point.x, point.y)
  }
  if (!Number.isFinite(box.minX)) return null
  const minX = round(box.minX - marginMm)
  const minY = round(box.minY - marginMm)
  return { minX, minY, width: Math.max(1, round(box.maxX + marginMm - minX)), height: Math.max(1, round(box.maxY + marginMm - minY)) }
}

type Bounds = NonNullable<ReturnType<typeof boundsOf>>

function documentMarkup(bounds: Bounds, unit: DisplayUnit, body: string[]): string {
  const size = (value: number) => `${round(unit === 'in' ? value / MM_PER_INCH : value)}${unit}`
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg ${NAMESPACES} viewBox="${bounds.minX} ${bounds.minY} ${bounds.width} ${bounds.height}" width="${size(bounds.width)}" height="${size(bounds.height)}">\n${body.join('\n')}\n</svg>`
}

/** A named layer: Inkscape and Illustrator list it, other programs see a plain group. */
function group(name: string, lines: string[]): string {
  return `  <g id="${escapeXml(name.replace(/[^\p{L}\p{N}_-]+/gu, '-'))}" inkscape:groupmode="layer" inkscape:label="${escapeXml(name)}">\n${lines.map((line) => `    ${line}`).join('\n')}\n  </g>`
}

function foldMarkup(fold: FoldLine, paint: string) {
  return `<line x1="${round(fold.start.x)}" y1="${round(fold.start.y)}" x2="${round(fold.end.x)}" y2="${round(fold.end.y)}" ${paint} data-type="fold-line" />`
}

/** The drawing as it looks, grouped by line type. Shapes that touch and look alike are one path. */
export function buildDrawingSvg(input: SvgExportInput, options: { solidStrokes: boolean; comment?: string }): string | null {
  const { shapes, stitchHoles, foldLines, lineTypesById, stitchHoleRenderMode, stitchDotRadiusMm } = input
  const paintOf = (shape: Shape) => {
    const type = lineTypesById[shape.lineTypeId]
    const color = type?.color ?? '#0f172a'
    const opacity = shape.opacity === undefined ? '' : ` opacity="${round(shape.opacity)}"`
    if (shape.type === 'text') return `fill="${color}"${opacity}`
    const dash = options.solidStrokes ? undefined : lineTypeStrokeDasharray(type?.style ?? 'solid')
    return `stroke="${color}" stroke-width="${round(shape.strokeWidthOverride ?? resolveLineTypeStrokeWidthMm(type))}" fill="none"${dash ? ` stroke-dasharray="${dash}"` : ''}${opacity}`
  }
  const widest = Math.max(0.5, ...shapes.map((shape) => (shape.type === 'text' ? 0 : shape.strokeWidthOverride ?? resolveLineTypeStrokeWidthMm(lineTypesById[shape.lineTypeId]))))
  // Half a stroke lies outside the line; without this much room it would be cut off.
  const bounds = boundsOf(input, foldLines.length > 0 ? Math.max(widest, 1.5) / 2 : widest / 2)
  if (!bounds) return null

  const byType = new Map<string, Shape[]>()
  for (const shape of shapes) byType.set(shape.lineTypeId, [...(byType.get(shape.lineTypeId) ?? []), shape])
  const groups = [...byType].map(([typeId, members]) => {
    const looks = new Map<string, Shape[]>()
    for (const shape of members) {
      const look = `${shape.type === 'text' ? 't' : 's'}|${shape.layerId}|${paintOf(shape)}`
      looks.set(look, [...(looks.get(look) ?? []), shape])
    }
    const lines = [...looks].flatMap(([look, alike]) => {
      const paint = look.split('|').slice(2).join('|')
      if (alike[0].type === 'text') return alike.map((shape) => textMarkup(shape as TextShape, paint))
      return joinTouching(alike).map((run) => `<path d="${runPath(run)}" ${paint} />`)
    })
    return group(lineTypesById[typeId]?.name ?? 'Lines', lines)
  })
  const shapesById = new Map(shapes.map((shape) => [shape.id, shape]))
  if (stitchHoles.length > 0) {
    groups.push(group('Stitch holes', stitchHoles.map((hole) => {
      const parent = shapesById.get(hole.shapeId)
      const color = (parent && lineTypesById[parent.lineTypeId]?.color) ?? '#0f172a'
      const primitive = createStitchHolePrimitive(hole, { mode: stitchHoleRenderMode, dotRadiusMm: stitchDotRadiusMm })
      if (primitive.kind === 'circle') return `<circle cx="${round(primitive.center.x)}" cy="${round(primitive.center.y)}" r="${round(primitive.radiusMm)}" fill="${color}" data-type="stitch-hole" />`
      if (primitive.kind === 'segment') return `<line x1="${round(primitive.start.x)}" y1="${round(primitive.start.y)}" x2="${round(primitive.end.x)}" y2="${round(primitive.end.y)}" stroke="${color}" stroke-width="${round(Math.max(0.2, primitive.strokeWidthMm))}" fill="none" stroke-linecap="round" data-type="stitch-hole" />`
      return `<polygon points="${primitive.points.map((point) => `${round(point.x)},${round(point.y)}`).join(' ')}" stroke="${color}" stroke-width="${round(Math.max(0.2, hole.widthMm ?? 0.9))}" fill="none" stroke-linejoin="round" data-type="stitch-hole" />`
    })))
  }
  if (foldLines.length > 0) {
    groups.push(group('Folds', foldLines.map((fold) => foldMarkup(fold, `stroke="#dc2626" stroke-width="1.5"${options.solidStrokes ? '' : ' stroke-dasharray="6 4"'} fill="none"`))))
  }
  return documentMarkup(bounds, input.unit, [...(options.comment ? [`  <!-- ${options.comment.replace(/--/g, '-')} -->`] : []), ...groups])
}

/**
 * The drawing as work for a cutter: hairlines at true size, one layer and colour a
 * step, touching lines joined, and every piece cut after what lies inside it.
 */
export function buildCutterSvg(input: SvgExportInput): string | null {
  const { shapes, stitchHoles, foldLines, lineTypesById, stitchHoleRenderMode, stitchDotRadiusMm } = input
  const bounds = boundsOf(input, 0)
  if (!bounds) return null
  // A stitch line with holes in it only says where they go; run as a cut it would open the seam.
  const holed = new Set(stitchHoles.map((hole) => hole.shapeId))
  const steps = new Map<CutterStep, Shape[]>()
  for (const shape of shapes) {
    const step = cutterStep(shape, lineTypesById[shape.lineTypeId]?.role)
    if (step === 'STITCH_LINES' && holed.has(shape.id)) continue
    steps.set(step, [...(steps.get(step) ?? []), shape])
  }
  const groups = CUTTER_STEPS.flatMap(({ id, name, color }) => {
    const paint = `stroke="${color}" stroke-width="0.1" fill="none"`
    const members = steps.get(id) ?? []
    const lines = id === 'LABELS'
      ? members.map((shape) => textMarkup(shape as TextShape, paint))
      : insideOut(joinTouching(members)).map((run) => `<path d="${runPath(run)}" ${paint} />`)
    if (id === 'FOLDS') lines.push(...foldLines.map((fold) => foldMarkup(fold, paint)))
    if (id === 'HOLES') {
      lines.push(...stitchHoles.map((hole) => {
        const primitive = createStitchHolePrimitive(hole, { mode: stitchHoleRenderMode, dotRadiusMm: stitchDotRadiusMm })
        const attributes = `${paint} data-type="stitch-hole"`
        if (primitive.kind === 'circle') return `<circle cx="${round(primitive.center.x)}" cy="${round(primitive.center.y)}" r="${round(primitive.radiusMm)}" ${attributes} />`
        if (primitive.kind === 'segment') return `<line x1="${round(primitive.start.x)}" y1="${round(primitive.start.y)}" x2="${round(primitive.end.x)}" y2="${round(primitive.end.y)}" ${attributes} />`
        return `<polygon points="${primitive.points.map((point) => `${round(point.x)},${round(point.y)}`).join(' ')}" ${attributes} />`
      }))
    }
    return lines.length > 0 ? [group(name, lines)] : []
  })
  return documentMarkup(bounds, 'mm', groups)
}
