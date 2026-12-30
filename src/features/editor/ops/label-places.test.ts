import { describe, expect, it } from 'vitest'
import { placeLabels, textBox, type LabelWish } from './label-places'

const pocket = [{ x: 0, y: 0 }, { x: 70, y: 0 }, { x: 70, y: 110 }, { x: 0, y: 110 }]
const name = (id: string, text: string, more: Partial<LabelWish> = {}): LabelWish => ({ id, text, at: { x: 35, y: 55 }, size: 6, within: pocket, ...more })
const overlap = (a: ReturnType<typeof textBox>, b: ReturnType<typeof textBox>) => a.minX < b.maxX && b.minX < a.maxX && a.minY < b.maxY && b.minY < a.maxY

describe('where labels go', () => {
  it('leaves a name where it wants to be when nothing is there', () => {
    expect(placeLabels([name('a', 'Pocket')]).get('a')).toEqual({ at: { x: 35, y: 55 }, size: 6 })
  })

  it('moves a name off a magnet and off another name, and keeps both in the piece', () => {
    const magnet = { minX: 27, minY: 47, maxX: 43, maxY: 63 }
    const wishes = [name('a', 'Snap pocket'), name('b', 'Wallet')]
    const places = placeLabels(wishes, { boxes: [magnet] })
    const [a, b] = wishes.map(({ id, text }) => textBox(text, places.get(id)!.at, places.get(id)!.size))
    expect([overlap(a, magnet), overlap(b, magnet), overlap(a, b)]).toEqual([false, false, false])
    for (const box of [a, b]) expect([box.minX >= 0, box.maxX <= 70, box.minY >= 0, box.maxY <= 110]).toEqual([true, true, true, true])
  })

  it('steps aside for a line when there is room beside it', () => {
    const fold = [{ x: 0, y: 53 }, { x: 70, y: 53 }] as const
    const { at, size } = placeLabels([name('a', 'Pocket')], { lines: [fold] }).get('a')!
    const box = textBox('Pocket', at, size)
    expect(box.minY >= 53 || box.maxY <= 53).toBe(true)
  })

  it('writes smaller before it leaves a name out, and leaves it out when that does not help', () => {
    const narrow = [{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 110 }, { x: 0, y: 110 }]
    const at = { x: 10, y: 55 }
    expect(placeLabels([name('a', 'Pocket', { at, within: narrow, minSize: 4 })]).get('a')?.size).toBeCloseTo(5.1)
    expect(placeLabels([name('a', 'Pocket with a very long name', { at, within: narrow, minSize: 4 })]).has('a')).toBe(false)
  })

  it('stands outside its piece when it does not fit in it', () => {
    const narrow = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 110 }, { x: 0, y: 110 }]
    const place = placeLabels([name('a', 'Pocket', { at: { x: 5, y: 55 }, within: narrow, around: { minX: 0, minY: 0, maxX: 10, maxY: 110 } })]).get('a')
    expect(place).toMatchObject({ size: 6, isOutside: true })
    expect(place!.at.y).toBeGreaterThan(110)
  })

  it('stands beside what it names, on the first side that is free', () => {
    const wish: LabelWish = { id: 'a', text: 'Snap', at: { x: 0, y: 0 }, size: 4, beside: 5 }
    expect(placeLabels([wish]).get('a')!.at.x).toBeGreaterThan(5)
    expect(placeLabels([wish], { boxes: [{ minX: 4, minY: -3, maxX: 30, maxY: 3 }] }).get('a')!.at).toMatchObject({ x: 0 })
  })

  it('stands outside a box it is written round, on a side that is free', () => {
    const around = { minX: 0, minY: 0, maxX: 70, maxY: 110 }
    const wish: LabelWish = { id: 'a', text: '4.0mm seam', at: { x: 0, y: 0 }, size: 4, around }
    expect(textBox(wish.text, placeLabels([wish]).get('a')!.at, 4).minY).toBeGreaterThan(110)
    expect(textBox(wish.text, placeLabels([wish], { boxes: [{ minX: 0, minY: 111, maxX: 70, maxY: 120 }] }).get('a')!.at, 4).maxY).toBeLessThan(0)
  })

  it('never moves what was put somewhere by hand, and keeps the rest clear of it', () => {
    const byHand = name('b', 'Lining', { isFixed: true })
    const places = placeLabels([name('a', 'Pocket'), byHand])
    expect(places.get('b')).toEqual({ at: byHand.at, size: 6 })
    expect(overlap(textBox('Pocket', places.get('a')!.at, 6), textBox('Lining', byHand.at, 6))).toBe(false)
  })
})
