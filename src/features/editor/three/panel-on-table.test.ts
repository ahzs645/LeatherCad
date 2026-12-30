import { Matrix4, Vector3 } from 'three'
import { expect, it } from 'vitest'
import type { Point } from '../cad/cad-types'
import { panelFrame, panelOnTable, type Panel } from './panel-on-table'

const panel = (pieceId: string, size = 60): Panel => ({ pieceId, polygon: [{ x: 0, y: 0 }, { x: size, y: 0 }, { x: size, y: size }, { x: 0, y: size }] })
const at = (matrices: Record<string, Matrix4>) => (pieceId: string, { x, y }: Point) => new Vector3(x, 0, y).applyMatrix4(matrices[pieceId])
const raised = (y: number) => new Matrix4().makeTranslation(0, y, 0)

it('takes the lowest panel that lies flat and is large enough to stand on', () => {
  const place = at({ top: raised(20), back: raised(5), tab: raised(0), wall: new Matrix4().makeRotationX(Math.PI / 2).setPosition(0, -50, 0) })
  expect(panelOnTable([panel('top'), panel('back'), panel('tab', 15), panel('wall')], place)?.pieceId).toBe('back')
  expect(panelOnTable([panel('wall')], place)).toBeNull()
})

it('tells how to bring a panel back to where it was', () => {
  const moved = new Matrix4().makeRotationZ(2).setPosition(3, 4, 5)
  const [before, after] = [raised(5), moved].map((matrix) => panelFrame(panel('back'), at({ back: matrix }))!)
  const back = before.clone().multiply(after.clone().invert())
  const point = new Vector3(7, 0, 9)
  expect(point.clone().applyMatrix4(moved).applyMatrix4(back).distanceTo(point.applyMatrix4(raised(5)))).toBeLessThan(1e-9)
})
