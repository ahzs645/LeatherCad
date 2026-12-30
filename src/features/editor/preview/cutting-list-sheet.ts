/** How the cutting list says its amounts, and its picture of the pieces. */

import type { CutPiece, Said } from '../ops/cutting-list'
import { FAMILY } from '../documents/typeface'
import { tidy } from '../ops/cutting-list'
import type { CostLine } from '../ops/material-prices'
import type { DisplayUnit } from '../ops/unit-ops'

export type Translate = (key: string) => string

/** Leather is sold by the square foot or the square decimetre, thread by the yard or the metre. */
export const DM2_PER_FT2 = 9.290304
export const M_PER_YARD = 0.9144
const inches = (mm: number) => (mm / 25.4).toFixed(2)
export const thickText = (mm: number, unit: DisplayUnit) => (unit === 'in' ? `${inches(mm)} in` : `${Number(mm.toFixed(2))} mm`)
export const sizeText = ({ widthMm, heightMm }: CutPiece, unit: DisplayUnit) => (unit === 'in' ? `${inches(widthMm)} × ${inches(heightMm)} in` : `${tidy(widthMm)} × ${tidy(heightMm)} mm`)
export const lengthText = (mm: number, unit: DisplayUnit) => (unit === 'in' ? `${(mm / 25.4).toFixed(1)} in` : `${tidy(mm / 10)} cm`)
/** Rounded up: running short of either is worse than having some left. */
export const areaText = (dm2: number, unit: DisplayUnit) => (unit === 'in' ? `${(Math.ceil((dm2 / DM2_PER_FT2) * 100) / 100).toFixed(2)} ft²` : `${(Math.ceil(dm2 * 10) / 10).toFixed(1)} dm²`)
export const threadText = (m: number, unit: DisplayUnit) => (unit === 'in' ? `${(Math.ceil((m / M_PER_YARD) * 10) / 10).toFixed(1)} yd` : `${(Math.ceil(m * 10) / 10).toFixed(1)} m`)
export const amountText = ({ kind, amount }: CostLine, unit: DisplayUnit) => (kind === 'leather' ? areaText(amount, unit) : kind === 'thread' ? threadText(amount, unit) : String(amount))
export const moneyText = (value: number, currency: string) => (/^[A-Z]{2,}$/i.test(currency) ? `${currency} ${value.toFixed(2)}` : `${currency}${value.toFixed(2)}`)

export const listOf = (names: string[], t: Translate) => (names.length <= 1 ? names[0] ?? '' : t('{first} and {last}').replace('{first}', () => names.slice(0, -1).join(', ')).replace('{last}', () => names[names.length - 1]))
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

/** All the pieces at one scale, side by side in rows, each with its number in the list. At most as wide and high as given, in mm. */
export function piecesPicture(pieces: CutPiece[], width: number, height: number) {
  if (pieces.length === 0) return null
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
  const [widthMm, heightMm] = [round((wide + 2 * edge) * scale), round((high + 2 * edge) * scale)]
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-edge} ${-edge} ${round(wide + 2 * edge)} ${round(high + 2 * edge)}" width="${widthMm}mm" height="${heightMm}mm" font-family="${FAMILY}">${drawn.join('')}</svg>`
  return { svg, widthMm, heightMm }
}
