/** What a step of the making shows on the model: the piece that hangs over its place, the glue, and the edges that are worked on. */

import { Vector3, type Group } from 'three'
import type { Point } from '../cad/cad-types'
import type { AssembledPieceModel } from './assembled-model-builder'
import type { SharedMaterials } from './shared-materials'
import type { StepView } from './step-view'
import { buildThreadSegments, type ThreadSegment } from './stitch-thread'

type DrawnAt = (model: AssembledPieceModel, point: Point, height: number) => Vector3
type Models = ReadonlyMap<string, AssembledPieceModel>

const [GLUE_MM, EDGE_MM, GUIDE_MM] = [1.1, 0.7, 0.18]
/** Lower than this there is nothing left to guide. */
const GUIDED_MM = 2
/** How often a line is looked up on the leather, which may be bent. */
const STEP_MM = 4
const middleOf = (points: readonly Point[]): Point => ({ x: points.reduce((sum, { x }) => sum + x, 0) / points.length, y: points.reduce((sum, { y }) => sum + y, 0) / points.length })

export function raisePieces({ raised }: StepView, models: Models, drawnAt: DrawnAt, scale: number) {
  const onto = raised && models.get(raised.ontoPieceId)
  if (!raised || !onto) return
  const at = middleOf(onto.pieceMesh.outer)
  const way = drawnAt(onto, at, raised.side === 'front' ? 1 : -1).sub(drawnAt(onto, at, 0)).normalize().multiplyScalar(raised.liftMm * scale)
  for (const id of raised.pieceIds) {
    const model = models.get(id)
    if (!model) continue
    model.group.position.add(way)
    model.exploded.add(way)
    model.group.updateMatrixWorld(true)
  }
}

export function addStepLines(group: Group, { lines, raised }: StepView, { models, drawnAt, scale, shared }: { models: Models; drawnAt: DrawnAt; scale: number; shared: SharedMaterials }) {
  for (const as of ['glue', 'edge'] as const) {
    const segments = lines.filter((line) => line.as === as).flatMap(({ pieceId, points, side }): ThreadSegment[] => {
      const model = models.get(pieceId)
      if (!model) return []
      const height = side === 'front' ? model.halfThickness : side === 'back' ? -model.halfThickness : 0
      const along = points.flatMap((point, index) => {
        if (index === 0) return [point]
        const before = points[index - 1]
        const count = Math.max(1, Math.ceil(Math.hypot(point.x - before.x, point.y - before.y) / STEP_MM))
        return Array.from({ length: count }, (_, step) => ({ x: before.x + ((point.x - before.x) * (step + 1)) / count, y: before.y + ((point.y - before.y) * (step + 1)) / count }))
      }).map((point) => drawnAt(model, point, height))
      return along.slice(1).map((end, index) => ({ start: along[index], end }))
    })
    const drawn = buildThreadSegments(segments, as === 'glue' ? shared.glue() : shared.worked(), (as === 'glue' ? GLUE_MM : EDGE_MM) * scale, `step-${as}`)
    if (drawn) group.add(drawn)
  }
  const [above, below] = [raised && models.get(raised.pieceId), raised && models.get(raised.ontoPieceId)]
  if (!raised || !above || !below) return
  if (raised.liftMm < GUIDED_MM) return
  // Down from the corners to where they will be.
  const { outer } = above.pieceMesh
  const middle = middleOf(outer)
  const corners = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([x, y]) => outer.reduce((best, point) => ((point.x - middle.x) * x + (point.y - middle.y) * y > (best.x - middle.x) * x + (best.y - middle.y) * y ? point : best)))
  const guides = corners.flatMap((corner) => {
    const [from, to] = [drawnAt(above, corner, 0), drawnAt(below, raised.onto(corner), 0)]
    return Array.from({ length: 6 }, (_, dash) => ({ start: from.clone().lerp(to, dash / 6), end: from.clone().lerp(to, (dash + 0.55) / 6) }))
  })
  const drawn = buildThreadSegments(guides, shared.worked(), GUIDE_MM * scale, 'step-guides')
  if (drawn) group.add(drawn)
}
