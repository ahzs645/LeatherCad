import { useCallback } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import type { FaceJoin, HardwareMarker } from '../cad/cad-types'
import { updateMarker } from '../ops/hardware-ops'
import { useOptionalEditorDocumentApi } from '../state/providers/EditorDocumentStateProvider'

const NO_JOINS: FaceJoin[] = []

type UseHardwareMarkerActionsParams = {
  selectedHardwareMarker: HardwareMarker | null
  setHardwareMarkers: Dispatch<SetStateAction<HardwareMarker[]>>
  setSelectedHardwareMarkerId: Dispatch<SetStateAction<string | null>>
  setStatus: Dispatch<SetStateAction<string>>
}

export function useHardwareMarkerActions(params: UseHardwareMarkerActionsParams) {
  const { selectedHardwareMarker, setHardwareMarkers, setSelectedHardwareMarkerId, setStatus } = params

  const faceJoins = useOptionalEditorDocumentApi()?.state.faceJoins ?? NO_JOINS

  const handleDeleteSelectedHardwareMarker = useCallback(() => {
    if (!selectedHardwareMarker) {
      setStatus('No hardware marker selected')
      return
    }

    const markerId = selectedHardwareMarker.id
    setHardwareMarkers((previous) => previous.filter((marker) => marker.id !== markerId))
    setSelectedHardwareMarkerId(null)
    setStatus('Deleted hardware marker')
  }, [selectedHardwareMarker, setHardwareMarkers, setSelectedHardwareMarkerId, setStatus])

  const handleUpdateSelectedHardwareMarker = useCallback(
    (patch: Partial<HardwareMarker>) => {
      if (!selectedHardwareMarker) {
        return
      }

      setHardwareMarkers((previous) => updateMarker(previous, faceJoins, selectedHardwareMarker.id, patch))
    },
    [faceJoins, selectedHardwareMarker, setHardwareMarkers],
  )

  return {
    handleDeleteSelectedHardwareMarker,
    handleUpdateSelectedHardwareMarker,
  }
}
