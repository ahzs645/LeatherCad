import type { Dispatch, SetStateAction } from 'react'
import { uid } from '../cad/cad-geometry'
import type {
  DimensionLine,
  HardwareMarker,
  Layer,
  PatternPiece,
  PieceGrainline,
  PieceLabel,
  PiecePlacementLabel,
  PieceNotch,
  PieceSeamAllowance,
  Shape,
  SketchGroup,
  StitchHole,
} from '../cad/cad-types'
import { normalizeStitchHoleSequences } from '../ops/stitch-hole-ops'
import { computeBoundsFromShapes, translateShape } from '../ops/pattern-ops'
import { SUB_SKETCH_COPY_OFFSET_MM } from '../editor-constants'
import { copyDimensions } from '../ops/dimension-links'
import { newSketchGroupName } from '../editor-utils'
import { clonePatternPieceSelection } from '../ops/pattern-piece-ops'
import { copyFaceJoins } from '../ops/face-join-ops'
import { useOptionalEditorDocumentApi } from '../state/providers/EditorDocumentStateProvider'

type SketchLinkMode = NonNullable<SketchGroup['linkMode']>

type UseSketchGroupActionsParams = {
  activeLayer: Layer | null
  activeSketchGroup: SketchGroup | null
  selectedShapeIdSet: Set<string>
  sketchGroups: SketchGroup[]
  shapes: Shape[]
  stitchHoles: StitchHole[]
  patternPieces: PatternPiece[]
  pieceGrainlines: PieceGrainline[]
  pieceLabels: PieceLabel[]
  piecePlacementLabels: PiecePlacementLabel[]
  seamAllowances: PieceSeamAllowance[]
  pieceNotches: PieceNotch[]
  hardwareMarkers: HardwareMarker[]
  setSketchGroups: Dispatch<SetStateAction<SketchGroup[]>>
  setShapes: Dispatch<SetStateAction<Shape[]>>
  setStitchHoles: Dispatch<SetStateAction<StitchHole[]>>
  setPatternPieces: Dispatch<SetStateAction<PatternPiece[]>>
  setPieceGrainlines: Dispatch<SetStateAction<PieceGrainline[]>>
  setPieceLabels: Dispatch<SetStateAction<PieceLabel[]>>
  setPiecePlacementLabels: Dispatch<SetStateAction<PiecePlacementLabel[]>>
  setSeamAllowances: Dispatch<SetStateAction<PieceSeamAllowance[]>>
  setPieceNotches: Dispatch<SetStateAction<PieceNotch[]>>
  setHardwareMarkers: Dispatch<SetStateAction<HardwareMarker[]>>
  setDimensionLines: Dispatch<SetStateAction<DimensionLine[]>>
  setSelectedShapeIds: Dispatch<SetStateAction<string[]>>
  setActiveSketchGroupId: Dispatch<SetStateAction<string | null>>
  setLayers: Dispatch<SetStateAction<Layer[]>>
  setStatus: Dispatch<SetStateAction<string>>
}

function sanitizeSketchLinkMode(value: SketchGroup['linkMode']): SketchLinkMode {
  if (value === 'mirror-x' || value === 'mirror-y' || value === 'copy') {
    return value
  }
  return 'copy'
}

function sanitizeSketchLinkOffset(value: number | undefined) {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

export function useSketchGroupActions(params: UseSketchGroupActionsParams) {
  const {
    activeLayer,
    activeSketchGroup,
    selectedShapeIdSet,
    sketchGroups,
    shapes,
    stitchHoles,
    patternPieces,
    pieceGrainlines,
    pieceLabels,
    piecePlacementLabels,
    seamAllowances,
    pieceNotches,
    hardwareMarkers,
    setSketchGroups,
    setShapes,
    setStitchHoles,
    setPatternPieces,
    setPieceGrainlines,
    setPieceLabels,
    setPiecePlacementLabels,
    setSeamAllowances,
    setPieceNotches,
    setHardwareMarkers,
    setDimensionLines,
    setSelectedShapeIds,
    setActiveSketchGroupId,
    setLayers,
    setStatus,
  } = params
  const documentApi = useOptionalEditorDocumentApi()

  const handleCreateSketchGroupFromSelection = () => {
    if (selectedShapeIdSet.size === 0) {
      setStatus('Select one or more shapes to create a sub-sketch')
      return
    }

    if (!activeLayer) {
      setStatus('No active layer for sub-sketch creation')
      return
    }

    const nextGroupId = uid()
    const nextGroup: SketchGroup = {
      id: nextGroupId,
      name: newSketchGroupName(sketchGroups.length),
      layerId: activeLayer.id,
      visible: true,
      locked: false,
    }

    setSketchGroups((previous) => [...previous, nextGroup])
    setShapes((previous) =>
      previous.map((shape) =>
        selectedShapeIdSet.has(shape.id)
          ? {
              ...shape,
              groupId: nextGroupId,
            }
          : shape,
      ),
    )
    setActiveSketchGroupId(nextGroupId)
    setStatus(`Created sub-sketch "${nextGroup.name}"`)
  }

  const handleCreateLinkedSketchGroup = (mode: SketchLinkMode) => {
    if (!activeSketchGroup) {
      setStatus('Set an active sub-sketch to use as the base')
      return
    }

    if (!activeLayer) {
      setStatus('No active layer for linked sub-sketch creation')
      return
    }

    const sourceShapes = shapes.filter((shape) => shape.groupId === activeSketchGroup.id)
    if (sourceShapes.length === 0) {
      setStatus('Active sub-sketch has no source shapes to link')
      return
    }

    const sourceBounds = computeBoundsFromShapes(sourceShapes)
    const targetLayerBounds = computeBoundsFromShapes(shapes.filter((shape) => shape.layerId === activeLayer.id))

    let linkOffsetX = 0
    let linkOffsetY = 0

    if (mode === 'copy') {
      linkOffsetX = SUB_SKETCH_COPY_OFFSET_MM
      linkOffsetY = SUB_SKETCH_COPY_OFFSET_MM
    } else if (sourceBounds) {
      const sourceCenterX = (sourceBounds.minX + sourceBounds.maxX) / 2
      const sourceCenterY = (sourceBounds.minY + sourceBounds.maxY) / 2
      const targetCenterX = targetLayerBounds ? (targetLayerBounds.minX + targetLayerBounds.maxX) / 2 : 0
      const targetCenterY = targetLayerBounds ? (targetLayerBounds.minY + targetLayerBounds.maxY) / 2 : 0

      if (mode === 'mirror-x') {
        linkOffsetX = (targetCenterX - sourceCenterX) * 2
      }
      if (mode === 'mirror-y') {
        linkOffsetY = (targetCenterY - sourceCenterY) * 2
      }
    }

    const modeLabel = mode === 'copy' ? 'Link' : mode === 'mirror-x' ? 'Mirror X' : 'Mirror Y'
    const nextGroupId = uid()
    const nextGroup: SketchGroup = {
      id: nextGroupId,
      name: `${activeSketchGroup.name} ${modeLabel}`,
      layerId: activeLayer.id,
      visible: true,
      locked: false,
      baseGroupId: activeSketchGroup.id,
      linkMode: mode,
      linkOffsetX,
      linkOffsetY,
    }

    setSketchGroups((previous) => [...previous, nextGroup])
    setActiveSketchGroupId(nextGroupId)
    setStatus(`Created linked sub-sketch "${nextGroup.name}"`)
  }

  const handleRenameActiveSketchGroup = () => {
    if (!activeSketchGroup) {
      setStatus('No active sub-sketch to rename')
      return
    }

    const nextName = window.prompt('Sub-sketch name', activeSketchGroup.name)?.trim()
    if (!nextName) {
      return
    }

    setSketchGroups((previous) =>
      previous.map((group) =>
        group.id === activeSketchGroup.id
          ? {
              ...group,
              name: nextName,
            }
          : group,
      ),
    )
    setStatus(`Renamed sub-sketch to "${nextName}"`)
  }

  const handleToggleActiveSketchGroupVisibility = () => {
    if (!activeSketchGroup) {
      setStatus('No active sub-sketch to update')
      return
    }

    setSketchGroups((previous) =>
      previous.map((group) =>
        group.id === activeSketchGroup.id
          ? {
              ...group,
              visible: !group.visible,
            }
          : group,
      ),
    )
    setStatus(activeSketchGroup.visible ? 'Active sub-sketch hidden' : 'Active sub-sketch shown')
  }

  const handleToggleActiveSketchGroupLock = () => {
    if (!activeSketchGroup) {
      setStatus('No active sub-sketch to update')
      return
    }

    setSketchGroups((previous) =>
      previous.map((group) =>
        group.id === activeSketchGroup.id
          ? {
              ...group,
              locked: !group.locked,
            }
          : group,
      ),
    )
    setStatus(activeSketchGroup.locked ? 'Active sub-sketch unlocked' : 'Active sub-sketch locked')
  }

  const handleSetActiveSketchLink = (patch: {
    baseGroupId?: string | null
    linkMode?: SketchGroup['linkMode']
    linkOffsetX?: number
    linkOffsetY?: number
  }) => {
    if (!activeSketchGroup) {
      return
    }

    setSketchGroups((previous) =>
      previous.map((group) => {
        if (group.id !== activeSketchGroup.id) {
          return group
        }

        const nextBaseGroupIdCandidate = patch.baseGroupId !== undefined ? patch.baseGroupId : group.baseGroupId
        const nextBaseGroupId =
          typeof nextBaseGroupIdCandidate === 'string' &&
          nextBaseGroupIdCandidate.length > 0 &&
          nextBaseGroupIdCandidate !== group.id
            ? nextBaseGroupIdCandidate
            : undefined

        if (!nextBaseGroupId) {
          return {
            ...group,
            baseGroupId: undefined,
            linkMode: undefined,
            linkOffsetX: undefined,
            linkOffsetY: undefined,
          }
        }

        const nextLinkMode = sanitizeSketchLinkMode(patch.linkMode ?? group.linkMode)
        const nextOffsetX = sanitizeSketchLinkOffset(
          patch.linkOffsetX !== undefined ? patch.linkOffsetX : group.linkOffsetX,
        )
        const nextOffsetY = sanitizeSketchLinkOffset(
          patch.linkOffsetY !== undefined ? patch.linkOffsetY : group.linkOffsetY,
        )

        return {
          ...group,
          baseGroupId: nextBaseGroupId,
          linkMode: nextLinkMode,
          linkOffsetX: nextOffsetX,
          linkOffsetY: nextOffsetY,
        }
      }),
    )
  }

  const handleClearActiveSketchLink = () => {
    if (!activeSketchGroup?.baseGroupId) {
      return
    }

    setSketchGroups((previous) =>
      previous.map((group) =>
        group.id === activeSketchGroup.id
          ? {
              ...group,
              baseGroupId: undefined,
              linkMode: undefined,
              linkOffsetX: undefined,
              linkOffsetY: undefined,
            }
          : group,
      ),
    )
    setStatus('Removed base-sketch link from active sub-sketch')
  }

  const handleClearActiveSketchGroup = () => {
    setActiveSketchGroupId(null)
    setStatus('Active sub-sketch cleared')
  }

  const handleDeleteActiveSketchGroup = () => {
    if (!activeSketchGroup) {
      setStatus('No active sub-sketch to delete')
      return
    }

    const deleteGroupId = activeSketchGroup.id
    setSketchGroups((previous) =>
      previous
        .filter((group) => group.id !== deleteGroupId)
        .map((group) => group.parentId === deleteGroupId ? { ...group, parentId: activeSketchGroup.parentId } : group)
        .map((group) =>
          group.baseGroupId === deleteGroupId
            ? {
                ...group,
                baseGroupId: undefined,
                linkMode: undefined,
                linkOffsetX: undefined,
                linkOffsetY: undefined,
              }
            : group,
        ),
    )
    setShapes((previous) =>
      previous.map((shape) =>
        shape.groupId === deleteGroupId
          ? {
              ...shape,
              groupId: undefined,
            }
          : shape,
      ),
    )
    setHardwareMarkers((previous) =>
      previous.map((marker) =>
        marker.groupId === deleteGroupId
          ? {
              ...marker,
              groupId: undefined,
            }
          : marker,
      ),
    )
    setActiveSketchGroupId(null)
    setStatus('Deleted active sub-sketch')
  }

  const handleDuplicateActiveSketchGroup = () => {
    if (!activeSketchGroup) {
      setStatus('No active sub-sketch to place')
      return
    }

    const sourceShapes = shapes.filter((shape) => shape.groupId === activeSketchGroup.id)
    if (sourceShapes.length === 0) {
      setStatus('Active sub-sketch has no shapes to place')
      return
    }

    const shapeIdMap = new Map<string, string>()
    const duplicatedShapes = sourceShapes.map((shape) => {
      const nextId = uid()
      shapeIdMap.set(shape.id, nextId)
      return {
        ...translateShape(shape, SUB_SKETCH_COPY_OFFSET_MM, SUB_SKETCH_COPY_OFFSET_MM),
        id: nextId,
      }
    })
    const duplicatedShapeIds = new Set(duplicatedShapes.map((shape) => shape.id))
    const duplicatedHoles = stitchHoles
      .filter((hole) => shapeIdMap.has(hole.shapeId))
      .map((hole) => ({
        ...hole,
        id: uid(),
        shapeId: shapeIdMap.get(hole.shapeId) ?? hole.shapeId,
        point: {
          x: hole.point.x + SUB_SKETCH_COPY_OFFSET_MM,
          y: hole.point.y + SUB_SKETCH_COPY_OFFSET_MM,
        },
      }))
    const duplicatedPieceMetadata = clonePatternPieceSelection(
      patternPieces.filter((piece) => shapeIdMap.has(piece.boundaryShapeId)),
      pieceGrainlines,
      pieceLabels,
      piecePlacementLabels,
      seamAllowances,
      pieceNotches,
      shapeIdMap,
    )
    const copyOf = new Map(shapeIdMap)
    const copyId = (id: string) => {
      const next = uid()
      copyOf.set(id, next)
      return next
    }
    const sourceHardware = hardwareMarkers.filter((marker) => marker.groupId === activeSketchGroup.id)
    const duplicatedHardware = sourceHardware
      .map((marker) => ({
        ...marker,
        id: copyId(marker.id),
        point: {
          x: marker.point.x + SUB_SKETCH_COPY_OFFSET_MM,
          y: marker.point.y + SUB_SKETCH_COPY_OFFSET_MM,
        },
      }))

    const duplicatedJoins = copyFaceJoins(
      documentApi?.state.faceJoins ?? [], duplicatedPieceMetadata.pieceIds, shapeIdMap,
      new Map(sourceHardware.map((marker, index) => [marker.id, duplicatedHardware[index].id])),
    )

    setShapes((previous) => [...previous, ...duplicatedShapes])
    setStitchHoles((previous) => normalizeStitchHoleSequences([...previous, ...duplicatedHoles]))
    setPatternPieces((previous) => [...previous, ...duplicatedPieceMetadata.patternPieces])
    setPieceGrainlines((previous) => [...previous, ...duplicatedPieceMetadata.pieceGrainlines])
    setPieceLabels((previous) => [...previous, ...duplicatedPieceMetadata.pieceLabels])
    setPiecePlacementLabels((previous) => [...previous, ...duplicatedPieceMetadata.piecePlacementLabels])
    setSeamAllowances((previous) => [...previous, ...duplicatedPieceMetadata.seamAllowances])
    setPieceNotches((previous) => [...previous, ...duplicatedPieceMetadata.pieceNotches])
    setHardwareMarkers((previous) => [...previous, ...duplicatedHardware])
    if (duplicatedJoins.length > 0) documentApi?.actions.setFaceJoins((previous) => [...previous, ...duplicatedJoins])
    setDimensionLines((previous) => [
      ...previous,
      ...copyDimensions(previous, copyOf, { place: (point) => ({ x: point.x + SUB_SKETCH_COPY_OFFSET_MM, y: point.y + SUB_SKETCH_COPY_OFFSET_MM }) }),
    ])
    setSelectedShapeIds(Array.from(duplicatedShapeIds))
    setStatus(`Placed ${duplicatedShapes.length} copied sub-sketch shape${duplicatedShapes.length === 1 ? '' : 's'}`)
  }

  const handleSetActiveLayerAnnotation = (value: string) => {
    if (!activeLayer) {
      return
    }
    setLayers((previous) =>
      previous.map((layer) =>
        layer.id === activeLayer.id
          ? {
              ...layer,
              annotation: value,
            }
          : layer,
      ),
    )
  }

  const handleSetActiveSketchAnnotation = (value: string) => {
    if (!activeSketchGroup) {
      return
    }
    setSketchGroups((previous) =>
      previous.map((group) =>
        group.id === activeSketchGroup.id
          ? {
              ...group,
              annotation: value,
            }
          : group,
      ),
    )
  }

  return {
    handleCreateSketchGroupFromSelection,
    handleCreateLinkedSketchGroup,
    handleRenameActiveSketchGroup,
    handleToggleActiveSketchGroupVisibility,
    handleToggleActiveSketchGroupLock,
    handleSetActiveSketchLink,
    handleClearActiveSketchLink,
    handleClearActiveSketchGroup,
    handleDeleteActiveSketchGroup,
    handleDuplicateActiveSketchGroup,
    handleSetActiveLayerAnnotation,
    handleSetActiveSketchAnnotation,
  }
}
