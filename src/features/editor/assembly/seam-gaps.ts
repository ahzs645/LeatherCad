/**
 * How far apart the two sides of each seam really are.
 *
 * Counting stitches says how much of a seam has been walked, not whether its
 * edges met. This measures the leather where it stands: matching points along
 * both sides, in the order the seam would be sewn.
 */

import type { PieceFace, Point, SeamConnection } from '../cad/cad-types'
import type { PieceMeshData } from '../three/piece-mesh-data'
import { resolveConnectionSide, sampleSide, stretchPoint, type ResolvedSeamSide } from './seam-geometry'
import { describeSeamConnection } from './seam-spans'

const GAP_SAMPLES = 32

/** As a face join says it: the face lain on, and whether the piece on it lies on its front. */
export type MeetingFaces = { side: PieceFace; faceDown: boolean }

/** Beyond the leather's own thickness, a thread pulls this much shut without strain. */
export const SEAM_CLOSED_TOLERANCE_MM = 1


export type SeamGap = {
  seamId: string
  name: string
  /** A closure that stands off the empty leather by no more than what is carried fills. */
  filled?: true
  /** Widest opening along the seam, less the thickness two stacked layers stand apart. */
  gapMm: number
  /** The same if the second side were sewn from its other end. */
  swappedGapMm: number
  closed: boolean
  /** This is a piece joined to a face, not a seam between edges. */
  onFace?: boolean
  /** For a clasp: how its post should be turned for the window to go over it. */
  postRotationDeg?: number
  /** The faces that really meet, where the join names others. */
  meets?: MeetingFaces
  /** For a closure that misses: where on the page of the other piece it comes down. */
  landsAt?: Point
}

function pointsAlong(side: ResolvedSeamSide) {
  return Array.from({ length: GAP_SAMPLES + 1 }, (_, index) => {
    const { stretch, t } = sampleSide(side.stretches, (side.lengthMm * index) / GAP_SAMPLES)
    return { pieceId: stretch.pieceId, point: stretchPoint(stretch, t) }
  })
}

export function measureSeamGaps<T extends { distanceTo(other: T): number }>(params: {
  pieceMeshes: PieceMeshData[]
  seamConnections: SeamConnection[]
  thicknessMm: number
  /** Millimetre position of a flat point of a piece, or null when it is not in the scene. */
  place: (pieceId: string, point: Point) => T | null
}): SeamGap[] {
  const { pieceMeshes, seamConnections, thicknessMm, place } = params
  const meshById = new Map(pieceMeshes.map((mesh) => [mesh.pieceId, mesh]))
  const nameById = new Map(pieceMeshes.map((mesh) => [mesh.pieceId, mesh.name]))

  return seamConnections.flatMap((connection) => {
    if (connection.kind === 'aligned') {
      return []
    }
    const sides = (['from', 'to'] as const).map((name) => {
      const side = resolveConnectionSide(meshById, connection, name)
      const placed = side ? pointsAlong(side).map(({ pieceId, point }) => place(pieceId, point)) : []
      return placed.length > 0 && placed.every((point) => point !== null) ? placed : null
    })
    const [from, to] = sides
    if (!from || !to) {
      return []
    }
    const widest = (other: T[]) => Math.max(...from.map((point, index) => point.distanceTo(other[index])))
    const [along, against] = [widest(to), widest([...to].reverse())].map((gap) => Math.max(0, gap - thicknessMm))
    const [gapMm, swappedGapMm] = connection.reversed === false ? [along, against] : [against, along]
    return [{
      seamId: connection.id,
      name: describeSeamConnection(connection, nameById),
      gapMm,
      swappedGapMm,
      closed: gapMm <= SEAM_CLOSED_TOLERANCE_MM,
    }]
  })
}

export function widestSeamGap(gaps: readonly SeamGap[]): SeamGap | null {
  return gaps.reduce<SeamGap | null>((widest, gap) => (!widest || gap.gapMm > widest.gapMm ? gap : widest), null)
}
