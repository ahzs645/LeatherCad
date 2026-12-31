import { round } from '../cad/cad-geometry'
import type { DocFile, Point } from '../cad/cad-types'
import type { StitchHolePrimitive } from '../ops/stitch-hole-render'
import { dimensions, draftParts, ink, partBounds, pieceLabel, type DraftPart } from './draft'
import type { WalletSpec } from './spec'

const border = 10
const top = 47
const accent = '#175f55'
const grey = '#53645f'

export function xml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

const point = (p: Point) => `${round(p.x)} ${round(p.y)}`
const circle = (p: Point, radius: number) => `cx="${round(p.x)}" cy="${round(p.y)}" r="${round(radius)}"`
const path = (d: string) => `<path d="${d}" />`
const translate = (x: number, y: number) => `translate(${round(x)} ${round(y)})`
const text = (x: number, y: number, value: string, size = 3.2, attrs = '') =>
  `<text x="${round(x)}" y="${round(y)}" font-size="${size}" ${attrs}>${xml(value)}</text>`

function hole(shape: StitchHolePrimitive) {
  if (shape.kind === 'circle') return `<circle ${circle(shape.center, shape.radiusMm)} />`
  if (shape.kind === 'segment') return `<path d="M ${point(shape.start)} L ${point(shape.end)}" stroke="${ink.hole}" stroke-width="${round(shape.strokeWidthMm)}" />`
  return `<polygon points="${shape.points.map(point).join(' ')}" />`
}

/** Extension lines and labels sit outside the cut, in the generated pattern's
 * 16 mm gutters. A narrow bellows still gets its exact dimensions in the key. */
function measure(length: number) {
  const span = round(length)
  const label = String(span)
  const show = span > label.length * 2.1
  return [
    `<path fill="none" stroke="${grey}" stroke-width=".18" d="M 0 -1 V -6.5 m -1 2 2 -2 M 0 -5.5 H ${span} m -1 1 2 -2 M ${span} -6.5 V -1" />`,
    show ? text(span / 2, -7.1, label, 3, 'text-anchor="middle"') : '',
  ].join('')
}

function dimensionLines({ piece, bounds: b }: DraftPart) {
  return `<g transform="${translate(b.minX, b.minY)}" fill="${grey}">
    ${measure(b.width)}
    <g transform="${translate(0, b.height)} rotate(-90)">${measure(b.height)}</g>
    <rect x="-9.5" y="-9.5" width="6.8" height="6.8" rx="1.2" fill="${accent}" />
    ${text(-6.1, -4.8, piece.code ?? '', 3.6, 'fill="white" text-anchor="middle" font-weight="bold"')}
  </g>`
}

function scaleBar(x: number) {
  const ticks = Array.from({ length: 11 }, (_, i) => `M ${i * 5} 0 v ${i % 2 ? -2 : -4}`).join(' ')
  return `<g transform="${translate(x, 23)}">
    ${text(25, -7, 'Check 50 mm at 100%', 3.2, 'font-weight="bold" text-anchor="middle"')}
    <line id="gauge-50mm" x1="0" x2="50" y1="0" y2="0" stroke="${ink.cut}" stroke-width=".28" />
    <path d="${ticks}" stroke="${ink.cut}" stroke-width=".25" />
    ${[0, 10, 20, 30, 40, 50].map(i => text(i, 4.2, String(i), 2.8, 'text-anchor="middle"')).join('')}
  </g>`
}

function legend(y: number) {
  return `<g transform="${translate(border, y)}" fill="none" stroke-width=".32">
    <path d="M 0 0 H 12" stroke="${ink.cut}" />
    ${text(15, 1, 'Cut', 3.2, `fill="${ink.cut}"`)}
    <path d="M 33 0 H 45" stroke="${ink.stitch}" stroke-dasharray="1.5 1.5" />
    ${[33, 36, 39, 42, 45].map(i => `<circle cx="${i}" cy="0" r=".5" fill="${ink.hole}" />`).join('')}
    ${text(48, 1, 'Stitch guide and holes', 3.2, `fill="${ink.hole}"`)}
    <path d="M 96 0 H 108" stroke="${ink.fold}" stroke-dasharray="4 1.5 .7 1.5" />
    ${text(111, 1, 'Fold', 3.2, `fill="${ink.fold}"`)}
    <circle cx="133" cy="0" r="1.5" stroke="${ink.snap}" />
    <circle cx="133" cy="0" r="4.5" stroke="${ink.snap}" stroke-dasharray="1 1" />
    ${text(141, 1, 'Snap post and cap clearance', 3.2, `fill="${ink.snap}"`)}
  </g>`
}

function key(parts: DraftPart[], width: number, y: number, cols: number) {
  const column = (width - border * 2 + 8) / cols
  const rows = Math.ceil(parts.length / cols)
  return parts.map((part, i) => {
    const { piece, bounds } = part
    const x = border + Math.floor(i / rows) * column
    const label = pieceLabel(part)
    const max = column - 56
    const fit = label.length * 2.1 > max ? `textLength="${round(max)}" lengthAdjust="spacingAndGlyphs"` : ''
    return `<g transform="${translate(x, y + (i % rows) * 7)}">
      ${text(0, 0, piece.code ?? '', 3.4, `fill="${accent}" font-weight="bold"`)}
      ${text(7, 0, label, 3.2, fit)}
      ${text(column - 8, 0, dimensions(bounds), 3.2, `text-anchor="end" fill="${grey}"`)}
    </g>`
  }).join('\n')
}

/** One set of plot primitives for the full sheet and the home-printer pages. */
export function plotLayers(spec: WalletSpec) {
  const layer = (id: string, label: string, attrs: string, content: (part: DraftPart) => string[]) =>
    ({ id, label, attrs, content })
  return [
    layer('Cut', 'Cut', `fill="none" stroke="${ink.cut}" stroke-width=".32"`, p => p.cuts.map(path)),
    layer('Stitch', 'Stitch guides', `fill="none" stroke="${ink.stitch}" stroke-width=".18" stroke-dasharray="1.5 1.5"`, p => p.stitches.map(path)),
    layer('Holes', 'Stitch holes', `fill="${ink.hole}" stroke-linecap="round"`, p => p.holes.map(hole)),
    layer('Folds', 'Folds', `fill="none" stroke="${ink.fold}" stroke-width=".28" stroke-dasharray="4 1.5 .7 1.5"`, p => p.folds.map(f => path(`M ${point(f.start)} L ${point(f.end)}`))),
    layer('Posts', 'Snap post holes', `stroke="${ink.snap}" stroke-width=".28" fill="none"`, p => p.snaps.map(m => `<circle ${circle(m.point, m.holeDiameterMm / 2)} />`)),
    layer('Caps', 'Snap clearance', `stroke="${ink.snap}" stroke-width=".2" stroke-dasharray="1 1" fill="none"`, p => p.snaps.map(m => `<circle ${circle(m.point, (m.lengthMm ?? spec.snapDiameterMm) / 2)} />`)),
  ]
}

/** A print sheet, with matching viewBox and physical mm. Leave cutter-specific
 * ordering and colour conventions to LeatherCad's existing cutter export. */
export function buildWalletSvg(doc: DocFile, spec: WalletSpec): string {
  const parts = draftParts(doc)
  if (!parts.length) throw new Error('This draft has no pattern pieces.')
  const bounds = partBounds(parts)
  const width = Math.ceil(Math.max(248, bounds.width + 2 * border + 12))
  const cols = Math.floor((width - border * 2) / 111)
  const footer = Math.ceil(top + bounds.height + 10)
  const height = footer + 28 + Math.ceil(parts.length / cols) * 7
  const offset = translate(border + 12 - bounds.minX, top - bounds.minY)
  const name = spec.design === 'trifold' ? 'Mini trifold wallet' : 'Book wallet'
  const sizes = `${spec.widthMm} × ${spec.heightMm} mm closed target    ·    ${spec.hand}-hand opening    ·    ${spec.thicknessMm} mm leather`
  const details = `Pitch ${spec.stitchPitchMm} mm    ·    Inset ${spec.seamInsetMm} mm    ·    Snap cap Ø${spec.snapDiameterMm} mm`
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" viewBox="0 0 ${width} ${height}" width="${width}mm" height="${height}mm" stroke-linejoin="round">
<title>${name} · LeatherCad · 1:1</title>
${plotLayers(spec).map(({ id, label, attrs, content }) => `<g id="${id}" inkscape:groupmode="layer" inkscape:label="${label}" transform="${offset}" ${attrs}>
${parts.map(part => {
    const items = content(part)
    return items.length ? `  <g data-piece="${xml(part.piece.id)}">\n    ${items.join('\n    ')}\n  </g>` : ''
  }).join('\n')}
</g>`).join('\n')}
<g id="Reference" inkscape:groupmode="layer" inkscape:label="Labels and dimensions" font-family="Arial, sans-serif" fill="${ink.cut}">
  ${text(border, 14, `LeatherCad    /    ${name}    ·    1:1`, 5.4, 'font-weight="bold"')}
  ${text(border, 21, sizes, 3.5)}
  ${text(border, 27, details, 3.5)}
  ${scaleBar(width - border - 52)}
  <path d="M ${border} 31 H ${width - border}" stroke="#97a7a0" stroke-width=".24" />
  <g transform="${offset}">${parts.map(dimensionLines).join('\n')}</g>
  ${legend(footer)}
  ${key(parts, width, footer + 12, cols)}
  ${text(border, height - border, 'Dimensions in mm. Print at actual size. Test in paper and verify hardware before cutting leather.', 3.2, `fill="${grey}"`)}
</g>
</svg>\n`
}
