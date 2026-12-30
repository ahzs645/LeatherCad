import savedWallet from '../../../../docs/fixtures/trifold-wallet.doc.json?raw'
import { describe, expect, it } from 'vitest'
import type { PocketContent } from '../cad/cad-types'
import { trifoldWallet } from '../three/face-join-fixtures'
import { filled } from './what-fits-fixture'

describe('what a wallet holds and still closes', () => {
  const bills = (count: number): PocketContent => ({ pocketId: 'divider seam', itemId: 'usd', count })
  const cards = (count: number): PocketContent => ({ pocketId: 'pocket sides', itemId: 'card', count })

  it('has the air of each spine, less the leather between', () => {
    const { closing, heightsMm, pockets, loose } = filled(trifoldWallet(90), [])
    const airOf = (first: string) => closing.rooms.find(({ spine }) => spine?.foldNames.includes(first))!
    // 10 wide, less half a layer on each side, the divider and the coin pocket.
    expect(airOf('spine-3')).toMatchObject({ spine: { widthMm: 10 }, filledMm: 0 })
    expect(airOf('spine-3').airMm).toBeCloseTo(10 - 3 * 1.2, 1)
    // 14 wide, less those, the front panel, the card pocket and the facing.
    expect(airOf('spine-1').airMm).toBeCloseTo(14 - 6 * 1.2, 1)
    expect(closing.verdict).toBe('flat')
    const heightsOf = (lying: ReadonlyArray<{ id: string }>) => lying.map(({ id }) => Number(heightsMm.get(id)!.toFixed(1))).sort()
    expect(heightsOf(pockets)).toEqual([1.2, 1.2, 2.4])
    // The facing on the flap lies right on it.
    expect(heightsOf(loose)).toEqual([1.2])
  })

  it('has the same room when the empty flap is pressed down to its snap', () => {
    const pressed = trifoldWallet(90)
    const [square, tilted] = [pressed, { ...pressed, foldLines: pressed.foldLines.map((fold, index) => (index === 0 ? { ...fold, angleDeg: 92.5 } : fold)) }]
      .map((doc) => filled(doc, [bills(10), cards(4)]).closing.rooms.map(({ airMm }) => airMm))
    tilted.forEach((airMm, index) => expect(airMm).toBeCloseTo(square[index], 6))
  })

  it('counts bills in both and cards only under the flap', () => {
    const { closing } = filled(trifoldWallet(90), [bills(10), cards(4)])
    const fillOf = (first: string) => closing.rooms.find(({ spine }) => spine?.foldNames.includes(first))!.filledMm
    expect(fillOf('spine-3')).toBeCloseTo(3, 6)
    expect(fillOf('spine-1')).toBeCloseTo(3 + 4 * 0.76, 6)
    expect(closing.verdict).toBe('flat')
  })

  it('bulges and then stays open as more goes in, and says which strip is too narrow', () => {
    const some = filled(trifoldWallet(90), [bills(10), cards(7)]).closing
    expect(some.verdict).toBe('bulges')
    expect(some.rooms[0].spine?.foldNames).toEqual(expect.arrayContaining(['spine-1', 'spine-2']))
    expect(filled(trifoldWallet(90), [bills(40)]).closing.verdict).toBe('open')
  })

  it('is the wallet the browser tests open', () => {
    // Regenerate it from the fixture when the wallet changes.
    expect(JSON.parse(savedWallet)).toEqual(JSON.parse(JSON.stringify(trifoldWallet(90))))
  })
})
