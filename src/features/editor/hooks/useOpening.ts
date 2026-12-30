import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import type { FoldInstructionNode, FoldLine, PatternPiece, PiecePlacement3D, SeamConnection } from '../cad/cad-types'
import type { ResolvedFaceJoin } from '../assembly/face-join-spots'
import type { ClosingReport } from '../fit/room'
import { foldLinesForPiece } from '../three/assembled-fold-regions'
import { findOpening, type Opening } from '../three/opening'
import type { PieceMeshData } from '../three/piece-mesh-data'
import type { OpenedLeather } from '../three/three-bridge-types'

const STEP_MS = 1100
const eased = (share: number) => share * share * (3 - 2 * share)
const prefersStill = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** `reach` is how far it closes at all: 1, or less where what is in it stops it. */
export type OpeningPosition = { closed: number; isPlaying: boolean; reach: number }

/**
 * How far the piece is shut, kept outside React's state: the slider moves many
 * times a second, and only the slider and the model have anything to redraw.
 */
function createOpeningPlayer() {
  let position: OpeningPosition = { closed: 1, isPlaying: false, reach: 1 }
  /** Where it was put, which may be further than it goes for now. */
  let wanted = 1
  /** What the bent leather says, and what the folds alone say until then. */
  let [rolledTo, foldedTo]: [number | null, number] = [null, 1]
  let frame = 0
  const listeners = new Set<() => void>()
  const set = (closed: number, isPlaying: boolean) => {
    const reach = rolledTo ?? foldedTo
    // The slider goes in hundredths, so let go of where it stops it lands just short of that. It was meant to be shut.
    const isShut = closed > reach - (reach < 1 ? 0.01 : 0)
    wanted = isShut ? Math.max(closed, 1) : closed
    position = { closed: isShut ? reach : closed, isPlaying, reach }
    for (const listener of listeners) listener()
  }
  const setClosed = (closed: number) => {
    cancelAnimationFrame(frame)
    set(closed, false)
  }
  const readReach = () => {
    if ((rolledTo ?? foldedTo) !== position.reach) set(wanted, position.isPlaying)
  }
  const setRolledReach = (reach: number | null) => { rolledTo = reach; readReach() }
  const setFoldedReach = (reach: number) => { foldedTo = reach; readReach() }
  const play = (stepCount: number) => {
    if (position.isPlaying) return setClosed(position.closed)
    const opens = position.closed >= position.reach
    const goal = opens ? 0 : 1
    if (prefersStill()) return setClosed(goal)
    let through = position.closed * stepCount
    let before = performance.now()
    const tick = (now: number) => {
      // A slow frame slows the leather down; it does not make it jump.
      through += (opens ? -1 : 1) * Math.min(Math.max(now - before, 0), 100) / STEP_MS
      before = now
      if (opens ? through <= 0 : through >= stepCount * position.reach) return setClosed(goal)
      const step = Math.floor(through)
      set((step + eased(through - step)) / stepCount, true)
      frame = requestAnimationFrame(tick)
    }
    set(position.closed, true)
    frame = requestAnimationFrame(tick)
  }
  return {
    setClosed,
    setRolledReach,
    setFoldedReach,
    play,
    stop: () => cancelAnimationFrame(frame),
    position: () => position,
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
  }
}

/**
 * How far the finished piece is shut, and the leather for it. Only a way of
 * looking: nothing of it goes into the document.
 */
export function useOpening(params: {
  enabled: boolean
  patternPieces: PatternPiece[]
  pieceMeshes: PieceMeshData[]
  foldLines: FoldLine[]
  piecePlacements3d: PiecePlacement3D[]
  seamConnections: SeamConnection[]
  faceJoins: ResolvedFaceJoin[]
  timeline?: FoldInstructionNode[]
  /** How firm the leather is, or null for exact folds. */
  temper: number | null
  /** Whether it closes with what is in it, or null with nothing in. */
  closing: ClosingReport | null
}) {
  const { enabled, patternPieces, pieceMeshes, foldLines, piecePlacements3d, seamConnections, faceJoins, timeline, temper, closing } = params
  const [player] = useState(createOpeningPlayer)
  useEffect(() => player.stop, [player])

  const opening = useMemo(() => {
    if (!enabled) return null
    return findOpening({
      pieceMeshes, foldLines, seamConnections, faceJoins, timeline, placements: piecePlacements3d,
      drawnFolds: new Map(pieceMeshes.flatMap((mesh) => {
        const piece = patternPieces.find(({ id }) => id === mesh.pieceId)
        return piece ? [[mesh.pieceId, foldLinesForPiece(piece, foldLines, mesh)] as const] : []
      })),
    })
  }, [enabled, faceJoins, foldLines, patternPieces, pieceMeshes, piecePlacements3d, seamConnections, timeline])

  useEffect(() => player.setFoldedReach(opening && closing ? foldedReach(opening, closing) : 1), [closing, opening, player])

  return useMemo(() => {
    const openedAt = opening ? opener(opening, temper) : () => null
    return { opening, player, openedAt, opened: () => openedAt(player.position().closed) }
  }, [opening, player, temper])
}

/**
 * How far exact folds go before one that cannot finish. Bent leather is measured
 * instead; here the fold that is stopped gets most of its way when things are only
 * too thick, and little of it when something sticks out into it.
 */
export function foldedReach({ steps }: Pick<Opening, 'steps'>, { verdict, rooms, inTheWay }: ClosingReport) {
  if (verdict !== 'open') return 1
  const stepOf = (foldLineIds: readonly string[]) => {
    const moved = steps.flatMap((step, index) => (step.foldLineIds.some((id) => foldLineIds.includes(id)) ? [index] : []))
    return moved.length > 0 ? moved[moved.length - 1] : steps.length - 1
  }
  const stops = inTheWay.length > 0 ? inTheWay.map(({ foldLineIds }) => stepOf(foldLineIds) + 0.3) : [stepOf(rooms[0]?.spine?.foldLineIds ?? []) + 0.9]
  return Math.min(...stops) / steps.length
}

/** The leather shut this far, or null when it is shut as drawn. What lies open is worked out again only while a flap on it moves. */
function opener(opening: Opening, temper: number | null) {
  let flat: { flapsAt: number; leather: OpenedLeather } | null = null
  return (closed: number): OpenedLeather | null => {
    const { roll: plan, steps } = opening
    if (!plan || temper === null) return closed >= 1 ? null : lying(opening, closed)
    const through = closed * steps.length
    const flapsAt = Math.min(through, plan.flapSteps)
    if (flat?.flapsAt !== flapsAt) flat = { flapsAt, leather: lying(opening, flapsAt / steps.length) }
    return { ...flat.leather, roll: { plan, closed: Math.max(0, through - flapsAt) / plan.stepCount, temper, flapsAt } }
  }
}

function lying(opening: Opening, closed: number): OpenedLeather {
  const { foldLines, placements, releasedJoinIds } = opening.at(closed)
  return { foldLines, placements, releasedJoinIds }
}

export type OpenClose = ReturnType<typeof useOpening>

const SHUT: OpeningPosition = { closed: 1, isPlaying: false, reach: 1 }

/** Follows the slider. Only for what has to be drawn again with every move of it. */
export function useOpeningPosition({ opening, player }: OpenClose): OpeningPosition {
  const position = useSyncExternalStore(player.subscribe, player.position)
  return opening ? position : SHUT
}

export function useIsOpened({ opening, player }: OpenClose) {
  return useSyncExternalStore(player.subscribe, () => opening !== null && player.position().closed < 1)
}
