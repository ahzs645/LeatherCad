import { flushSync } from 'react-dom'
import { useEffect, useMemo, useRef, useState } from 'react'
import { STITCH_LINE_TYPE_ID } from './cad/line-types'
import { checkForNewerVersion } from './version-check'
import type { EditorScreenShellActions } from './editorScreenShellTypes'
import { saveCatalogRepository } from './templates/catalog-repository'
import { saveTemplateRepositoryFolders } from './templates/template-repository'

import { detectOutlines, type OutlineChain } from './ops/outline-detection'
import type { ResolvedThemeMode } from './editor-types'
import { useEditorDerivedState } from './hooks/useEditorDerivedState'
import { useExportActions } from './hooks/useExportActions'
import { useLayerActions } from './hooks/useLayerActions'
import { useConstraintActions } from './hooks/useConstraintActions'
import { useStitchActions } from './hooks/useStitchActions'
import { useFileActions } from './hooks/useFileActions'
import { useInterchangePanels } from './hooks/useInterchangePanels'
import { useTemplateActions } from './hooks/useTemplateActions'
import { useTracingActions } from './hooks/useTracingActions'
import { useBackdropActions } from './hooks/useBackdropActions'
import { useMobileActions } from './hooks/useMobileActions'
import { useResponsiveLayout } from './hooks/useResponsiveLayout'
import { useEditorAutomationEffects } from './hooks/useEditorAutomationEffects'
import { useLeatherImageFillActions } from './hooks/useLeatherImageFillActions'
import { useLayerColorActions } from './hooks/useLayerColorActions'
import { useEditorConsistencyEffects } from './hooks/useEditorConsistencyEffects'
import { useCombinedDraftAndSnapElement } from './hooks/useDraftCanvasElements'
import { useHardwareMarkerActions } from './hooks/useHardwareMarkerActions'
import { useLoadedDocumentActions } from './hooks/useLoadedDocumentActions'
import { useSketchGroupActions } from './hooks/useSketchGroupActions'
import { useHistoryActions } from './hooks/useHistoryActions'
import { useSaveShortcut } from './hooks/useSaveShortcut'
import { useEditorStateActions } from './hooks/useEditorStateActions'
import { useSelectionActions } from './hooks/useSelectionActions'
import { useTransformActions } from './hooks/useTransformActions'
import { useAutoSave } from './hooks/useAutoSave'
import { useDraftRecovery } from './hooks/useDraftRecovery'
import { useStartupDemoGuard, useUntouchedStart } from './hooks/useStartupDemoGuard'
import { useThemeActions } from './hooks/useThemeActions'
import { useEditorPanelState } from './hooks/useEditorPanelState'
import { useEditorViewport } from './hooks/useEditorViewport'
import { useEditorLayers } from './hooks/useEditorLayers'
import { useEditorTools } from './hooks/useEditorTools'
import { useEditorDocumentState } from './hooks/useEditorDocumentState'
import { useEditorUIState } from './hooks/useEditorUIState'
import { useEditorSelectionState } from './hooks/useEditorSelectionState'
import { useEditorRepositoryState } from './hooks/useEditorRepositoryState'
import { useAiBuilderActions } from './hooks/useAiBuilderActions'
import { useGeometryEditingActions } from './hooks/useGeometryEditingActions'
import { useWorkbenchShellState } from './workbench/useWorkbenchShellState'
import type { SecondaryPreviewMode } from './workbench/workbench-types'
import { useMobileWorkbenchRouteSync, useWorkbenchRouteSync } from './workbench/useWorkbenchRouteSync'
import { usePatternPieceSelection } from './state/selectors/usePatternPieceSelection'
import { usePatternPieceCommands } from './controllers/usePatternPieceCommands'
import { usePrintPreviewState } from './state/selectors/usePrintPreviewState'
import { useEditorCreationController } from './controllers/useEditorCreationController'
import { useEditorDocumentBootstrap } from './controllers/useEditorDocumentBootstrap'
import { useEditorCanvasController } from './modules/canvas/useEditorCanvasController'
import { useEditorGlobalShortcuts } from './modules/canvas/useEditorGlobalShortcuts'
import { useEditorScreenOverlay } from './modules/overlays/useEditorScreenOverlay'
import { useEditorScreenRefs } from './controllers/useEditorScreenRefs'
import { useEditorScreenShells } from './controllers/useEditorScreenShells'
import { useEditorDocumentCommands } from './useEditorDocumentCommands'
import { useEditorAssetCommands } from './useEditorAssetCommands'
import { useStitchSimulatorController } from './controllers/useStitchSimulatorController'

export type EditorScreenLayoutModel = {
  isMobileLayout: boolean
  resolvedThemeMode: ResolvedThemeMode
  shouldLoadThreeWorkbench: boolean
}

export type { EditorOverlayProps } from './controllers/buildEditorOverlayProps'

export function useEditorScreenController() {
  // Document state: shapes, constraints, layers, overlays, etc.
  const documentState = useEditorDocumentState()
  const {
    documentName, setDocumentName,
    activeLocalDocumentId, setActiveLocalDocumentId,
    lineTypes, setLineTypes,
    activeLineTypeId, setActiveLineTypeId,
    shapes, setShapes,
    foldLines, setFoldLines,
    stitchHoles, setStitchHoles,
    sketchGroups, setSketchGroups,
    activeSketchGroupId, setActiveSketchGroupId,
    constraints, setConstraints, patternPieces, setPatternPieces,
    pieceInterfaces, setPieceInterfaces, assemblyConnections, setAssemblyConnections,
    pieceGrainlines, setPieceGrainlines, pieceLabels, setPieceLabels,
    piecePlacementLabels, setPiecePlacementLabels, piecePlacements3d, setPiecePlacements3d,
    seamConnections, setSeamConnections, faceJoins, setFaceJoins, seamAllowances, setSeamAllowances,
    pieceNotches, setPieceNotches, hardwareMarkers, setHardwareMarkers,
    dimensionLines, setDimensionLines, printAreas, setPrintAreas,
    snapSettings, setSnapSettings, showAnnotations, setShowAnnotations,
    tracingOverlays, setTracingOverlays,
    setActiveTracingOverlayId,
    backdrops, setBackdrops,
    activeBackdropId, setActiveBackdropId,
    projectMemo, setProjectMemo,
    communityProvenance, setCommunityProvenance, manufacturing, setManufacturing, making, setMaking, documentSessionId, advanceDocumentSession,
    stitchAlwaysShapeIds, setStitchAlwaysShapeIds,
    stitchThreadColor, setStitchThreadColor,
    threePreviewSettings, setThreePreviewSettings,
    avatars, setAvatars,
    threeTextureSource, setThreeTextureSource,
    threeTextureShapeIds, setThreeTextureShapeIds,
    leatherImageFills, setLeatherImageFills,
    activeLeatherImageFillId, setActiveLeatherImageFillId,
    showCanvasRuler, setShowCanvasRuler,
    showDimensions, setShowDimensions,
  } = documentState

  // UI state: layout, modals, theme, display settings
  const uiState = useEditorUIState()
  const {
    setStatus,
    showThreePreview, setShowThreePreview,
    isMobileLayout, setIsMobileLayout,
    mobileViewMode, setMobileViewMode,
    setShowMobileMenu,
    setMobileOptionsTab,
    workspaceMode, setWorkspaceMode,
    setSecondaryPreviewMode,
    mobileLayerAction,
    mobileFileAction,
    displayUnit,
    selectedPresetId, setSelectedPresetId,
    themeMode, setThemeMode,
    systemThemeMode, setSystemThemeMode,
    loadedFontUrl, setLoadedFontUrl,
    constraintSuggestions, setConstraintSuggestions,
    autoConstraintSettings,
    showStitchSimulatorModal, setShowStitchSimulatorModal,
    setShowBoxStitchHelperModal,
    setShowBoxStitchModal,
    setShowMandalaModal,
    setShowWizardModal,
    setShowLetterStampModal,
    showBezierOffsetLines, setShowBezierOffsetLines,
    customRotationPivot, setCustomRotationPivot,
    customSnapPoint, setCustomSnapPoint,
    setShowSpecifyRotationModal,
    setShowSpecifyScaleModal,
    setSpecifyScaleModalAxis,
    autoSaveEnabled,
    reverseZoomDirection,
    reverseGridScrollDirection,
    relativeAngleStepDeg,
    reduceOneBlade,
    tangentCircleMode,
    incrementalSelection,
    lineToolConstraint,
    leatherSimEnabled,
    setShowGrid,
  } = uiState

  // Selection state: selected shapes, stitch holes, hardware markers, clipboard
  const selectionState = useEditorSelectionState()
  const {
    selectedShapeIds, setSelectedShapeIds,
    selectedStitchHoleId, setSelectedStitchHoleId,
    selectedHardwareMarkerId, setSelectedHardwareMarkerId,
    clipboardPayload, setClipboardPayload,
  } = selectionState

  // Repository state: templates, catalogs
  const repositoryState = useEditorRepositoryState()
  const {
    templateRepository, setTemplateRepository,
    selectedTemplateEntryId, setSelectedTemplateEntryId,
    templateRepositoryFolders, setTemplateRepositoryFolders,
    selectedTemplateFolderId, setSelectedTemplateFolderId,
    catalogRepository, setCatalogRepository,
    bundledCatalogRepository,
    selectedCatalogShopId, setSelectedCatalogShopId,
    localDbHydrated,
  } = repositoryState
  const panelState = useEditorPanelState()
  const {
    setShowLayerColorModal,
    setShowExportOptionsModal,
    setExportOnlySelectedShapes,
    setExportOnlyVisibleLineTypes,
    setExportRoleFilters,
    setExportForceSolidStrokes,
    setExportStitchHoleRenderMode,
    setExportStitchDotRadiusMm,
    setDxfFlipY,
    setDxfLayersBy,
    setDxfVersion,
    setShowTracingModal,
    setShowPatternToolsModal,
    setShowTemplateRepositoryModal,
    setShowLocalProjectsModal,
    setShowPrintAreas,
    setShowPrintPreviewModal,
  } = panelState
  const layerState = useEditorLayers()
  const {
    layers,
    setLayers,
    activeLayerId,
    setActiveLayerId,
    setFrontLayerColor,
    setBackLayerColor,
    setLayerColorOverrides,
  } = layerState

  const toolState = useEditorTools()
  const {
    tool,
    setTool,
    clearDraft,
    setActiveTool,
    textDraftValue,
    textFontFamily,
    textFontSizeMm,
    textTransformMode,
    textRadiusMm,
    textSweepDeg,
  } = toolState

  const viewportState = useEditorViewport({ isMobileLayout, showThreePreview })
  const {
    viewport,
    setViewport,
  } = viewportState
  // The workspace mode is the single source of truth for which surfaces show,
  // now that one header control drives it. Deriving the secondary preview from
  // it rather than storing it separately is what makes a /workbench/split deep
  // link open with both lanes rather than only the one the mode names.
  const derivedSecondaryPreviewMode: SecondaryPreviewMode =
    uiState.workspaceMode === 'both' ? '3d-peek' : 'hidden'
  const workbenchShellState = useWorkbenchShellState({
    enabled: !isMobileLayout,
    secondaryPreviewMode: derivedSecondaryPreviewMode,
    evenSplit: uiState.workspaceMode === 'both',
    autoHideSidebar: panelState.autoHideSidebar,
    pinSideBar: uiState.pinSideBar,
  })
  const {
    effectiveLayout,
    setActiveInspectorTab,
  } = workbenchShellState

  const resolvedThemeMode: ResolvedThemeMode = themeMode === 'system' ? systemThemeMode : themeMode

  useWorkbenchRouteSync({
    enabled: !isMobileLayout,
    workspaceMode,
    setWorkspaceMode,
    setSecondaryPreviewMode,
    activeInspectorTab: effectiveLayout.activeInspectorTab,
    setActiveInspectorTab,
  })

  // The mobile shell drives `mobileViewMode` (2D / 3D / Split) rather than the
  // desktop `workspaceMode`, so it gets its own sync against the same URL
  // vocabulary. Exactly one of the two shells is mounted, so exactly one of
  // these two hooks is ever enabled.
  useMobileWorkbenchRouteSync({
    enabled: isMobileLayout,
    mobileViewMode,
    setMobileViewMode,
  })

  const screenRefs = useEditorScreenRefs()
  const {
    svgRef,
    fileInputRef,
    svgInputRef,
    tracingInputRef,
    patternPdfInputRef,
    fontInputRef,
    pasteCountRef,
    tracingObjectUrlsRef,
    panRef,
  } = screenRefs
  const [showPieceInspectorModal, setShowPieceInspectorModal] = useState(false)
  const derivedState = useEditorDerivedState({
    templateRepository,
    selectedTemplateEntryId,
    themeMode: resolvedThemeMode,
  })
  const {
    activeLayer,
    sketchGroupsById,
    activeSketchGroup,
    activeLineType,
    lineTypesById,
    shapesById,
    patternPiecesById,
    patternPieceByBoundaryShapeId,
    patternPieceChains,
    selectedShapeIdSet,
    stitchHoleCountsByShape,
    selectedStitchHoleCount,
    selectedStitchHole,
    selectedHardwareMarker,
    selectedTemplateEntry,
    assemblyShapes,
    visibleLayerIdSet,
    pickableShapes,
    snapShapes,
    workspaceEditableShapes,
    workspaceHardwareMarkers,
    annotationLabels,
    pieceGrainlineSegments,
    pieceNotchLines,
    piecePlacementGuides,
    lineTypeStylesById,
    printableShapes,
    layerColorsById,
    activeLineTypeStrokeColor,
    activeLineTypeDasharray,
    currentSnapshot,
  } = derivedState

  // Detect closed outlines and open paths for canvas labels
  const outlineChains = useMemo<OutlineChain[]>(
    () => detectOutlines(workspaceEditableShapes, lineTypes),
    [workspaceEditableShapes, lineTypes],
  )

  const editorStateActions = useEditorStateActions({
    activeLayer,
    activeSketchGroup,
    activeLineType,
    clearDraft,
    setActiveLocalDocumentId,
    setDocumentName,
    setLayers,
    setActiveLayerId,
    setSketchGroups,
    setActiveSketchGroupId,
    setLineTypes,
    setActiveLineTypeId,
    setShapes,
    setFoldLines,
    setStitchHoles,
    setConstraints,
    setPatternPieces,
    setPieceInterfaces,
    setAssemblyConnections,
    setPieceGrainlines,
    setPieceLabels,
    setPiecePlacementLabels,
    setPiecePlacements3d,
    setSeamConnections,
    setFaceJoins,
    setSeamAllowances,
    setPieceNotches,
    setHardwareMarkers,
    setDimensionLines,
    setSnapSettings,
    setShowAnnotations,
    setTracingOverlays,
    setBackdrops,
    setActiveBackdropId,
    setProjectMemo,
    advanceDocumentSession,
    setCommunityProvenance,
    setManufacturing,
    setMaking,
    setStitchAlwaysShapeIds,
    setStitchThreadColor,
    setThreePreviewSettings,
    setAvatars,
    setThreeTextureSource,
    setThreeTextureShapeIds,
    setLeatherImageFills,
    setActiveLeatherImageFillId,
    setShowCanvasRuler,
    setShowDimensions,
    setLayerColorOverrides,
    setFrontLayerColor,
    setBackLayerColor,
    setSelectedShapeIds,
    setSelectedStitchHoleId,
    setSelectedHardwareMarkerId,
    setShowPrintAreas,
    setStatus,
  })
  const {
    applyEditorSnapshot,
    ensureActiveLayerWritable,
    ensureActiveLineTypeWritable,
    resetDocument,
  } = editorStateActions

  const { applyLoadedDocument } = useLoadedDocumentActions({
    clearDraft,
    setShowGrid,
    setDocumentName,
    setActiveLocalDocumentId,
    setLayers,
    setActiveLayerId,
    setSketchGroups,
    setActiveSketchGroupId,
    setLineTypes,
    setActiveLineTypeId,
    setShapes,
    setFoldLines,
    setStitchHoles,
    setConstraints,
    setPatternPieces,
    setPieceInterfaces,
    setAssemblyConnections,
    setPieceGrainlines,
    setPieceLabels,
    setPiecePlacementLabels,
    setPiecePlacements3d,
    setSeamConnections,
    setFaceJoins,
    setSeamAllowances,
    setPieceNotches,
    setHardwareMarkers,
    setSnapSettings,
    setShowAnnotations,
    setTracingOverlays,
    setBackdrops,
    setActiveBackdropId,
    setProjectMemo,
    advanceDocumentSession,
    setCommunityProvenance,
    setManufacturing,
    setMaking,
    setStitchAlwaysShapeIds,
    setStitchThreadColor,
    setThreePreviewSettings,
    setAvatars,
    setThreeTextureSource,
    setThreeTextureShapeIds,
    setLeatherImageFills,
    setActiveLeatherImageFillId,
    setShowCanvasRuler,
    setShowDimensions,
    setDimensionLines,
    setPrintAreas,
    setSelectedShapeIds,
    setSelectedStitchHoleId,
    setSelectedHardwareMarkerId,
    setLayerColorOverrides,
    setViewport,
    svgRef,
    setTool,
    setShowPrintAreas,
    setStatus,
  })
  const { mergedCatalogRepository } = useEditorDocumentBootstrap({
    bundledCatalogRepository,
    catalogRepository,
    setSystemThemeMode,
    setActiveLocalDocumentId,
    applyLoadedDocument,
  })

  const previewElement = useCombinedDraftAndSnapElement({
    activeLineTypeStrokeColor,
    activeLineTypeDasharray,
    viewportScale: viewport.scale,
  })

  const historyActions = useHistoryActions({
    currentSnapshot,
    applyEditorSnapshot,
  })
  const { handleUndo, handleRedo, handleStartHistoryHere } = historyActions

  const selectionActions = useSelectionActions({
    dimensionLines,
    sketchGroups,
    setDimensionLines,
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
    activeLayerId: activeLayer?.id ?? null,
    ignoredLayerIds: new Set(layers.filter((layer) => layer.ignored).map((layer) => layer.id)),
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
    setStatus,
  })
  const {
    handleCopySelection,
    handleDeleteSelection,
    handleCutSelection,
    handlePasteClipboard,
    handleDuplicateSelection,
    handleSelectAllShapes,
    handleRotateSelection,
    handleScaleSelection,
  } = selectionActions

  const transformActions = useTransformActions({
    shapes,
    selectedShapeIdSet,
    customRotationPivot,
    setShapes,
    setStitchHoles,
    setCustomRotationPivot,
    setCustomSnapPoint,
    setShowSpecifyRotationModal,
    setShowSpecifyScaleModal,
    setSpecifyScaleModalAxis,
    setStatus,
  })

  const selectedEditableShape =
    selectedShapeIds.length === 1 ? (shapesById[selectedShapeIds[0]] ?? null) : null
  const documentCommands = useEditorDocumentCommands({
    documentName,
    layers,
    activeLayerId,
    sketchGroups,
    activeSketchGroupId,
    lineTypes,
    activeLineTypeId,
    shapes,
    foldLines,
    stitchHoles,
    constraints,
    patternPieces,
    pieceInterfaces,
    assemblyConnections,
    pieceGrainlines,
    pieceLabels,
    piecePlacementLabels,
    piecePlacements3d,
    seamConnections,
    faceJoins,
    seamAllowances,
    pieceNotches,
    hardwareMarkers,
    snapSettings,
    showAnnotations,
    tracingOverlays,
    backdrops,
    projectMemo,
    communityProvenance,
    manufacturing,
    making,
    stitchAlwaysShapeIds,
    stitchThreadColor,
    threePreviewSettings,
    avatars,
    threeTextureSource,
    threeTextureShapeIds,
    leatherImageFills,
    activeLeatherImageFillId,
    showCanvasRuler,
    showDimensions,
    dimensionLines,
    printAreas,
    selectedShapeIdSet,
    selectedEditableShape,
    selectedStitchHole,
    setShapes,
    setStitchHoles,
    setStitchAlwaysShapeIds,
    setExportOnlySelectedShapes,
    setExportOnlyVisibleLineTypes,
    setExportRoleFilters,
    setExportForceSolidStrokes,
    setExportStitchHoleRenderMode,
    setExportStitchDotRadiusMm,
    setDxfFlipY,
    setDxfLayersBy,
    setDxfVersion,
    setFoldLines,
    setStatus,
  })
  const {
    buildCurrentDocFile,
  } = documentCommands
  const templateActions = useTemplateActions({
    setDimensionLines,
    templateRepository,
    templateRepositoryFolders,
    selectedTemplateFolderId,
    catalogRepository,
    selectedTemplateEntry,
    selectedTemplateEntryId,
    selectedCatalogShopId,
    buildCurrentDocFile,
    applyLoadedDocument,
    layers,
    lineTypes,
    shapes,
    foldLines,
    stitchHoles,
    sketchGroups,
    selectedShapeIdSet,
    clearDraft,
    setTemplateRepository,
    setTemplateRepositoryFolders,
    setSelectedTemplateFolderId,
    setCatalogRepository,
    setSelectedTemplateEntryId,
    setSelectedCatalogShopId,
    setLayers,
    setLineTypes,
    setActiveLineTypeId,
    setShapes,
    setFoldLines,
    setStitchHoles,
    setSketchGroups,
    setSelectedShapeIds,
    setActiveLayerId,
    setStatus,
  })
  const aiBuilderActions = useAiBuilderActions({
    setDimensionLines,
    applyLoadedDocument,
    layers,
    lineTypes,
    shapes,
    foldLines,
    stitchHoles,
    clearDraft,
    setLayers,
    setLineTypes,
    setActiveLineTypeId,
    setShapes,
    setFoldLines,
    setStitchHoles,
    setPatternPieces,
    setSeamAllowances,
    setSeamConnections,
    setFaceJoins,
    setHardwareMarkers,
    setSelectedShapeIds,
    setActiveLayerId,
    setStatus,
  })

  useEffect(() => {
    if (!localDbHydrated) {
      return
    }
    saveCatalogRepository(catalogRepository)
  }, [catalogRepository, localDbHydrated])

  useEffect(() => {
    if (!localDbHydrated) {
      return
    }
    saveTemplateRepositoryFolders(templateRepositoryFolders)
  }, [localDbHydrated, templateRepositoryFolders])

  const tracingActions = useTracingActions({
    setTracingOverlays,
    setActiveTracingOverlayId,
    setShowTracingModal,
    setStatus,
  })

  const backdropActions = useBackdropActions({
    backdrops,
    setBackdrops,
    activeBackdropId,
    setActiveBackdropId,
    setStatus,
  })

  useResponsiveLayout({
    setIsMobileLayout,
    setMobileViewMode,
    setShowMobileMenu,
    setMobileOptionsTab,
    setTool,
  })

  useEditorConsistencyEffects({
    layers,
    activeLayerId,
    setActiveLayerId,
    sketchGroups,
    setSketchGroups,
    setActiveSketchGroupId,
    lineTypes,
    activeLineTypeId,
    setLineTypes,
    setActiveLineTypeId,
    shapes,
    setSelectedShapeIds,
    setPatternPieces,
    setPieceGrainlines,
    setPieceLabels,
    setPiecePlacementLabels,
    setPiecePlacements3d,
    setSeamConnections,
    setSeamAllowances,
    setPieceNotches,
    setConstraints,
    setStitchHoles,
    stitchHoles,
    setSelectedStitchHoleId,
    hardwareMarkers,
    setSelectedHardwareMarkerId,
    setHardwareMarkers,
    setLayerColorOverrides,
    tracingOverlays,
    leatherImageFills,
    setLeatherImageFills,
    activeLeatherImageFillId,
    setActiveLeatherImageFillId,
    setThreeTextureShapeIds,
    setActiveTracingOverlayId,
    tracingObjectUrlsRef,
    templateRepository,
    localDbHydrated,
    setSelectedTemplateEntryId,
    currentSnapshot,
  })

  const handleExtendOrTrimLinesRef = useRef<() => void>(() => {})
  const {
    stitchSimulatorSettings,
    setStitchSimulatorSettings,
    boxStitchHelperSettings,
    setBoxStitchHelperSettings,
  } = useStitchSimulatorController({
    leatherSimEnabled,
    showStitchSimulatorModal,
    setShowStitchSimulatorModal,
    setStatus,
  })
  useEditorGlobalShortcuts({
    handleDeleteSelection,
    handleUndo,
    handleRedo,
    handleCopySelection,
    handleCutSelection,
    handlePasteClipboard,
    handleDuplicateSelection,
    handleSelectAllShapes,
    selectedShapeIdSet,
    setSelectedShapeIds,
    setSelectedStitchHoleId,
    setSelectedHardwareMarkerId,
    setShowCanvasRuler,
    setShowBezierOffsetLines,
    setShowGrid,
    setTracingOverlays,
    setActiveTool,
    handleRotateSelection,
    handleExtendOrTrimLines: () => handleExtendOrTrimLinesRef.current(),
    setViewport,
    reverseGridScrollDirection,
    setShapes,
    setStatus,
    setShowAnnotations,
    setShowStitchSimulatorModal,
    setStitchSimulatorSettings,
  })

  useEditorAutomationEffects({
    shapes,
    autoConstraintSettings,
    constraintSuggestions,
    setConstraintSuggestions,
    fillOnChange: uiState.fillOnChange,
    lineTypesById,
    setShapes,
  })

  const canvasController = useEditorCanvasController({
    svgRef,
    panRef,
    viewport,
    activeLayerId,
    activeLineTypeId,
    activeSketchGroup,
    snapSettings,
    foldLines,
    displayShapes: pickableShapes,
    snapShapes,
    customSnapPoint,
    reverseZoomDirection,
    incrementalSelection,
    lineToolConstraint,
    relativeAngleStepDeg,
    lastLineAngleRad: uiState.lastLineAngleRad,
    setLastLineAngleRad: uiState.setLastLineAngleRad,
    reduceOneBlade,
    tangentCircleMode,
    dimensionLineTypeId: uiState.dimensionLineTypeId,
    arcDrawMode: uiState.arcDrawMode,
    arcRadiusMm: uiState.arcRadiusMm,
    arcHalfMoonRatio: uiState.arcHalfMoonRatio,
    tangentCircleDispStep: uiState.tangentCircleDispStep,
    stitchTargetShapes: workspaceEditableShapes,
    visibleHardwareMarkers: workspaceHardwareMarkers,
    lineTypesById,
    shapesById,
    layers,
    stitchHoles,
    patternPieces,
    pieceNotches,
    seamConnections,
    hardwareMarkers,
    selectedShapeIds,
    selectedShapeIdSet,
    selectedStitchHoleId,
    selectedHardwareMarkerId,
    setViewport,
    setShapes,
    setStitchHoles,
    setSelectedStitchHoleId,
    setPieceNotches,
    setSeamConnections,
    setHardwareMarkers,
    setSelectedHardwareMarkerId,
    setFoldLines,
    setDimensionLines,
    dimensionLines,
    showDimensions,
    setShowDimensions,
    setSelectedShapeIds,
    setActiveLineTypeId,
    setStatus,
    handleRotateSelection,
    handleScaleSelection,
    ensureActiveLayerWritable,
    ensureActiveLineTypeWritable,
  })
  const exportActions = useExportActions({
    documentSessionKey: documentSessionId,
    onReviewExport: review => fileActions.reviewTransfer(review),
    layers,
    shapes: assemblyShapes,
    foldLines,
    hardwareMarkers,
    stitchHoles,
    lineTypes,
    lineTypesById,
    patternPiecesById,
    lineTypeStylesById,
    sketchGroupsById,
    selectedShapeIdSet,
    visibleLayerIdSet,
    showAnnotations,
    annotationLabels,
    pieceGrainlineSegments,
    pieceNotchLines,
    piecePlacementGuides,
    exportUnit: displayUnit,
  })
  const { handleExportSvg, handleExportDxf, handleExportPdf } = exportActions

  const fileActions = useFileActions({
    documentSessionKey: documentSessionId,
    buildCurrentDocFile,
    applyLoadedDocument,
    activeLocalDocumentId,
    setActiveLocalDocumentId,
    selectedPresetId,
    setSelectedPresetId,
    isMobileLayout,
    activeLayer,
    activeLineTypeId,
    activeSketchGroup,
    setShapes,
    setSketchGroups,
    setActiveSketchGroupId,
    setSelectedShapeIds,
    setStatus,
    setShowThreePreview,
    setMobileViewMode,
    setShowMobileMenu,
  })
  const { handleSaveJson, handleSaveLcc, handleLoadPreset } = fileActions
  useSaveShortcut(handleSaveJson)
  const interchangePanels = useInterchangePanels()

  const recovery = useDraftRecovery({ buildDoc: buildCurrentDocFile, applyLoadedDocument,
    activeLocalDocumentId, setActiveLocalDocumentId, setStatus, autoSaveEnabled, onReopened: handleStartHistoryHere })
  const { noteStart, isUntouched } = useUntouchedStart(buildCurrentDocFile)

  useAutoSave({
    enabled: autoSaveEnabled && recovery.ready,
    buildDoc: () => buildCurrentDocFile(),
    setStatus,
    localDocumentId: activeLocalDocumentId,
    isUntouched,
    onFailure: recovery.onAutoSaveFailure,
  })

  // Auto-load the demo project on first launch when the option is enabled
  // (source-app v2.0.7 default-on, toggleable in Options).
  const demoAutoLoadedRef = useRef(false)
  const beginStartupDemo = useStartupDemoGuard(buildCurrentDocFile)
  const launchedWithDocumentTransferRef = useRef(
    typeof window !== 'undefined' &&
      (new URL(window.location.href).searchParams.has('openDoc') ||
        new URL(window.location.href).searchParams.has('openLocalDoc')),
  )
  useEffect(() => {
    if (demoAutoLoadedRef.current) return
    if (!recovery.ready) return
    if (recovery.restored) { demoAutoLoadedRef.current = true; return }
    if (launchedWithDocumentTransferRef.current) {
      demoAutoLoadedRef.current = true
      return
    }
    if (!panelState.loadDemoOnStartup) return
    if (shapes.length > 0 || foldLines.length > 0 || stitchHoles.length > 0) return
    demoAutoLoadedRef.current = true
    const stillAtStart = beginStartupDemo()
    void handleLoadPreset(undefined, stillAtStart, () => { noteStart(); handleStartHistoryHere() })
  }, [beginStartupDemo, recovery.ready, recovery.restored, panelState.loadDemoOnStartup, shapes.length, foldLines.length, stitchHoles.length, handleLoadPreset, noteStart, handleStartHistoryHere])

  // Surface a one-shot status banner if a newer build is bundled (source v1.7.0).
  const versionCheckRanRef = useRef(false)
  useEffect(() => {
    if (versionCheckRanRef.current) return
    versionCheckRanRef.current = true
    const result = checkForNewerVersion()
    if (result.isOutdated) {
      setStatus(`A newer LeatherCad release is available (${result.latest}). You are running ${result.current}.`)
    }
  }, [setStatus])

  const layerActions = useLayerActions({
    setDimensionLines,
    activeLayer,
    layers,
    shapes,
    selectedShapeIdSet,
    setLayers,
    setActiveLayerId,
    setShapes,
    setSketchGroups,
    setHardwareMarkers,
    setConstraints,
    setSelectedShapeIds,
    setStatus,
  })
  const {
    handleAddLayer,
    handleRenameActiveLayer,
    handleToggleLayerVisibility,
    handleToggleLayerLock,
    handleMoveLayer,
    handleDeleteLayer,
    handleShowAllLayers,
    handleHideOtherLayers,
    handleMergeActiveLayerIntoBelow,
    handleFlattenAllLayers,
  } = layerActions

  const leatherImageFillActions = useLeatherImageFillActions({
    leatherImageFills, activeLeatherImageFill: leatherImageFills.find((fill) => fill.id === activeLeatherImageFillId) ?? null,
    shapes, lineTypes, selectedShapeIdSet, setLeatherImageFills, setActiveLeatherImageFillId, setStatus,
  })

  const layerColorActions = useLayerColorActions({
    layerColorsById,
    setLayerColorOverrides,
    setFrontLayerColor,
    setBackLayerColor,
    setStatus,
  })

  const sketchGroupActions = useSketchGroupActions({
    setDimensionLines,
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
    setSelectedShapeIds,
    setActiveSketchGroupId,
    setLayers,
    setStatus,
  })
  const constraintActions = useConstraintActions({
    sketchGroups,
    activeLayer,
    activeLayerId: activeLayer?.id ?? null,
    activeLineTypeId,
    stitchLineTypeId: STITCH_LINE_TYPE_ID,
    layers,
    shapes,
    stitchHoles,
    selectedShapeIds,
    selectedShapeIdSet,
    constraints,
    patternPieces,
    seamAllowances,
    snapSettings,
    boxStitchHelperSettings,
    setShapes,
    setStitchHoles,
    setSelectedShapeIds,
    setConstraints,
    setSeamAllowances,
  })
  const {
    preloadBoxStitchGeneration,
    applyBoxStitchToSelection,
  } = constraintActions

  const patternPieceSelection = usePatternPieceSelection({
    isPieceInspectorOpen: showPieceInspectorModal,
    tool,
    selectedShapeIds,
    shapesById,
    shapes,
    patternPieces,
    patternPiecesById,
    patternPieceByBoundaryShapeId,
    patternPieceChains,
    pieceGrainlines,
    pieceLabels,
    seamAllowances,
    seamConnections,
    pieceNotches,
    piecePlacementLabels,
    visibleLayerIdSet,
  })
  const {
    selectedPatternPiece,
    selectedPatternPieceEdgeCount,
  } = patternPieceSelection

  const patternPieceCommands = usePatternPieceCommands({
    isMobileLayout,
    selectedShapeIds,
    shapesById,
    patternPieces,
    patternPieceByBoundaryShapeId,
    patternPieceChainsByShapeId: patternPieceChains.byShapeId,
    selectedPatternPiece,
    selectedPatternPieceEdgeCount,
    pieceGrainlines,
    pieceLabels,
    seamAllowances,
    setPatternPieces,
    setPieceGrainlines,
    setPieceLabels,
    setSeamAllowances,
    setSeamConnections,
    setPieceNotches,
    setPiecePlacementLabels,
    setShowPieceInspectorModal,
    setActiveInspectorTab,
    setStatus,
  })
  const hardwareMarkerActions = useHardwareMarkerActions({
    selectedHardwareMarker,
    setHardwareMarkers,
    setSelectedHardwareMarkerId,
    setStatus,
  })
  const stitchActions = useStitchActions({
    sketchGroups,
    selectedShapeIdSet,
    selectedStitchHoleCount,
    stitchHoles,
    setStitchHoles,
    setSelectedStitchHoleId,
    shapes,
    lineTypesById,
    selectedStitchHole,
    shapesById,
    layers,
    stitchHoleCountsByShape,
  })
  const geometryActions = useGeometryEditingActions({
    shapes,
    setShapes,
    selectedShapeIdSet,
    setSelectedShapeIds,
    activeLayerId,
    activeLineTypeId,
    setStatus,
    showBezierOffsetLines,
    setShowBezierOffsetLines,
  })
  useEffect(() => {
    handleExtendOrTrimLinesRef.current = geometryActions.handleExtendOrTrimLines
  }, [geometryActions.handleExtendOrTrimLines])
  const creationController = useEditorCreationController({
    shapes,
    setShapes,
    stitchHoles,
    setStitchHoles,
    setPatternPieces,
    setSketchGroups,
    setSelectedShapeIds,
    selectedShapeIdSet,
    selectedStitchHole,
    activeLayerId,
    activeLineTypeId,
    textDraftValue,
    textFontFamily,
    textFontSizeMm,
    textTransformMode,
    textRadiusMm,
    textSweepDeg,
    showStitchSimulatorModal,
    stitchSimulatorSettings,
    setStitchSimulatorSettings,
    setBoxStitchHelperSettings,
    setShowBoxStitchModal,
    setShowBoxStitchHelperModal,
    setShowMandalaModal,
    setShowWizardModal,
    setShowLetterStampModal,
    setStatus,
    preloadBoxStitchGeneration,
    applyBoxStitchToSelection,
  })

  const mobileActions = useMobileActions({
    handleOpenFileTools: interchangePanels.openFiles,
    mobileLayerAction,
    mobileFileAction,
    fileInputRef,
    svgInputRef,
    tracingInputRef,
    patternPdfInputRef,
    handleAddLayer,
    handleRenameActiveLayer,
    handleToggleLayerVisibility,
    handleToggleLayerLock,
    handleMoveLayer,
    handleDeleteLayer,
    handleShowAllLayers,
    handleHideOtherLayers,
    handleMergeActiveLayerIntoBelow,
    handleFlattenAllLayers,
    handleSaveJson,
    handleSaveLcc,
    handleExportSvg,
    handleExportPdf,
    handleExportDxf,
    handleUndo,
    handleRedo,
    handleCopySelection,
    handlePasteClipboard,
    handleDeleteSelection,
    resetDocument,
    setShowLayerColorModal,
    setShowExportOptionsModal,
    setShowTemplateRepositoryModal,
    setShowLocalProjectsModal,
    setShowPatternToolsModal,
    setShowWizardModal,
    setShowPrintPreviewModal,
    setShowThreePreview,
  })
  const themeActions = useThemeActions({
    setThemeMode,
    setStatus,
  })
  const assetCommands = useEditorAssetCommands({
    loadedFontUrl,
    shapes,
    selectedShapeIds,
    selectedShapeIdSet,
    activeLayerId: activeLayer?.id ?? '',
    activeLineTypeId,
    setShapes,
    setSelectedShapeIds,
    setLoadedFontUrl,
    setStatus,
    fontInputRef,
  })

  const printPreviewState = usePrintPreviewState({
    lineTypes,
    activeLineTypeId,
    activeLayerId,
    showAnnotations,
    selectedShapeIdSet,
    patternPiecesById,
    annotationLabels,
    pieceGrainlineSegments,
    pieceNotchLines,
    piecePlacementGuides,
    printableShapes,
    stitchHoles,
    foldLines,
    lineTypesById,
  })
  const screenActions: EditorScreenShellActions = {
    editorStateActions, documentCommands, exportActions, fileActions, interchangePanels, historyActions, selectionActions, transformActions,
    layerActions, leatherImageFillActions, layerColorActions, constraintActions, sketchGroupActions,
    patternPieceCommands, hardwareMarkerActions, stitchActions, geometryActions, creationController, mobileActions, themeActions,
  }

  const {
    mobileShell,
    desktopShell,
    pieceInspectorContentProps,
    shouldLoadThreeWorkbench,
  } = useEditorScreenShells({
    resolvedThemeMode,
    documentState,
    uiState,
    selectionState,
    repositoryState,
    panelState,
    layerState,
    toolState,
    viewportState,
    workbenchShellState,
    screenRefs,
    derivedState,
    canvasController,
    patternPieceSelection,
    printPreviewState,
    previewElement,
    outlineChains,
    selectedEditableShape,
    stitchSimulatorSettings,
    actions: screenActions,
  })

  const overlay = useEditorScreenOverlay({
    resolvedThemeMode,
    documentState,
    uiState,
    selectionState,
    repositoryState,
    panelState,
    layerState,
    toolState,
    viewportState,
    workbenchShellState,
    screenRefs,
    derivedState,
    canvasController,
    patternPieceSelection,
    printPreviewState,
    previewElement,
    outlineChains,
    selectedEditableShape,
    stitchSimulatorSettings,
    actions: screenActions,
    mergedCatalogRepository,
    setStitchSimulatorSettings,
    boxStitchHelperSettings,
    setBoxStitchHelperSettings,
    showPieceInspectorModal,
    setShowPieceInspectorModal,
    pieceInspectorContentProps,
    templateActions,
    aiBuilderActions,
    tracingActions,
    backdropActions,
    assetCommands,
  })

  return {
    layout: {
      isMobileLayout,
      resolvedThemeMode,
      shouldLoadThreeWorkbench,
    },
    mobileShell,
    desktopShell,
    overlay: {
      ...overlay,
      recoveryProps: recovery.props,
      onOpenWallet: fileActions.handleOpenWallet,
      interchangeProps: {
        panels: interchangePanels,
        documentSessionKey: documentSessionId,
        buildCurrentDocFile,
        onSaveLcad: fileActions.handleSaveLcad,
        onManufacturingSettingsChange: setManufacturing,
        onLoadDocument: (doc: Parameters<typeof applyLoadedDocument>[0]) => flushSync(() => applyLoadedDocument(doc, 'Loaded cloud project')),
        onStatus: setStatus,
        selectedShapeIds,
        dxfImportProps: { setLayers, setLineTypes, setShapes, setSelectedShapeIds, setStatus, importSessionKey: documentSessionId },
      },
    },
  }
}
