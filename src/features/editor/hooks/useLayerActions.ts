import type { Dispatch, SetStateAction } from 'react'
import { uid } from '../cad/cad-geometry'
import type {
  DimensionLine,
  HardwareMarker,
  Layer,
  ParametricConstraint,
  Shape,
  SketchGroup,
} from '../cad/cad-types'
import { copyDimensions } from '../ops/dimension-links'
import { newLayerName } from '../editor-utils'

type UseLayerActionsParams = {
  activeLayer: Layer | null
  layers: Layer[]
  shapes: Shape[]
  selectedShapeIdSet: Set<string>
  setLayers: Dispatch<SetStateAction<Layer[]>>
  setActiveLayerId: Dispatch<SetStateAction<string>>
  setShapes: Dispatch<SetStateAction<Shape[]>>
  setSketchGroups: Dispatch<SetStateAction<SketchGroup[]>>
  setHardwareMarkers: Dispatch<SetStateAction<HardwareMarker[]>>
  setDimensionLines: Dispatch<SetStateAction<DimensionLine[]>>
  setConstraints: Dispatch<SetStateAction<ParametricConstraint[]>>
  setSelectedShapeIds: Dispatch<SetStateAction<string[]>>
  setStatus: Dispatch<SetStateAction<string>>
}

export function useLayerActions(params: UseLayerActionsParams) {
  const {
    activeLayer,
    layers,
    shapes,
    selectedShapeIdSet,
    setLayers,
    setActiveLayerId,
    setShapes,
    setSketchGroups,
    setHardwareMarkers,
    setDimensionLines,
    setConstraints,
    setSelectedShapeIds,
    setStatus,
  } = params

  const handleAddLayer = (): Layer => {
    const highest = layers.reduce(
      (maximum, layer, index) => Math.max(maximum, typeof layer.stackLevel === 'number' && Number.isFinite(layer.stackLevel) ? layer.stackLevel : index),
      -1,
    )
    const layer: Layer = { id: uid(), name: newLayerName(layers.length), visible: true, locked: false, stackLevel: highest + 1 }
    setLayers((previous) => [...previous, layer])
    setActiveLayerId(layer.id)
    setStatus('Layer added')
    return layer
  }

  const handleRenameLayer = (layerId: string, name: string) => {
    const nextName = name.trim()
    if (!nextName || layers.find((layer) => layer.id === layerId)?.name === nextName) return
    setLayers((previous) => previous.map((layer) => (layer.id === layerId ? { ...layer, name: nextName } : layer)))
    setStatus(`Renamed layer to "${nextName}"`)
  }

  const handleRenameActiveLayer = () => {
    if (!activeLayer) {
      setStatus('No active layer to rename')
      return
    }

    handleRenameLayer(activeLayer.id, window.prompt('Layer name', activeLayer.name) ?? '')
  }

  const handleToggleLayerVisibility = () => {
    if (!activeLayer) {
      setStatus('No active layer to update')
      return
    }

    setLayers((previous) =>
      previous.map((layer) =>
        layer.id === activeLayer.id
          ? {
              ...layer,
              visible: !layer.visible,
            }
          : layer,
      ),
    )
    setStatus(activeLayer.visible ? 'Active layer hidden' : 'Active layer shown')
  }

  const handleToggleLayerLock = () => {
    if (!activeLayer) {
      setStatus('No active layer to update')
      return
    }

    setLayers((previous) =>
      previous.map((layer) =>
        layer.id === activeLayer.id
          ? {
              ...layer,
              locked: !layer.locked,
            }
          : layer,
      ),
    )
    setStatus(activeLayer.locked ? 'Active layer unlocked' : 'Active layer locked')
  }

  const handleMoveLayer = (direction: -1 | 1) => {
    if (!activeLayer) {
      return
    }

    setLayers((previous) => {
      const index = previous.findIndex((layer) => layer.id === activeLayer.id)
      if (index < 0) {
        return previous
      }

      const target = index + direction
      if (target < 0 || target >= previous.length) {
        return previous
      }

      const next = [...previous]
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
    setStatus(direction < 0 ? 'Moved layer up' : 'Moved layer down')
  }

  const handleDeleteLayer = () => {
    if (!activeLayer) {
      setStatus('No active layer to delete')
      return
    }

    if (layers.length === 1) {
      setStatus('Cannot delete the last remaining layer')
      return
    }

    const activeIndex = layers.findIndex((layer) => layer.id === activeLayer.id)
    if (activeIndex < 0) {
      return
    }

    const fallbackLayer = layers[activeIndex > 0 ? activeIndex - 1 : 1]
    const deleteLayerId = activeLayer.id

    setLayers((previous) => previous.filter((layer) => layer.id !== deleteLayerId))
    setActiveLayerId(fallbackLayer.id)
    setShapes((previous) =>
      previous.map((shape) =>
        shape.layerId === deleteLayerId
          ? {
              ...shape,
              layerId: fallbackLayer.id,
            }
          : shape,
      ),
    )
    setSketchGroups((previous) =>
      previous.map((group) =>
        group.layerId === deleteLayerId
          ? {
              ...group,
              layerId: fallbackLayer.id,
            }
          : group,
      ),
    )
    setHardwareMarkers((previous) =>
      previous.map((marker) =>
        marker.layerId === deleteLayerId
          ? {
              ...marker,
              layerId: fallbackLayer.id,
            }
          : marker,
      ),
    )
    setConstraints((previous) =>
      previous.map((constraint) =>
        constraint.type === 'edge-offset' && constraint.referenceLayerId === deleteLayerId
          ? {
              ...constraint,
              referenceLayerId: fallbackLayer.id,
            }
          : constraint,
      ),
    )
    setStatus(`Deleted layer and moved its shapes to "${fallbackLayer.name}"`)
  }

  const handleActivateLayerOfSelectedShape = () => {
    if (selectedShapeIdSet.size === 0) {
      setStatus('Select a shape first to activate its layer')
      return
    }
    const firstSelectedId = selectedShapeIdSet.values().next().value
    const shape = shapes.find((entry) => entry.id === firstSelectedId)
    if (!shape) {
      setStatus('Could not resolve selection layer')
      return
    }
    const targetLayer = layers.find((layer) => layer.id === shape.layerId)
    if (!targetLayer) {
      setStatus('Selected shape references a missing layer')
      return
    }
    setActiveLayerId(targetLayer.id)
    setStatus(`Active layer set to "${targetLayer.name}"`)
  }

  const findLayerBelow = (referenceLayer: Layer | null): Layer | null => {
    if (!referenceLayer) return null
    const index = layers.findIndex((layer) => layer.id === referenceLayer.id)
    if (index < 0 || index + 1 >= layers.length) return null
    return layers[index + 1]
  }

  const retargetLayerContents = (sourceLayerId: string, targetLayerId: string) => {
    setShapes((previous) =>
      previous.map((shape) =>
        shape.layerId === sourceLayerId
          ? {
              ...shape,
              layerId: targetLayerId,
            }
          : shape,
      ),
    )
    setSketchGroups((previous) =>
      previous.map((group) =>
        group.layerId === sourceLayerId
          ? {
              ...group,
              layerId: targetLayerId,
            }
          : group,
      ),
    )
    setHardwareMarkers((previous) =>
      previous.map((marker) =>
        marker.layerId === sourceLayerId
          ? {
              ...marker,
              layerId: targetLayerId,
            }
          : marker,
      ),
    )
    setConstraints((previous) =>
      previous.map((constraint) =>
        constraint.type === 'edge-offset' && constraint.referenceLayerId === sourceLayerId
          ? {
              ...constraint,
              referenceLayerId: targetLayerId,
            }
          : constraint,
      ),
    )
  }

  const handleShowAllLayers = () => {
    if (layers.length === 0) {
      setStatus('No layers to show')
      return
    }

    setLayers((previous) => previous.map((layer) => ({ ...layer, visible: true })))
    setStatus('All layers shown')
  }

  const handleShowOnlyLayer = (layerId: string) => {
    const layer = layers.find((entry) => entry.id === layerId)
    if (!layer) return
    setLayers((previous) => previous.map((entry) => ({ ...entry, visible: entry.id === layerId })))
    setStatus(`Showing only "${layer.name}"`)
  }

  const handleHideOtherLayers = () => {
    if (activeLayer) handleShowOnlyLayer(activeLayer.id)
    else setStatus('No active layer to isolate')
  }

  const handleMergeLayerInto = (sourceLayerId: string, targetLayerId: string) => {
    const source = layers.find((layer) => layer.id === sourceLayerId)
    const target = layers.find((layer) => layer.id === targetLayerId)
    if (!source || !target || source === target) return
    if (source.locked || target.locked) {
      setStatus(`Unlock "${(source.locked ? source : target).name}" before merging`)
      return
    }
    retargetLayerContents(source.id, target.id)
    setLayers((previous) => previous.filter((layer) => layer.id !== source.id))
    if (activeLayer?.id === source.id) setActiveLayerId(target.id)
    setStatus(`Merged "${source.name}" into "${target.name}"`)
  }

  const handleMergeActiveLayerIntoBelow = () => {
    const targetLayer = findLayerBelow(activeLayer)
    if (!activeLayer || !targetLayer) {
      setStatus('No layer below the active one to merge into')
      return
    }
    handleMergeLayerInto(activeLayer.id, targetLayer.id)
  }

  const handleFlattenAllLayers = () => {
    if (layers.length < 2) {
      setStatus('Only one layer is present')
      return
    }

    const targetLayer = activeLayer ?? layers[0]
    if (!targetLayer) {
      setStatus('No layer to flatten into')
      return
    }

    const lockedLayer = layers.find((layer) => layer.locked)
    if (lockedLayer) {
      setStatus(`Unlock "${lockedLayer.name}" before flattening layers`)
      return
    }

    const targetLayerId = targetLayer.id
    setShapes((previous) =>
      previous.map((shape) =>
        shape.layerId === targetLayerId ? shape : { ...shape, layerId: targetLayerId },
      ),
    )
    setSketchGroups((previous) =>
      previous.map((group) =>
        group.layerId === targetLayerId ? group : { ...group, layerId: targetLayerId },
      ),
    )
    setHardwareMarkers((previous) =>
      previous.map((marker) =>
        marker.layerId === targetLayerId ? marker : { ...marker, layerId: targetLayerId },
      ),
    )
    setConstraints((previous) =>
      previous.map((constraint) =>
        constraint.type === 'edge-offset' && constraint.referenceLayerId !== targetLayerId
          ? {
              ...constraint,
              referenceLayerId: targetLayerId,
            }
          : constraint,
      ),
    )
    setLayers([{ ...targetLayer, visible: true, stackLevel: 0 }])
    setActiveLayerId(targetLayerId)
    setStatus(`Flattened ${layers.length} layers into "${targetLayer.name}"`)
  }

  const copySelectedTo = (layerId: string) => {
    const copyOf = new Map<string, string>()
    const copies = shapes.filter((shape) => selectedShapeIdSet.has(shape.id)).map((shape): Shape => {
      const id = uid()
      copyOf.set(shape.id, id)
      return { ...shape, id, layerId, groupId: undefined }
    })
    return { copies, copyOf }
  }

  const handleDuplicateSelectedShapesOnBelowLayer = () => {
    if (selectedShapeIdSet.size === 0) {
      setStatus('Select one or more shapes to duplicate')
      return
    }
    const targetLayer = findLayerBelow(activeLayer)
    if (!targetLayer) {
      setStatus('No layer below the active one to duplicate onto')
      return
    }
    const { copies, copyOf } = copySelectedTo(targetLayer.id)
    if (copies.length === 0) {
      setStatus('No shapes to duplicate')
      return
    }
    setShapes((previous) => [...previous, ...copies])
    setDimensionLines((previous) => [...previous, ...copyDimensions(previous, copyOf, { layerId: targetLayer.id })])
    setSelectedShapeIds(copies.map((shape) => shape.id))
    setActiveLayerId(targetLayer.id)
    setStatus(`Duplicated ${copies.length} shape${copies.length === 1 ? '' : 's'} to "${targetLayer.name}"`)
  }

  const handleMoveSelectedShapesToLayerBelow = () => {
    if (selectedShapeIdSet.size === 0) {
      setStatus('Select one or more shapes to move')
      return
    }
    const targetLayer = findLayerBelow(activeLayer)
    if (!targetLayer) {
      setStatus('No layer below the active one to move onto')
      return
    }
    setShapes((previous) =>
      previous.map((shape) =>
        selectedShapeIdSet.has(shape.id) ? { ...shape, layerId: targetLayer.id } : shape,
      ),
    )
    setStatus(`Moved ${selectedShapeIdSet.size} shape${selectedShapeIdSet.size === 1 ? '' : 's'} to "${targetLayer.name}"`)
  }

  const handleMoveSelectedShapesToActiveLayer = () => {
    if (!activeLayer) {
      setStatus('No active layer to move selection onto')
      return
    }
    if (selectedShapeIdSet.size === 0) {
      setStatus('Select one or more shapes to move')
      return
    }
    if (activeLayer.locked) {
      setStatus(`Unlock "${activeLayer.name}" before moving shapes onto it`)
      return
    }
    setShapes((previous) =>
      previous.map((shape) =>
        selectedShapeIdSet.has(shape.id) ? { ...shape, layerId: activeLayer.id } : shape,
      ),
    )
    setStatus(`Moved ${selectedShapeIdSet.size} shape${selectedShapeIdSet.size === 1 ? '' : 's'} to "${activeLayer.name}"`)
  }

  const putSelectionOn = (target: Layer, copy: boolean) => {
    if (selectedShapeIdSet.size === 0) {
      setStatus(`Select one or more shapes to ${copy ? 'copy' : 'move'}`)
      return
    }
    if (target.locked) {
      setStatus(`Unlock "${target.name}" first`)
      return
    }
    const count = selectedShapeIdSet.size
    const amount = `${count} shape${count === 1 ? '' : 's'}`
    if (!copy) {
      setShapes((previous) => previous.map((shape) => (selectedShapeIdSet.has(shape.id) ? { ...shape, layerId: target.id } : shape)))
      setStatus(`Moved ${amount} to "${target.name}"`)
      return
    }
    const { copies, copyOf } = copySelectedTo(target.id)
    setShapes((previous) => [...previous, ...copies])
    setDimensionLines((previous) => [...previous, ...copyDimensions(previous, copyOf, { layerId: target.id })])
    setSelectedShapeIds(copies.map((shape) => shape.id))
    setStatus(`Copied ${amount} to "${target.name}"`)
  }

  const handlePutSelectionOnLayer = (layerId: string, copy: boolean) => {
    const target = layers.find((layer) => layer.id === layerId)
    if (target) putSelectionOn(target, copy)
    else setStatus('Target layer not found')
  }

  const handleMoveSelectedShapesToLayer = (targetLayerId: string) => handlePutSelectionOnLayer(targetLayerId, false)

  const handlePutSelectionOnNewLayer = (copy: boolean) => {
    if (selectedShapeIdSet.size === 0) {
      setStatus(`Select one or more shapes to ${copy ? 'copy' : 'move'}`)
      return
    }
    putSelectionOn(handleAddLayer(), copy)
  }

  const handleMoveSelectedShapesToAnotherLayer = () => {
    if (selectedShapeIdSet.size === 0) {
      setStatus('Select one or more shapes to move')
      return
    }
    const candidates = layers.filter((layer) => layer.id !== activeLayer?.id)
    if (candidates.length === 0) {
      setStatus('No other layer available as a move target')
      return
    }
    const promptLines = [
      'Move selected shapes to which layer? Type the layer name:',
      ...candidates.map((layer) => `- ${layer.name}`),
    ]
    const raw = window.prompt(promptLines.join('\n'), candidates[0].name)?.trim()
    if (!raw) {
      setStatus('Move cancelled')
      return
    }
    const target = candidates.find((layer) => layer.name === raw)
    if (!target) {
      setStatus(`No layer named "${raw}"`)
      return
    }
    handleMoveSelectedShapesToLayer(target.id)
  }

  const handleSelectLayerShapes = (layerId: string) => {
    const layer = layers.find((entry) => entry.id === layerId)
    if (!layer) return
    const ids = shapes.filter((shape) => shape.layerId === layerId).map((shape) => shape.id)
    setSelectedShapeIds(ids)
    setStatus(ids.length === 0 ? `"${layer.name}" is empty` : `Selected ${ids.length} shape${ids.length === 1 ? '' : 's'} on "${layer.name}"`)
  }

  const handleHighlightShapesOnCurrentLayer = () => {
    if (activeLayer) handleSelectLayerShapes(activeLayer.id)
    else setStatus('No active layer to highlight')
  }

  const handleSetLayerIgnored = (layerId: string, ignored: boolean) => {
    const layer = layers.find((entry) => entry.id === layerId)
    if (!layer) return
    setLayers((previous) => previous.map((entry) => (entry.id === layerId ? { ...entry, ignored } : entry)))
    if (ignored) {
      const onLayer = new Set(shapes.filter((shape) => shape.layerId === layerId).map((shape) => shape.id))
      setSelectedShapeIds((previous) => previous.filter((id) => !onLayer.has(id)))
    }
    setStatus(ignored ? `"${layer.name}" stays in view but cannot be picked or snapped to` : `"${layer.name}" can be picked and snapped to again`)
  }

  const handleToggleLayerIgnored = () => {
    if (activeLayer) handleSetLayerIgnored(activeLayer.id, activeLayer.ignored !== true)
    else setStatus('No active layer to ignore')
  }

  const handleSetLayerIndependent = (layerId: string, independent: boolean) => {
    const layer = layers.find((entry) => entry.id === layerId)
    if (!layer) return
    setLayers((previous) => previous.map((entry) => (entry.id === layerId ? { ...entry, independent } : entry)))
    setStatus(
      independent
        ? `Layer "${layer.name}" stands alone: it does not snap to or follow other layers`
        : `Layer "${layer.name}" snaps to and follows other layers again`,
    )
  }

  const handleToggleIndependentLayer = () => {
    if (activeLayer) handleSetLayerIndependent(activeLayer.id, activeLayer.independent !== true)
    else setStatus('No active layer to toggle')
  }

  return {
    handleAddLayer,
    handleRenameLayer,
    handleRenameActiveLayer,
    handleToggleLayerVisibility,
    handleToggleLayerLock,
    handleMoveLayer,
    handleDeleteLayer,
    handleShowAllLayers,
    handleHideOtherLayers,
    handleShowOnlyLayer,
    handleMergeLayerInto,
    handlePutSelectionOnLayer,
    handlePutSelectionOnNewLayer,
    handleSelectLayerShapes,
    handleSetLayerIgnored,
    handleSetLayerIndependent,
    handleMergeActiveLayerIntoBelow,
    handleFlattenAllLayers,
    handleActivateLayerOfSelectedShape,
    handleDuplicateSelectedShapesOnBelowLayer,
    handleMoveSelectedShapesToLayerBelow,
    handleMoveSelectedShapesToActiveLayer,
    handleMoveSelectedShapesToLayer,
    handleMoveSelectedShapesToAnotherLayer,
    handleHighlightShapesOnCurrentLayer,
    handleToggleLayerIgnored,
    handleToggleIndependentLayer,
  }
}
