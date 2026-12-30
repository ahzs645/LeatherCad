import { useMemo } from 'react'

import type { Layer } from '../../cad/cad-types'
import { lockedShapeIds, PIECE_LISTS, type PieceList, type PieceWorkspace } from '../../ops/piece-change'
import type { PieceDocument } from '../../ops/piece-outline'
import { useOptionalEditorDocumentApi } from '../../state/providers/EditorDocumentStateProvider'

/** The parts of the document a piece is made of, and a way to change any of them in one step. */
export function usePieceWorkspace(layers: Layer[]): {
  workspace: PieceWorkspace | null
  applyDocument: (change: { before: PieceDocument; after: PieceDocument }) => void
} {
  const api = useOptionalEditorDocumentApi()
  const state = api?.state
  const workspace = useMemo(() => (state ? { document: state, lockedIds: lockedShapeIds(state.shapes, layers, state.sketchGroups) } : null), [state, layers])

  const applyDocument = ({ before, after }: { before: PieceDocument; after: PieceDocument }) => {
    if (!api) return
    const { actions } = api
    // Handed over as updaters, so locked lines stay protected like in any other edit.
    const set: { [List in PieceList]: (next: () => PieceDocument[List]) => void } = {
      shapes: actions.setShapes,
      stitchHoles: actions.setStitchHoles,
      foldLines: actions.setFoldLines,
      patternPieces: actions.setPatternPieces,
      pieceInterfaces: actions.setPieceInterfaces,
      pieceNotches: actions.setPieceNotches,
      piecePlacementLabels: actions.setPiecePlacementLabels,
      seamAllowances: actions.setSeamAllowances,
      seamConnections: actions.setSeamConnections,
      hardwareMarkers: actions.setHardwareMarkers,
      dimensionLines: actions.setDimensionLines,
    }
    const put = <List extends PieceList>(list: List) => {
      if (after[list] !== before[list]) set[list](() => after[list])
    }
    PIECE_LISTS.forEach(put)
  }
  return { workspace, applyDocument }
}
