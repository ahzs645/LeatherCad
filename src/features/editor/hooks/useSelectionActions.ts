import { useCallback } from 'react'
import type { Dispatch, MutableRefObject, SetStateAction } from 'react'
import { uid } from '../cad/cad-geometry'
import type {
  DimensionLine,
  HardwareMarker,
  ParametricConstraint,
  PatternPiece,
  PiecePlacement3D,
  PieceGrainline,
  PieceLabel,
  PiecePlacementLabel,
  PieceNotch,
  PieceSeamAllowance,
  Point,
  SeamConnection,
  Shape,
  SketchGroup,
  StitchHole,
} from '../cad/cad-types'
import { CLIPBOARD_PASTE_OFFSET } from '../editor-constants'
import {
  copySelectionToClipboard,
  getSelectionCenter,
  groupSelection,
  moveSelectionByOneStep,
  moveSelectionToEdge,
  parseClipboardPayload,
  pasteClipboardPayload,
  rotatePointAround,
  scalePointFrom,
  serializeClipboardPayload,
  transformSelectedStitchHoles,
  translateSelection,
  ungroupSelection,
  type ClipboardPayload,
} from '../ops/shape-selection-ops'
import { rotateSelectionAround, scaleSelectionNonUniform } from '../ops/transform-ops'
import { safeLocalStorageGet, safeLocalStorageSet } from '../ops/safe-storage'
import { measuresOnly } from '../ops/dimension-links'
import { normalizeStitchHoleSequences } from '../ops/stitch-hole-ops'
import { joinsOnPieces } from '../ops/face-join-ops'
import { useOptionalEditorDocumentApi } from '../state/providers/EditorDocumentStateProvider'
import { useOptionalEditorSelection } from '../state/providers/EditorSelectionStateProvider'

const SYSTEM_CLIPBOARD_STORAGE_KEY = 'leathercraft-system-clipboard-v1'

type UseSelectionActionsParams = {
  selectedShapeIdSet: Set<string>
  selectedHardwareMarkerId: string | null
  shapes: Shape[]
  stitchHoles: StitchHole[]
  patternPieces: PatternPiece[]
  pieceGrainlines: PieceGrainline[]
  pieceLabels: PieceLabel[]
  piecePlacementLabels: PiecePlacementLabel[]
  seamAllowances: PieceSeamAllowance[]
  pieceNotches: PieceNotch[]
  dimensionLines: DimensionLine[]
  sketchGroups?: SketchGroup[]
  activeLayerId: string | null
  /** Layers that are only looked at: Select all leaves them out. */
  ignoredLayerIds?: ReadonlySet<string>
  customRotationPivot: Point | null
  clipboardPayload: ClipboardPayload | null
  pasteCountRef: MutableRefObject<number>
  setClipboardPayload: Dispatch<SetStateAction<ClipboardPayload | null>>
  setShapes: Dispatch<SetStateAction<Shape[]>>
  setStitchHoles: Dispatch<SetStateAction<StitchHole[]>>
  setPatternPieces: Dispatch<SetStateAction<PatternPiece[]>>
  setPieceGrainlines: Dispatch<SetStateAction<PieceGrainline[]>>
  setPieceLabels: Dispatch<SetStateAction<PieceLabel[]>>
  setPiecePlacementLabels: Dispatch<SetStateAction<PiecePlacementLabel[]>>
  setPiecePlacements3d: Dispatch<SetStateAction<PiecePlacement3D[]>>
  setSeamConnections: Dispatch<SetStateAction<SeamConnection[]>>
  setSeamAllowances: Dispatch<SetStateAction<PieceSeamAllowance[]>>
  setPieceNotches: Dispatch<SetStateAction<PieceNotch[]>>
  setConstraints: Dispatch<SetStateAction<ParametricConstraint[]>>
  setSketchGroups: Dispatch<SetStateAction<SketchGroup[]>>
  setSelectedShapeIds: Dispatch<SetStateAction<string[]>>
  setSelectedStitchHoleId: Dispatch<SetStateAction<string | null>>
  setSelectedHardwareMarkerId: Dispatch<SetStateAction<string | null>>
  setHardwareMarkers: Dispatch<SetStateAction<HardwareMarker[]>>
  setDimensionLines: Dispatch<SetStateAction<DimensionLine[]>>
  setStatus: Dispatch<SetStateAction<string>>
}

function getSelectedBoundaryPieceIds(selectedShapeIdSet: Set<string>, patternPieces: PatternPiece[]) {
  return new Set(
    patternPieces
      .filter((piece) => selectedShapeIdSet.has(piece.boundaryShapeId))
      .map((piece) => piece.id),
  )
}

export function useSelectionActions(params: UseSelectionActionsParams) {
  const {
    selectedShapeIdSet,
    selectedHardwareMarkerId,
    shapes,
    stitchHoles,
    patternPieces,
    pieceGrainlines,
    pieceLabels,
    piecePlacementLabels,
    seamAllowances,
    pieceNotches,
    dimensionLines,
    sketchGroups,
    activeLayerId,
  ignoredLayerIds,
    customRotationPivot,
    clipboardPayload,
    pasteCountRef,
    setClipboardPayload,
    setShapes,
    setStitchHoles,
    setPatternPieces,
    setPieceGrainlines,
    setPieceLabels,
    setPiecePlacementLabels,
    setPiecePlacements3d,
    setSeamConnections,
    setSeamAllowances,
    setPieceNotches,
    setConstraints,
    setSketchGroups,
    setSelectedShapeIds,
    setSelectedStitchHoleId,
    setSelectedHardwareMarkerId,
    setHardwareMarkers,
    setDimensionLines,
    setStatus,
  } = params

  const documentApi = useOptionalEditorDocumentApi()
  const faceJoins = documentApi?.state.faceJoins
  const hardwareMarkers = documentApi?.state.hardwareMarkers
  const lineTypes = documentApi?.state.lineTypes
  const setFaceJoins = documentApi?.actions.setFaceJoins
  const selection = useOptionalEditorSelection()
  const pickedJoinId = faceJoins?.find((join) => join.id === selection?.state.selectedSeamId)?.id
  const pickSeam = selection?.actions.setSelectedSeamId

  const writeClipboard = useCallback(async (payload: ClipboardPayload) => {
    const serialized = serializeClipboardPayload(payload)
    try {
      safeLocalStorageSet(SYSTEM_CLIPBOARD_STORAGE_KEY, serialized)
    } catch {
      // Ignore local storage failures.
    }

    if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
      return
    }

    try {
      await navigator.clipboard.writeText(serialized)
    } catch {
      // Permission or browser limitations should not block in-app clipboard.
    }
  }, [])

  const readClipboard = useCallback(async (): Promise<ClipboardPayload | null> => {
    if (navigator.clipboard && typeof navigator.clipboard.readText === 'function') {
      try {
        const raw = await navigator.clipboard.readText()
        const parsed = parseClipboardPayload(raw)
        if (parsed) {
          return parsed
        }
      } catch {
        // Continue with local fallback.
      }
    }

    try {
      const raw = safeLocalStorageGet(SYSTEM_CLIPBOARD_STORAGE_KEY)
      if (!raw) {
        return null
      }
      return parseClipboardPayload(raw)
    } catch {
      return null
    }
  }, [])

  const buildClipboardPayload = useCallback(
    () => ({
      ...copySelectionToClipboard(
        shapes,
        stitchHoles,
        patternPieces,
        pieceGrainlines,
        pieceLabels,
        piecePlacementLabels,
        seamAllowances,
        pieceNotches,
        selectedShapeIdSet,
        dimensionLines,
        sketchGroups,
      ),
      ...joinsOnPieces(getSelectedBoundaryPieceIds(selectedShapeIdSet, patternPieces), faceJoins ?? [],
        { patternPieces, shapes, hardwareMarkers: hardwareMarkers ?? [], lineTypes: lineTypes ?? [] }),
    }),
    [
      shapes,
      stitchHoles,
      patternPieces,
      pieceGrainlines,
      pieceLabels,
      piecePlacementLabels,
      seamAllowances,
      pieceNotches,
      selectedShapeIdSet,
      faceJoins,
      hardwareMarkers,
      lineTypes,
      dimensionLines,
      sketchGroups,
    ],
  )

  const handleCopySelection = useCallback(() => {
    if (selectedShapeIdSet.size === 0) {
      setStatus('No selected shapes to copy')
      return
    }
    const payload = buildClipboardPayload()
    setClipboardPayload(payload)
    void writeClipboard(payload)
    setStatus(`Copied ${payload.shapes.length} shape${payload.shapes.length === 1 ? '' : 's'} to clipboard`)
  }, [selectedShapeIdSet, buildClipboardPayload, setClipboardPayload, setStatus, writeClipboard])

  const handleDeleteSelection = useCallback(() => {
    if (selectedShapeIdSet.size === 0) {
      if (selectedHardwareMarkerId) {
        setHardwareMarkers((previous) => previous.filter((marker) => marker.id !== selectedHardwareMarkerId))
        setSelectedHardwareMarkerId(null)
        setStatus('Deleted selected hardware marker')
        return
      }
      if (pickedJoinId) {
        setFaceJoins?.((previous) => previous.filter((join) => join.id !== pickedJoinId))
        pickSeam?.(null)
        setStatus('Deleted the face join. The holes stay.')
        return
      }
      setStatus('No selected shapes to delete')
      return
    }

    const deleteCount = selectedShapeIdSet.size
    const deletedPieceIdSet = getSelectedBoundaryPieceIds(selectedShapeIdSet, patternPieces)

    setShapes((previous) => previous.filter((shape) => !selectedShapeIdSet.has(shape.id)))
    setStitchHoles((previous) => previous.filter((hole) => !selectedShapeIdSet.has(hole.shapeId)))
    setPatternPieces((previous) => previous.filter((piece) => !deletedPieceIdSet.has(piece.id)))
    setPieceGrainlines((previous) => previous.filter((entry) => !deletedPieceIdSet.has(entry.pieceId)))
    setPieceLabels((previous) => previous.filter((entry) => !deletedPieceIdSet.has(entry.pieceId)))
    setPiecePlacementLabels((previous) => previous.filter((entry) => !deletedPieceIdSet.has(entry.pieceId)))
    setPiecePlacements3d((previous) => previous.filter((entry) => !deletedPieceIdSet.has(entry.pieceId)))
    setSeamConnections((previous) =>
      previous.filter(
        (entry) => !deletedPieceIdSet.has(entry.from.pieceId) && !deletedPieceIdSet.has(entry.to.pieceId),
      ),
    )
    setSeamAllowances((previous) => previous.filter((entry) => !deletedPieceIdSet.has(entry.pieceId)))
    setPieceNotches((previous) => previous.filter((entry) => !deletedPieceIdSet.has(entry.pieceId)))
    setConstraints((previous) =>
      previous.filter((entry) => {
        if (selectedShapeIdSet.has(entry.shapeId)) {
          return false
        }
        return entry.type === 'edge-offset' ? true : !selectedShapeIdSet.has(entry.referenceShapeId)
      }),
    )
    setSelectedShapeIds([])
    setSelectedStitchHoleId(null)
    setSelectedHardwareMarkerId(null)
    setStatus(`Deleted ${deleteCount} selected shape${deleteCount === 1 ? '' : 's'}`)
  }, [
    selectedShapeIdSet,
    selectedHardwareMarkerId,
    patternPieces,
    setHardwareMarkers,
    setSelectedHardwareMarkerId,
    setStatus,
    setShapes,
    setStitchHoles,
    setPatternPieces,
    setPieceGrainlines,
    setPieceLabels,
    setPiecePlacementLabels,
    setPiecePlacements3d,
    setSeamConnections,
    setSeamAllowances,
    setPieceNotches,
    setConstraints,
    setSelectedShapeIds,
    setSelectedStitchHoleId,
    pickedJoinId,
    pickSeam,
    setFaceJoins,
  ])

  const handleCutSelection = useCallback(() => {
    if (selectedShapeIdSet.size === 0) {
      setStatus('No selected shapes to cut')
      return
    }

    const payload = buildClipboardPayload()
    setClipboardPayload(payload)
    void writeClipboard(payload)

    const deleteCount = selectedShapeIdSet.size
    const deletedPieceIdSet = getSelectedBoundaryPieceIds(selectedShapeIdSet, patternPieces)

    // They went onto the clipboard with their shapes.
    setDimensionLines((previous) => previous.filter((dim) => !measuresOnly(dim, selectedShapeIdSet)))
    setShapes((previous) => previous.filter((shape) => !selectedShapeIdSet.has(shape.id)))
    setStitchHoles((previous) => previous.filter((hole) => !selectedShapeIdSet.has(hole.shapeId)))
    setPatternPieces((previous) => previous.filter((piece) => !deletedPieceIdSet.has(piece.id)))
    setPieceGrainlines((previous) => previous.filter((entry) => !deletedPieceIdSet.has(entry.pieceId)))
    setPieceLabels((previous) => previous.filter((entry) => !deletedPieceIdSet.has(entry.pieceId)))
    setPiecePlacementLabels((previous) => previous.filter((entry) => !deletedPieceIdSet.has(entry.pieceId)))
    setPiecePlacements3d((previous) => previous.filter((entry) => !deletedPieceIdSet.has(entry.pieceId)))
    setSeamConnections((previous) =>
      previous.filter(
        (entry) => !deletedPieceIdSet.has(entry.from.pieceId) && !deletedPieceIdSet.has(entry.to.pieceId),
      ),
    )
    setSeamAllowances((previous) => previous.filter((entry) => !deletedPieceIdSet.has(entry.pieceId)))
    setPieceNotches((previous) => previous.filter((entry) => !deletedPieceIdSet.has(entry.pieceId)))
    setConstraints((previous) =>
      previous.filter((entry) => {
        if (selectedShapeIdSet.has(entry.shapeId)) {
          return false
        }
        return entry.type === 'edge-offset' ? true : !selectedShapeIdSet.has(entry.referenceShapeId)
      }),
    )
    setSelectedShapeIds([])
    setSelectedStitchHoleId(null)
    setSelectedHardwareMarkerId(null)
    setStatus(`Cut ${deleteCount} selected shape${deleteCount === 1 ? '' : 's'}`)
  }, [
    selectedShapeIdSet,
    patternPieces,
    buildClipboardPayload,
    setStatus,
    setClipboardPayload,
    writeClipboard,
    setShapes,
    setStitchHoles,
    setPatternPieces,
    setPieceGrainlines,
    setPieceLabels,
    setPiecePlacementLabels,
    setPiecePlacements3d,
    setSeamConnections,
    setSeamAllowances,
    setPieceNotches,
    setDimensionLines,
    setConstraints,
    setSelectedShapeIds,
    setSelectedStitchHoleId,
    setSelectedHardwareMarkerId,
  ])

  const appendPastedSelection = useCallback(
    (payload: ClipboardPayload, offset: { x: number; y: number }) => {
      const pasted = pasteClipboardPayload(payload, offset, activeLayerId)
      setShapes((previous) => [...previous, ...pasted.shapes])
      if (pasted.sketchGroups.length > 0) setSketchGroups((previous) => [...previous, ...pasted.sketchGroups])
      setStitchHoles((previous) => normalizeStitchHoleSequences([...previous, ...pasted.stitchHoles]))
      setPatternPieces((previous) => [...previous, ...pasted.patternPieces])
      setPieceGrainlines((previous) => [...previous, ...pasted.pieceGrainlines])
      setPieceLabels((previous) => [...previous, ...pasted.pieceLabels])
      setPiecePlacementLabels((previous) => [...previous, ...pasted.piecePlacementLabels])
      setSeamAllowances((previous) => [...previous, ...pasted.seamAllowances])
      setPieceNotches((previous) => [...previous, ...pasted.pieceNotches])
      if (pasted.hardwareMarkers.length > 0) setHardwareMarkers((previous) => [...previous, ...pasted.hardwareMarkers])
      if (pasted.faceJoins.length > 0) setFaceJoins?.((previous) => [...previous, ...pasted.faceJoins])
      setDimensionLines((previous) => [...previous, ...pasted.dimensionLines])
      setSelectedShapeIds(pasted.shapeIds)
      setSelectedStitchHoleId(null)
      return pasted
    },
    [
      activeLayerId,
      setShapes,
      setStitchHoles,
      setPatternPieces,
      setPieceGrainlines,
      setPieceLabels,
      setPiecePlacementLabels,
      setSeamAllowances,
      setPieceNotches,
      setHardwareMarkers,
      setFaceJoins,
      setDimensionLines,
      setSketchGroups,
      setSelectedShapeIds,
      setSelectedStitchHoleId,
    ],
  )

  const handlePasteClipboard = useCallback(async () => {
    let payload = clipboardPayload
    if (!payload || payload.shapes.length === 0) {
      payload = await readClipboard()
      if (payload) {
        setClipboardPayload(payload)
      }
    }

    if (!payload || payload.shapes.length === 0) {
      setStatus('Clipboard is empty')
      return
    }

    pasteCountRef.current += 1
    const offset = {
      x: CLIPBOARD_PASTE_OFFSET * pasteCountRef.current,
      y: CLIPBOARD_PASTE_OFFSET * pasteCountRef.current,
    }
    const pasted = appendPastedSelection(payload, offset)
    setStatus(`Pasted ${pasted.shapes.length} shape${pasted.shapes.length === 1 ? '' : 's'}`)
  }, [clipboardPayload, readClipboard, setClipboardPayload, pasteCountRef, appendPastedSelection, setStatus])

  const handleDuplicateSelection = useCallback(() => {
    if (selectedShapeIdSet.size === 0) {
      setStatus('No selected shapes to duplicate')
      return
    }

    const payload = buildClipboardPayload()
    setClipboardPayload(payload)
    void writeClipboard(payload)

    pasteCountRef.current += 1
    const offset = {
      x: CLIPBOARD_PASTE_OFFSET * pasteCountRef.current,
      y: CLIPBOARD_PASTE_OFFSET * pasteCountRef.current,
    }
    const pasted = appendPastedSelection(payload, offset)
    setStatus(`Duplicated ${pasted.shapes.length} shape${pasted.shapes.length === 1 ? '' : 's'}`)
  }, [
    selectedShapeIdSet,
    buildClipboardPayload,
    setClipboardPayload,
    writeClipboard,
    pasteCountRef,
    appendPastedSelection,
    setStatus,
  ])

  const handleMoveSelectionForward = () => {
    if (selectedShapeIdSet.size === 0) {
      setStatus('No selected shapes to reorder')
      return
    }
    setShapes((previous) => moveSelectionByOneStep(previous, selectedShapeIdSet, 'forward'))
    setStatus('Moved selected shapes forward')
  }

  const handleMoveSelectionBackward = () => {
    if (selectedShapeIdSet.size === 0) {
      setStatus('No selected shapes to reorder')
      return
    }
    setShapes((previous) => moveSelectionByOneStep(previous, selectedShapeIdSet, 'backward'))
    setStatus('Moved selected shapes backward')
  }

  const handleBringSelectionToFront = () => {
    if (selectedShapeIdSet.size === 0) {
      setStatus('No selected shapes to reorder')
      return
    }
    setShapes((previous) => moveSelectionToEdge(previous, selectedShapeIdSet, 'front'))
    setStatus('Brought selected shapes to front')
  }

  const handleSendSelectionToBack = () => {
    if (selectedShapeIdSet.size === 0) {
      setStatus('No selected shapes to reorder')
      return
    }
    setShapes((previous) => moveSelectionToEdge(previous, selectedShapeIdSet, 'back'))
    setStatus('Sent selected shapes to back')
  }

  const handleSelectAllShapes = () => {
    const wanted = ignoredLayerIds ? shapes.filter((shape) => !ignoredLayerIds.has(shape.layerId)) : shapes
    if (wanted.length === 0) {
      setSelectedShapeIds([])
      setStatus('No shapes to select')
      return
    }
    setSelectedShapeIds(wanted.map((shape) => shape.id))
    setSelectedHardwareMarkerId(null)
    setSelectedStitchHoleId(null)
    setStatus(`Selected all shapes (${wanted.length})`)
  }

  const handleGroupSelection = () => {
    if (selectedShapeIdSet.size < 2) {
      setStatus('Select at least two shapes to group')
      return
    }
    const selectedLayerIds = new Set(
      shapes.filter((shape) => selectedShapeIdSet.has(shape.id)).map((shape) => shape.layerId),
    )
    if (selectedLayerIds.size > 1) {
      setStatus('Grouping requires shapes on the same layer')
      return
    }
    const fallbackLayerId = selectedLayerIds.values().next().value ?? null
    const layerId = activeLayerId ?? fallbackLayerId
    if (!layerId) {
      setStatus('No valid layer available for grouping')
      return
    }

    const groupId = uid()
    setSketchGroups((previous) => [
      ...previous,
      {
        id: groupId,
        name: `Group ${previous.length + 1}`,
        layerId,
        visible: true,
        locked: false,
      },
    ])
    setShapes((previous) => groupSelection(previous, selectedShapeIdSet, groupId))
    setStatus(`Grouped ${selectedShapeIdSet.size} shape${selectedShapeIdSet.size === 1 ? '' : 's'}`)
  }

  const handleUngroupSelection = () => {
    if (selectedShapeIdSet.size === 0) {
      setStatus('Select one or more grouped shapes to ungroup')
      return
    }
    setShapes((previous) => ungroupSelection(previous, selectedShapeIdSet))
    setStatus('Ungrouped selected shapes')
  }

  const handleMoveSelectionByDistance = (dxInput?: number, dyInput?: number) => {
    if (selectedShapeIdSet.size === 0) {
      setStatus('Select one or more shapes first')
      return
    }
    const dx = dxInput ?? Number(window.prompt('Move selected shapes by X (mm)', '10'))
    const dy = dyInput ?? Number(window.prompt('Move selected shapes by Y (mm)', '0'))
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) {
      setStatus('Move cancelled')
      return
    }

    setShapes((previous) => translateSelection(previous, selectedShapeIdSet, dx, dy))
    setStitchHoles((previous) =>
      normalizeStitchHoleSequences(
        transformSelectedStitchHoles(previous, selectedShapeIdSet, (point) => ({ x: point.x + dx, y: point.y + dy })),
      ),
    )
    setStatus(`Moved selected shapes by (${dx.toFixed(2)}, ${dy.toFixed(2)})mm`)
  }

  const handleCopySelectionByDistance = (dxInput?: number, dyInput?: number) => {
    if (selectedShapeIdSet.size === 0) {
      setStatus('Select one or more shapes first')
      return
    }
    const dx = dxInput ?? Number(window.prompt('Copy selected shapes by X (mm)', '10'))
    const dy = dyInput ?? Number(window.prompt('Copy selected shapes by Y (mm)', '0'))
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) {
      setStatus('Copy cancelled')
      return
    }

    const pasted = appendPastedSelection(buildClipboardPayload(), { x: dx, y: dy })
    setStatus(`Copied ${pasted.shapes.length} shape${pasted.shapes.length === 1 ? '' : 's'} by distance`)
  }

  const handleRotateSelection = (angleDeg: number) => {
    if (selectedShapeIdSet.size === 0) {
      setStatus('Select one or more shapes to rotate')
      return
    }
    const center = customRotationPivot ?? getSelectionCenter(shapes, selectedShapeIdSet)
    if (!center) {
      setStatus('Could not compute selection center')
      return
    }
    const radians = (angleDeg * Math.PI) / 180
    setShapes((previous) => rotateSelectionAround(previous, selectedShapeIdSet, angleDeg, center))
    setStitchHoles((previous) =>
      normalizeStitchHoleSequences(
        transformSelectedStitchHoles(previous, selectedShapeIdSet, (point) => rotatePointAround(point, center, radians)),
      ),
    )
    const pivotNote = customRotationPivot ? ' (custom pivot)' : ''
    setStatus(`Rotated selected shapes by ${angleDeg.toFixed(1)} deg${pivotNote}`)
  }

  const handleScaleSelection = (factor: number) => {
    if (selectedShapeIdSet.size === 0) {
      setStatus('Select one or more shapes to scale')
      return
    }
    const center = customRotationPivot ?? getSelectionCenter(shapes, selectedShapeIdSet)
    if (!center) {
      setStatus('Could not compute selection center')
      return
    }
    setShapes((previous) => scaleSelectionNonUniform(previous, selectedShapeIdSet, factor, factor, center))
    setStitchHoles((previous) =>
      normalizeStitchHoleSequences(
        transformSelectedStitchHoles(previous, selectedShapeIdSet, (point) => scalePointFrom(point, center, factor)),
      ),
    )
    const pivotNote = customRotationPivot ? ' (custom pivot)' : ''
    setStatus(`Scaled selected shapes by ${(factor * 100).toFixed(1)}%${pivotNote}`)
  }

  return {
    handleCopySelection,
    handleDeleteSelection,
    handleCutSelection,
    handlePasteClipboard,
    handleDuplicateSelection,
    handleMoveSelectionForward,
    handleMoveSelectionBackward,
    handleBringSelectionToFront,
    handleSendSelectionToBack,
    handleSelectAllShapes,
    handleGroupSelection,
    handleUngroupSelection,
    handleMoveSelectionByDistance,
    handleCopySelectionByDistance,
    handleRotateSelection,
    handleScaleSelection,
  }
}
