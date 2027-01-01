import type { Dispatch, RefObject, SetStateAction } from 'react'
import type { MobileFileAction, MobileLayerAction } from '../editor-types'
import { showClosureLibrary } from '../ops/closure-library-store'
import { showPatternLibrary } from '../ops/pattern-library-store'
import { showWalletStudio } from '../wallet-reference/studio-store'
import { showCuttingList } from '../ops/cutting-list-store'
import { openPhotoTrace } from '../ops/photo-trace/photo-trace-store'

type UseMobileActionsParams = {
  mobileLayerAction: MobileLayerAction
  mobileFileAction: MobileFileAction
  fileInputRef: RefObject<HTMLInputElement | null>
  svgInputRef: RefObject<HTMLInputElement | null>
  tracingInputRef: RefObject<HTMLInputElement | null>
  patternPdfInputRef: RefObject<HTMLInputElement | null>
  handleAddLayer: () => void
  handleRenameActiveLayer: () => void
  handleToggleLayerVisibility: () => void
  handleToggleLayerLock: () => void
  handleMoveLayer: (direction: -1 | 1) => void
  handleDeleteLayer: () => void
  handleShowAllLayers: () => void
  handleHideOtherLayers: () => void
  handleMergeActiveLayerIntoBelow: () => void
  handleFlattenAllLayers: () => void
  handleSaveJson: () => void
  handleOpenFileTools: () => void
  handleSaveLcc: () => void
  handleExportSvg: () => void
  handleExportPdf: () => void
  handleExportDxf: () => void
  handleUndo: () => void
  handleRedo: () => void
  handleCopySelection: () => void
  handlePasteClipboard: () => void
  handleDeleteSelection: () => void
  resetDocument: () => void
  setShowLayerColorModal: Dispatch<SetStateAction<boolean>>
  setShowExportOptionsModal: Dispatch<SetStateAction<boolean>>
  setShowLocalProjectsModal: Dispatch<SetStateAction<boolean>>
  setShowTemplateRepositoryModal: Dispatch<SetStateAction<boolean>>
  setShowPatternToolsModal: Dispatch<SetStateAction<boolean>>
  setShowWizardModal: Dispatch<SetStateAction<boolean>>
  setShowPrintPreviewModal: Dispatch<SetStateAction<boolean>>
  setShowThreePreview: Dispatch<SetStateAction<boolean>>
}

export function useMobileActions(params: UseMobileActionsParams) {
  const {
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
    handleOpenFileTools,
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
    setShowLocalProjectsModal,
    setShowTemplateRepositoryModal,
    setShowPatternToolsModal,
    setShowWizardModal,
    setShowPrintPreviewModal,
    setShowThreePreview,
  } = params

  const handleRunMobileLayerAction = () => {
    if (mobileLayerAction === 'add') {
      handleAddLayer()
      return
    }

    if (mobileLayerAction === 'rename') {
      handleRenameActiveLayer()
      return
    }

    if (mobileLayerAction === 'toggle-visibility') {
      handleToggleLayerVisibility()
      return
    }

    if (mobileLayerAction === 'toggle-lock') {
      handleToggleLayerLock()
      return
    }

    if (mobileLayerAction === 'move-up') {
      handleMoveLayer(-1)
      return
    }

    if (mobileLayerAction === 'move-down') {
      handleMoveLayer(1)
      return
    }

    if (mobileLayerAction === 'delete') {
      handleDeleteLayer()
      return
    }

    if (mobileLayerAction === 'show-all') {
      handleShowAllLayers()
      return
    }

    if (mobileLayerAction === 'hide-others') {
      handleHideOtherLayers()
      return
    }

    if (mobileLayerAction === 'merge-below') {
      handleMergeActiveLayerIntoBelow()
      return
    }

    if (mobileLayerAction === 'flatten-all') {
      handleFlattenAllLayers()
      return
    }

    setShowLayerColorModal(true)
  }

  const handleRunMobileFileAction = () => {
    if (mobileFileAction === 'file-tools') {
      handleOpenFileTools()
      return
    }
    if (mobileFileAction === 'save-json') {
      handleSaveJson()
      return
    }

    if (mobileFileAction === 'save-lcc') {
      handleSaveLcc()
      return
    }

    if (mobileFileAction === 'load-json') {
      fileInputRef.current?.click()
      return
    }

    if (mobileFileAction === 'import-svg') {
      svgInputRef.current?.click()
      return
    }

    if (mobileFileAction === 'export-svg') {
      handleExportSvg()
      return
    }

    if (mobileFileAction === 'export-pdf') {
      handleExportPdf()
      return
    }

    if (mobileFileAction === 'export-dxf') {
      handleExportDxf()
      return
    }

    if (mobileFileAction === 'export-options') {
      setShowExportOptionsModal(true)
      return
    }

    if (mobileFileAction === 'local-projects') {
      setShowLocalProjectsModal(true)
      return
    }

    if (mobileFileAction === 'template-repository') {
      setShowTemplateRepositoryModal(true)
      return
    }

    if (mobileFileAction === 'pattern-tools') {
      setShowPatternToolsModal(true)
      return
    }

    if (mobileFileAction === 'pattern-generators') {
      setShowWizardModal(true)
      return
    }

    if (mobileFileAction === 'import-tracing') {
      tracingInputRef.current?.click()
      return
    }

    if (mobileFileAction === 'photo-trace') {
      openPhotoTrace()
      return
    }

    if (mobileFileAction === 'import-pattern-pdf') {
      patternPdfInputRef.current?.click()
      return
    }

    if (mobileFileAction === 'cutting-list') {
      showCuttingList('list')
      return
    }

    if (mobileFileAction === 'pattern-library') {
      showPatternLibrary(true)
      return
    }

    if (mobileFileAction === 'wallet-studio') {
      showWalletStudio()
      return
    }

    if (mobileFileAction === 'closure-library') {
      showClosureLibrary(true)
      return
    }

    if (mobileFileAction === 'instructions') {
      showCuttingList('steps')
      return
    }

    if (mobileFileAction === 'print-preview') {
      setShowPrintPreviewModal(true)
      return
    }

    if (mobileFileAction === 'undo') {
      handleUndo()
      return
    }

    if (mobileFileAction === 'redo') {
      handleRedo()
      return
    }

    if (mobileFileAction === 'copy') {
      handleCopySelection()
      return
    }

    if (mobileFileAction === 'paste') {
      handlePasteClipboard()
      return
    }

    if (mobileFileAction === 'delete') {
      handleDeleteSelection()
      return
    }

    if (mobileFileAction === 'toggle-3d') {
      setShowThreePreview((previous) => !previous)
      return
    }

    resetDocument()
  }

  return {
    handleRunMobileLayerAction,
    handleRunMobileFileAction,
  }
}
