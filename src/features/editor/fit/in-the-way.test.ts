import { describe, expect, it } from 'vitest'
import type { PocketContent } from '../cad/cad-types'
import { trifoldWallet } from '../three/face-join-fixtures'
import { foldedReach } from '../hooks/useOpening'
import { capacityOf } from './capacity'
import { fillFor, usesOf } from './fill'
import { fitItem } from './pockets'
import { closedWhenFilled } from './room'
import { filled } from './what-fits-fixture'

const put = (pocketId: string, itemId: string, count = 1): PocketContent => ({ pocketId, itemId, count })

describe('stiff things that stick out where it folds', () => {
  const wallet = trifoldWallet(90)
  /** The same with its card pocket sewn 17 mm further in, where a card only goes in standing up. */
  const narrow = () => {
    const doc = structuredClone(wallet)
    const inwards = (x: number, from: number, to: number) => (x === from ? from + 17 : x === to ? to - 17 : x)
    for (const [id, from, to] of [['card-pocket-2', 140, 242], ['card-pocket-6', 140, 242]] as const) {
      const shape = doc.objects.find((entry) => entry.id === id)!
      doc.objects.push({ ...structuredClone(shape), id: `${id}-in`, ...Object.fromEntries((['start', 'end'] as const).map((end) => [end, { ...(shape as { start: { x: number; y: number }; end: { x: number; y: number } })[end], x: inwards((shape as { start: { x: number } }).start.x, from, to) }])) })
    }
    for (const id of ['body-4', 'body-6']) {
      const shape = doc.objects.find((entry) => entry.id === id) as { start: { x: number; y: number }; end: { x: number; y: number } }
      doc.objects.push({ ...structuredClone(shape), id: `${id}-in`, start: { ...shape.start, x: inwards(shape.start.x, 0, 102) }, end: { ...shape.end, x: inwards(shape.end.x, 0, 102) } } as never)
    }
    return { ...doc, faceJoins: doc.faceJoins!.map((join) => (join.kind !== 'sewn' || join.id !== 'pocket sides' ? join : {
      ...join, lines: join.lines.map((line) => ({ ...line, shapeId: `${line.shapeId}-in` })), ontoLines: join.ontoLines.map((line) => ({ ...line, shapeId: `${line.shapeId}-in` })),
    })) }
  }

  it('is not said of a card that lies inside', () => {
    expect(filled(wallet, [put('pocket sides', 'card', 2)]).closing.inTheWay).toEqual([])
  })

  it('does not close over a card that stands up into the fold, however thin', () => {
    const fits = filled(narrow(), [put('pocket sides', 'card')])
    expect(fits.closing.verdict).toBe('open')
    expect(fits.closing.overMm).toBeLessThan(0)
    expect(fits.closing.inTheWay).toMatchObject([{ itemLabel: 'Bank card', count: 1 }])
    expect(fits.closing.inTheWay[0].outMm).toBeGreaterThan(10)
    expect(fits.closing.inTheWay[0].foldLineIds.length).toBeGreaterThan(0)
    const pocket = fits.pockets.find(({ id }) => id === 'pocket sides')!
    expect(capacityOf(fits, [], pocket.id, 'card')).toMatchObject({ flat: 0, bulging: 0, limit: 'way' })
    // It says nothing against what goes in elsewhere, and is not called good for cards.
    expect(capacityOf(fits, [put('pocket sides', 'card')], 'divider seam', 'usd').flat).toBeGreaterThan(5)
    expect(usesOf(fits, pocket, 'us')).not.toContain('cards')
  })

  it('fills each pocket with what it is for, and closes flat with it', () => {
    const fits = filled(wallet, [])
    const load = fillFor(fits, 'us')
    expect(load.map(({ itemId }) => itemId)).toEqual(expect.arrayContaining(['id-card', 'card', 'usd', 'us-quarter']))
    // Three pockets, one kind of thing in each.
    expect(new Set(load.map(({ pocketId }) => pocketId)).size).toBe(3)
    expect(load.find(({ itemId }) => itemId === 'usd')!.pocketId).toBe('divider seam')
    expect(fits.closingWith(load).closing.verdict).toBe('flat')
    for (const { pocketId, itemId } of load) expect(fitItem(fits.pockets.find(({ id }) => id === pocketId)!, fits.closingWith(load).stacks.find((stack) => stack.item.id === itemId)!.item).fits).toBe(true)
  })

  it('does not call a pocket good for what does not go in', () => {
    const fits = filled(wallet, [])
    const divider = fits.pockets.find(({ id }) => id === 'divider seam')!
    expect(usesOf(fits, divider, 'us')).toContain('notes')
    expect(capacityOf(fits, [], divider.id, 'phone').limit).toBe('pocket')
  })

  it('says how far exact folds go', () => {
    const steps = [{ name: 'a', pieceId: 'p', foldLineIds: ['f1', 'f2'] }, { name: 'b', pieceId: 'p', foldLineIds: ['f3'] }]
    const report = { verdict: 'open' as const, overMm: 4, rooms: [], inTheWay: [] }
    expect(foldedReach({ steps }, { ...report, verdict: 'flat' })).toBe(1)
    expect(foldedReach({ steps }, report)).toBeCloseTo(0.95)
    expect(foldedReach({ steps }, { ...report, inTheWay: [{ pocketId: '', pocketName: '', itemId: '', itemLabel: '', count: 1, outMm: 30, foldLineIds: ['f1'] }] })).toBeCloseTo(0.15)
  })

  it('counts a snap as met that only stands off because the strips were made for what is inside', () => {
    const gap = (seamId: string, gapMm: number) => ({ seamId, name: seamId, gapMm, swappedGapMm: gapMm, closed: false, onFace: true })
    const gaps = [gap('snap', 2), gap('far snap', 40), gap('sewn', 2)]
    const closures = new Set(['snap', 'far snap'])
    const full = filled(wallet, [put('divider seam', 'usd', 10), put('pocket sides', 'card', 3)]).closing
    expect(full.verdict).toBe('flat')
    expect(closedWhenFilled(gaps, full, closures).map(({ closed }) => closed)).toEqual([true, false, false])
    expect(closedWhenFilled(gaps, filled(wallet, []).closing, closures)).toEqual(gaps)
    expect(closedWhenFilled(gaps, { ...full, verdict: 'open' }, closures)).toEqual(gaps)
  })
})

it('keeps coins out of a pocket whose slot runs over its folded edge', () => {
  const doc = structuredClone(trifoldWallet(90))
  const front = doc.patternPieces!.find(({ id }) => id === 'coin-front')!
  const slot = doc.objects.length
  const corners = [[180, 172], [202, 172], [202, 184], [180, 184]].map(([x, y]) => ({ x, y }))
  corners.forEach((start, index) => doc.objects.push({ ...doc.objects.find(({ id }) => id === 'coin-front-0')!, id: `slot-${index}`, start, end: corners[(index + 1) % 4] } as never))
  front.internalShapeIds = [doc.objects[slot].id]
  doc.foldLines.push({ id: 'under', name: 'Under', start: { x: 140, y: 178 }, end: { x: 242, y: 178 }, angleDeg: 0, maxAngleDeg: 180, turnsUnder: true } as never)
  expect(filled(trifoldWallet(90), []).hasHoles('coin-front')).toBe(false)
  expect(filled(doc, []).hasHoles('coin-front')).toBe(true)
})

describe('a gap behind a piece sewn along one side', () => {
  /** The divider sewn along its low edge only. */
  const doc = structuredClone(trifoldWallet(90))
  doc.faceJoins = doc.faceJoins!.map((join) => (join.kind === 'sewn' && join.id === 'divider seam' ? { ...join, lines: [join.lines[1]], ontoLines: [join.ontoLines[1]] } : join))

  it('is found, holds notes and cards, and lets coins drop out', () => {
    const fits = filled(doc, [])
    const gap = fits.pockets.find(({ id }) => id === 'divider seam')!
    expect(gap.isGap).toBe(true)
    expect(usesOf(fits, gap, 'us')).toEqual(['notes', 'cards'])
    expect(filled(trifoldWallet(90), []).pockets.some(({ isGap }) => isGap)).toBe(false)
  })
})
