import type { ComponentProps } from 'react'
import { EditorPreviewPane } from '../components/EditorPreviewPane'
import { sanitizeFoldLine } from '../editor-parsers'
import { useEditorDocumentActions, useEditorDocumentSelector } from '../state/providers/EditorDocumentStateProvider'
import { useEditorLayerActions, useEditorLayerSelector } from '../state/providers/EditorLayerStateProvider'
import { useEditorSelectionSelector } from '../state/providers/EditorSelectionStateProvider'
import { useEditorUIActions, useEditorUISelector } from '../state/providers/EditorUIStateProvider'

type UseEditorPreviewPanePropsParams = Pick<
  ComponentProps<typeof EditorPreviewPane>,
  | 'shapes'
  | 'stitchHoles'
  | 'themeMode'
  | 'activeLayer'
  | 'layerStackLevels'
  | 'layerColorsById'
> & {
  hidePreviewPane: boolean
  onClearDraft: ComponentProps<typeof EditorPreviewPane>['onClearDraft']
  onAddLayer: ComponentProps<typeof EditorPreviewPane>['onAddLayer']
  onRenameActiveLayer: ComponentProps<typeof EditorPreviewPane>['onRenameActiveLayer']
  onMoveLayerUp: ComponentProps<typeof EditorPreviewPane>['onMoveLayerUp']
  onMoveLayerDown: ComponentProps<typeof EditorPreviewPane>['onMoveLayerDown']
  onDeleteLayer: ComponentProps<typeof EditorPreviewPane>['onDeleteLayer']
  onShowAllLayers: ComponentProps<typeof EditorPreviewPane>['onShowAllLayers']
  onHideOtherLayers: ComponentProps<typeof EditorPreviewPane>['onHideOtherLayers']
  onSelectActiveLayerShapes: ComponentProps<typeof EditorPreviewPane>['onSelectActiveLayerShapes']
  onMoveSelectionToActiveLayer: ComponentProps<typeof EditorPreviewPane>['onMoveSelectionToActiveLayer']
  onMergeActiveLayerIntoBelow: ComponentProps<typeof EditorPreviewPane>['onMergeActiveLayerIntoBelow']
  onFlattenAllLayers: ComponentProps<typeof EditorPreviewPane>['onFlattenAllLayers']
  onOpenLayerColorModal: ComponentProps<typeof EditorPreviewPane>['onOpenLayerColorModal']
}

export function useEditorPreviewPaneProps(params: UseEditorPreviewPanePropsParams): ComponentProps<typeof EditorPreviewPane> {
  const {
    hidePreviewPane,
    shapes,
    stitchHoles,
    themeMode,
    activeLayer,
    layerStackLevels,
    layerColorsById,
    onClearDraft,
    onAddLayer,
    onRenameActiveLayer,
    onMoveLayerUp,
    onMoveLayerDown,
    onDeleteLayer,
    onShowAllLayers,
    onHideOtherLayers,
    onSelectActiveLayerShapes,
    onMoveSelectionToActiveLayer,
    onMergeActiveLayerIntoBelow,
    onFlattenAllLayers,
    onOpenLayerColorModal,
  } = params
  const { layers } = useEditorLayerSelector((state) => ({
    layers: state.layers,
  }))
  const { setLayers, setActiveLayerId } = useEditorLayerActions()
  const selectedShapeIds = useEditorSelectionSelector((state) => state.selectedShapeIds)
  const {
    stitchThreadColor,
    patternPieces,
    pieceInterfaces,
    assemblyConnections,
    piecePlacements3d,
    seamConnections,
    hardwareMarkers,
    faceJoins,
    threePreviewSettings,
    avatars,
    threeTextureSource,
    threeTextureShapeIds,
    foldLines,
    lineTypes,
  } = useEditorDocumentSelector((state) => ({
    stitchThreadColor: state.stitchThreadColor,
    patternPieces: state.patternPieces,
    pieceInterfaces: state.pieceInterfaces,
    assemblyConnections: state.assemblyConnections,
    piecePlacements3d: state.piecePlacements3d,
    seamConnections: state.seamConnections,
    hardwareMarkers: state.hardwareMarkers,
    faceJoins: state.faceJoins,
    threePreviewSettings: state.threePreviewSettings,
    avatars: state.avatars,
    threeTextureSource: state.threeTextureSource,
    threeTextureShapeIds: state.threeTextureShapeIds,
    foldLines: state.foldLines,
    lineTypes: state.lineTypes,
  }))
  const {
    setFoldLines,
    setStitchThreadColor,
    setPiecePlacements3d,
    setThreePreviewSettings,
    setAvatars,
    setThreeTextureSource,
    setThreeTextureShapeIds,
  } = useEditorDocumentActions()
  const {
    showThreePreview,
    isMobileLayout,
    mobileViewMode,
    sidePanelTab,
    show3dInMain,
  } = useEditorUISelector((state) => ({
    showThreePreview: state.showThreePreview,
    isMobileLayout: state.isMobileLayout,
    mobileViewMode: state.mobileViewMode,
    sidePanelTab: state.sidePanelTab,
    show3dInMain: state.show3dInMain,
  }))
  const { setSidePanelTab, setShow3dInMain, setShowThreePreview } = useEditorUIActions()

  return {
    showSidePanel: showThreePreview,
    hidePreviewPane,
    isMobileLayout,
    mobileViewMode,
    sidePanelTab,
    onSetSidePanelTab: setSidePanelTab,
    shapes,
    selectedShapeIds,
    stitchHoles,
    stitchThreadColor,
    onSetStitchThreadColor: setStitchThreadColor,
    patternPieces,
    pieceInterfaces,
    assemblyConnections,
    piecePlacements3d,
    seamConnections,
    hardwareMarkers,
    faceJoins,
    threePreviewSettings,
    avatars,
    onSetPiecePlacements3d: setPiecePlacements3d,
    onSetThreePreviewSettings: setThreePreviewSettings,
    onSetAvatars: setAvatars,
    threeTextureSource,
    onSetThreeTextureSource: setThreeTextureSource,
    threeTextureShapeIds,
    onSetThreeTextureShapeIds: setThreeTextureShapeIds,
    foldLines,
    layers,
    lineTypes,
    themeMode,
    onUpdateFoldLine: (foldLineId, updates) =>
      setFoldLines((previous) =>
        previous.map((foldLine) =>
          foldLine.id === foldLineId
            ? sanitizeFoldLine({
                ...foldLine,
                ...updates,
              })
            : foldLine,
        ),
      ),
    activeLayer,
    layerStackLevels,
    layerColorsById,
    onSetActiveLayerId: setActiveLayerId,
    onClearDraft,
    onAddLayer,
    onRenameActiveLayer,
    onToggleLayerVisibility: (layerId: string) =>
      setLayers((previous) =>
        previous.map((layer) =>
          layer.id === layerId ? { ...layer, visible: !layer.visible } : layer,
        ),
      ),
    onToggleLayerLock: (layerId: string) =>
      setLayers((previous) =>
        previous.map((layer) =>
          layer.id === layerId ? { ...layer, locked: !layer.locked } : layer,
        ),
      ),
    onMoveLayerUp,
    onMoveLayerDown,
    onDeleteLayer,
    onShowAllLayers,
    onHideOtherLayers,
    onSelectActiveLayerShapes,
    onMoveSelectionToActiveLayer,
    onMergeActiveLayerIntoBelow,
    onFlattenAllLayers,
    onOpenLayerColorModal,
    show3dInMain,
    onToggle3dInMain: () => {
      setShow3dInMain((previous) => {
        const next = !previous
        if (next) {
          setSidePanelTab('3d')
          setShowThreePreview(true)
        }
        return next
      })
    },
  }
}
