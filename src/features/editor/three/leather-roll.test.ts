import { describe, expect, it } from 'vitest'
import { rollStrip, type RollStrip } from './leather-roll'

const HALF = 0.6
const thickness = (length: number, at: (s: number) => number) => Array.from({ length: length + 1 }, (_, s) => HALF + at(s))

function trifold(temper: number): RollStrip {
  const front = thickness(198, (s) => (s > 3 && s < 48 ? 1.2 : s > 70 && s < 128 ? 3.6 : 0))
  const back = thickness(198, (s) => (s > 143 ? 1.2 : 0))
  return {
    start: 0, end: 198, spacing: 1, front, back, layers: front.map((value, s) => (value + back[s]) / 1.2), stepCount: 2, still: 99, temper,
    folds: [52, 66, 132, 142].map((at, index) => ({ at, turn: Math.PI / 2, step: index < 2 ? 1 : 0 })),
    fasteners: [{ a: { at: 17, height: 1.8 }, b: { at: 171, height: -1.8 } }],
  }
}

function bifold(inside: number, still: number, way = 1): RollStrip {
  const full = thickness(200, (s) => (Math.abs(s - 100) > 6 ? inside : 0))
  const thin = thickness(200, () => 0)
  const [front, back] = way > 0 ? [full, thin] : [thin, full]
  return { start: 0, end: 200, spacing: 1, front, back, layers: full.map((value) => (value + HALF) / 1.2), stepCount: 1, still, folds: [{ at: 100, turn: Math.PI * way, step: 0 }], fasteners: [] }
}

/** Two halves on either side of a 14 mm spine, with so much on the inside of each. */
function billfold(inside: number): RollStrip {
  const front = thickness(222, (s) => (s > 6 && s < 98 || s > 124 && s < 216 ? inside : 1.2))
  return {
    start: 0, end: 222, spacing: 1, front, back: thickness(222, () => 0), layers: front.map(() => 2), stepCount: 1, still: 170, isOverfull: true, fasteners: [],
    folds: [104, 118].map((at) => ({ at, turn: Math.PI / 2, step: 0 })),
  }
}

const CASES: [string, RollStrip][] = [
  ['a soft trifold', trifold(0)], ['a trifold', trifold(0.5)], ['a firm trifold', trifold(1)],
  ['a thin bifold', bifold(0, 150)], ['a bifold with cards in it', bifold(3, 150)], ['one that shuts from the other side', bifold(3, 50)], ['one that folds to the back', bifold(3, 150, -1)],
]

/** How far the solid leather is inside other leather, at the worst place. */
function deepest(strip: RollStrip, shape: ReturnType<ReturnType<typeof rollStrip>>) {
  const at = (values: readonly number[], s: number) => values[Math.min(values.length - 1, Math.round(s))]
  const along = Array.from({ length: Math.floor(strip.end) }, (_, index) => index + 0.5)
  const middle = along.map((s) => shape.at(s))
  let deep = 0
  for (const [i, s] of along.entries()) {
    for (const height of [at(strip.front, s), -at(strip.back, s)]) {
      const face = shape.at(s, height)
      for (const [j, other] of along.entries()) {
        if (Math.abs(i - j) < 14) continue
        const { x, y, heading } = middle[j]
        const [dx, dy, c, n] = [face.x - x, face.y - y, Math.cos(heading), Math.sin(heading)]
        if (Math.abs(dx * c + dy * n) > 0.5) continue
        const up = dy * c - dx * n
        deep = Math.max(deep, Math.min(at(strip.front, other) - up, up + at(strip.back, other)))
      }
    }
  }
  return deep
}

describe('leather that rolls round its folds', () => {
  it.each(CASES)('%s keeps out of itself, bends without a corner and moves without a leap', (_, strip) => {
    const roll = rollStrip(strip)
    let before: { x: number; y: number }[] | null = null
    for (let index = 0; index <= 100; index += 1) {
      const shape = roll(index / 100)
      const points = Array.from({ length: Math.floor(strip.end) }, (__, s) => shape.at(s + 0.5))
      for (const [s, point] of points.entries()) {
        // Less than half a radian in a millimetre: nowhere tighter than leather of this weight can go.
        if (s > 0) expect(Math.abs(point.heading - points[s - 1].heading)).toBeLessThan(0.5)
        if (before) expect(Math.hypot(point.x - before[s].x, point.y - before[s].y)).toBeLessThan(12)
      }
      before = points
      if (index % 5 === 0) expect(deepest(strip, shape)).toBeLessThan(0.45)
    }
  }, 30_000)

  it.each(CASES)('%s lies open to begin with and is shut at the end', (_, strip) => {
    const roll = rollStrip(strip)
    const [open, shut] = [roll(0), roll(1)]
    expect(Math.abs(open.at(strip.end).x - open.at(strip.start).x)).toBeGreaterThan(0.96 * (strip.end - strip.start))
    expect(Math.abs(shut.at(strip.end).x - shut.at(strip.start).x)).toBeLessThan(0.4 * (strip.end - strip.start))
    // The stack is no higher than what is in it and the bends round it.
    const heights = Array.from({ length: Math.floor(strip.end) }, (_unused, s) => shut.at(s).y)
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(13)
  })

  it('keeps a partial pose when contacts and the snap change which joints move together', () => {
    const roll = rollStrip(trifold(0.5))
    const partial = roll(0.39)
    const first = partial.at(171, -1.8)
    const closing = roll(0.82)
    const shut = roll(1)

    // Snap centres in millimetres from the original dense solve. Sample both
    // flaps, before contact and after it adds long-range terms to the matrix.
    expect(first.x).toBeCloseTo(117.855784, 4)
    expect(first.y).toBeCloseTo(33.304740, 4)
    expect(closing.at(17, 1.8).y).toBeCloseTo(43.720561, 4)
    expect(shut.at(17, 1.8).x).toBeCloseTo(99.709156, 4)
    expect(shut.at(171, -1.8).x).toBeCloseTo(100.206137, 4)
    expect(partial.at(171, -1.8)).toEqual(first)
    expect(roll(0.39).at(171, -1.8)).toEqual(first)
  })

  it('has the halves of a snap together once it is shut', () => {
    const strip = trifold(0.5)
    const [{ a, b }] = strip.fasteners
    const shut = rollStrip(strip)(1)
    const [one, two] = [shut.at(a.at, a.height), shut.at(b.at, b.height)]
    expect(Math.hypot(one.x - two.x, one.y - two.y)).toBeLessThan(0.7)
  })

  it('bends along with bills, and stays flat where there are cards', () => {
    const across = (shape: ReturnType<ReturnType<typeof rollStrip>>) => {
      const headings = Array.from({ length: 40 }, (_, index) => shape.at(12 + index * 2).heading)
      return Math.max(...headings) - Math.min(...headings)
    }
    const paper = { ...bifold(3, 150), layers: Array.from({ length: 201 }, () => 1) }
    const cards = { ...paper, braces: Array.from({ length: 201 }, (_, s) => (s > 10 && s < 92 ? 45 : 0)) }
    // Held at one end and pulled at the other, half way shut.
    const [soft, stiff] = [paper, cards].map((strip) => across(rollStrip(strip)(0.93)))
    // Under six degrees over the length of a card.
    expect(stiff).toBeLessThan(0.1)
    expect(soft).toBeGreaterThan(stiff * 1.5)
    expect(deepest(cards, rollStrip(cards)(1))).toBeLessThan(0.45)
  }, 20_000)

  it('stands open where more is in it than goes in', () => {
    const height = (inside: number) => {
      const shut = rollStrip(bifold(inside, 150))(1)
      return shut.at(3).y
    }
    expect(height(8)).toBeGreaterThan(height(2) + 6)
  })

  it('stops where it meets what is in it, instead of going through', () => {
    for (const strip of [billfold(11), { ...trifold(0.5), front: thickness(198, (s) => (s > 3 && s < 48 ? 1.2 : s > 70 && s < 128 ? 10 : 0)), fasteners: [], isOverfull: true }]) {
      const roll = rollStrip(strip)
      expect(deepest(strip, roll(1))).toBeLessThan(2)
    }
  }, 20_000)

  it('stays the same length: leather bends and does not stretch', () => {
    const shape = rollStrip(trifold(0.5))(0.7)
    let length = 0
    for (let s = 0; s < 198; s += 0.25) length += Math.hypot(shape.at(s + 0.25).x - shape.at(s).x, shape.at(s + 0.25).y - shape.at(s).y)
    expect(length).toBeCloseTo(198, 1)
  })

  it('stops before a card that sticks out of its end goes through the spine', () => {
    const plain: RollStrip = { ...billfold(1.2), fasteners: [], isOverfull: true }
    expect(rollStrip({ ...plain, isOverfull: false }).reach()).toBe(1)
    expect(rollStrip(plain).reach()).toBe(1)
    const past = (mm: number) => rollStrip({ ...trifold(0.5), fasteners: [], isOverfull: true, bars: [{ from: 160, to: 198 + mm, heights: [1.2, 2] }] })
    // Once the panel is shut its end points at the flap. A card out of it stops that, the sooner the further it reaches.
    const [some, far] = [past(12), past(62)]
    expect(past(0.5).reach()).toBe(1)
    expect(some.reach()).toBeLessThan(0.95)
    expect(some.reach()).toBeGreaterThan(far.reach())
    expect(far.reach()).toBeGreaterThanOrEqual(0.5)
    // From there on it stays as it is.
    expect(far(1).at(5)).toEqual(far(far.reach()).at(5))
  })
})
