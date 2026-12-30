import type { CutPiece, CuttingList, Said } from '../ops/cutting-list'
import { edgeSaid, tidy } from '../ops/cutting-list'
import { costsOf, type CostLine, type MaterialPrices } from '../ops/material-prices'
import type { DisplayUnit } from '../ops/unit-ops'
import type { PrintPaper } from './print-preview'

type Translate = (key: string) => string
export type SheetOptions = { title: string; thicknessMm: number; unit: DisplayUnit; paper: PrintPaper; prices: MaterialPrices; date: string; t: Translate; language: string }

const ENTITIES: Record<string, string> = { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }
const safe = (value: string) => value.replace(/[<>&"']/g, (char) => ENTITIES[char])
const PAPERS: Record<PrintPaper, { width: number; height: number }> = { a4: { width: 210, height: 297 }, letter: { width: 215.9, height: 279.4 } }

/** Leather is sold by the square foot or the square decimetre, thread by the yard or the metre. */
export const DM2_PER_FT2 = 9.290304
export const M_PER_YARD = 0.9144
const inches = (mm: number) => (mm / 25.4).toFixed(2)
const sizeText = ({ widthMm, heightMm }: CutPiece, unit: DisplayUnit) => (unit === 'in' ? `${inches(widthMm)} × ${inches(heightMm)} in` : `${tidy(widthMm)} × ${tidy(heightMm)} mm`)
const lengthText = (mm: number, unit: DisplayUnit) => (unit === 'in' ? `${(mm / 25.4).toFixed(1)} in` : `${tidy(mm / 10)} cm`)
/** Rounded up: running short of either is worse than having some left. */
export const areaText = (dm2: number, unit: DisplayUnit) => (unit === 'in' ? `${(Math.ceil((dm2 / DM2_PER_FT2) * 100) / 100).toFixed(2)} ft²` : `${(Math.ceil(dm2 * 10) / 10).toFixed(1)} dm²`)
export const threadText = (m: number, unit: DisplayUnit) => (unit === 'in' ? `${(Math.ceil((m / M_PER_YARD) * 10) / 10).toFixed(1)} yd` : `${(Math.ceil(m * 10) / 10).toFixed(1)} m`)
export const amountText = ({ kind, amount }: CostLine, unit: DisplayUnit) => (kind === 'leather' ? areaText(amount, unit) : kind === 'thread' ? threadText(amount, unit) : String(amount))
export const moneyText = (value: number, currency: string) => (/^[A-Z]{2,}$/i.test(currency) ? `${currency} ${value.toFixed(2)}` : `${currency}${value.toFixed(2)}`)

const listOf = (names: string[], t: Translate) => (names.length <= 1 ? names[0] ?? '' : t('{first} and {last}').replace('{first}', () => names.slice(0, -1).join(', ')).replace('{last}', () => names[names.length - 1]))
export function saidText({ text, values }: Said, t: Translate) {
  return t(text).replace(/\{(\w+)\}/g, (gap, name: string) => {
    const value = values[name]
    if (value === undefined) return gap
    // Colours and cloths have names of their own; pieces and fittings are called what the user calls them.
    return Array.isArray(value) ? listOf(value, t) : name === 'color' || name === 'cloth' ? t(value) : value
  })
}

const round = (value: number) => Math.round(value * 100) / 100
const ring = (points: ReadonlyArray<{ x: number; y: number }>) => `M${points.map(({ x, y }) => `${round(x)} ${round(y)}`).join('L')}Z`

/** All the pieces at one scale, side by side in rows, each with its number in the list. */
function picture(pieces: CutPiece[], width: number, height: number) {
  if (pieces.length === 0) return ''
  const boxes = pieces.map((piece, index) => ({ piece, index, x: Math.min(...piece.outline.map((point) => point.x)), y: Math.min(...piece.outline.map((point) => point.y)) }))
    .sort((a, b) => b.piece.heightMm - a.piece.heightMm)
  const gap = Math.max(...pieces.map(({ widthMm, heightMm }) => Math.max(widthMm, heightMm))) * 0.06
  const arranged = (across: number) => {
    let [left, top, tall, wide] = [0, 0, 0, 0]
    let columns: Array<{ left: number; width: number; bottom: number }> = []
    const at = boxes.map(({ piece }) => {
      // Under a shorter one of the same row, where there is room.
      const below = columns.find((column) => column.width >= piece.widthMm - 0.01 && column.bottom + gap + piece.heightMm <= top + tall + 0.01)
      if (below) {
        const spot = { left: below.left, top: below.bottom + gap }
        below.bottom = spot.top + piece.heightMm
        return spot
      }
      if (left > 0 && left + piece.widthMm > across) {
        [left, top, tall] = [0, top + tall + gap, 0]
        columns = []
      }
      const spot = { left, top }
      columns.push({ left, width: piece.widthMm, bottom: top + piece.heightMm })
      left += piece.widthMm + gap
      tall = Math.max(tall, piece.heightMm)
      wide = Math.max(wide, left - gap)
      return spot
    })
    return { at, wide, high: top + tall, scale: Math.min(width / wide, height / (top + tall)) }
  }
  const total = boxes.reduce((sum, { piece }) => sum + piece.widthMm + gap, 0)
  const widest = Math.max(...pieces.map(({ widthMm }) => widthMm))
  const tries = Array.from({ length: 24 }, (_, step) => arranged(widest + ((total - widest) * step) / 23))
  const { at, wide, high, scale } = tries.reduce((best, entry) => (entry.scale > best.scale ? entry : best))
  const mm = (paper: number) => round(paper / scale)
  const drawn = boxes.map(({ piece, index, x, y }, place) => {
    const [middle, side] = [at[place].left + piece.widthMm / 2, at[place].top + piece.heightMm / 2]
    return `<g transform="translate(${round(at[place].left - x)} ${round(at[place].top - y)})">
<path d="${[piece.outline, ...piece.cutOuts].map(ring).join('')}" fill="#f0e4d4" fill-rule="evenodd" stroke="#5b4630" stroke-width="${mm(0.25)}"/>
${piece.folds.map(([a, b]) => `<line x1="${round(a.x)}" y1="${round(a.y)}" x2="${round(b.x)}" y2="${round(b.y)}" stroke="#5b4630" stroke-width="${mm(0.18)}" stroke-dasharray="${mm(1.2)} ${mm(0.8)}"/>`).join('')}
${piece.holes.map((hole) => `<circle cx="${round(hole.x)}" cy="${round(hole.y)}" r="${mm(0.16)}" fill="#5b4630"/>`).join('')}</g>
<circle cx="${round(middle)}" cy="${round(side)}" r="${mm(2.6)}" fill="#fff" stroke="#5b4630" stroke-width="${mm(0.2)}"/><text x="${round(middle)}" y="${round(side)}" font-size="${mm(3.2)}" font-weight="700" text-anchor="middle" dominant-baseline="central">${index + 1}</text>`
  })
  const edge = mm(0.4)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-edge} ${-edge} ${round(wide + 2 * edge)} ${round(high + 2 * edge)}" style="width:${round((wide + 2 * edge) * scale)}mm;height:${round((high + 2 * edge) * scale)}mm" aria-hidden="true">${drawn.join('')}</svg>`
}

/** One page to take to the bench: what to cut and gather, in which order it goes together, and what it costs. */
export function cuttingListHtml(list: CuttingList, { title, thicknessMm, unit, paper, prices, date, t, language }: SheetOptions) {
  const say = (key: string) => safe(t(key))
  const { width, height } = PAPERS[paper]
  const { lines, total, isComplete } = costsOf(list, prices)
  const isPriced = lines.some(({ cost }) => cost !== null)
  const row = (cells: string[], tag = 'td') => `<tr>${cells.map((cell) => `<${tag}>${cell}</${tag}>`).join('')}</tr>`
  const table = (kind: string, head: string[], rows: string[][], foot: string[][] = []) =>
    `<table class="${kind}"><thead>${row(head.map(say), 'th')}</thead><tbody>${rows.map((cells) => row(cells)).join('')}</tbody>${foot.length > 0 ? `<tfoot>${foot.map((cells) => row(cells)).join('')}</tfoot>` : ''}</table>`
  const thick = (mm: number) => (unit === 'in' ? `${inches(mm)} in` : `${Number(mm.toFixed(2))} mm`)
  const materials = lines.map((line) => [
    line.cloth ? `${say(line.label)} (${safe(line.cloth.colors.map((color) => t(color)).join(', '))}), ${thick(line.cloth.thicknessMm)}`
      : line.kind === 'leather' ? `${safe(line.label === 'Leather' ? t('Leather') : line.label)}, ${thick(thicknessMm)}` : line.kind === 'thread' ? say('Thread') : safe(line.label),
    safe(amountText(line, unit)),
    ...(isPriced ? [line.cost === null ? '–' : safe(moneyText(line.cost, prices.currency))] : []),
  ])
  const pieceNet = list.leather.reduce((sum, { areaMm2 }) => sum + areaMm2 / 1e4, 0)
  const notes = [
    say('Leather is {net} in the pieces, plus {waste}% for offcuts.').replace('{net}', areaText(pieceNet, unit)).replace('{waste}', String(prices.wastePercent)),
    ...(list.threadMm > 0 ? [say('Thread is for saddle stitch with two needles, with {tail} left at the ends of each row.').replace('{tail}', lengthText(300, unit))] : []),
    ...(list.sewing.some(({ isDrawn }) => !isDrawn) ? [say('Rows marked “about” have no holes in the drawing yet.')] : []),
    ...(list.unmeasured.length > 0 ? [`${say('Not in the list, as the outline is open:')} ${safe(list.unmeasured.join(', '))}.`] : []),
  ]
  return `<!doctype html>
<html lang="${safe(language)}"><head><meta charset="utf-8"><title>${safe(title)} – ${say('Cutting list')}</title><style>
@page{size:${width}mm ${height}mm;margin:0}
*{box-sizing:border-box;margin:0}
html{font:10pt/1.35 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1d1a16;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.sheet{width:${width}mm;min-height:${height - 0.5}mm;padding:12mm 13mm;display:flex;flex-direction:column;gap:1.1rem}
header{display:flex;justify-content:space-between;align-items:baseline;gap:1rem;border-bottom:.5mm solid #1d1a16;padding-bottom:.4rem}
h1{font-size:1.7rem;line-height:1.2;overflow-wrap:anywhere}header p{white-space:nowrap}
h2{font-size:1rem;margin-bottom:.25rem}
svg{display:block;margin:0 auto;max-width:100%}svg text{font-family:inherit}
table{width:100%;border-collapse:collapse}th{font-weight:600;color:#6a5d4d;font-size:.86rem}
th,td{text-align:left;padding:.2rem .6rem .2rem 0;border-bottom:.2mm solid #d9d0c3;vertical-align:top}
td{overflow-wrap:anywhere}th:not(:first-child),.pieces td:nth-child(n+3),.sewing td:nth-child(n+2),.materials td:nth-child(n+2){white-space:nowrap}
.pieces th:first-child,.pieces td:first-child{width:2rem}
.sewing th:nth-child(n+2),.sewing td:nth-child(n+2),.materials th:nth-child(n+2),.materials td:nth-child(n+2){text-align:right}
th:last-child,td:last-child{padding-right:0}
tfoot td{font-weight:700;border-bottom:0;border-top:.4mm solid #1d1a16}
.two{display:grid;grid-template-columns:1fr 1fr;gap:1.1rem 8mm}
.tick{display:inline-block;width:.8rem;height:.8rem;border:.3mm solid #5b4630;border-radius:.5mm;margin-right:.5rem;vertical-align:-.1rem}
ol{list-style:none;padding:0}ul{padding-left:1.1rem}li{margin-bottom:.2rem}
.notes{margin-top:auto;font-size:.86rem;color:#6a5d4d}
section{break-inside:avoid}
</style></head><body><main class="sheet">
<header><h1>${safe(title)}</h1><p>${say('Cutting list')} · ${safe(date)}</p></header>
${picture(list.pieces, width - 26, Math.min(80, 40 + list.pieces.length * 8))}
<section><h2>${say('Cut')}</h2>${table('pieces', ['No.', 'Piece', 'How many', 'Size', 'Material'], list.pieces.map((piece, index) => [
    String(index + 1), `${safe(piece.name)}${piece.notes.length > 0 ? ` (${safe(piece.notes.map((note) => t(note)).join('; '))})` : ''}`, `${piece.count} ×`, safe(sizeText(piece, unit)), `${piece.material === 'Leather' ? say('Leather') : safe(piece.material)}${piece.cloth ? ` + ${say(piece.cloth)}` : ''}`,
  ]))}</section>
<div class="two">
<section><h2>${say('Materials')}</h2>${table('materials', ['Item', 'Amount', ...(isPriced ? ['Cost'] : [])], materials, isPriced ? [[say(isComplete ? 'Total' : 'Total so far'), '', safe(moneyText(total, prices.currency))]] : [])}</section>
<section><h2>${say('Punch')}</h2>${list.punches.length > 0 ? `<ul>${list.punches.map((punch) => `<li>${punch.count} × ${safe(saidText(punch, t))}</li>`).join('')}</ul>` : `<p>${say('No holes in the drawing.')}</p>`}</section>
</div>
${list.sewing.length > 0 ? `<section><h2>${say('Sew')}</h2>${table('sewing', ['Pieces', 'Layers of leather', 'Stitches', 'Length', 'Thread'], list.sewing.map((entry) => [
    safe(listOf(entry.pieceNames, t)), String(entry.layers), `${entry.isDrawn ? '' : `${say('about')} `}${entry.rows > 1 ? `${entry.rows} × ` : ''}${entry.stitches}`, safe(lengthText(entry.lengthMm, unit)), safe(threadText(entry.threadMm / 1000, unit)),
  ]))}</section>` : ''}
${list.edges.length > 0 ? `<section><h2>${say('Edges')}</h2><ul>${list.edges.map(({ finish, lengthMm }) => `<li>${safe(saidText(edgeSaid(finish), t))}: ${safe(threadText(lengthMm / 1000, unit))}</li>`).join('')}</ul></section>` : ''}
<section><h2>${say('Put it together')}</h2><ol>${list.steps.map((step) => `<li><span class="tick"></span>${safe(saidText(step, t))}</li>`).join('')}</ol></section>
<div class="notes">${notes.map((note) => `<p>${note}</p>`).join('')}</div>
</main></body></html>`
}

/** Makes the letters smaller until all of it is on one page, down to what can still be read. True when it is. */
export function fitOnePage(document: Document, paper: PrintPaper) {
  const sheet = document.querySelector<HTMLElement>('.sheet')
  if (!sheet) return false
  const pageHeight = (PAPERS[paper].height / 25.4) * 96
  for (const size of [10, 9.5, 9, 8.5, 8, 7.5, 7]) {
    document.documentElement.style.fontSize = `${size}pt`
    if (sheet.scrollHeight <= pageHeight) return true
  }
  return false
}

/** Opens the page in a window of its own and asks where to print it. False when the browser will not open one. */
export function printSheet(html: string, paper: PrintPaper) {
  const popup = window.open('', '_blank')
  if (!popup) return false
  popup.opener = null
  popup.document.open()
  popup.document.write(html)
  popup.document.close()
  fitOnePage(popup.document, paper)
  popup.focus()
  popup.print()
  return true
}
