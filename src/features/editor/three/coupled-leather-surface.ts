import {
  nedoReferenceContact,
  prepareDeformableSurface,
  surfaceLengthScale,
  type SurfaceAttachment,
  type SurfaceCreaseTarget,
  type SurfaceHinge,
  type SurfaceSeam,
} from '@atelier/sim/surface'
import { dihedralAngle } from '@atelier/sim'
import type { Point, SeamConnection } from '../cad/cad-types'
import { compileExplicitSeams } from '../assembly/seam-stitch-compiler'
import { buildSeamSewPlan, connectionIdForPair } from '../assembly/seam-sew-order'
import { FOLD_OUTLINE_DEVIATION_MM, prepareFoldSurfaceMesh, type DrapeFoldInput } from './assembled-fold-drape'
import type { PieceMeshData } from './piece-mesh'

type CoupledPanel = {
  mesh: PieceMeshData
  folds: DrapeFoldInput[]
  mirrored: boolean
  /** From (document X, local height, document Y) to common assembly mm. */
  place: (x: number, height: number, y: number) => readonly [number, number, number]
}

const mm = surfaceLengthScale('mm')
const NOMINAL_LEATHER_DENSITY_KG_PER_M3 = 900
const STITCH_STIFFNESS_N_PER_M = 1000

function boundaryEdges(triangles: readonly number[]) {
  const edges = new Map<string, { a: number; b: number; count: number }>()
  for (let at = 0; at < triangles.length; at += 3) {
    const corners = triangles.slice(at, at + 3)
    for (let i = 0; i < 3; i++) {
      const a = Math.min(corners[i], corners[(i + 1) % 3])
      const b = Math.max(corners[i], corners[(i + 1) % 3])
      const key = `${a},${b}`
      const entry = edges.get(key) ?? { a, b, count: 0 }
      entry.count += 1
      edges.set(key, entry)
    }
  }
  return [...edges.values()].filter(edge => edge.count === 1)
}

function boundaryAttachment(
  point: Point, points: readonly Point[], edges: ReturnType<typeof boundaryEdges>, start: number,
): SurfaceAttachment {
  let closest: SurfaceAttachment | undefined
  let distance = Infinity
  for (const { a, b } of edges) {
    const p = points[a], q = points[b]
    const x = q.x - p.x, y = q.y - p.y
    const lengthSquared = x * x + y * y
    if (lengthSquared === 0) continue
    const t = Math.max(0, Math.min(1, ((point.x - p.x) * x + (point.y - p.y) * y) / lengthSquared))
    const gap = Math.hypot(p.x + t * x - point.x, p.y + t * y - point.y)
    if (gap >= distance) continue
    distance = gap
    if (t <= 1e-8) closest = { vertices: [a + start], weights: [1] }
    else if (t >= 1 - 1e-8) closest = { vertices: [b + start], weights: [1] }
    else closest = { vertices: [a + start, b + start], weights: [1 - t, t] }
  }
  if (!closest || distance > FOLD_OUTLINE_DEVIATION_MM + 1e-3) {
    throw new Error(`An authored stitch is ${distance.toFixed(3)} mm from the remeshed panel boundary.`)
  }
  return {
    ...closest, sourceRestM: [point.x * mm, 0, point.y * mm], restMappingErrorM: distance * mm,
  }
}

/** Export every panel in one vertex array, including uncreased pieces and holes. */
export function prepareCoupledLeatherSurface({
  panels, connections, nominalThicknessMm, sewnStitchCount, documentRevision,
}: {
  panels: CoupledPanel[]
  connections: SeamConnection[]
  nominalThicknessMm: number
  sewnStitchCount?: number
  documentRevision: string
}) {
  if (!panels.length) throw new Error('The assembly has no visible panels.')
  const thicknessM = nominalThicknessMm * mm
  const positionsM: number[] = []
  const restPositionsM: number[] = []
  const triangles: number[] = []
  const localThicknessM: number[] = []
  const creaseTargets: SurfaceCreaseTarget[] = []
  const meshes = new Map<string, {
    start: number
    points: Point[]
    edges: ReturnType<typeof boundaryEdges>
  }>()
  const pieces = panels.map(({ mesh, folds, mirrored, place }) => {
    const built = prepareFoldSurfaceMesh({
      outer: mesh.outer, holes: mesh.holes, folds, thicknessMm: nominalThicknessMm,
    })
    if (!built) throw new Error(`The coupled surface could not mesh panel "${mesh.name}".`)
    const start = positionsM.length / 3
    for (const [index, { x, y }] of built.points.entries()) {
      restPositionsM.push(x * mm, 0, y * mm)
      const at = index * 3
      positionsM.push(...place(built.posedPositionsMm[at], built.posedPositionsMm[at + 1], built.posedPositionsMm[at + 2])
        .map(value => value * mm))
      localThicknessM.push(thicknessM * built.thicknessScale[index])
    }
    for (let i = 0; i < built.triangles.length; i += 3) {
      const a = built.triangles[i], b = built.triangles[i + 1], c = built.triangles[i + 2]
      triangles.push(start + a, start + (mirrored ? b : c), start + (mirrored ? c : b))
    }
    meshes.set(mesh.pieceId, { start, points: built.points, edges: boundaryEdges(built.triangles) })
    for (const fold of folds) {
      creaseTargets.push({
        id: `${mesh.pieceId}:${fold.foldLineId}`,
        pieceId: mesh.pieceId,
        startRestM: [fold.start.x * mm, 0, fold.start.y * mm],
        endRestM: [fold.end.x * mm, 0, fold.end.y * mm],
        targetAngleRad: fold.angleDeg * Math.PI / 180,
        bendRadiusM: fold.bendRadiusMm * mm,
        neutralAxisRatio: fold.neutralAxisRatio ?? 0.5,
      })
    }
    return { id: mesh.pieceId, start, count: built.points.length }
  })
  const visibleConnections = connections.filter(connection =>
    meshes.has(connection.from.pieceId) && meshes.has(connection.to.pieceId))
  const connectionById = new Map(visibleConnections.map(connection => [connection.id, connection]))
  const { pairs } = compileExplicitSeams({ pieceMeshes: panels.map(panel => panel.mesh), seamConnections: visibleConnections })
  const plan = buildSeamSewPlan({ seamConnections: visibleConnections, stitchPairs: pairs })
  const ranges = new Map(plan.ranges.map(range => [range.seamId, range]))
  const seams: SurfaceSeam[] = []
  const thicknessAt = (attachment: SurfaceAttachment) => attachment.vertices.reduce((sum, vertex, index) =>
    sum + attachment.weights[index] * localThicknessM[vertex], 0)
  for (const pair of pairs) {
    const seamId = connectionIdForPair(pair)
    const connection = seamId && connectionById.get(seamId)
    if (!connection) continue
    const left = meshes.get(connection.from.pieceId)!
    const right = meshes.get(connection.to.pieceId)!
    for (const [index, hole] of pair.left.holes.entries()) {
      const other = pair.right.holes[index]
      const a = boundaryAttachment(hole.point, left.points, left.edges, left.start)
      const b = boundaryAttachment(other.point, right.points, right.edges, right.start)
      const order = ranges.get(connection.id)!.start + index
      seams.push({
        id: `${connection.id}:${index}`, sourceId: connection.id, order,
        a, b, active: order < (sewnStitchCount ?? plan.stitchCount),
        restGapM: (thicknessAt(a) + thicknessAt(b)) / 2,
        stiffnessNPerM: STITCH_STIFFNESS_N_PER_M,
      })
    }
  }
  const unresolved = visibleConnections.find(connection => connection.kind !== 'aligned'
    && !seams.some(seam => seam.sourceId === connection.id))
  if (unresolved) throw new Error(`The authored seam "${unresolved.name ?? unresolved.id}" has unresolved edges.`)
  const adjacency = new Map<string, { edge: [number, number]; opposite: number[] }>()
  for (let i = 0; i < triangles.length; i += 3) {
    const [a, b, c] = triangles.slice(i, i + 3)
    for (const [x, y, opposite] of [[a, b, c], [b, c, a], [c, a, b]]) {
      const edge: [number, number] = [Math.min(x, y), Math.max(x, y)]
      const key = edge.join(',')
      const record = adjacency.get(key) ?? { edge, opposite: [] }
      record.opposite.push(opposite)
      adjacency.set(key, record)
    }
  }
  const point = (vertex: number) => positionsM.slice(3 * vertex, 3 * vertex + 3)
  const hinges: SurfaceHinge[] = []
  for (const { edge, opposite } of adjacency.values()) {
    if (opposite.length !== 2) continue
    const [a, b] = edge, [left, right] = opposite
    hinges.push({ vertices: [a, b, left, right], restAngleRad: dihedralAngle(point(left), point(right), point(a), point(b)) })
  }
  const contact = nedoReferenceContact()
  return prepareDeformableSurface({
    positionsM, restPositionsM, triangles, localThicknessM, creaseTargets, hinges, seams,
    materials: [{
      id: 'nominal-leather',
      model: 'leather-trial-v1',
      thicknessM,
      arealDensityKgPerM2: NOMINAL_LEATHER_DENSITY_KG_PER_M3 * thicknessM,
      parameters: { stretchNPerM: 1200, areaNPerM: 600, bendN: 0.05, friction: 0.5 },
    }],
    collision: { ...contact, selfRadiusM: thicknessM, queryRadiusM: Math.max(contact.queryRadiusM, 4 * thicknessM) },
    provenance: { application: 'leathercad.assembly', documentRevision, pieces },
  })
}
