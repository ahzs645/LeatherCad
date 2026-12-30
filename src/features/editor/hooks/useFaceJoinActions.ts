import { faceJoinLetter, faceJoinName } from '../assembly/face-join-spots'
import { suggestFaceJoins } from '../assembly/face-join-suggestions'
import { uid } from '../cad/cad-geometry'
import type { FaceJoin } from '../cad/cad-types'
import { updateFaceJoin, type FaceJoinPatch } from '../ops/face-join-ops'
import { getPatternPieceChain, resolvePatternPieceChains } from '../ops/pattern-piece-ops'
import { useOptionalEditorDocumentApi } from '../state/providers/EditorDocumentStateProvider'
import { useOptionalEditorSelection } from '../state/providers/EditorSelectionStateProvider'
import { useOptionalEditorUIApi } from '../state/providers/EditorUIStateProvider'

/** The joins of pieces to faces, with what the ribbon, the tool bar and the phone do to them. */
export function useFaceJoinActions() {
  const documentApi = useOptionalEditorDocumentApi()
  const selection = useOptionalEditorSelection()
  const setStatus = useOptionalEditorUIApi()?.actions.setStatus
  const faceJoins = documentApi?.state.faceJoins ?? []
  const nameOf = (id: string) => documentApi?.state.patternPieces.find((piece) => piece.id === id)?.name ?? id
  const listed = faceJoins.map((join, index) => ({ join, letter: faceJoinLetter(index), name: faceJoinName(join, nameOf) }))

  const select = (id: string | null) => {
    // Letting go of the shapes lets go of the seam too, so that comes first.
    selection?.actions.setSelectedShapeIds([])
    selection?.actions.setSelectedStitchHoleId(null)
    selection?.actions.setSelectedHardwareMarkerId(null)
    selection?.actions.setSelectedSeamId(id)
  }

  return {
    listed,
    selected: listed.find(({ join }) => join.id === selection?.state.selectedSeamId) ?? null,
    nameOf,
    select,
    update: (id: string, patch: FaceJoinPatch) => documentApi?.actions.setFaceJoins((previous) => updateFaceJoin(previous, id, patch)),
    remove: (id: string) => {
      const gone = listed.find(({ join }) => join.id === id)
      if (!gone) return
      documentApi?.actions.setFaceJoins((previous) => previous.filter((join) => join.id !== id))
      select(null)
      setStatus?.(`Join ${gone.letter} deleted: ${gone.name}. The holes stay.`)
    },
    /** Join every piece whose stitch holes lie hole on hole with those of a larger one. */
    find: () => {
      if (!documentApi) return
      const { patternPieces, shapes, lineTypes, stitchHoles, seamConnections } = documentApi.state
      const { byShapeId } = resolvePatternPieceChains(shapes, lineTypes)
      const outlines = new Map(patternPieces.flatMap((piece) => {
        const chain = getPatternPieceChain(piece, byShapeId)
        return chain ? [[piece.id, chain.polygon] as const] : []
      }))
      const found = suggestFaceJoins({ patternPieces, shapes, lineTypes, stitchHoles, seamConnections, faceJoins, outlines })
        .map((join): FaceJoin => ({ ...join, id: uid() }))
      if (found.length === 0) {
        setStatus?.(stitchHoles.length === 0
          ? 'No stitch holes to go by. Punch them first, or join the pieces with Sew onto a face.'
          : 'No other piece has stitch holes that lie on those of a larger one. Join them with Sew onto a face.')
        return
      }
      documentApi.actions.setFaceJoins((previous) => [...previous, ...found])
      select(found[0].id)
      const names = found.map((join) => faceJoinName(join, nameOf)).join(', ')
      setStatus?.(`Joined by their holes: ${names}. All lie on the front; pick one to put it on the back.`)
    },
  }
}
