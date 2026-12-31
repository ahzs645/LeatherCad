import { PRESET_DOCS } from '../data/sample-doc'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { DocFile, HardwareMarker, MakingPlan, Shape } from '../cad/cad-types'
import { cutCover, hardwareSceneOf, hidingPlace } from '../assembly/hidden-metal'
import { parseImportedJsonDocument } from '../editor-json-import'
import { saidText } from '../preview/cutting-list-sheet'
import { billfold, trifoldWallet } from '../three/face-join-fixtures'
import { buildCuttingList, type CuttingListDocument } from './cutting-list'
import { parseMakingPlan, parsePieceSkive, withoutOwnStep, withPlan, withStep } from './making-plan'
import { bodiesAfter, standingAfter, type MakingStep } from './making-steps'
import { ownTools, setOwnTool } from './making-tools'
import { HARDWARE_PART_DEFAULTS } from './hardware-parts'

const open = (doc: DocFile, making?: MakingPlan): CuttingListDocument => ({
  objects: doc.objects, lineTypes: doc.lineTypes, foldLines: doc.foldLines, patternPieces: doc.patternPieces ?? [], stitchHoles: doc.stitchHoles ?? [],
  hardwareMarkers: doc.hardwareMarkers ?? [], seamConnections: doc.seamConnections ?? [], faceJoins: doc.faceJoins ?? [], making,
})
const english = (text: string) => text
const said = (step: MakingStep) => saidText(step.said, english)
const wallet = (making?: MakingPlan) => buildCuttingList(open(trifoldWallet(), making), 1.2)
const at = (steps: readonly MakingStep[], text: string) => {
  const index = steps.findIndex((step) => said(step).startsWith(text))
  expect(index, `${text} in ${steps.map(said).join(' / ')}`).toBeGreaterThanOrEqual(0)
  return index
}
const details = (steps: readonly MakingStep[]) => steps.flatMap((step) => step.details.map((detail) => saidText(detail, english)))

describe('the steps of a pattern', () => {
  it('go from cutting to folding, and none comes before what it needs', () => {
    const { steps } = wallet()
    expect(new Set(steps.map(({ id }) => id)).size).toBe(steps.length)
    expect(said(steps[0])).toBe('Cut out the pieces')
    expect(said(steps[steps.length - 1])).toBe('Fold it shut and press the folds')
    expect(steps.filter(({ tooEarlyFor }) => tooEarlyFor)).toEqual([])
    const order = ['cut', 'flat', 'join', 'finish']
    const stages = steps.map(({ stage }) => order.indexOf(stage))
    expect(stages).toEqual([...stages].sort())
    // Each row of stitches comes after the glue that holds it.
    for (const step of steps.filter(({ does }) => does.sews)) expect(step.needs.length).toBeGreaterThan(0)
  })

  it('finish edges that no tool reaches once they are sewn on, before that', () => {
    const { steps } = wallet()
    const early = at(steps, 'Finish the edges of')
    expect(early).toBeLessThan(steps.findIndex(({ glue }) => glue))
    // The body stays in reach all round, so it is not among them.
    expect(steps[early].parts.pieceIds).not.toContain(trifoldWallet().patternPieces!.find(({ name }) => name === 'Body')!.id)
    expect(steps[early].parts.lines.length).toBeGreaterThan(0)
  })

  it('know a round corner by its shape, however a PDF wrote it', () => {
    const common = { layerId: 'l', lineTypeId: 'type-cut' }
    const plate = (kind: 'arc' | 'cubic') => {
      const tips = [[0, 0], [100, 0], [100, 60], [0, 60]].map(([x, y]) => ({ x, y }))
      const near = (from: typeof tips[number], to: typeof from, by: number) => {
        const length = Math.hypot(to.x - from.x, to.y - from.y)
        return { x: from.x + ((to.x - from.x) * by) / length, y: from.y + ((to.y - from.y) * by) / length }
      }
      return tips.flatMap((tip, index): Shape[] => {
        const [before, after, last] = [tips[(index + 3) % 4], tips[(index + 1) % 4], 10 * (1 - 0.5523)]
        const [start, end] = [near(tip, before, 10), near(tip, after, 10)]
        const middle = 10 * (1 - Math.SQRT1_2)
        const mid = { x: tip.x + Math.sign(50 - tip.x) * middle, y: tip.y + Math.sign(30 - tip.y) * middle }
        return [
          kind === 'arc' ? { id: `c${index}`, type: 'arc', ...common, start, mid, end } : { id: `c${index}`, type: 'cubic', ...common, start, control1: near(tip, before, last), control2: near(tip, after, last), end },
          { id: `e${index}`, type: 'line', ...common, start: end, end: near(after, tip, 10) },
        ]
      })
    }
    const cut = (kind: 'arc' | 'cubic') => {
      const base = trifoldWallet()
      const [piece] = base.patternPieces!
      const doc = { ...base, objects: plate(kind), foldLines: [], stitchHoles: [], hardwareMarkers: [], seamConnections: [], faceJoins: [], patternPieces: [{ ...piece, name: 'Plate', boundaryShapeId: 'e0', internalShapeIds: [] }] }
      return details(buildCuttingList(open(doc), 1.2).steps.slice(0, 1))
    }
    expect(cut('arc')).toContain('Round the corners of Plate to 10 mm')
    expect(cut('cubic')).toEqual(cut('arc'))
  })

  it('are pierced through all layers once glued, when that is how it is done', () => {
    const { doc } = parseImportedJsonDocument(readFileSync('docs/fixtures/trifold-wallet.doc.json', 'utf8'))
    const list = buildCuttingList(open(doc, { holes: 'glued', corners: 'glued', threadEnds: 'inside' }), 1.2)
    expect(list.steps.some(({ id }) => id === 'stitch-holes')).toBe(false)
    const sewn = list.steps.filter(({ id }) => id.startsWith('sew:'))
    for (const step of sewn) {
      const pierce = list.steps.findIndex(({ id }) => id === step.id.replace('sew:', 'pierce:'))
      expect(pierce).toBeGreaterThan(list.steps.findIndex(({ glue }) => glue))
      expect(pierce).toBeLessThan(list.steps.indexOf(step))
    }
    expect(details(sewn)).toContain('Bring the ends out between the layers and cut them there')
    expect(list.tools.map(({ key }) => key)).toContain('Divider for the stitch line')
    expect(list.tools.map(({ key }) => key)).not.toContain('Lighter')
  })

  it('say which face the glue goes on, and roughen only the smooth one', () => {
    const { steps } = wallet()
    const glue = (piece: string) => steps[at(steps, `Glue ${piece} onto`)].details.map((detail) => saidText(detail, english))
    expect(glue('Card pocket')).toContain('It goes on the good side of Body')
    expect(glue('Card pocket').some((detail) => detail.startsWith('Roughen'))).toBe(true)
    expect(glue('Divider')).toContain('It goes on the back of Body')
    expect(glue('Divider').some((detail) => detail.startsWith('Roughen'))).toBe(false)
  })

  it('leave what is skived to the piece', () => {
    const doc = trifoldWallet()
    const pocket = doc.patternPieces!.find(({ name }) => name === 'Card pocket')!
    pocket.skive = { toMm: 0.6, widthMm: 8 }
    const { steps, tools } = buildCuttingList(open(doc), 1.2)
    const step = steps[at(steps, 'Skive the edges of Card pocket to 0.6 mm')]
    expect(step.parts.lines.length).toBeGreaterThan(0)
    expect(tools.map(({ key }) => key)).toContain('Skiving knife')
  })

  it('dress a magnet in leather and glue it behind its opening', () => {
    const doc = billfold()
    const magnet = { ...HARDWARE_PART_DEFAULTS.magnet, id: 'magnet', layerId: 'layer-1', kind: 'magnet', label: 'Magnet', point: { x: 40, y: 40 }, holeDiameterMm: 0, spacingMm: 0, visible: true, face: 'front' } as HardwareMarker
    const document = {
      shapes: doc.objects, lineTypes: doc.lineTypes, foldLines: doc.foldLines, stitchHoles: doc.stitchHoles!, patternPieces: doc.patternPieces!, hardwareMarkers: [magnet], seamConnections: doc.seamConnections!, faceJoins: doc.faceJoins!,
      pieceInterfaces: [], pieceNotches: [], piecePlacementLabels: [], seamAllowances: [], dimensionLines: [],
    }
    expect(hidingPlace(hardwareSceneOf(document), magnet, document)).not.toBeNull()
    const after = cutCover(document, magnet, 'layer-1')
    const list = buildCuttingList({ ...after, objects: after.shapes }, 1.2)
    const disc = list.pieces.find(({ name }) => name === 'Disc for Magnet')!
    // Leather glued to both sides, 8 mm further out than the magnet all round.
    expect(disc).toMatchObject({ count: 2, widthMm: 28, heightMm: 28 })
    expect(at(list.steps, 'Glue it between two of Disc for Magnet')).toBeLessThan(at(list.steps, 'Glue it from behind into the opening of'))
    // Only once: not also set on its own.
    expect(list.steps.some((step) => said(step).startsWith('Set on'))).toBe(false)
  })
})

describe('what is changed about the steps', () => {
  it('is an order, notes, ticks and steps of one’s own', () => {
    const plain = wallet().steps
    const [first, second] = [plain[1].id, plain[2].id]
    const order = plain.map(({ id }) => id)
    ;[order[1], order[2]] = [second, first]
    const plan = withPlan(withStep(withStep(undefined, first, { note: 'Use the small punch' }), second, { isDone: true }), { order: [...order.slice(0, 4), 'own:1', ...order.slice(4)], own: [{ id: 'own:1', text: 'Oil the leather' }] })
    const { steps } = wallet(plan)
    expect(steps.map(({ id }) => id).slice(0, 5)).toEqual([order[0], second, first, order[3], 'own:1'])
    expect(steps.find(({ id }) => id === first)?.note).toBe('Use the small punch')
    expect(steps[1].isDone).toBe(true)
    expect(steps[4]).toMatchObject({ isOwn: true, stage: steps[3].stage })
    expect(said(steps[4])).toBe('Oil the leather')
    // A step that comes to the pattern later finds its place in the order that was made.
    expect(wallet(withPlan(plan, { order: plan!.order!.filter((id) => id !== order[6]) })).steps.map(({ id }) => id)).toEqual(steps.map(({ id }) => id))
    expect(withoutOwnStep(plan, 'own:1')?.own).toBeUndefined()
  })

  it('warns of a step that is moved before one it needs, unless that is left out', () => {
    const plain = wallet().steps
    const order = plain.map(({ id }) => id)
    const sewing = plain.findIndex(({ does }) => does.sews)
    const need = plain[sewing].needs[0]
    const moved = [order[sewing], ...order.filter((id) => id !== order[sewing])]
    expect(wallet({ order: moved }).steps[0].tooEarlyFor).toBe(need)
    const hidden = Object.fromEntries(plain[sewing].needs.map((id) => [id, { isHidden: true }]))
    expect(wallet({ order: moved, changes: hidden }).steps[0].tooEarlyFor).toBeUndefined()
  })

  it('comes back from a file as it was, and is nothing when nothing was changed', () => {
    const plan: MakingPlan = { holes: 'glued', changes: { cut: { note: 'Twice' } }, own: [{ id: 'own:1', text: 'Oil it' }], order: ['cut', 'own:1'] }
    expect(parseMakingPlan(JSON.parse(JSON.stringify(plan)))).toEqual(plan)
    const doc = { ...trifoldWallet(), making: plan }
    expect(parseImportedJsonDocument(JSON.stringify(doc)).doc.making).toEqual(plan)
    expect(parseImportedJsonDocument(JSON.stringify(trifoldWallet())).doc.making).toBeUndefined()
    expect(parseMakingPlan({ holes: 'by hand', changes: { cut: { note: 7, isDone: 'yes' } }, own: [null, { id: 'x' }], order: 'cut' })).toBeUndefined()
    expect(withStep({ changes: { cut: { isDone: true } } }, 'cut', { isDone: false })).toBeUndefined()
    expect(parsePieceSkive({ toMm: 0.6, widthMm: 500 })).toEqual({ skive: { toMm: 0.6, widthMm: 60 } })
    expect(parsePieceSkive({ toMm: 0, widthMm: 8 })).toEqual({})
  })
})

describe('pieces joined in a ring', () => {
  it('come to an end: a bag whose sides all meet each other', () => {
    const { doc } = PRESET_DOCS.find(({ id }) => id === 'tote-bag')!
    const { steps, sewing } = buildCuttingList(open(doc), 2)
    expect(sewing).toHaveLength(5)
    expect(steps.filter(({ id }) => id.startsWith('sew:'))).toHaveLength(sewing.length)
  })
})

describe('what stands after a step', () => {
  it('grows with every one, and what is left out is not there', () => {
    const { steps } = wallet()
    const pieceIds = trifoldWallet().patternPieces!.map(({ id }) => id)
    const firstGlue = steps.findIndex(({ glue }) => glue)
    expect(standingAfter(steps, firstGlue).joins.size).toBe(0)
    expect(standingAfter(steps, firstGlue + 1).joins.size).toBeGreaterThan(0)
    expect(standingAfter(steps, steps.length).isShut).toBe(true)
    expect(standingAfter(steps, steps.length - 1).isShut).toBe(false)
    const { pieceId, ontoPieceId } = steps[firstGlue].glue!
    expect(bodiesAfter(steps.slice(0, firstGlue), pieceIds)([pieceId])).toEqual([pieceId])
    expect(bodiesAfter(steps.slice(0, firstGlue + 1), pieceIds)([pieceId]).sort()).toEqual([pieceId, ontoPieceId].sort())
    expect(bodiesAfter(steps, pieceIds)([pieceId])).toHaveLength(pieceIds.length)
    const without = steps.map((step, index) => (index === firstGlue ? { ...step, isHidden: true } : step))
    expect(standingAfter(without, firstGlue + 1).joins.size).toBe(0)
  })
})

describe('the tools', () => {
  it('come in the sizes the pattern is drawn in, each once', () => {
    const doc = trifoldWallet()
    const plus = { ...doc, objects: [...doc.objects] as Shape[] }
    const { tools } = buildCuttingList(open(plus), 1.2)
    const keys = tools.map(({ key }) => key)
    expect(new Set(keys).size).toBe(keys.length)
    const [hole] = doc.hardwareMarkers!
    expect(keys).toEqual(expect.arrayContaining(['Sharp knife', 'Leather glue', 'Two blunt needles, John James 002', 'Lighter', `Round punch, ${hole.holeDiameterMm} mm`]))
    // Nothing is stamped, skived or painted here.
    for (const other of ['Letter stamps', 'Skiving knife', 'Edge paint']) expect(keys).not.toContain(other)
  })

  it('has letters stamped where they are drawn to be, and not where they only say what a piece is', () => {
    const doc = trifoldWallet()
    const [outline] = doc.objects
    const guide = doc.lineTypes.find(({ role }) => role === 'guide') ?? { ...doc.lineTypes[0], id: 'guide', role: 'guide' as const }
    const text = (id: string, lineTypeId: string) => ({ id, type: 'text', layerId: outline.layerId, lineTypeId, start: { x: 20, y: 20 }, end: { x: 40, y: 20 }, text: id, fontFamily: 'Arial', fontSizeMm: 5, transform: 'none', radiusMm: 0, sweepDeg: 0 }) as Shape
    const plus = { ...doc, lineTypes: [...doc.lineTypes.filter(({ id }) => id !== guide.id), guide], objects: [...doc.objects, text('MADE BY HAND', outline.lineTypeId!), text('BACK', guide.id)] }
    const { steps } = buildCuttingList(open(plus), 1.2)
    expect(steps.filter(({ id }) => id.startsWith('stamp:')).map(({ id }) => id)).toEqual(['stamp:MADE BY HAND'])
  })

  it('go when the steps that use them are left out', () => {
    const { steps } = wallet()
    const changes = Object.fromEntries(steps.filter(({ id }) => id.startsWith('sew:')).map(({ id }) => [id, { isHidden: true }]))
    expect(wallet({ changes }).tools.filter(({ key }) => key.startsWith('Two blunt needles'))).toEqual([])
    expect(wallet({ threadMm: 0.8 }).tools.map(({ key }) => key)).toContain('Two blunt needles, John James 1')
  })

  it('are remembered as one’s own', () => {
    setOwnTool('Awl', true)
    expect(ownTools().has('Awl')).toBe(true)
    setOwnTool('Awl', false)
    expect(ownTools().has('Awl')).toBe(false)
  })
})
