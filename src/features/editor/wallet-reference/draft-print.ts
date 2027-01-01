import { round } from '../cad/cad-geometry'
import type { DocFile } from '../cad/cad-types'
import type { PrintPaper } from '../preview/print-preview'
import { dimensions, draftParts, ink, pieceLabel, type DraftPart } from './draft'
import { draftJoins } from './draft-joins'
import { plotLayers, xml } from './draft-svg'
import { fitSampleSheet } from './fit-samples'
import type { WalletSpec } from './spec'

const paperSize = { a4: [210, 297], letter: [215.9, 279.4] } as const
const left = 8, top = 15, bottom = 13, allowance = 7, overlap = 12

type Slice = {
  part: DraftPart
  number: number
  count: number
  start: number
  length: number
  width: number
  height: number
}

type Position = { slice: Slice; x: number; y: number; w: number; h: number; turn: boolean }

/** Pack the *paper* templates with their captions. Whole pieces come first.
 * Only long custom wraps need a join. Their overlap is identical on each page. */
function slices(parts: DraftPart[], maxHeight: number): Slice[] {
  return parts.flatMap(part => {
    const { width, height } = part.bounds
    const count = Math.max(1, Math.ceil((height - overlap) / (maxHeight - allowance - overlap)))
    const step = (height - overlap) / count
    return Array.from({ length: count }, (_, i) => ({
      part, count, number: i + 1, start: step * i, length: step + overlap,
      width: Math.max(32, width + (count > 1 ? 14 : 3)), height: step + overlap + allowance,
    }))
  })
}

function spaceFor(slice: Slice, page: Position[], width: number, height: number, rotateFirst: boolean) {
  const xs = [left, ...page.map(p => p.x + p.w)].sort((a, b) => a - b)
  const ys = [top, ...page.map(p => p.y + p.h)].sort((a, b) => a - b)
  for (const y of ys) for (const x of xs) for (const turn of [rotateFirst, !rotateFirst]) {
    if (turn && slice.count > 1) continue
    const w = turn ? slice.height : slice.width, h = turn ? slice.width : slice.height
    if (x + w > width - left || y + h > height - bottom) continue
    if (page.every(p => x >= p.x + p.w || y >= p.y + p.h || x + w <= p.x || y + h <= p.y)) {
      return { slice, x, y, w, h, turn }
    }
  }
}

export function printPages(parts: DraftPart[], paper: PrintPaper) {
  const [width, height] = paperSize[paper]
  const cuts = slices(parts, height - top - bottom)
  const orders = [
    (a: Slice) => a.width * a.height,
    (a: Slice) => a.height,
    (a: Slice) => Math.max(a.width, a.height),
  ]
  const layouts = orders.flatMap(priority => [false, true].map(rotateFirst => {
    const pages: Position[][] = []
    for (const slice of [...cuts].sort((a, b) => priority(b) - priority(a))) {
      for (let i = 0; i <= pages.length; i++) {
        const position = spaceFor(slice, pages[i] ?? [], width, height, rotateFirst)
        if (!position) {
          if (i === pages.length) throw new Error('The template exceeds the printable width.')
          continue
        }
        const page = pages[i] ??= []
        page.push(position)
        break
      }
    }
    return pages
  }))
  const score = (pages: Position[][]) => pages.length * (cuts.length + 1) + pages.flat().filter(p => p.turn).length
  return layouts.sort((a, b) => score(a) - score(b))[0]
}

function registration(width: number, y: number) {
  const mark = (x: number) => `M${x - 2} 0 h4 M${x} -2 v4`
  return `<path class="match" transform="translate(0 ${round(y)})" d="${mark(-4)} ${mark(width + 4)}" stroke="#654780" stroke-width=".32" />`
}

function template({ slice, x, y, turn }: Position, layers: ReturnType<typeof plotLayers>) {
  const { part, start, length, count, number, width, height } = slice
  const { piece, bounds: b } = part
  const rotate = turn ? ` translate(${round(height)} 0) rotate(90)` : ''
  const drawing = layers.map(({ attrs, content }) => `<g ${attrs}>${content(part).join('')}</g>`).join('')
  const ref = `${piece.code}  ${pieceLabel(part)}`
  const available = width - (count > 1 ? 60 : width >= 77 ? 35 : 3)
  const fit = ref.length * 1.65 > available ? `textLength="${round(available)}" lengthAdjust="spacingAndGlyphs"` : ''
  const size = count > 1 ? `Section ${number}/${count} · Align + · 12 mm overlap` : dimensions(b)
  const notes = width >= 77 ? `<text x="${round(width - 1.5)}" y="4" text-anchor="end">${size}</text>` : ''
  // Half a millimetre at each outside edge keeps the full cut stroke visible.
  const pad = number === 1 ? .5 : 0
  const displayHeight = length + pad + (number === count ? .5 : 0)
  const viewBox = [b.minX - .5, b.minY + start - pad, b.width + 1, displayHeight].map(round).join(' ')
  return `<g data-piece="${xml(piece.id)}" transform="translate(${round(x)} ${round(y)})${rotate}">
    <text x="1.5" y="4" font-weight="bold" ${fit}>${xml(ref)}</text>${notes}
    <g transform="translate(${round((width - b.width) / 2)} 5.5)">
      <svg x="-.5" y="${-pad}" width="${round(b.width + 1)}" height="${round(displayHeight)}" viewBox="${viewBox}" overflow="hidden">${drawing}</svg>
      ${number > 1 ? registration(b.width, overlap / 2) : ''}
      ${number < count ? registration(b.width, length - overlap / 2) : ''}
    </g>
  </g>`
}

/** Use only a clear strip below the last template. Skip the key when a
 * custom layout would squeeze the type or require an extra sheet. */
function joinIndex(doc: DocFile, spec: WalletSpec, page: Position[], width: number, height: number) {
  const joins = draftJoins(doc)
  const y = Math.max(...page.map(p => p.y + p.h))
  const free = height - bottom - y
  const cols = [2, 3, 4].find(n => Math.ceil(joins.length / n) * 4.5 + 8 <= free)
  if (!cols || !joins.length) return ''
  const rows = Math.ceil(joins.length / cols)
  const line = Math.min(6, (free - 8) / rows)
  const span = width - left * 2, column = (span + 4) / cols
  const code = (id: string) => doc.patternPieces?.find(piece => piece.id === id)?.code ?? ''
  const summary = `Lengths per side in mm · Leather ${spec.thicknessMm} mm · Pitch ${spec.stitchPitchMm} mm · Inset ${spec.seamInsetMm} mm · Cap Ø${spec.snapDiameterMm} mm`
  return `<g data-join-index="" transform="translate(${left} ${round(y + 5)})">
    <text font-size="3.5" font-weight="bold">Join index</text>
    <text x="22">${xml(summary)}</text>
    <path d="M0 1.5 H${span}" stroke="#91a09a" stroke-width=".22" />
    ${joins.map(({ id, name, first, second }, i) => {
      const pair = `${code(first.id)}–${code(second.id)}`
      const length = first.lengthMm > 0 ? first.lengthMm.toFixed(1) : '—'
      return `<g data-join="${xml(id)}" transform="translate(${round(Math.floor(i / rows) * column)} ${round((i % rows + 1) * line)})">
        <text fill="#175f55" font-weight="bold">${xml(pair)}</text>
        <text x="8.5">${xml(name)}</text>
        <text x="${round(column - 4)}" text-anchor="end">${length}</text>
      </g>`
    }).join('\n')}
  </g>`
}

function footer(y: number) {
  return `<g transform="translate(${left} ${round(y)})">
    <path d="M0 0h8" stroke="${ink.cut}" stroke-width=".32" /><text x="10" y="1">Cut</text>
    <path d="M24 0h8" stroke="${ink.stitch}" stroke-dasharray="1 1" stroke-width=".36" /><text x="34" y="1">Stitch</text>
    <path d="M53 0h8" stroke="${ink.fold}" stroke-dasharray="3 1 .7 1" stroke-width=".32" /><text x="63" y="1">Fold</text>
    <circle cx="81" cy="0" r="1.5" stroke="${ink.snap}" fill="none" stroke-width=".28" /><text x="85" y="1">Check snap post fit</text>
    <text x="192" y="1" text-anchor="end">Print at 100% · Test in paper before cutting</text>
  </g>`
}

/** Self-contained print preview. No CSS scaling, external fonts or images. */
export function buildWalletPrintHtml(doc: DocFile, spec: WalletSpec, paper: PrintPaper = 'a4') {
  const [width, height] = paperSize[paper]
  const pages = printPages(draftParts(doc), paper)
  if (!pages.length) throw new Error('This draft has no pattern pieces.')
  const format = paper === 'a4' ? 'A4' : 'US Letter'
  const name = spec.design === 'trifold' ? 'Mini trifold wallet' : 'Book wallet'
  const layers = plotLayers(spec)
  const heading = `${name} · ${spec.widthMm} × ${spec.heightMm} mm closed · ${spec.hand}-hand opening`
  const join = pages.some(page => page.some(p => p.slice.count > 1))
  const match = join ? ' Match the crosses on the 12 mm overlaps.' : ''
  const sheets = pages.map((page, i) => `<section>
  <svg xmlns="http://www.w3.org/2000/svg" width="${width}mm" height="${height}mm" viewBox="0 0 ${width} ${height}" font-size="3" fill="${ink.cut}" stroke-linejoin="round">
    <text x="${left}" y="11" font-weight="bold">${xml(heading)} · ${format} · ${i + 1}/${pages.length}</text>
    <g transform="translate(${round(width - left - 50)} 10)">
      <text x="-4" y="1" text-anchor="end">Check 50 mm</text>
      <path d="M0 -2v4 M0 0H50 M25 -1v2 M50 -2v4" stroke="${ink.cut}" stroke-width=".28" />
    </g>
    ${page.map(p => template(p, layers)).join('\n')}
    ${i === pages.length - 1 ? joinIndex(doc, spec, page, width, height) : ''}
    ${footer(height - 9)}
  </svg>
</section>`).join('\n')
  return printHtml(paper, name, sheets, pages.length, `Verify the 50 mm line and snap post size.${match}`)
}

export function buildFitSamplesHtml(paper: PrintPaper) {
  const [width, height] = paperSize[paper]
  const sheet = fitSampleSheet(width, height, paper === 'a4' ? 'A4' : 'US Letter')
  return printHtml(paper, 'Wallet fit samples', sheet, 1, 'Measure both 50 mm scales before cutting.')
}

function printHtml(paper: PrintPaper, name: string, sheets: string, count: number, advice: string) {
  const [width, height] = paperSize[paper]
  const format = paper === 'a4' ? 'A4' : 'US Letter'
  return `<!doctype html>
<html lang="en"><head><meta charset="UTF-8"><title>LeatherCad · ${name} · ${format}</title>
<style>
  @page { size: ${width}mm ${height}mm; margin: 0 }
  body { margin: 0; background: #eeefe9; color: ${ink.cut}; font: 14px/1.4 Arial, sans-serif }
  header { position: sticky; top: 0; text-align: center; background: #fffefa; padding: 12px }
  button { margin-right: 12px; padding: 8px 14px; cursor: pointer; border: 0; border-radius: 6px; background: #175f55; color: white; font: inherit }
  section { width: ${width}mm; margin: 10px auto; background: white; break-after: page }
  section:last-child { break-after: auto }
  svg { display: block }
  @media print { header { display: none } section { margin: 0 } body { background: white } }
</style></head>
<body>
<header><button type="button" onclick="window.print()">Print ${format} · ${count} ${count === 1 ? 'page' : 'pages'}</button>
Choose actual size (100%), no margins. ${advice}</header>
${sheets}
</body></html>`
}
