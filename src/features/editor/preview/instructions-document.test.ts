import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { facesFromDisk } from '../../../test/document-faces'
import type { MakingPlan } from '../cad/cad-types'
import { parseImportedJsonDocument } from '../editor-json-import'
import { buildCuttingList } from '../ops/cutting-list'
import { getBuiltinTranslation } from '../ops/locale-dictionaries'
import { NO_PRICES } from '../ops/material-prices'
import type { SheetOptions } from './cutting-list-document'
import { saidText } from './cutting-list-sheet'
import { layOutInstructions } from './instructions-document'
import { stepPicture, thingsOnPieces } from './step-picture'

const { doc } = parseImportedJsonDocument(readFileSync('docs/fixtures/trifold-wallet.doc.json', 'utf8'))
const documentWith = (making?: MakingPlan) => ({
  objects: doc.objects, lineTypes: doc.lineTypes, foldLines: doc.foldLines, patternPieces: doc.patternPieces!, stitchHoles: doc.stitchHoles ?? [],
  hardwareMarkers: doc.hardwareMarkers ?? [], seamConnections: doc.seamConnections ?? [], faceJoins: doc.faceJoins ?? [], making,
})
const english = (text: string) => text
const options: SheetOptions = { title: 'Trifold wallet', thicknessMm: 1.2, unit: 'mm', paper: 'a4', prices: NO_PRICES, date: '30 Dec 2026', t: english, own: new Set(['Awl']) }
const words = (text: string) => text.replace(/\s+/g, '')

describe('the making instructions', () => {
  it.each([['en', english], ['ja', (text: string) => getBuiltinTranslation('ja', text) ?? text]] as const)('say every step and all about it, in %s', async (language, t) => {
    const document = documentWith({ changes: { cut: { note: 'Grain along the fold' } } })
    const list = buildCuttingList(document, 1.2)
    const laid = await layOutInstructions(list, document, { ...options, t }, facesFromDisk().load)
    expect(laid.missing).toEqual([])
    const text = words(laid.pageText.join(''))
    for (const step of list.steps) for (const said of [step.said, ...step.details]) expect(text).toContain(words(saidText(said, t)))
    expect(text).toContain(words('Grain along the fold'))
    if (language === 'ja') for (const step of list.steps) for (const said of [step.said, ...step.details]) expect(getBuiltinTranslation('ja', said.text), said.text).toBeTruthy()
    for (const { key, said } of list.tools) {
      expect(text).toContain(words(saidText(said, t)))
      if (language === 'ja') expect(getBuiltinTranslation('ja', said.text), key).toBeTruthy()
    }
    laid.pageText.forEach((page, index) => expect(page).toContain(`${index + 1} / ${laid.pages.length}`))
    expect(new TextDecoder('latin1').decode(laid.pdf().slice(0, 5))).toBe('%PDF-')
  })

  it('leave out what is left out, and number the rest through', async () => {
    const document = documentWith({ changes: { crease: { isHidden: true } } })
    const list = buildCuttingList(document, 1.2)
    const text = words((await layOutInstructions(list, document, options, facesFromDisk().load)).pageText.join(''))
    expect(text).not.toContain(words('Damp the leather a little'))
    expect(text).toContain(words(`${list.steps.length - 1}  Fold it shut and press the folds`))
  })

  it('show each step on the pieces it is about, from the side it is done on', () => {
    const document = documentWith()
    const list = buildCuttingList(document, 1.2)
    const things = thingsOnPieces(list, document)
    const pictures = list.steps.map((step, index) => ({ step, drawn: stepPicture(list, index, things, 52, 40) }))
    for (const { step, drawn } of pictures) {
      expect(drawn, step.id).not.toBeNull()
      expect(drawn!.widthMm).toBeLessThanOrEqual(53)
      expect(drawn!.heightMm).toBeLessThanOrEqual(41)
      expect(drawn!.svg).not.toContain('NaN')
      if (step.glue) expect(drawn!.svg).toContain('#f2b705')
    }
    // Two on the table at first, and more leather with every piece that is glued on.
    const pieces = pictures.filter(({ step }) => step.glue).map(({ drawn }) => drawn!.svg.match(/fill-rule/g)!.length)
    expect(pieces[0]).toBe(2)
    expect(pieces[pieces.length - 1]).toBe(list.pieces.length)
  })
})
