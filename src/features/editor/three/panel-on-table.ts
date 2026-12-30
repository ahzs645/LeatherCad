import { Matrix4, Vector3 } from 'three'
import type { Point } from '../cad/cad-types'
import { pointInPolygon } from '../ops/outline-detection'
import { polygonArea } from '../ops/polygon-ops'

/** A flat part of a piece, between its folds. */
export type Panel = { pieceId: string; polygon: Point[] }
type Place = (pieceId: string, point: Point) => Vector3 | null

/** Far enough apart to tell which way it faces, near enough to be on the same panel. */
const REACH_MM = 5

const middleOf = (polygon: readonly Point[]): Point => ({
  x: polygon.reduce((sum, point) => sum + point.x, 0) / polygon.length, y: polygon.reduce((sum, point) => sum + point.y, 0) / polygon.length,
})

/** Where a panel is and how it lies, or null where that cannot be told. */
export function panelFrame({ pieceId, polygon }: Panel, place: Place): Matrix4 | null {
  const middle = middleOf(polygon)
  const points = [middle, { x: middle.x + REACH_MM, y: middle.y }, { x: middle.x, y: middle.y + REACH_MM }]
  if (!points.every((point) => pointInPolygon(point, polygon))) return null
  const [origin, along, across] = points.map((point) => place(pieceId, point))
  if (!origin || !along || !across) return null
  const x = along.clone().sub(origin).normalize()
  const normal = x.clone().cross(across.clone().sub(origin)).normalize()
  return new Matrix4().makeBasis(x, normal, x.clone().cross(normal)).setPosition(origin)
}

/** The panel a shut piece lies on: the lowest of those that are flat and not small. */
export function panelOnTable(panels: readonly Panel[], place: Place): Panel | null {
  const areas = panels.map(({ polygon }) => Math.abs(polygonArea(polygon)))
  const enough = 0.4 * Math.max(0, ...areas)
  let lowest: { panel: Panel; height: number } | null = null
  panels.forEach((panel, index) => {
    if (areas[index] < enough) return
    const frame = panelFrame(panel, place)
    if (!frame) return
    const normal = new Vector3().setFromMatrixColumn(frame, 1)
    const height = new Vector3().setFromMatrixPosition(frame).y
    if (Math.abs(normal.y) > 0.95 && (!lowest || height < lowest.height)) lowest = { panel, height }
  })
  return (lowest as { panel: Panel } | null)?.panel ?? null
}
