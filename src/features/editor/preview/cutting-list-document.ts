/** The cutting list as a document-kit document, and its pages: what to cut and gather, in which order it goes together, and what it costs. */

import { cell, document, figure, heading, image, list as bullets, pageCount, pageNumber, paragraph, row, section, tab, table, text, title as heavyTitle, type Block, type Border, type Cell, type Document, type TextLook, type TextRun } from 'document-kit'
import type { LaidOut } from 'document-kit/layout'
import { layOutDocument, loadKit, pngOf, wordFile } from '../documents/document-pages'
import { FAMILY, typefaceFor, type LoadFace, type Typeface } from '../documents/typeface'
import { edgeSaid, type CuttingList } from '../ops/cutting-list'
import { costsOf, type MaterialPrices } from '../ops/material-prices'
import type { DisplayUnit } from '../ops/unit-ops'
import { amountText, leatherText, areaText, lengthText, listOf, moneyText, piecesPicture, saidText, sizeText, thickText, threadText, threadName, layoutNotes, toolLines, type Drawing, type Translate } from './cutting-list-sheet'
import type { PrintPaper } from './print-preview'

export type SheetOptions = { title: string; thicknessMm: number; unit: DisplayUnit; paper: PrintPaper; prices: MaterialPrices; date: string; t: Translate; /** Tools that are there already. */ own: ReadonlySet<string> }
/** `size` is that of the letters, in points; `isNumbered` puts page numbers at the foot; `picture` is the pieces as a PNG. */
type Setting = { hasSteps?: boolean; size?: number; isNumbered?: boolean; picture?: Uint8Array }

export const PAPERS: Record<PrintPaper, { width: number; height: number }> = { a4: { width: 210, height: 297 }, letter: { width: 215.9, height: 279.4 } }
export const MARGINS = { across: 13, down: 12 }
export const INK = { dark: '1d1a16', soft: '6a5d4d', rule: 'd9d0c3' }
/** The letters get smaller until all of it is on one page, down to what can still be read. */
const SIZES = [10, 9.5, 9, 8.5, 8, 7.5, 7]
/** Longer lists of steps go in two columns, to keep to the page. */
const MOST_IN_ONE_COLUMN = 10
export const points = (mm: number) => (mm * 72) / 25.4
/** The layout draws the SVG and never this, but the kit asks for one: a clear pixel. */
const CLEAR_PIXEL = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='), (letter) => letter.charCodeAt(0))

const none: Border = { style: 'none' }
export const NO_BORDERS = { top: none, right: none, bottom: none, left: none, insideHorizontal: none, insideVertical: none }
type Column = { head: string; isRight?: boolean; /** Takes the room the others leave, and may run on to a second line. */ isWide?: boolean }

const pictureOf = (list: CuttingList, paper: PrintPaper) => piecesPicture(list.pieces, PAPERS[paper].width - 2 * MARGINS.across, Math.min(80, 40 + list.pieces.length * 8))

export function cuttingListDocument(list: CuttingList, { title, thicknessMm, unit, paper, prices, date, t, own }: SheetOptions, type: Typeface, { size = 10, isNumbered = false, picture, hasSteps = true }: Setting = {}): Document {
  const { say } = type
  const { lines, total, isComplete } = costsOf(list, prices)
  const isPriced = lines.some(({ cost }) => cost !== null)
  const line = { exact: size * 1.35 }
  const room = points(PAPERS[paper].width - 2 * MARGINS.across)
  const halfGap = points(4)
  const small = size * 0.86

  /** How wide a text is set, near enough to give it a column. */
  const widthOf = (value: string) => [...value].reduce((sum, letter) => sum + (letter.charCodeAt(0) >= 0x2e80 ? 1 : 0.54), 0) * size
  const columnsFor = (columns: Column[], rows: string[][], width: number) => {
    const wanted = columns.map(({ head }, at) => Math.max(...[head, ...rows.map((cells) => cells[at])].map(widthOf)) + size * 0.8)
    const sumOf = (isWide: boolean) => wanted.reduce((sum, one, at) => sum + (Boolean(columns[at].isWide) === isWide ? one : 0), 0)
    const left = Math.max(width - sumOf(false), width * 0.3)
    const first = columns.findIndex(({ isWide }) => isWide)
    return wanted.map((one, at) => (!columns[at].isWide ? one : sumOf(true) > left ? (one / sumOf(true)) * left : one + (at === first ? left - sumOf(true) : 0)))
  }
  const grid = (columns: Column[], rows: string[][], width: number, foot?: string[]) => {
    const cells = (values: string[], look: TextLook, borders: { top?: Border; bottom?: Border }): Cell[] => values.map((value, at) => cell(say(value, { size, ...look }), {
      align: columns[at].isRight ? 'right' : 'left', borders, ...(at === values.length - 1 ? { padding: { right: 0 } } : {}),
    }))
    const rule = { bottom: { width: 0.6, color: INK.rule } }
    return table([
      row(cells(columns.map(({ head }) => t(head)), { bold: true, color: INK.soft, size: small }, rule), { repeat: true, cantSplit: true, keepWithNext: true }),
      ...rows.map((values, at) => row(cells(values, {}, rule), { cantSplit: true, keepWithNext: rows.length <= 12 && (at < rows.length - 1 || foot !== undefined) })),
      ...(foot ? [row(cells(foot, { bold: true }, { top: { width: 1.1, color: INK.dark }, bottom: none }), { cantSplit: true })] : []),
    ], { columnWidths: columnsFor(columns.map((column) => ({ ...column, head: t(column.head) })), foot ? [...rows, foot] : rows, width), size, line, borders: NO_BORDERS, cellPadding: { top: size * 0.2, right: size * 0.6, bottom: size * 0.2, left: 0 }, spaceAfter: 0 })
  }
  /** Word wants a paragraph after a table that ends a cell; this one takes no room. */
  const end = () => paragraph('', { spacing: { before: 0, after: 0, line: { exact: 1 } } })
  const part = (name: string, ...blocks: Block[]) => [heading(2, say(t(name))), ...blocks]
  /** Two parts side by side. */
  const beside = (left: Block[], right: Block[]) => table([row([
    cell(null, { blocks: [...left, end()], padding: { right: halfGap } }), cell(null, { blocks: [...right, end()], padding: { left: halfGap } }),
  ])], { columnWidths: [1, 1], borders: NO_BORDERS, cellPadding: { top: 0, right: 0, bottom: 0, left: 0 }, spaceAfter: 0 })

  const priceColumn = isPriced ? [{ head: 'Cost', isRight: true }] : []
  const materials = lines.map((entry) => [
    entry.cloth ? `${t(entry.label)} (${entry.cloth.colors.map((color) => t(color)).join(', ')}), ${thickText(entry.cloth.thicknessMm, unit)}`
      : entry.kind === 'leather' ? leatherText(entry.label === 'Leather' ? t('Leather') : entry.label, thicknessMm, unit) : entry.kind === 'thread' ? threadName(list, t) : entry.label,
    amountText(entry, unit),
    ...(isPriced ? [entry.cost === null ? '–' : moneyText(entry.cost, prices.currency)] : []),
  ])
  const net = list.leather.reduce((sum, { areaMm2 }) => sum + areaMm2 / 1e4, 0)
  const wasted = net > 0 ? Math.round((lines.reduce((sum, { kind, cloth, amount }) => sum + (kind === 'leather' && !cloth ? amount : 0), 0) / net - 1) * 100) : prices.wastePercent
  const notes = [
    ...(hasSteps ? [] : [t('How it goes together is in the making instructions.')]),
    t('Leather is {net} in the pieces, plus {waste}% for offcuts.').replace('{net}', areaText(net, unit)).replace('{waste}', String(wasted)),
    ...layoutNotes(list, t, unit),
    ...(list.threadMm > 0 ? [t('Thread is for saddle stitch with two needles, with {tail} left at the ends of each row.').replace('{tail}', lengthText(300, unit))] : []),
    ...(list.sewing.some(({ isDrawn }) => !isDrawn) ? [t('Rows marked “about” have no holes in the drawing yet.')] : []),
    ...(list.unmeasured.length > 0 ? [`${t('Not in the list, as the outline is open:')} ${list.unmeasured.join(', ')}.`] : []),
  ]
  const drawn = pictureOf(list, paper)
  const steps = list.steps.filter(({ isHidden }) => !isHidden).map((step) => paragraph([text(step.isDone ? '☑' : '☐'), tab(), ...say(saidText(step.said, t))], { indent: { left: size * 1.6, hanging: size * 1.6 }, tabs: [{ at: size * 1.6 }], keepLinesTogether: true }))

  const body: Block[] = [
    sheetHead(say(title), say(`${t('Cutting list')} · ${date}`, { size }), size),
    ...(drawn ? [pictured(drawn, t('The pieces to scale, with their numbers'), picture)] : []),
    ...part('Cut', grid([{ head: 'No.' }, { head: 'Piece', isWide: true }, { head: 'How many' }, { head: 'Size' }, { head: 'Material', isWide: true }], list.pieces.map((piece, index) => [
      String(index + 1), `${piece.name}${piece.notes.length > 0 ? ` (${piece.notes.map((note) => t(note)).join('; ')})` : ''}`, `${piece.count} ×`, sizeText(piece, unit),
      `${piece.material === 'Leather' ? t('Leather') : piece.material}${piece.cloth ? ` + ${t(piece.cloth)}` : ''}`,
    ]), room)),
    beside(
      part('Materials', grid([{ head: 'Item', isWide: true }, { head: 'Amount', isRight: true }, ...priceColumn], materials, room / 2 - halfGap, isPriced ? [t(isComplete ? 'Total' : 'Total so far'), '', moneyText(total, prices.currency)] : undefined)),
      part('Punch', list.punches.length > 0 ? bullets(list.punches.map((punch) => say(`${punch.count} × ${saidText(punch, t)}`))) : paragraph(say(t('No holes in the drawing.')))),
    ),
    ...(list.sewing.length > 0 ? part('Sew', grid([{ head: 'Pieces', isWide: true }, ...['Layers of leather', 'Stitches', 'Length', 'Thread'].map((head) => ({ head, isRight: true }))], list.sewing.map((entry) => [
      listOf(entry.pieceNames, t), String(entry.layers), `${entry.isDrawn ? '' : `${t('about')} `}${entry.rows > 1 ? `${entry.rows} × ` : ''}${entry.stitches}`, lengthText(entry.lengthMm, unit), threadText(entry.threadMm / 1000, unit),
    ]), room)) : []),
    ...(list.edges.length > 0 ? part('Edges', bullets(list.edges.map(({ finish, lengthMm }) => say(`${saidText(edgeSaid(finish), t)}: ${threadText(lengthMm / 1000, unit)}`)))) : []),
    ...toolLines(list, own, t, unit).flatMap(([name, tools]) => [heading(2, say(name)), paragraph(say(tools))]),
    ...(!hasSteps ? [] : part('Put it together', ...(steps.length > MOST_IN_ONE_COLUMN ? [beside(steps.slice(0, Math.ceil(steps.length / 2)), steps.slice(Math.ceil(steps.length / 2)))] : steps))),
    ...notes.map((note, at) => paragraph(say(note, { size: small, color: INK.soft }), { keepLinesTogether: true, spacing: { before: at === 0 ? size * 1.1 : 0, after: 0, line: { exact: small * 1.35 } } })),
  ]
  return sheet(body, { name: `${title} – ${t('Cutting list')}`, paper, size, isNumbered })
}

export const sheetHead = (title: TextRun[], aside: TextRun[], size: number) => table([row([
  cell(null, { blocks: [heavyTitle(title)], verticalAlign: 'bottom', padding: { right: size } }), cell(aside, { align: 'right', verticalAlign: 'bottom' }),
])], { columnWidths: [2.4, 1], line: { exact: size * 1.35 }, borders: { ...NO_BORDERS, bottom: { width: 1.4, color: INK.dark } }, cellPadding: { top: 0, right: 0, bottom: size * 0.4, left: 0 }, spaceAfter: size * 1.1 })

/** `png` is only for programs that cannot draw the SVG. */
export const pictured = ({ svg, widthMm, heightMm }: Drawing, alt: string, png?: Uint8Array) => figure(
  image(png ?? CLEAR_PIXEL, { svg, width: (widthMm / 25.4) * 96, height: (heightMm / 25.4) * 96 }),
  { fit: { width: points(widthMm), height: points(heightMm), upscale: true }, align: 'center', alt },
)

export function sheet(body: Block[], { name, paper, size, isNumbered }: { name: string; paper: PrintPaper; size: number; isNumbered: boolean }): Document {
  const line = { exact: size * 1.35 }
  const [across, down] = [points(MARGINS.across), points(MARGINS.down)]
  return document([section(body, {
    page: { paper: { width: points(PAPERS[paper].width), height: points(PAPERS[paper].height) }, margins: { top: down, right: across, bottom: down, left: across, header: down / 2, footer: down / 2 } },
    ...(isNumbered ? { footer: [paragraph([pageNumber(), text(' / '), pageCount()], { align: 'right' })] } : {}),
  })], {
    metadata: { title: name },
    theme: {
      body: { font: FAMILY, size, color: INK.dark, line, after: size * 0.2 },
      title: { size: size * 1.7, bold: true, align: 'left', after: 0, line: { exact: size * 1.7 * 1.2 } },
      headings: [{}, { size, bold: true, before: size * 1.1, after: size * 0.25, line }],
      footer: { size: 8, color: INK.soft },
      table: { size, line },
    },
  })
}

/** The pages, on one when that can still be read; otherwise at the usual size, with page numbers. */
export async function layOutCuttingList(list: CuttingList, options: SheetOptions, load?: LoadFace) {
  const [type] = await Promise.all([typefaceFor((face) => cuttingListDocument(list, options, face), load), loadKit()])
  const attempt = async (setting: Setting) => ({ setting, laid: await layOutDocument(cuttingListDocument(list, options, type, setting), type) })
  /** With the largest letters at which it is one page, or null. */
  const onOnePage = async (setting: Setting) => {
    const first = await attempt({ ...setting, size: SIZES[0] })
    if (first.laid.pageCount === 1) return first
    let [known, open] = [await attempt({ ...setting, size: SIZES[SIZES.length - 1] }), SIZES.slice(1, -1)]
    if (known.laid.pageCount > 1) return null
    while (open.length > 0) {
      const middle = open.length >> 1
      const tried = await attempt({ ...setting, size: open[middle] })
      if (tried.laid.pageCount === 1) [known, open] = [tried, open.slice(0, middle)]
      else open = open.slice(middle + 1)
    }
    return known
  }
  // The steps are in the instructions too, so they are the first to go.
  const best = await onOnePage({}) ?? await onOnePage({ hasSteps: false }) ?? await attempt({ size: SIZES[0], isNumbered: true })
  const { laid, setting } = best
  const drawn = pictureOf(list, options.paper)
  return sheetPages(laid, type, `${options.title} - ${options.t('Cutting list')}`, drawn ? [drawn] : [], ([picture]) => cuttingListDocument(list, options, type, { ...setting, picture }))
}

/** What the window shows, saves and prints. For Word the pictures are in it as PNGs too, at 300 dots to the inch. */
export function sheetPages(laid: LaidOut, type: Typeface, name: string, pictures: readonly Drawing[], documentWith: (pictures: Uint8Array[]) => Document) {
  return {
    name,
    pages: laid.toPages().pages,
    pageSizes: laid.pageSizes,
    pageText: laid.pageText,
    /** Letters none of the fonts have; they print as empty boxes. */
    missing: [...type.missing],
    pdf: () => laid.toPdf({ info: { title: name, creator: 'LeatherCad', producer: 'LeatherCad', creationDate: new Date() } }).bytes,
    word: async (draw = pngOf) => wordFile(documentWith(await Promise.all(pictures.map(({ svg, widthMm, heightMm }) => draw(svg, (widthMm / 25.4) * 300, (heightMm / 25.4) * 300)))), type),
  }
}
export type SheetPages = ReturnType<typeof sheetPages>
