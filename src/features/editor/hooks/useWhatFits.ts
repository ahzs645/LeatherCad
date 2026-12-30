import { useCallback, useMemo, useState } from 'react'
import type { FaceJoin, FoldLine, PatternPiece, PiecePlacement3D, PocketContent, SeamConnection, Shape, StitchHole, ThreePreviewSettings } from '../cad/cad-types'
import type { ResolvedFaceJoin } from '../assembly/face-join-spots'
import { MOST_OF_ONE } from '../fit/contents'
import { whatFits, type WhatFits } from '../fit/what-fits'
import type { PieceMeshData } from '../three/piece-mesh-data'

const NOTHING: PocketContent[] = []

/** The pockets of the project and what is in them. Worked out only while it is looked at. */
export function useWhatFits(params: {
  enabled: boolean
  patternPieces: PatternPiece[]
  pieceMeshes: PieceMeshData[]
  shapes: Shape[]
  stitchHoles: StitchHole[]
  foldLines: FoldLine[]
  piecePlacements3d: PiecePlacement3D[]
  seamConnections: SeamConnection[]
  faceJoins: FaceJoin[]
  resolvedJoins: ResolvedFaceJoin[]
  thicknessMm: number
  contents: PocketContent[] | undefined
  onSetThreePreviewSettings: (update: (previous: ThreePreviewSettings) => ThreePreviewSettings) => void
}) {
  const {
    enabled, patternPieces, pieceMeshes, shapes, stitchHoles, foldLines, piecePlacements3d, seamConnections, faceJoins, resolvedJoins, thicknessMm,
    contents = NOTHING, onSetThreePreviewSettings,
  } = params
  const [isOpen, setIsOpen] = useState(false)
  const wanted = enabled && (isOpen || contents.length > 0)
  const fits = useMemo<WhatFits | null>(() => (wanted
    ? whatFits({ patternPieces, pieceMeshes, shapes, stitchHoles, foldLines, piecePlacements3d, seamConnections, faceJoins, resolvedJoins, thicknessMm, contents })
    : null), [wanted, patternPieces, pieceMeshes, shapes, stitchHoles, foldLines, piecePlacements3d, seamConnections, faceJoins, resolvedJoins, thicknessMm, contents])

  const setCount = useCallback((pocketId: string, itemId: string, count: number) => {
    onSetThreePreviewSettings((previous) => {
      const next = Math.min(MOST_OF_ONE, Math.max(0, Math.round(count)))
      const kept = previous.contents ?? []
      const index = kept.findIndex((entry) => entry.pocketId === pocketId && entry.itemId === itemId)
      const list = index >= 0
        ? kept.flatMap((entry, at) => (at !== index ? [entry] : next > 0 ? [{ ...entry, count: next }] : []))
        : next > 0 ? [...kept, { pocketId, itemId, count: next }] : kept
      return { ...previous, contents: list.length > 0 ? list : undefined }
    })
  }, [onSetThreePreviewSettings])
  const setContents = useCallback((next: PocketContent[]) =>
    onSetThreePreviewSettings((previous) => ({ ...previous, contents: next.length > 0 ? next : undefined })), [onSetThreePreviewSettings])
  const filled = fits && fits.stacks.length > 0 ? fits : null

  return { enabled, fits, filled, contents, setCount, setContents, isOpen, setIsOpen }
}

export type WhatFitsState = ReturnType<typeof useWhatFits>
