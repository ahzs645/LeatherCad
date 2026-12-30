/** How the cutting list says its amounts, and its picture of the pieces. */

import type { Point } from '../cad/cad-types'
import { distanceToPolyline } from '../fit/pockets'
import { pointInPolygon } from '../ops/outline-detection'
import { CUT_GAP_MM, layoutOf } from '../ops/leather-needed'
import type { CuttingList, CutPiece, Said } from '../ops/cutting-list'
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
export function saidText({ text, values, lengths }: Said, t: Translate, unit: DisplayUnit = 'mm') {
  return t(text).replace(/\{(\w+)\}/g, (gap, name: string) => {
    if (lengths?.[name] !== undefined) return threadText(lengths[name] / 1000, unit)
    const value = values[name]
    if (value === undefined) return gap
    // Colours and cloths have names of their own; pieces and fittings are called what the user calls them.
    return Array.isArray(value) ? listOf(value, t) : name === 'color' || name === 'cloth' ? t(value) : value
  })
}

export const round = (value: number) => Math.round(value * 100) / 100
export const ring = (points: ReadonlyArray<{ x: number; y: number }>) => `M${points.map(({ x, y }) => `${round(x)} ${round(y)}`).join('L')}Z`

/** What has to be bought first, then what is there already, then what gets used up. */
export function toolLines({ tools }: Pick<CuttingList, 'tools'>, own: ReadonlySet<string>, t: Translate, unit: DisplayUnit): Array<[string, string]> {
  const named = (set: CuttingList['tools']) => set.map(({ said, isExtra }) => `${saidText(said, t, unit)}${isExtra ? ` (${t('if you have one')})` : ''}`).join(' · ')
  const some = (hasIt: boolean, isSupply: boolean) => tools.filter((tool) => own.has(tool.key) === hasIt && (tool.isSupply === true) === isSupply)
  const there = [...some(true, false), ...some(true, true)]
  return ([[there.length > 0 ? 'Tools still needed' : 'Tools', some(false, false)], ['Glue, sandpaper and finishes', some(false, true)], ['What you have', there]] as const)
    .flatMap(([name, set]) => (set.length > 0 ? [[t(name), named(set)] as [string, string]] : []))
}

/** “Thread, 0.55 mm”, or only “Thread” with nothing to sew. */
export const threadName = ({ thread }: Pick<CuttingList, 'thread'>, t: Translate) => (thread ? `${t('Thread')}, ${tidyThread(thread.sizeMm)} mm` : t('Thread'))
const tidyThread = (mm: number) => String(Number(mm.toFixed(2)))

/** The smallest piece of each leather all its pieces were found to fit on. */
export function layoutNotes(list: CuttingList, t: Translate, unit: DisplayUnit): string[] {
  return list.leather.flatMap(({ material }) => {
    const layout = layoutOf(list, material)
    if (!layout) return []
    const [short, long] = [layout.widthMm, layout.heightMm].sort((a, b) => a - b).map((mm) => (unit === 'in' ? `${Math.ceil(mm / 25.4)} in` : `${Math.ceil(mm / 10)} cm`))
    const [name, room] = [list.leather.length > 1 ? `${material === 'Leather' ? t('Leather') : material}: ` : '', unit === 'in' ? '3/16 in' : `${CUT_GAP_MM} mm`]
    return [`${name}${t('Laid out {gap} apart, the pieces fit on {short} × {long}.').replace('{gap}', room).replace('{short}', short).replace('{long}', long)}`]
  })
}

type Box = { widthMm: number; heightMm: number }
/** Boxes side by side in rows, the tallest first, at the largest scale at which they fit. */
export function shelved<T extends Box>(boxes: readonly T[], width: number, height: number) {
  const sorted = [...boxes].sort((a, b) => b.heightMm - a.heightMm)
  const gap = Math.max(...boxes.map(({ widthMm, heightMm }) => Math.max(widthMm, heightMm))) * 0.06
  const arranged = (across: number) => {
    let [left, top, tall, wide] = [0, 0, 0, 0]
    let columns: Array<{ left: number; width: number; bottom: number }> = []
    const at = sorted.map((box) => {
      // Under a shorter one of the same row, where there is room.
      const below = columns.find((column) => column.width >= box.widthMm - 0.01 && column.bottom + gap + box.heightMm <= top + tall + 0.01)
      if (below) {
        const spot = { box, left: below.left, top: below.bottom + gap }
        below.bottom = spot.top + box.heightMm
        return spot
      }
      if (left > 0 && left + box.widthMm > across) {
        [left, top, tall] = [0, top + tall + gap, 0]
        columns = []
      }
      const spot = { box, left, top }
      columns.push({ left, width: box.widthMm, bottom: top + box.heightMm })
      left += box.widthMm + gap
      tall = Math.max(tall, box.heightMm)
      wide = Math.max(wide, left - gap)
      return spot
    })
    return { at, wide, high: top + tall, scale: Math.min(width / wide, height / (top + tall)) }
  }
  const total = boxes.reduce((sum, { widthMm }) => sum + widthMm + gap, 0)
  const widest = Math.max(...boxes.map(({ widthMm }) => widthMm))
  const tries = Array.from({ length: 24 }, (_, step) => arranged(widest + ((total - widest) * step) / 23))
  return tries.reduce((best, entry) => (entry.scale > best.scale ? entry : best))
}

/** A drawing in mm of leather, `scale` times that on paper. */
export function drawing(body: string, { wide, high, scale }: { wide: number; high: number; scale: number }) {
  const edge = round(0.4 / scale)
  const [widthMm, heightMm] = [round((wide + 2 * edge) * scale), round((high + 2 * edge) * scale)]
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-edge} ${-edge} ${round(wide + 2 * edge)} ${round(high + 2 * edge)}" width="${widthMm}mm" height="${heightMm}mm" font-family="${FAMILY}">${body}</svg>`
  return { svg, widthMm, heightMm }
}
export type Drawing = ReturnType<typeof drawing>

export function numberMark(x: number, y: number, number: number, mm: (paper: number) => number, radius = 2.6) {
  return `<circle cx="${round(x)}" cy="${round(y)}" r="${mm(radius)}" fill="#fff" stroke="#5b4630" stroke-width="${mm(0.2)}"/><text x="${round(x)}" y="${round(y)}" font-size="${mm(radius * 1.23)}" font-weight="700" text-anchor="middle" dominant-baseline="central">${number}</text>`
}

/** Where a number is seen best: on the leather, away from its openings, from what lies over it and from fittings. `room` is what is free round it. */
export function clearSpot(outline: Point[], { above = [], openings = [], fittings = [] }: { above?: Point[][]; openings?: Point[][]; fittings?: Array<Point & { radius: number }> }) {
  const [xs, ys] = [outline.map(({ x }) => x), outline.map(({ y }) => y)]
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const closed = (points: Point[]) => [...points, points[0]]
  const inTheWay = [...above, ...openings]
  return Array.from({ length: 169 }, (_, cell) => ({ x: x0 + ((x1 - x0) * ((cell % 13) + 0.5)) / 13, y: y0 + ((y1 - y0) * (Math.floor(cell / 13) + 0.5)) / 13 }))
    .filter((point) => pointInPolygon(point, outline) && !inTheWay.some((other) => pointInPolygon(point, other)))
    .map((point) => ({ point, room: Math.min(...[outline, ...inTheWay].map((other) => distanceToPolyline(point, closed(other))), ...fittings.map(({ x, y, radius }) => Math.hypot(x - point.x, y - point.y) - radius)) - Math.hypot(point.x - (x0 + x1) / 2, point.y - (y0 + y1) / 2) * 0.02 }))
    .sort((a, b) => b.room - a.room)[0]
}

/** A material may say how thick it is itself. */
export const leatherText = (label: string, thicknessMm: number, unit: DisplayUnit) => (/\d mm$/.test(label) ? label : `${label}, ${thickText(thicknessMm, unit)}`)

/** All the pieces at one scale, side by side in rows, each with its number in the list. At most as wide and high as given, in mm. */
export function piecesPicture(pieces: CutPiece[], width: number, height: number) {
  if (pieces.length === 0) return null
  const boxes = pieces.map((piece, index) => ({ piece, index, widthMm: piece.widthMm, heightMm: piece.heightMm, x: Math.min(...piece.outline.map((point) => point.x)), y: Math.min(...piece.outline.map((point) => point.y)) }))
  const { at, wide, high, scale } = shelved(boxes, width, height)
  const mm = (paper: number) => round(paper / scale)
  const drawn = at.map(({ box: { piece, index, x, y }, left, top }) => {
    const middle = { x: x + piece.widthMm / 2, y: y + piece.heightMm / 2 }
    const isCovered = piece.cutOuts.some((hole) => pointInPolygon(middle, hole) || distanceToPolyline(middle, [...hole, hole[0]]) < mm(3))
    const spot = isCovered ? clearSpot(piece.outline, { openings: piece.cutOuts })?.point ?? middle : middle
    return `<g transform="translate(${round(left - x)} ${round(top - y)})">
<path d="${[piece.outline, ...piece.cutOuts].map(ring).join('')}" fill="#f0e4d4" fill-rule="evenodd" stroke="#5b4630" stroke-width="${mm(0.25)}"/>
${piece.folds.map(([a, b]) => `<line x1="${round(a.x)}" y1="${round(a.y)}" x2="${round(b.x)}" y2="${round(b.y)}" stroke="#5b4630" stroke-width="${mm(0.18)}" stroke-dasharray="${mm(1.2)} ${mm(0.8)}"/>`).join('')}
${piece.holes.map((hole) => `<circle cx="${round(hole.x)}" cy="${round(hole.y)}" r="${mm(0.16)}" fill="#5b4630"/>`).join('')}</g>
${numberMark(left - x + spot.x, top - y + spot.y, index + 1, mm)}`
  })
  return drawing(drawn.join(''), { wide, high, scale })
}
