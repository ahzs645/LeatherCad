import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { uid } from '../cad/cad-geometry'
import type { ResolvedFaceJoin } from '../assembly/face-join-spots'
import type { FoldLine, PatternPiece, PiecePlacement3D, SeamConnection } from '../cad/cad-types'
import { setSuggestedFolds } from '../ops/suggested-fold-store'
import { useEditorDocumentActions } from '../state/providers/EditorDocumentStateProvider'
import { foldLinesForPiece, pieceIsFolded } from '../three/assembled-fold-regions'
import { placeAtAngle } from '../three/close-seams'
import { closeSeamsInWorker } from '../three/close-seams-worker-solver'
import type { PieceMeshData } from '../three/piece-mesh-data'
import { describeSeamClosure } from '../three/seam-closure-text'
import { creasesOfPlacements, drawSuggestedFolds, suggestedFolds } from '../three/suggested-folds'
import { sayNow } from '../ops/fill-text'

/** Placing the pieces by the seams that join them, and shutting those seams. */
export function useSeamAssembly(params: {
  patternPieces: PatternPiece[]
  pieceMeshes: PieceMeshData[]
  seamConnections: SeamConnection[]
  /** Pieces laid on the faces of others. */
  faceJoins: ResolvedFaceJoin[]
  foldLines: FoldLine[]
  piecePlacements3d: PiecePlacement3D[]
  /** So a lining folded onto its panel stacks on it rather than into it. */
  thicknessMm: number
  onSetPiecePlacements3d: Dispatch<SetStateAction<PiecePlacement3D[]>>
}) {
  const {
    patternPieces, pieceMeshes, seamConnections, faceJoins, foldLines, piecePlacements3d, thicknessMm, onSetPiecePlacements3d,
  } = params
  const { setFoldLines } = useEditorDocumentActions()
  const [assemblyAngleDeg, setAssemblyAngleDeg] = useState(0)
  const [seamPlacementStatus, setSeamPlacementStatus] = useState<string | null>(null)
  /** What closing did, for as long as the pieces stay where it put them. */
  const [closed, setClosed] = useState<{ note: string; placements: PiecePlacement3D[] } | null>(null)
  const [isClosingSeams, setIsClosingSeams] = useState(false)
  const latestRun = useRef(0)

  const assembly = useMemo(() => {
    const drawnFolds = new Map<string, FoldLine[]>()
    const restingFolds = new Map<string, FoldLine[]>()
    for (const piece of patternPieces) {
      const mesh = pieceMeshes.find((entry) => entry.pieceId === piece.id)
      const folds = mesh ? foldLinesForPiece(piece, foldLines, mesh) : []
      if (mesh && folds.length > 0) (pieceIsFolded(piece, foldLines, mesh) ? drawnFolds : restingFolds).set(piece.id, folds)
    }
    return { pieceMeshes, seamConnections, thicknessMm, drawnFolds, restingFolds }
  }, [foldLines, patternPieces, pieceMeshes, seamConnections, thicknessMm])

  const assembled = useMemo(
    () => ({ patternPieces, pieceMeshes, piecePlacements3d, foldLines }),
    [foldLines, patternPieces, pieceMeshes, piecePlacements3d],
  )
  const undrawnFolds = useMemo(() => suggestedFolds(assembled), [assembled])

  const place = (placements: PiecePlacement3D[]) => {
    const placed = new Set(placements.map((entry) => entry.pieceId))
    onSetPiecePlacements3d((previous) => [...previous.filter((entry) => !placed.has(entry.pieceId)), ...placements])
  }

  /**
   * Place every piece from the seams that join them, instead of asking for six
   * numbers each. Angle 0 lays the pieces out flat and connected; raising it
   * rotates each piece about the seam it hangs from.
   */
  const handleSolvePlacementFromSeams = (angleDeg = assemblyAngleDeg) => {
    latestRun.current += 1
    setIsClosingSeams(false)
    const result = placeAtAngle(assembly, angleDeg, creasesOfPlacements(assembled))
    if (result.placements.length === 0) {
      setSeamPlacementStatus('No seams connect the visible pieces yet.')
      return
    }
    place(result.placements)

    const notes: string[] = [sayNow('Placed {count} piece(s) from seams', { count: result.placements.length })]
    if (result.unplacedPieceIds.length > 0) {
      notes.push(sayNow('{count} not reached by a seam', { count: result.unplacedPieceIds.length }))
    }
    if (result.skippedSeamIds.length > 0) {
      notes.push(sayNow('{count} seam(s) could not be resolved', { count: result.skippedSeamIds.length }))
    }
    setSeamPlacementStatus(notes.join(' · '))
  }

  const handleSetAssemblyAngle = (angleDeg: number) => {
    setAssemblyAngleDeg(angleDeg)
    handleSolvePlacementFromSeams(angleDeg)
  }

  /** Shut the seams, by creasing or curving the leather where placing will not. */
  const handleCloseSeams = async () => {
    latestRun.current += 1
    const run = latestRun.current
    setIsClosingSeams(true)
    try {
      const closure = await closeSeamsInWorker({ ...assembly, faceJoins, standing: piecePlacements3d })
      // Something newer moved the pieces while this was being worked out.
      if (run !== latestRun.current) {
        return
      }
      if (closure.placements.length === 0) {
        setSeamPlacementStatus('No seams or face joins connect the visible pieces yet.')
        return
      }
      setAssemblyAngleDeg(closure.angleDeg)
      place(closure.placements)
      if (closure.turnedFolds.length > 0) {
        const turned = new Map(closure.turnedFolds.map((fold) => [fold.id, fold]))
        setFoldLines((previous) => previous.map((fold) => turned.get(fold.id) ?? fold))
      }
      setSeamPlacementStatus(null)
      setClosed({
        placements: closure.placements,
        note: describeSeamClosure(closure, (pieceId) => patternPieces.find((piece) => piece.id === pieceId)?.name ?? pieceId),
      })
    } finally {
      if (run === latestRun.current) {
        setIsClosingSeams(false)
      }
    }
  }

  /** Both setters run in one event, so undo takes the whole of it back. */
  const handleDrawSuggestedFolds = () => {
    const next = drawSuggestedFolds(assembled, uid)
    setFoldLines(next.foldLines)
    onSetPiecePlacements3d(next.piecePlacements3d)
    setSeamPlacementStatus(null)
  }

  useEffect(() => {
    setSuggestedFolds(undrawnFolds)
    return () => setSuggestedFolds([])
  }, [undrawnFolds])

  return {
    assemblyAngleDeg,
    seamPlacementStatus,
    seamClosureNote: closed?.placements.every((placement) => piecePlacements3d.includes(placement)) ? closed.note : null,
    clearSeamPlacementStatus: useCallback(() => setSeamPlacementStatus(null), []),
    isClosingSeams,
    undrawnFoldCount: undrawnFolds.length,
    handleSolvePlacementFromSeams,
    handleSetAssemblyAngle,
    handleCloseSeams,
    handleDrawSuggestedFolds,
  }
}
