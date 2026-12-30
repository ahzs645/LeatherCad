import { Group, Mesh, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import type { Point } from '../cad/cad-types'
import { liftOf, onCarrier } from '../fit/contents'
import { filledWallet } from '../fit/what-fits-fixture'
import { addContents, beyondEdge, liftedPlacements } from './contents-model'

const flat = (_: string, point: Point, height: number) => new Vector3(point.x, height, point.y)

describe('leather over what is in its pockets', () => {
  const { fits, meshes } = filledWallet([
    { pocketId: 'divider seam', itemId: 'usd', count: 10 }, { pocketId: 'coin seam', itemId: 'us-quarter', count: 3 },
  ])
  const [bills, coins] = fits.stacks
  const lifted = liftedPlacements({ ...fits }, meshes, flat)

  it('is lifted by all that lies under it, and only there', () => {
    // The card pocket is on the other side and stays as it is.
    expect(lifted.map(({ pieceId }) => pieceId).sort()).toEqual(['coin-front', 'divider'])
    const middle = (stack: typeof bills) => onCarrier(stack.pocket, { x: 20, y: 0 })
    expect(liftOf(bills)(middle(bills))).toBeCloseTo(bills.thickMm, 6)
    for (const stack of [bills, coins]) for (const wall of stack.pocket.walls) for (const point of wall.points) expect(liftOf(stack)(point)).toBeLessThan(1e-6)
    // Past the stitches at the floor it lies flat again.
    expect(liftOf(coins)(onCarrier(coins.pocket, { x: -3, y: 0 }))).toBe(0)
  })

  it('stays above every coin, right up to the stitches', () => {
    for (const { at } of coins.places!) {
      for (let turn = 0; turn < 24; turn += 1) {
        const [x, y] = [Math.cos((turn * Math.PI) / 12), Math.sin((turn * Math.PI) / 12)].map((part) => (part * coins.item.longMm) / 2)
        // Half the leather is below its middle, so that much may be missing before a coin shows through.
        expect(liftOf(coins)(onCarrier(coins.pocket, { x: at.x + x, y: at.y + y }))).toBeGreaterThan(coins.thickMm - 0.6)
      }
    }
  })

  it('draws bills folded once and each coin, one on another', () => {
    const group = new Group()
    addContents(group, fits, { onLeather: flat, thicknessMm: 1.2, scale: 1, world: (at) => at })
    const meshesIn = (index: number) => group.children[index].children as Mesh[]
    expect(meshesIn(1)).toHaveLength(3)
    const heights = meshesIn(0).flatMap(({ geometry }) => Array.from({ length: geometry.getAttribute('position').count }, (_, i) => Math.abs(geometry.getAttribute('position').getY(i))))
    // On the back of the carrying leather, from its face to the divider's.
    expect(Math.min(...heights)).toBeCloseTo(0.6, 6)
    expect(Math.max(...heights)).toBeLessThan(0.6 + bills.thickMm + 1e-6)
    // Coins lie over the bills and the divider.
    expect(Math.abs(meshesIn(1)[0].position.y)).toBeCloseTo(0.6 + bills.thickMm + 1.2 + 1.75 / 2, 6)
  })

  it('goes straight on past the edge of the leather', () => {
    const slope = beyondEdge({ outer: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }] }, ({ x, y }, height) => new Vector3(x, height + x / 2, y))
    const out = slope({ x: 16, y: 5 }, 1)
    expect([out.x, out.y, out.z].map((value) => Number(value.toFixed(6)))).toEqual([16, 9, 5])
  })
})
