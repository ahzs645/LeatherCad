import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { FoldInstructionNode, FoldLine, PatternPiece, PiecePlacement3D, SeamConnection } from '../cad/cad-types'
import type { ResolvedFaceJoin } from '../assembly/face-join-spots'
import { foldLinesForPiece } from '../three/assembled-fold-regions'
import { findOpening } from '../three/opening'
import type { PieceMeshData } from '../three/piece-mesh-data'
import type { OpenedLeather } from '../three/three-bridge-types'

const STEP_MS = 1100
const eased = (share: number) => share * share * (3 - 2 * share)
const prefersStill = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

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
}) {
  const { enabled, patternPieces, pieceMeshes, foldLines, piecePlacements3d, seamConnections, faceJoins, timeline } = params
  const [closed, setClosed] = useState(1)
  const [isPlaying, setIsPlaying] = useState(false)
  const frame = useRef(0)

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

  const opened = useMemo<OpenedLeather | null>(() => {
    if (!opening || closed >= 1) return null
    const { foldLines: turned, placements } = opening.at(closed)
    return { foldLines: turned, placements, releasedJoinIds: opening.releasedJoinIds }
  }, [closed, opening])

  const stop = useCallback(() => {
    cancelAnimationFrame(frame.current)
    setIsPlaying(false)
  }, [])
  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  const setBySlider = useCallback((next: number) => {
    stop()
    setClosed(next)
  }, [stop])

  const stepCount = opening?.steps.length ?? 0
  const play = () => {
    if (isPlaying) return stop()
    const opens = closed >= 1
    const goal = opens ? 0 : 1
    if (prefersStill()) return setClosed(goal)
    setIsPlaying(true)
    let through = closed * stepCount
    let before = performance.now()
    const tick = (now: number) => {
      // A slow frame slows the leather down; it does not make it jump.
      through += (opens ? -1 : 1) * Math.min(now - before, 100) / STEP_MS
      before = now
      if (opens ? through <= 0 : through >= stepCount) {
        setClosed(goal)
        setIsPlaying(false)
        return
      }
      const step = Math.floor(through)
      setClosed((step + eased(through - step)) / stepCount)
      frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }

  return { opening, opened, closed: opening ? closed : 1, setClosed: setBySlider, isPlaying: isPlaying && opening !== null, play }
}
