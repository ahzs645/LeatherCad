import type { HardwareMarker } from '../cad/cad-types'
import { updateMarker } from '../ops/hardware-ops'
import { isPart } from '../ops/hardware-parts'
import { useOptionalEditorDocumentApi } from '../state/providers/EditorDocumentStateProvider'
import { useOptionalEditorSelection } from '../state/providers/EditorSelectionStateProvider'

/** The marker picked on the drawing, when it has a size to set here. */
export function useSelectedPart() {
  const documentApi = useOptionalEditorDocumentApi()
  const id = useOptionalEditorSelection()?.state.selectedHardwareMarkerId
  const marker = documentApi?.state.hardwareMarkers.find((entry) => entry.id === id)
  if (!documentApi || !marker || !isPart(marker.kind)) return null
  const { faceJoins } = documentApi.state
  return {
    marker,
    joinId: faceJoins.find((join) => join.kind === 'fixing' && (join.markerId === marker.id || join.ontoMarkerId === marker.id))?.id ?? null,
    update: (patch: Partial<HardwareMarker>) => documentApi.actions.setHardwareMarkers((previous) => updateMarker(previous, faceJoins, marker.id, patch)),
  }
}
