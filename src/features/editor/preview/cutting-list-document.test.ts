import { layoutDocx } from 'document-kit/layout'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { facesFromDisk } from '../../../test/document-faces'
import { lettersOf } from '../documents/typeface'
import { parseImportedJsonDocument } from '../editor-json-import'
import { buildCuttingList, edgeSaid, type CuttingList } from '../ops/cutting-list'
import { getBuiltinTranslation } from '../ops/locale-dictionaries'
import { NO_PRICES } from '../ops/material-prices'
import { getDocument, OPS } from '../ops/pdfjs'
import { clothOf } from '../ops/piece-cloth'
import { layOutCuttingList, type SheetOptions } from './cutting-list-document'
import { areaText, clearSpot, leatherText, lengthText, piecesPicture, saidText, sizeText, threadText } from './cutting-list-sheet'

const { doc } = parseImportedJsonDocument(readFileSync('docs/fixtures/trifold-wallet.doc.json', 'utf8'))
const wallet = (change: (piece: NonNullable<typeof doc.patternPieces>[number]) => object = () => ({})) => buildCuttingList({
  objects: doc.objects, lineTypes: doc.lineTypes, foldLines: doc.foldLines, patternPieces: doc.patternPieces!.map((piece) => ({ ...piece, ...change(piece) })), stitchHoles: doc.stitchHoles ?? [],
  hardwareMarkers: doc.hardwareMarkers ?? [], seamConnections: doc.seamConnections ?? [], faceJoins: doc.faceJoins ?? [],
}, 1.2)
const english = (key: string) => key
const japanese = (key: string) => getBuiltinTranslation('ja', key) ?? key
const options: SheetOptions = { title: 'Trifold wallet', thicknessMm: 1.2, unit: 'mm', paper: 'a4', prices: NO_PRICES, date: '30 Dec 2026', t: english, own: new Set() }
const layOut = (list: CuttingList, more: Partial<SheetOptions> = {}, faces = facesFromDisk()) => layOutCuttingList(list, { ...options, ...more }, faces.load)
/** Where lines end differs between readers; the words do not. */
const words = (text: string) => text.replace(/\s+/g, '')

/** The PDF draws the picture first, so its numbers come before the title. */
const inPdfOrder = (text: string, list: CuttingList) => {
  const numbers = [...piecesPicture(list.pieces, 184, 80)!.svg.matchAll(/>(\d+)<\/text>/g)].map(([, number]) => number).join('')
  expect(numbers).toHaveLength(list.pieces.length)
  return numbers + words(text).replace(numbers, '')
}

async function readPdf(bytes: Uint8Array) {
  const pdf = await getDocument({ data: bytes.slice(), useSystemFonts: false }).promise
  const pages = await Promise.all(Array.from({ length: pdf.numPages }, async (_, index) => {
    const page = await pdf.getPage(index + 1)
    const { items } = await page.getTextContent()
    const { fnArray } = await page.getOperatorList()
    return { size: page.view.slice(2), text: items.map((item) => ('str' in item ? item.str : '')).join(' '), operators: fnArray }
  }))
  const { info } = await pdf.getMetadata()
  return { pages, info: info as { Title?: string } }
}

/** Everything there is to say about a list, as the page has to say it. */
const allOf = (list: CuttingList, { unit, t }: Pick<SheetOptions, 'unit' | 't'>) => [
  ...['Cut', 'No.', 'Piece', 'How many', 'Size', 'Material', 'Materials', 'Item', 'Amount', 'Punch', 'Sew', 'Layers of leather', 'Stitches', 'Length', 'Thread', 'Tools'].map(t),
  ...list.pieces.flatMap((piece) => [piece.name, sizeText(piece, unit), `${piece.count} ×`, ...piece.notes.map(t)]),
  ...list.fittings.map(({ label }) => label),
  ...list.punches.map((punch) => `${punch.count} × ${saidText(punch, t)}`),
  ...list.sewing.flatMap(({ lengthMm, threadMm, stitches }) => [lengthText(lengthMm, unit), threadText(threadMm / 1000, unit), String(stitches)]),
  ...list.edges.map(({ finish, lengthMm }) => `${saidText(edgeSaid(finish), t)}: ${threadText(lengthMm / 1000, unit)}`),
  ...list.tools.map((tool) => saidText(tool.said, t)),
]
const stepsOf = (list: CuttingList, t: SheetOptions['t']) => ['Put it together'].map(t).concat(list.steps.map((step) => saidText(step.said, t)))

describe('the cutting list as a document', () => {
  it.each([['mm', 'a4', [595.28, 841.89]], ['in', 'letter', [612, 792]]] as const)('says all of it on one page, in %s on %s', async (unit, paper, size) => {
    const list = wallet(() => ({ edgeFinish: { enabled: true, style: 'paint', color: '#1b1917', sealer: 'wax' } }))
    expect(list.edges.length).toBeGreaterThan(0)
    const laid = await layOut(list, { unit, paper })
    expect(laid.pages).toHaveLength(1)
    expect(laid.missing).toEqual([])
    for (const said of [...allOf(list, { unit, t: english }), 'Trifold wallet', 'Cutting list · 30 Dec 2026', 'Leather, 1.2 mm'.replace('1.2 mm', unit === 'in' ? '0.05 in' : '1.2 mm')]) expect(words(laid.pageText[0])).toContain(words(said))
    // Letter paper is shorter. What does not fit is what the instructions say as well.
    const isWhole = !laid.pageText[0].includes('How it goes together is in the making instructions.')
    expect(isWhole).toBe(paper === 'a4')
    expect(laid.pageText[0].includes('Put it together')).toBe(isWhole)
    if (isWhole) for (const said of stepsOf(list, english)) expect(words(laid.pageText[0])).toContain(words(said))
    expect(laid.pageText[0]).toContain(`Leather is ${areaText(list.leather[0].areaMm2 / 1e4, unit)} in the pieces, plus 25% for offcuts.`)
    expect(laid.pageText[0]).toMatch(paper === 'a4' ? /the pieces fit on \d+ cm × \d+ cm\./ : /the pieces fit on \d+ in × \d+ in\./)
    expect(laid.pageText[0]).toContain('Rows marked “about” have no holes in the drawing yet.')
    expect(laid.pageSizes[0].widthPt).toBeCloseTo(size[0], 0)
    expect(laid.pageSizes[0].heightPt).toBeCloseTo(size[1], 0)
  })

  it('makes a PDF that says what the pages say, with the pieces as lines and not as a photograph', async () => {
    const list = wallet()
    const laid = await layOut(list, { paper: 'letter' })
    const { pages, info } = await readPdf(laid.pdf())
    expect(pages).toHaveLength(1)
    expect(pages[0].size).toEqual([612, 792])
    expect(words(pages[0].text)).toBe(inPdfOrder(laid.pageText[0], list))
    expect(info.Title).toBe('Trifold wallet - Cutting list')
    expect(pages[0].operators).toContain(OPS.constructPath)
    expect(pages[0].operators).not.toContain(OPS.paintImageXObject)
    // The numbers on the pieces.
    for (const [index] of list.pieces.entries()) expect(pages[0].text).toMatch(new RegExp(`(^|\\s)${index + 1}(\\s|$)`))
  })

  it('draws the pieces at one scale', () => {
    const list = wallet()
    const { svg, widthMm, heightMm } = piecesPicture(list.pieces, 184, 80)!
    const [, , width, height] = svg.match(/viewBox="([^"]+)"/)![1].split(' ').map(Number)
    expect(widthMm / width).toBeCloseTo(heightMm / height, 3)
    expect(widthMm).toBeLessThanOrEqual(185)
    expect(heightMm).toBeLessThanOrEqual(81)
    expect(svg.match(/<path /g)).toHaveLength(list.pieces.length)
  })

  it('says what pieces are lined with, what it costs and what is left out', async () => {
    const list = { ...wallet((piece) => (piece.name === 'Body' ? { cloth: clothOf('twill') } : {})), unmeasured: ['Strap'] }
    const page = (await layOut(list, { prices: { ...NO_PRICES, currency: '€', leather: { Leather: 2, 'Cotton twill': 1 } } })).pageText[0]
    expect(page).toContain('Leather + Cotton twill')
    expect(page).toContain('Cotton twill (Black), 0.35 mm')
    expect(page).toContain('Glue to the leather for Body: Cotton twill')
    expect(page).toContain('Total so far')
    expect(page).toMatch(/€\d+\.\d\d/)
    expect(page).toContain('Not in the list, as the outline is open: Strap.')
  })

  it('is in Japanese, with the Japanese font only then', async () => {
    const [plain, faces] = [facesFromDisk(), facesFromDisk()]
    const list = wallet()
    await layOut(list, {}, plain)
    expect(plain.asked).toEqual(['regular', 'bold'])
    const laid = await layOut(list, { t: japanese, title: '三つ折り財布' }, faces)
    expect(faces.asked).toEqual(['regular', 'bold', 'japanese'])
    expect(laid.missing).toEqual([])
    expect(laid.pages).toHaveLength(1)
    for (const said of [...allOf(list, { unit: 'mm', t: japanese }), ...stepsOf(list, japanese), '三つ折り財布', '裁断リスト']) expect(words(laid.pageText[0])).toContain(words(said))
    const { pages } = await readPdf(laid.pdf())
    expect(words(pages[0].text)).toBe(inPdfOrder(laid.pageText[0], list))
  })

  it('makes the letters smaller to stay on one page, and numbers the pages when that is not enough', async () => {
    const list = wallet()
    const many = (count: number) => ({ ...list, pieces: Array.from({ length: count }, (_, index) => ({ ...list.pieces[index % 5], id: `p${index}`, name: `Part ${index + 1} of it` })) })
    const [some, lots] = [await layOut(many(14)), await layOut(many(90))]
    expect(some.pages).toHaveLength(1)
    expect(some.pageText[0]).toContain('Part 14 of it')
    expect(some.pageText[0]).not.toContain('1 / 1')
    expect(lots.pages.length).toBeGreaterThan(1)
    lots.pageText.forEach((page, index) => expect(page).toContain(`${index + 1} / ${lots.pages.length}`))
    // The head of a table that runs on is said again.
    expect(lots.pageText[1]).toContain('How many')
    for (let index = 1; index <= 90; index += 1) expect(lots.pageText.join('\n')).toContain(`Part ${index} of it`)
  })

  it('says which letters it has no font for, and writes a diameter with Ø', async () => {
    const laid = await layOut({ ...wallet(), unmeasured: ['Պայուսակ', '⌀10 × 2 mm'] })
    expect(laid.missing).toContain('Պ')
    expect(laid.missing).not.toContain('⌀')
    expect(laid.pageText[0]).toContain('Ø10 × 2 mm')
  })

  it('makes a Word file that says the same', async () => {
    const [list, faces] = [wallet(), facesFromDisk()]
    const laid = await layOut(list, {}, faces)
    const drawn: number[][] = []
    const pixel = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='), (letter) => letter.charCodeAt(0))
    const file = await laid.word(async (_svg, width, height) => {
      drawn.push([Math.round(width), Math.round(height)])
      return pixel
    })
    expect(drawn).toHaveLength(1)
    // The fonts are in the file, so it can be laid out with nothing else.
    const again = await layoutDocx(file)
    expect(words(again.pageText.join(''))).toBe(words(laid.pageText.join('')))
  })
})

describe('the letters of a font', () => {
  it('are read off the file', async () => {
    const { load } = facesFromDisk()
    const [latin, japaneseLetters] = [lettersOf(await load('regular')), lettersOf(await load('japanese'))]
    for (const letter of 'aéğЖΩ²×–“') expect(latin.has(letter.codePointAt(0)!), letter).toBe(true)
    for (const letter of '革縫コバ、（') expect(latin.has(letter.codePointAt(0)!), letter).toBe(false)
    for (const letter of '革縫コバ、（') expect(japaneseLetters.has(letter.codePointAt(0)!), letter).toBe(true)
  })
})

describe('clearSpot', () => {
  const plate = [{ x: 0, y: 0 }, { x: 60, y: 0 }, { x: 60, y: 60 }, { x: 0, y: 60 }]
  const opening = [{ x: 20, y: 20 }, { x: 40, y: 20 }, { x: 40, y: 40 }, { x: 20, y: 40 }]

  it('puts a number on the leather, not in the opening in its middle', () => {
    const { point, room } = clearSpot(plate, { openings: [opening] })!
    expect(point.x > 20 && point.x < 40 && point.y > 20 && point.y < 40).toBe(false)
    expect(room).toBeGreaterThan(8)
  })

  it('stays in the middle with nothing in the way', () => {
    expect(clearSpot(plate, {})!.point).toEqual({ x: 30, y: 30 })
  })
})

describe('leatherText', () => {
  it('says how thick it is once', () => {
    expect(leatherText('Leather', 1.2, 'mm')).toBe('Leather, 1.2 mm')
    expect(leatherText('Thin leather, about 0.5 mm', 1.2, 'mm')).toBe('Thin leather, about 0.5 mm')
  })
})
