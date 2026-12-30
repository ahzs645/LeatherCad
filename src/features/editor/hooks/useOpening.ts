import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import type { FoldInstructionNode, FoldLine, PatternPiece, PiecePlacement3D, SeamConnection } from '../cad/cad-types'
import type { ResolvedFaceJoin } from '../assembly/face-join-spots'
import { foldLinesForPiece } from '../three/assembled-fold-regions'
import { findOpening, type Opening } from '../three/opening'
import type { PieceMeshData } from '../three/piece-mesh-data'
import type { OpenedLeather } from '../three/three-bridge-types'

const STEP_MS = 1100
const eased = (share: number) => share * share * (3 - 2 * share)
const prefersStill = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export type OpeningPosition = { closed: number; isPlaying: boolean }

/**
 * How far the piece is shut, kept outside React's state: the slider moves many
 * times a second, and only the slider and the model have anything to redraw.
 */
function createOpeningPlayer() {
  let position: OpeningPosition = { closed: 1, isPlaying: false }
  let frame = 0
  const listeners = new Set<() => void>()
  const set = (next: OpeningPosition) => {
    position = next
    for (const listener of listeners) listener()
  }
  const setClosed = (closed: number) => {
    cancelAnimationFrame(frame)
    set({ closed, isPlaying: false })
  }
  const play = (stepCount: number) => {
    if (position.isPlaying) return setClosed(position.closed)
    const opens = position.closed >= 1
    const goal = opens ? 0 : 1
    if (prefersStill()) return setClosed(goal)
    let through = position.closed * stepCount
    let before = performance.now()
    const tick = (now: number) => {
      // A slow frame slows the leather down; it does not make it jump.
      through += (opens ? -1 : 1) * Math.min(Math.max(now - before, 0), 100) / STEP_MS
      before = now
      if (opens ? through <= 0 : through >= stepCount) return setClosed(goal)
      const step = Math.floor(through)
      set({ closed: (step + eased(through - step)) / stepCount, isPlaying: true })
      frame = requestAnimationFrame(tick)
    }
    set({ ...position, isPlaying: true })
    frame = requestAnimationFrame(tick)
  }
  return {
    setClosed,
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
}) {
  const { enabled, patternPieces, pieceMeshes, foldLines, piecePlacements3d, seamConnections, faceJoins, timeline, temper } = params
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

  return useMemo(() => {
    const plan = temper === null ? null : opening?.roll
    let flat: OpenedLeather | null = null
    /** The leather shut this far, or null when it is shut as drawn. */
    const openedAt = (closed: number): OpenedLeather | null => {
      if (!opening) return null
      if (plan && temper !== null) {
        flat ??= lying(opening, 0)
        return { ...flat, roll: { plan, closed, temper } }
      }
      return closed >= 1 ? null : lying(opening, closed)
    }
    return { opening, player, openedAt, opened: () => openedAt(player.position().closed) }
  }, [opening, player, temper])
}

function lying(opening: Opening, closed: number): OpenedLeather {
  const { foldLines, placements } = opening.at(closed)
  return { foldLines, placements, releasedJoinIds: opening.releasedJoinIds }
}

export type OpenClose = ReturnType<typeof useOpening>

/** Follows the slider. Only for what has to be drawn again with every move of it. */
export function useOpeningPosition({ opening, player }: OpenClose): OpeningPosition {
  const position = useSyncExternalStore(player.subscribe, player.position)
  return opening ? position : { closed: 1, isPlaying: false }
}

export function useIsOpened({ opening, player }: OpenClose) {
  return useSyncExternalStore(player.subscribe, () => opening !== null && player.position().closed < 1)
}
