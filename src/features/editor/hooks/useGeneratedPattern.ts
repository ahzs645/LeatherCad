import { useMemo } from 'react'
import { generatedGroupOf } from '../ops/generated-groups'
import { readGeneratedPattern } from '../ops/generated-patterns'
import { useEditedGroupId } from '../ops/generator-session'
import { buildGroupAccess, isShapeLocked } from '../ops/shape-access'
import { useOptionalEditorDocumentApi } from '../state/providers/EditorDocumentStateProvider'
import { useOptionalEditorLayers } from '../state/providers/EditorLayerStateProvider'
import { useOptionalSelectedShapeIds } from '../state/providers/EditorSelectionStateProvider'

/** The pattern the generator window was opened on, and the one selected on the drawing. */
export function useGeneratedPattern() {
  const editedId = useEditedGroupId()
  const document = useOptionalEditorDocumentApi()?.state
  const layers = useOptionalEditorLayers()
  const selectedIds = useOptionalSelectedShapeIds()
  return useMemo(() => {
    if (!document) return { edited: null, locked: false, selected: null }
    const { shapes, sketchGroups, stitchHoles } = document
    const group = sketchGroups.find((entry) => entry.id === editedId)
    const edited = group ? readGeneratedPattern(group, shapes, stitchHoles) : null
    const access = buildGroupAccess(sketchGroups)
    const lockedLayers = new Set(layers?.filter((layer) => layer.locked).map((layer) => layer.id))
    const locked = edited !== null && shapes.some((shape) => edited.shapeIds.has(shape.id) && (isShapeLocked(shape, access) || lockedLayers.has(shape.layerId)))
    const picked = new Set(selectedIds)
    return { edited, locked, selected: generatedGroupOf(shapes.filter((shape) => picked.has(shape.id)), sketchGroups) }
  }, [document, editedId, layers, selectedIds])
}
