/** The making instructions: what lies ready, and every step with a drawing of what is done. They come from the same steps as the 3D view. */

import { cell, paragraph, row, table, text, heading, type Block } from 'document-kit'
import { layOutDocument, loadKit } from '../documents/document-pages'
import { typefaceFor, type LoadFace, type Typeface } from '../documents/typeface'
import type { CuttingList, CuttingListDocument } from '../ops/cutting-list'
import { STAGES } from '../ops/making-steps'
import { NO_PRICES, costsOf } from '../ops/material-prices'
import { INK, MARGINS, NO_BORDERS, PAPERS, pictured, points, sheet, sheetHead, sheetPages, type SheetOptions } from './cutting-list-document'
import { amountText, piecesPicture, threadName, layoutNotes, toolLines, saidText, sizeText, thickText, type Drawing } from './cutting-list-sheet'
import { stepPicture, thingsOnPieces } from './step-picture'

const SIZE = 9.5
const PICTURE = { width: 52, height: 40 }
type Drawings = { pieces: Drawing | null; steps: ReadonlyMap<string, Drawing> }

const shownSteps = (list: CuttingList) => list.steps.filter(({ isHidden }) => !isHidden)

function drawingsOf(list: CuttingList, document: CuttingListDocument, paper: SheetOptions['paper']): Drawings {
  const things = thingsOnPieces(list, document)
  return {
    pieces: piecesPicture(list.pieces, PAPERS[paper].width - 2 * MARGINS.across, 62),
    steps: new Map(list.steps.flatMap((step, index) => {
      // Everything is cut out along what the picture at the top shows.
      const drawn = step.isHidden || step.id === 'cut' ? null : stepPicture(list, index, things, PICTURE.width, PICTURE.height)
      return drawn ? [[step.id, drawn] as const] : []
    })),
  }
}

export function instructionsDocument(list: CuttingList, drawings: Drawings, { title, thicknessMm, unit, paper, prices, date, t, own }: SheetOptions, { say }: Typeface, pngs: readonly Uint8Array[] = []) {
  const small = SIZE * 0.9
  const soft = { size: small, color: INK.soft }
  const room = points(PAPERS[paper].width - 2 * MARGINS.across)
  const [first] = [drawings.pieces]
  const pngOfStep = new Map([...drawings.steps.keys()].map((id, index) => [id, pngs[index + (first ? 1 : 0)]]))
  const leatherName = (name: string) => (name === 'Leather' ? t('Leather') : name)
  const needed = costsOf(list, { ...NO_PRICES, wastePercent: prices.wastePercent }).lines.map((entry) =>
    `${entry.kind === 'leather' ? `${entry.cloth ? t(entry.label) : leatherName(entry.label)}, ${thickText(entry.cloth?.thicknessMm ?? thicknessMm, unit)}` : entry.kind === 'thread' ? threadName(list, t) : entry.label}: ${amountText(entry, unit)}`)
  const line = (name: string, values: string[]) => (values.length === 0 ? [] : [paragraph([...say(`${t(name)}  `, { bold: true }), ...say(values.join(' · '))], { spacing: { after: SIZE * 0.35 } })])
  const steps = shownSteps(list)

  const body: Block[] = [
    sheetHead(say(title), say(`${t('Making instructions')} · ${date}`, { size: SIZE }), SIZE),
    ...(first ? [pictured(first, t('The pieces to scale, with their numbers'), pngs[0])] : []),
    ...line('Pieces', list.pieces.map((piece, index) => `${index + 1} ${piece.name}, ${sizeText(piece, unit)}${piece.count > 1 ? `, ${piece.count} ×` : ''}`)),
    ...line('Materials', needed),
    ...layoutNotes(list, t, unit).map((note) => paragraph(say(note, soft), { spacing: { after: SIZE * 0.35 } })),
    ...toolLines(list, own, t, unit).map(([name, tools]) => paragraph([...say(`${name}  `, { bold: true }), ...say(tools)], { spacing: { after: SIZE * 0.35 } })),
  ]
  for (let from = 0; from < steps.length;) {
    let to = from
    while (to < steps.length && steps[to].stage === steps[from].stage) to += 1
    body.push(heading(2, say(t(STAGES[steps[from].stage]))), table(steps.slice(from, to).map((step, offset) => {
      const drawn = drawings.steps.get(step.id)
      const saidStep = saidText(step.said, t, unit)
      const hang = { indent: { left: SIZE, hanging: SIZE } }
      return row([
        cell(null, { blocks: [drawn ? pictured(drawn, saidStep, pngOfStep.get(step.id)) : paragraph('')], verticalAlign: 'top', padding: { right: SIZE * 1.4 } }),
        cell(null, {
          verticalAlign: 'top', padding: { right: 0 }, blocks: [
            paragraph([...say(`${from + offset + 1}  ${saidStep}`, { bold: true, size: SIZE * 1.08 })], { spacing: { after: SIZE * 0.25 } }),
            ...step.details.map((detail) => paragraph([text('•  '), ...say(`${detail.count ? `${detail.count} × ` : ''}${saidText(detail, t, unit)}`)], hang)),
            ...(step.note ? [paragraph([...say(`${t('Note')}: `, { bold: true }), ...say(step.note)], { spacing: { before: SIZE * 0.2 } })] : []),
          ],
        }),
      ], { cantSplit: true, keepWithNext: offset === 0 && to - from > 1 })
    }), { columnWidths: [points(PICTURE.width + 6), room - points(PICTURE.width + 6)], size: SIZE, line: { exact: SIZE * 1.35 }, borders: { ...NO_BORDERS, insideHorizontal: { width: 0.6, color: INK.rule }, bottom: { width: 0.6, color: INK.rule } }, cellPadding: { top: SIZE * 0.6, right: 0, bottom: SIZE * 0.6, left: 0 }, spaceAfter: 0 }))
    from = to
  }
  if (list.unmeasured.length > 0) body.push(paragraph(say(`${t('Not in the list, as the outline is open:')} ${list.unmeasured.join(', ')}.`, soft), { spacing: { before: SIZE } }))
  return sheet(body, { name: `${title} – ${t('Making instructions')}`, paper, size: SIZE, isNumbered: true })
}

export async function layOutInstructions(list: CuttingList, document: CuttingListDocument, options: SheetOptions, load?: LoadFace) {
  const drawings = drawingsOf(list, document, options.paper)
  const [type] = await Promise.all([typefaceFor((face) => instructionsDocument(list, drawings, options, face), load), loadKit()])
  const laid = await layOutDocument(instructionsDocument(list, drawings, options, type), type)
  return sheetPages(laid, type, `${options.title} - ${options.t('Making instructions')}`, [...(drawings.pieces ? [drawings.pieces] : []), ...drawings.steps.values()], (pngs) => instructionsDocument(list, drawings, options, type, pngs))
}
