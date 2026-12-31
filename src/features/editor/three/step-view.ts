/**
 * The model part of the way through its making. A step shows the pieces it is about and
 * all that already hangs together with them, lying flat; the piece that is about to be
 * glued on hangs over its place, with the glue under it. Nothing is folded shut until
 * the last step.
 */

import type { PieceFace, Point } from '../cad/cad-types'
import type { PatternStudy } from '../ops/cutting-list'
import { bodiesAfter, standingAfter, type MakingStep } from '../ops/making-steps'
import type { OpenedLeather, ThreeBridgeDocument } from './three-bridge-types'

/** How far over its place a piece hangs. */
const LIFT_MM = 24

export type StepLine = { pieceId: string; points: readonly Point[]; as: 'edge' | 'glue'; /** Glue lies on one face. */ side?: PieceFace }
export type StepView = {
  pieceIds: ReadonlySet<string>
  raised: { pieceIds: ReadonlySet<string>; pieceId: string; ontoPieceId: string; side: PieceFace; onto: (point: Point) => Point; liftMm: number } | null
  /** All that is sewn in the end, which says what edges are pared for it. */
  whole: Pick<ThreeBridgeDocument, 'stitchHoles' | 'seamConnections' | 'faceJoins'>
  /** Holes that are punched and have no thread in them yet. */
  emptyHoleIds: ReadonlySet<string>
  /** Those that are made in this very step. */
  newHoleIds: ReadonlySet<string>
  lines: StepLine[]
  /** The face that is worked on, which goes on top. */
  up: { pieceId: string; side: PieceFace } | null
  /** Views with the same key are framed alike. */
  key: string
}
export type ShownStep = { document: ThreeBridgeDocument; opened: OpenedLeather | null; view: StepView | null }

export function viewAtStep({ document, steps, index, study: { lying, meshById }, openedAt }: {
  document: ThreeBridgeDocument
  steps: readonly MakingStep[]
  index: number
  study: Pick<PatternStudy, 'lying' | 'meshById'>
  openedAt: (closed: number) => OpenedLeather | null
}): ShownStep {
  const step = steps[index]
  const standing = standingAfter(steps, index + 1)
  const done = steps.slice(0, index + 1).filter(({ isHidden }) => !isHidden)
  // What has not been done to a piece yet does not show on it.
  const ahead = new Set(steps.slice(index + 1).filter(({ isHidden }) => !isHidden).map(({ id }) => id))
  const pieces = document.patternPieces.map((piece) => (piece.skive && ahead.has(`skive:${piece.id}`) ? { ...piece, skive: undefined } : piece))
  const shapes = document.shapes.filter(({ id }) => !ahead.has(`stamp:${id}`))
  const whole = pieces.filter(({ goesWith }) => !goesWith).map(({ id }) => id)
  if (standing.isShut) {
    const none: ReadonlySet<string> = new Set()
    return { document, opened: openedAt(1), view: { pieceIds: new Set(whole), raised: null, whole: document, emptyHoleIds: none, newHoleIds: none, lines: [], up: null, key: 'shut' } }
  }
  const isTrial = step.id === 'dry-fit'
  const allGlue = steps.filter(({ glue }) => glue)
  const bodyOf = bodiesAfter(isTrial ? allGlue : done, pieces.map(({ id }) => id))
  // A step of one's own, about no piece in particular, shows what the last one left.
  const about = [...done].reverse().find(({ parts }) => parts.pieceIds.length > 0)?.parts.pieceIds ?? whole
  const shown = new Set(isTrial ? whole : bodyOf(step.parts.pieceIds.length > 0 ? step.parts.pieceIds : about))
  const glued = isTrial ? allGlue : done.filter(({ glue }) => glue)
  const pairOf = (a: string, b: string) => [a, b].sort().join('|')
  const pairs = new Set(glued.map(({ glue }) => pairOf(glue!.pieceId, glue!.ontoPieceId)))
  const isTogether = (a: string, b: string) => shown.has(a) && shown.has(b) && (isTrial || bodyOf([a]).includes(b))

  // With everything on, it stands the way it opens. Before that it lies on the table.
  const isWhole = !step.glue && whole.every((id) => shown.has(id) && isTogether(whole[0], id))
  const isSeamed = document.seamConnections.some(({ from, to }) => from.pieceId !== to.pieceId && isTogether(from.pieceId, to.pieceId))
  const lies = openedAt(0) ?? { foldLines: document.foldLines, placements: document.piecePlacements3d, releasedJoinIds: [] }
  const turnedPiece = new Map([...meshById].flatMap(([id, { turned }]) => (turned?.edges ?? []).map(({ foldId }) => [foldId, id] as const)))
  const foldLines = document.foldLines.map((fold) => {
    const { turnsUnder, ...flat } = fold
    if (!turnsUnder) return isWhole || isSeamed ? fold : { ...fold, angleDeg: 0 }
    const pieceId = turnedPiece.get(fold.id)
    return !pieceId || standing.turns.has(pieceId) || isTrial ? fold : { ...flat, angleDeg: 0 }
  })
  const opened: OpenedLeather = isWhole || isSeamed
    ? { placements: lies.placements, releasedJoinIds: lies.releasedJoinIds, foldLines: lies.foldLines.map((fold) => (fold.turnsUnder ? foldLines.find(({ id }) => id === fold.id) ?? fold : fold)) }
    : { foldLines, placements: [], releasedJoinIds: [] }

  const glue = step.glue
  const entry = glue && lying.find(({ id }) => id === glue.lyingId)
  const before = bodiesAfter(done.filter((one) => one !== step), pieces.map(({ id }) => id))
  const lastGlue = [...glued].reverse().find((one) => shown.has(one.glue!.ontoPieceId))?.glue
  const { pieceIds } = step.parts
  const lastEntry = (step.does.sews || step.does.punches ? lying.find(({ pieceId, ontoPieceId }) => pieceIds.includes(pieceId) && pieceIds.includes(ontoPieceId)) : undefined) ?? (lastGlue && lying.find(({ id }) => id === lastGlue.lyingId))
  const visibleHoles = document.stitchHoles.filter(({ id }) => standing.punches.has(id) || standing.sews.has(id))
  const lines = step.parts.lines.map(({ pieceId, points }): StepLine => (entry ? { pieceId: entry.ontoPieceId, points: points.map(entry.onto), as: 'glue', side: entry.side } : { pieceId, points, as: 'edge' }))
  const up = entry ? { pieceId: entry.ontoPieceId, side: entry.side } : lastEntry && !isTrial ? { pieceId: lastEntry.ontoPieceId, side: lastEntry.side } : null
  return {
    document: {
      ...document, patternPieces: pieces, shapes, foldLines, stitchHoles: visibleHoles,
      seamConnections: document.seamConnections.filter(({ from, to }) => isTogether(from.pieceId, to.pieceId)),
      stitchPairs: standing.sews.size > 0 ? document.stitchPairs : [],
      faceJoins: document.faceJoins?.filter(({ pieceId, ontoPieceId, opens }) => pairs.has(pairOf(pieceId, ontoPieceId)) || (!opens && isTogether(pieceId, ontoPieceId))),
      hardware: document.hardware?.filter(({ marker }) => standing.sets.has(marker.id)),
    },
    opened,
    view: {
      pieceIds: shown,
      raised: entry ? { pieceIds: new Set(before([entry.pieceId])), pieceId: entry.pieceId, ontoPieceId: entry.ontoPieceId, side: entry.side, onto: entry.onto, liftMm: LIFT_MM } : null,
      whole: document,
      emptyHoleIds: new Set(visibleHoles.flatMap(({ id }) => (standing.sews.has(id) ? [] : [id]))),
      newHoleIds: new Set(step.does.punches),
      lines, up,
      key: `${[...shown].sort().join('|')}#${step.glue ? step.id : ''}#${up ? `${up.pieceId}${up.side}` : ''}`,
    },
  }
}
