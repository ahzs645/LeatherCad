import { PatternLibraryHost } from './PatternLibraryHost'
import { DeferredModal } from './DeferredModal'
import { lazy, Suspense, type ComponentProps } from 'react'
import { LineTypePalette } from './LineTypePalette'

const ExportModal = lazy(() =>
  import('./ExportModal').then((mod) => ({ default: mod.ExportModal })),
)
const ExportOptionsModal = lazy(() =>
  import('./ExportOptionsModal').then((mod) => ({ default: mod.ExportOptionsModal })),
)
const HelpModal = lazy(() =>
  import('./HelpModal').then((mod) => ({ default: mod.HelpModal })),
)
const PrintPreviewModal = lazy(() =>
  import('./PrintPreviewModal').then((mod) => ({ default: mod.PrintPreviewModal })),
)
const TemplateRepositoryModal = lazy(() =>
  import('./TemplateRepositoryModal').then((mod) => ({ default: mod.TemplateRepositoryModal })),
)
const LocalProjectsModal = lazy(() =>
  import('./LocalProjectsModal').then((mod) => ({ default: mod.LocalProjectsModal })),
)
const PatternToolsModal = lazy(() =>
  import('./PatternToolsModal').then((mod) => ({ default: mod.PatternToolsModal })),
)
const AiBuilderModal = lazy(() =>
  import('./AiBuilderModal').then((mod) => ({ default: mod.AiBuilderModal })),
)
const TracingModal = lazy(() =>
  import('./TracingModal').then((mod) => ({ default: mod.TracingModal })),
)
const SvgImportOptionsModal = lazy(() =>
  import('./SvgImportOptionsModal').then((mod) => ({ default: mod.SvgImportOptionsModal })),
)
const LayerColorModal = lazy(() =>
  import('./LayerColorModal').then((mod) => ({ default: mod.LayerColorModal })),
)
const StitchSimulatorModal = lazy(() =>
  import('./StitchSimulatorModal').then((mod) => ({ default: mod.StitchSimulatorModal })),
)
const BoxStitchModal = lazy(() =>
  import('./BoxStitchModal').then((mod) => ({ default: mod.BoxStitchModal })),
)
const BoxStitchHelperModal = lazy(() =>
  import('./BoxStitchHelperModal').then((mod) => ({ default: mod.BoxStitchHelperModal })),
)
const MandalaModal = lazy(() =>
  import('./MandalaModal').then((mod) => ({ default: mod.MandalaModal })),
)
const WizardModal = lazy(() =>
  import('./WizardModal').then((mod) => ({ default: mod.WizardModal })),
)
const BackdropModal = lazy(() =>
  import('./BackdropModal').then((mod) => ({ default: mod.BackdropModal })),
)
const LetterStampModal = lazy(() =>
  import('./LetterStampModal').then((mod) => ({ default: mod.LetterStampModal })),
)
const ChangeShapeSizeModal = lazy(() =>
  import('./ChangeShapeSizeModal').then((mod) => ({ default: mod.ChangeShapeSizeModal })),
)
const MoveCopyDistanceModal = lazy(() =>
  import('./MoveCopyDistanceModal').then((mod) => ({ default: mod.MoveCopyDistanceModal })),
)
const SpecifyRotationModal = lazy(() =>
  import('./SpecifyRotationModal').then((mod) => ({ default: mod.SpecifyRotationModal })),
)
const SpecifyScaleModal = lazy(() =>
  import('./SpecifyScaleModal').then((mod) => ({ default: mod.SpecifyScaleModal })),
)
const FontListModal = lazy(() =>
  import('./FontListModal').then((mod) => ({ default: mod.FontListModal })),
)
const OptionsModal = lazy(() =>
  import('./OptionsModal').then((mod) => ({ default: mod.OptionsModal })),
)
const LengthAdjustModal = lazy(() =>
  import('./LengthAdjustModal').then((mod) => ({ default: mod.LengthAdjustModal })),
)
const DimensionInspectorModal = lazy(() =>
  import('./DimensionInspectorModal').then((mod) => ({ default: mod.DimensionInspectorModal })),
)

type EditorModalStackProps = {
  lineTypePaletteProps: ComponentProps<typeof LineTypePalette>
  helpModalProps: ComponentProps<typeof HelpModal>
  layerColorModalProps: ComponentProps<typeof LayerColorModal>
  exportModalProps: ComponentProps<typeof ExportModal>
  exportOptionsModalProps: ComponentProps<typeof ExportOptionsModal>
  localProjectsModalProps: ComponentProps<typeof LocalProjectsModal>
  patternLibraryModalProps: ComponentProps<typeof PatternLibraryHost>
  templateRepositoryModalProps: ComponentProps<typeof TemplateRepositoryModal>
  patternToolsModalProps: ComponentProps<typeof PatternToolsModal>
  aiBuilderModalProps: ComponentProps<typeof AiBuilderModal>
  tracingModalProps: ComponentProps<typeof TracingModal>
  svgImportOptionsModalProps?: ComponentProps<typeof SvgImportOptionsModal>
  printPreviewModalProps: ComponentProps<typeof PrintPreviewModal>
  stitchSimulatorModalProps?: ComponentProps<typeof StitchSimulatorModal>
  boxStitchHelperModalProps?: ComponentProps<typeof BoxStitchHelperModal>
  boxStitchModalProps?: ComponentProps<typeof BoxStitchModal>
  mandalaModalProps?: ComponentProps<typeof MandalaModal>
  wizardModalProps?: ComponentProps<typeof WizardModal>
  backdropModalProps?: ComponentProps<typeof BackdropModal>
  letterStampModalProps?: ComponentProps<typeof LetterStampModal>
  changeShapeSizeModalProps?: ComponentProps<typeof ChangeShapeSizeModal>
  moveCopyDistanceModalProps?: ComponentProps<typeof MoveCopyDistanceModal>
  specifyRotationModalProps?: ComponentProps<typeof SpecifyRotationModal>
  specifyScaleModalProps?: ComponentProps<typeof SpecifyScaleModal>
  fontListModalProps?: ComponentProps<typeof FontListModal>
  optionsModalProps?: ComponentProps<typeof OptionsModal>
  lengthAdjustModalProps?: ComponentProps<typeof LengthAdjustModal>
  dimensionInspectorModalProps?: ComponentProps<typeof DimensionInspectorModal>
}

export function EditorModalStack({
  lineTypePaletteProps,
  helpModalProps,
  layerColorModalProps,
  exportModalProps,
  exportOptionsModalProps,
  localProjectsModalProps,
  patternLibraryModalProps,
  templateRepositoryModalProps,
  patternToolsModalProps,
  aiBuilderModalProps,
  tracingModalProps,
  svgImportOptionsModalProps,
  printPreviewModalProps,
  stitchSimulatorModalProps,
  boxStitchHelperModalProps,
  boxStitchModalProps,
  mandalaModalProps,
  wizardModalProps,
  backdropModalProps,
  letterStampModalProps,
  changeShapeSizeModalProps,
  moveCopyDistanceModalProps,
  specifyRotationModalProps,
  specifyScaleModalProps,
  fontListModalProps,
  optionsModalProps,
  lengthAdjustModalProps,
  dimensionInspectorModalProps,
}: EditorModalStackProps) {
  return (
    <>
      <LineTypePalette {...lineTypePaletteProps} />
      <DeferredModal open={helpModalProps.open}>
        <HelpModal {...helpModalProps} />
      </DeferredModal>
      <DeferredModal open={layerColorModalProps.open}>
        <LayerColorModal {...layerColorModalProps} />
      </DeferredModal>
      <DeferredModal open={exportModalProps.open}>
        <ExportModal {...exportModalProps} />
      </DeferredModal>
      <DeferredModal open={exportOptionsModalProps.open}>
        <ExportOptionsModal {...exportOptionsModalProps} />
      </DeferredModal>
      <DeferredModal open={localProjectsModalProps.open}>
        <LocalProjectsModal {...localProjectsModalProps} />
      </DeferredModal>
      <DeferredModal open={templateRepositoryModalProps.open}>
        <TemplateRepositoryModal {...templateRepositoryModalProps} />
      </DeferredModal>
      <PatternLibraryHost {...patternLibraryModalProps} />
      <DeferredModal open={patternToolsModalProps.open}>
        <PatternToolsModal {...patternToolsModalProps} />
      </DeferredModal>
      <DeferredModal open={aiBuilderModalProps.open}>
        <AiBuilderModal {...aiBuilderModalProps} />
      </DeferredModal>
      <DeferredModal open={tracingModalProps.open}>
        <TracingModal {...tracingModalProps} />
      </DeferredModal>
      {svgImportOptionsModalProps?.open && (
        <Suspense fallback={null}>
          <SvgImportOptionsModal
            key={`${svgImportOptionsModalProps.fileName}-${svgImportOptionsModalProps.sourceWidthMm}-${svgImportOptionsModalProps.sourceHeightMm}`}
            {...svgImportOptionsModalProps}
          />
        </Suspense>
      )}
      <DeferredModal open={printPreviewModalProps.open}>
        <PrintPreviewModal {...printPreviewModalProps} />
      </DeferredModal>
      {stitchSimulatorModalProps && (
        <DeferredModal open={stitchSimulatorModalProps.open}>
          <StitchSimulatorModal
            key={`${stitchSimulatorModalProps.open}-${stitchSimulatorModalProps.settings.stitchType}-${stitchSimulatorModalProps.settings.endHoleId ?? 'end'}-${stitchSimulatorModalProps.stitchHoleCount}`}
            {...stitchSimulatorModalProps}
          />
        </DeferredModal>
      )}
      {boxStitchModalProps && (
        <DeferredModal open={boxStitchModalProps.open}>
          <BoxStitchModal {...boxStitchModalProps} />
        </DeferredModal>
      )}
      {boxStitchHelperModalProps && (
        <DeferredModal open={boxStitchHelperModalProps.open}>
          <BoxStitchHelperModal
            key={`${boxStitchHelperModalProps.open}-${boxStitchHelperModalProps.settings.distanceMm}-${boxStitchHelperModalProps.settings.stretchCompensationPercent}-${boxStitchHelperModalProps.selectedShapeCount}`}
            {...boxStitchHelperModalProps}
          />
        </DeferredModal>
      )}
      {mandalaModalProps && (
        <DeferredModal open={mandalaModalProps.open}>
          <MandalaModal {...mandalaModalProps} />
        </DeferredModal>
      )}
      {wizardModalProps?.open && (
        <Suspense fallback={null}>
          <WizardModal {...wizardModalProps} />
        </Suspense>
      )}
      {backdropModalProps?.open && (
        <Suspense fallback={null}>
          <BackdropModal {...backdropModalProps} />
        </Suspense>
      )}
      {letterStampModalProps && (
        <DeferredModal open={letterStampModalProps.open}>
          <LetterStampModal {...letterStampModalProps} />
        </DeferredModal>
      )}
      {changeShapeSizeModalProps?.open && (
        <Suspense fallback={null}>
          <ChangeShapeSizeModal
            key={`${changeShapeSizeModalProps.currentWidth}-${changeShapeSizeModalProps.currentHeight}-${changeShapeSizeModalProps.selectedLineLengthMm ?? 'none'}-${changeShapeSizeModalProps.selectedLineAngleDeg ?? 'none'}-${changeShapeSizeModalProps.selectedArcRadiusMm ?? 'none'}-${changeShapeSizeModalProps.selectedArcSweepDeg ?? 'none'}-${changeShapeSizeModalProps.selectedTextRadiusMm ?? 'none'}-${changeShapeSizeModalProps.selectedTextSweepDeg ?? 'none'}-${changeShapeSizeModalProps.selectedTextTrackingMm ?? 'none'}`}
            {...changeShapeSizeModalProps}
          />
        </Suspense>
      )}
      {moveCopyDistanceModalProps?.open && (
        <Suspense fallback={null}>
          <MoveCopyDistanceModal
            key={`move-copy-${moveCopyDistanceModalProps.open}-${moveCopyDistanceModalProps.mode}`}
            {...moveCopyDistanceModalProps}
          />
        </Suspense>
      )}
      {specifyRotationModalProps?.open && (
        <Suspense fallback={null}>
          <SpecifyRotationModal key={`rot-${specifyRotationModalProps.open}`} {...specifyRotationModalProps} />
        </Suspense>
      )}
      {specifyScaleModalProps?.open && (
        <Suspense fallback={null}>
          <SpecifyScaleModal
            key={`scale-${specifyScaleModalProps.open}-${specifyScaleModalProps.axis}`}
            {...specifyScaleModalProps}
          />
        </Suspense>
      )}
      {fontListModalProps?.open && (
        <Suspense fallback={null}>
          <FontListModal {...fontListModalProps} />
        </Suspense>
      )}
      {optionsModalProps?.open && (
        <Suspense fallback={null}>
          <OptionsModal {...optionsModalProps} />
        </Suspense>
      )}
      {lengthAdjustModalProps?.open && (
        <Suspense fallback={null}>
          <LengthAdjustModal
            key={`length-${lengthAdjustModalProps.open}-${lengthAdjustModalProps.currentLengthMm}`}
            {...lengthAdjustModalProps}
          />
        </Suspense>
      )}
      {dimensionInspectorModalProps?.open && (
        <Suspense fallback={null}>
          <DimensionInspectorModal {...dimensionInspectorModalProps} />
        </Suspense>
      )}
    </>
  )
}
