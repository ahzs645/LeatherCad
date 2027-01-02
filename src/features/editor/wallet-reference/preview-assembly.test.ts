import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import type { DocFile } from '../cad/cad-types'
import { buildWalletPattern, patternLayout } from './pattern'
import { BOOK } from './pattern-layout'
import { walletAssembly } from './preview-assembly'
import { samplePlan, type Seats } from './preview-inserts'
import { walletDefaults, type WalletSpec } from './spec'

/** At a paired punch the two centre planes are a leather gauge apart. The book's
 * spine goes through several sheets. There the holes must be over each other. */
function worstSeamError(doc: DocFile, spec: WalletSpec, seats?: Seats) {
  const t = spec.thicknessMm
  let worst = 0
  let name = ''
  const holes = (ids: string[]) => {
    const set = new Set(ids)
    return doc.stitchHoles!.filter((hole) => set.has(hole.shapeId))
  }
  const motions = seats
    ? spec.design === 'book' && !seats.byPiece.has('pouch-front') ? [{ page: 0.42 }, { page: 1 }] : [{ open: 1 }, { pocket: 1 }]
    : [{ open: 0 }, { open: 0.64 }, { pocket: 1 }, { page: 0.42 }, { page: 1 }]
  for (const motion of motions) {
    const assembly = walletAssembly(doc, spec, motion, seats)
    for (const join of doc.faceJoins!) {
      if (join.kind !== 'sewn') continue
      const a = holes(join.lines.map((line) => line.shapeId))
      const b = holes(join.ontoLines.map((line) => line.shapeId))
      const p = assembly.part(join.pieceId)
      const q = assembly.part(join.ontoPieceId)
      expect(a.length, join.id).toBe(b.length)
      const stacked = spec.design === 'book' && ['shell', 'lining'].includes(join.ontoPieceId) || join.id === 'band-seam'
      for (let i = 0; i < a.length; i++) {
        const first = p.project(a[i].point.x, 0, a[i].point.y, new Vector3())
        const second = q.project(b[i].point.x, 0, b[i].point.y, new Vector3())
        let error = Math.abs(first.distanceTo(second) - t)
        if (stacked) {
          // Straight through the sheets, and by a whole number of them.
          const up = q.project(b[i].point.x, join.side === 'back' ? -1 : 1, b[i].point.y, new Vector3()).sub(second).normalize()
          const through = first.clone().sub(second)
          const rise = Math.abs(through.dot(up))
          error = through.addScaledVector(up, -through.dot(up)).length()
          expect(rise, join.id).toBeGreaterThan(t - 0.001)
          expect(rise, join.id).toBeLessThan(BOOK.leaf * t + 0.001 + (seats ? 3.4 : 0))
        }
        if (error > worst) {
          worst = error
          name = join.id + ' at ' + i + ' in ' + JSON.stringify(motion)
        }
      }
    }
  }
  return { worst, name }
}

describe.each(['trifold', 'book'] as const)('%s moving seams and inserts', (design) => {
  const defaults = walletDefaults(design)
  it.each([
    defaults,
    { ...defaults, hand: 'left', widthMm: 92, heightMm: 68, gussetMm: 3, thicknessMm: 2, foldAllowanceMm: 0 },
    { ...defaults, widthMm: 145, heightMm: 108, gussetMm: 16, thicknessMm: 0.5, foldAllowanceMm: 6 },
  ] satisfies WalletSpec[])('stays registered at $widthMm × $heightMm mm', (spec) => {
    const doc = buildWalletPattern(spec)
    const view = design === 'book' ? 'page' : 'wallet'
    for (const seats of [undefined, samplePlan(doc, spec, view).seats]) {
      const { worst, name } = worstSeamError(doc, spec, seats)
      expect(worst, name).toBeLessThan(0.001)
    }
  })

  it.each(['left', 'right'] as const)('seats the ID-1 cards inside the %s opening without shrinking them', (hand) => {
    const spec = { ...defaults, hand }
    const view = design === 'book' ? 'page' : 'wallet'
    const doc = buildWalletPattern(spec)
    const { examples, seats } = samplePlan(doc, spec, view)
    const cards = examples.filter(({ kind }) => kind === 'card')
    // The book also has one in the slip behind its lining.
    expect(cards).toHaveLength(design === 'book' ? 3 : 2)
    for (const card of cards) expect(card).toMatchObject({ width: 85.6, length: 53.98, thickness: 0.76 })
    for (const seat of seats.byPiece.values()) {
      const [min, left, right, max] = seat.x
      expect(seat.lift(min, seat.y[1])).toBeCloseTo(0, 6)
      expect(Math.abs(seat.lift((left + right) / 2, seat.y[1]))).toBeGreaterThan(0.76)
      expect(seat.lift(max, seat.y[1])).toBeCloseTo(0, 6)
    }
    const slip = examples.find(({ kind }) => kind === 'slip')!
    // Check the inserted portion up to the mouth, excluding the loose edge.
    for (const dx of [-slip.width / 2, slip.width / 2]) for (const dy of [-slip.length / 2, slip.length / 2]) {
      const x = Math.min(spec.widthMm, Math.max(0, slip.x + dx))
      const lift = seats.paper!.lift(x, slip.y + dy)
      expect(-lift).toBeGreaterThan(slip.thickness)
    }
    const { worst, name } = worstSeamError(doc, spec, seats)
    expect(worst, name).toBeLessThan(0.001)
  })
})

it('does not force an ID-1 card into a narrower slip', () => {
  const spec = { ...walletDefaults('trifold'), widthMm: 92, seamInsetMm: 4 }
  expect(samplePlan(buildWalletPattern(spec), spec, 'wallet').examples.some(({ kind }) => kind === 'card')).toBe(false)
})

it('uses two blank coins at their catalogue sizes when the coin box is spread', () => {
  const spec = walletDefaults('book')
  const coins = samplePlan(buildWalletPattern(spec), spec, 'pouch').examples
  expect(coins.map((item) => item.width)).toEqual([22.6, 26.5])
  expect(coins[1].x - coins[0].x).toBeGreaterThan((coins[0].width + coins[1].width) / 2)
})
it('checks business card clearance before showing it in the Mini pouch', () => {
  const mini = walletDefaults('trifold')
  const card = samplePlan(buildWalletPattern(mini), mini, 'pouch').examples
  expect(card).toMatchObject([{ kind: 'card', width: 90, length: 50, on: 'pouch-front' }])
  const narrow = { ...mini, widthMm: 92 }
  expect(samplePlan(buildWalletPattern(narrow), narrow, 'pouch').examples).toEqual([])
})

it.each(['right', 'left'] as const)('the example ID sits between the lining and face, %s opening', (hand) => {
  const spec = { ...walletDefaults('book'), hand }
  const doc = buildWalletPattern(spec)
  const { seats, examples } = samplePlan(doc, spec, 'id')
  expect(examples).toMatchObject([{ kind: 'card', width: 85.6, length: 53.98, on: 'id-lining' }])
  const assembly = walletAssembly(doc, spec, { pocket: 1 }, seats)
  const p = assembly.part('pouch-front')
  const q = assembly.part('id-lining')
  const card = examples[0]
  const { worst, name } = worstSeamError(doc, spec, seats)
  expect(worst, name).toBeLessThan(0.001)
  const layout = patternLayout(spec)
  const f = layout['pouch-front']
  const l = layout['id-lining']
  expect(card.y - card.length / 2).toBeCloseTo(l.v - 12)
  for (const [x, y] of [[0, 6], [-41, 14], [41, 24], [0, 38]]) {
    const first = p.project(f.x + f.width / 2 + x, -spec.thicknessMm / 2, f.y + y, new Vector3())
    const second = q.project(l.x + l.width / 2 - x, -spec.thicknessMm / 2, l.y + y, new Vector3())
    expect(first.distanceTo(second)).toBeCloseTo(card.thickness + 0.12, 4)
  }
  const narrow = { ...spec, widthMm: 92, seamInsetMm: 4 }
  expect(samplePlan(buildWalletPattern(narrow), narrow, 'id').examples).toEqual([])
})
describe.each(['trifold', 'book'] as const)('open %s card access', (design) => {
  it.each([[0.5, 3], [1, 7], [2, 3], [0.5, 16], [2, 16]])('clears the lifted lid at %s mm hide and %s mm gusset', (thicknessMm, gussetMm) => {
    const spec = { ...walletDefaults(design), thicknessMm, gussetMm }
    const doc = buildWalletPattern(spec)
    const { examples, seats, layout } = samplePlan(doc, spec, design === 'book' ? 'id' : 'pouch')
    const card = examples[0]
    const assembly = walletAssembly(doc, spec, { pocket: 1 }, seats)
    const support = layout[card.on]
    const lid = layout['pouch-lid']
    const lower = card.h + (support.mirrorX ? 1 : -1) * card.thickness / 2
    const edge = (sign: number) => assembly.part(card.on).project(
      support.x + support.width / 2, lower, support.y + card.y - support.v + sign * card.length / 2, new Vector3(),
    )
    const a = edge(-1)
    const b = edge(1)
    const hinge = assembly.part('pouch-lid')
    let clearance = Infinity
    for (let i = 0; i <= 128; i++) {
      const p = hinge.project(lid.x + lid.width / 2, thicknessMm / 2, lid.y + lid.height * i / 128, new Vector3())
      const fraction = (p.z - a.z) / (b.z - a.z)
      if (fraction >= 0 && fraction <= 1) clearance = Math.min(clearance, a.y + fraction * (b.y - a.y) - p.y)
    }
    expect(Number.isFinite(clearance)).toBe(true)
    expect(clearance).toBeGreaterThan(0)
  })
})
