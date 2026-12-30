import type { Point } from '../cad/cad-types'
import type { AssemblyDiagnostic } from './assembly-diagnostics'
import type { ResolvedFaceJoin } from './face-join-spots'
import type { SeamGap } from './seam-gaps'
import { isPart } from '../ops/hardware-parts'

const LENGTH_TOLERANCE_MM = 1
const HOLE_TOLERANCE_MM = 0.05

/** What does not agree between the two halves of a face join, from the drawing alone. */
export function buildFaceJoinDiagnostics(joins: readonly ResolvedFaceJoin[]): AssemblyDiagnostic[] {
  return joins.flatMap((join): AssemblyDiagnostic[] => {
    const { id, name, holeDiametersMm: holes, lengthsMm: lengths, holeCounts: counts } = join
    const said: Array<Pick<AssemblyDiagnostic, 'code' | 'message' | 'metrics' | 'suggestedFixes'>> = []
    const parts = join.markers?.some(({ kind }) => isPart(kind))
    if (holes && !parts && Math.abs(holes[0] - holes[1]) > HOLE_TOLERANCE_MM) {
      // One post goes through both, so the smaller hole has to be opened up.
      const holeDiameterMm = Math.max(...holes)
      said.push({
        code: 'face_join.hole_size',
        message: `${name}: the holes are ${holes[0].toFixed(1)} and ${holes[1].toFixed(1)} mm. One fixing goes through both.`,
        metrics: { holeDiameterMm },
        suggestedFixes: [{ action: 'match-hole-size', label: `Make both ${holeDiameterMm.toFixed(1)} mm`, confidence: 0.8 }],
      })
    }
    if (lengths && Math.abs(lengths[0] - lengths[1]) > LENGTH_TOLERANCE_MM) {
      said.push({
        code: 'face_join.length',
        message: `${name}: the lines are ${lengths[0].toFixed(1)} and ${lengths[1].toFixed(1)} mm long. They should be the same.`,
      })
    }
    if (counts && counts[0] !== counts[1] && counts[0] > 0 && counts[1] > 0) {
      said.push({
        code: 'face_join.hole_count',
        message: `${name}: ${counts[0]} stitch holes meet ${counts[1]}. Each stitch goes through both, so the counts should be the same.`,
      })
    }
    return said.map((entry) => ({ ...pinned(join), id: `${entry.code}:${id}`, severity: 'warning', gate: 'assembly-preflight', blocking: false, ...entry }))
  })
}

/** Joins that stay open although their piece has been laid. Loose pieces are not wrong yet. */
export function buildFaceGapDiagnostics(
  joins: readonly ResolvedFaceJoin[],
  gaps: readonly SeamGap[],
  placedPieceIds: ReadonlySet<string>,
  /** Whether a spot is on a piece. */
  fits: (point: Point, pieceId: string) => boolean = () => true,
): AssemblyDiagnostic[] {
  return joins.flatMap((join): AssemblyDiagnostic[] => {
    const gap = gaps.find(({ seamId, onFace }) => onFace && seamId === join.id)
    if (!gap || gap.closed) return []
    // A closure that comes down beside its other half says so by itself: its pieces have been laid.
    if (!gap.landsAt && !(placedPieceIds.has(join.pieceId) && placedPieceIds.has(join.ontoPieceId))) return []
    return [{
      ...pinned(join),
      id: `face_join.gap:${join.id}`,
      code: 'face_join.gap',
      severity: 'warning',
      gate: 'assembly-preflight',
      blocking: false,
      message: `${join.name}: ${join.kind === 'fixing' ? 'the two spots stay' : 'the lines stay up to'} ${gap.gapMm.toFixed(1)} mm further apart in 3D than the leather is thick.`,
      ...(gap.landsAt && join.markerIds && fits(gap.landsAt, join.ontoPieceId)
        ? {
            metrics: { gapMm: gap.gapMm, ...gap.landsAt, markerId: join.markerIds[1] },
            suggestedFixes: [{ action: 'move-mate' as const, label: 'Move the lower half to where the upper one comes down', confidence: 0.9 }],
          }
        : { metrics: { gapMm: gap.gapMm } }),
    }]
  })
}

/** Fixings said to go on a face that is turned away: the metal would be drawn, and counted, on the wrong side. */
export function buildMeetingFaceDiagnostics(joins: readonly ResolvedFaceJoin[], gaps: readonly SeamGap[], nameOf: (pieceId: string) => string): AssemblyDiagnostic[] {
  return joins.flatMap((join): AssemblyDiagnostic[] => {
    const meets = gaps.find(({ seamId, onFace }) => onFace && seamId === join.id)?.meets
    if (!meets) return []
    return [{
      ...pinned(join),
      id: `face_join.faces:${join.id}`,
      code: 'face_join.faces',
      severity: 'warning',
      gate: 'assembly-preflight',
      blocking: false,
      message: `${join.name}: once put together, the ${meets.faceDown ? 'front' : 'back'} of ${nameOf(join.pieceId)} lies on the ${meets.side} of ${nameOf(join.ontoPieceId)}. The join names another face.`,
      metrics: { side: meets.side, faceDown: meets.faceDown ? 'yes' : 'no' },
      suggestedFixes: [{ action: 'swap-join-faces', label: 'Use these faces', confidence: 0.9 }],
    }]
  })
}

export function pinned({ id, name, spots, markerIds }: ResolvedFaceJoin): Pick<AssemblyDiagnostic, 'entityRefs' | 'locations'> {
  const middle = spots[Math.floor(spots.length / 2)]
  return { entityRefs: [{ kind: 'faceJoin', id, label: name }, ...(markerIds ?? []).map((marker) => ({ kind: 'hardware' as const, id: marker }))], locations: [middle.at, middle.on] }
}
