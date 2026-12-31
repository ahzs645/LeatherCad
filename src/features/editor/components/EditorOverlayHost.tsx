import { DeferredModal } from './DeferredModal'
import { lazy, type ChangeEventHandler, type ComponentProps, type RefObject } from 'react'
import { EditorHiddenInputs, type EditorHiddenInputsProps } from './EditorHiddenInputs'
import { EditorModalStack } from './EditorModalStack'
import { ErrorBoundary } from './ErrorBoundary'
import { PieceInspectorModal, type PieceInspectorModalProps } from './PieceInspectorModal'
import type { NestingModalProps } from './NestingModal'
import type { ProjectMemoModalProps } from './ProjectMemoModal'
import { EditorInterchangeOverlays, type EditorInterchangeOverlaysProps } from './EditorInterchangeOverlays'
import { ClosureLibraryHost } from './ClosureLibraryHost'
import { CuttingListHost } from './CuttingListHost'
import { PhotoTraceHost } from './PhotoTraceHost'
import { WalletStudioHost } from '../wallet-reference/WalletStudioHost'
import { DraftRecoveryDialog } from './DraftRecoveryDialog'
import type { DraftRecoveryDialogProps } from '../hooks/useDraftRecovery'

const ProjectMemoModal = lazy(() =>
  import('./ProjectMemoModal').then((mod) => ({ default: mod.ProjectMemoModal })),
)
const NestingModal = lazy(() =>
  import('./NestingModal').then((mod) => ({ default: mod.NestingModal })),
)

export type EditorOverlayHostProps = {
  modalStackProps: ComponentProps<typeof EditorModalStack>
  projectMemoModalProps: ProjectMemoModalProps
  pieceInspectorModalProps: PieceInspectorModalProps | null
  nestingModalProps: NestingModalProps
  hiddenInputsProps: EditorHiddenInputsProps
  fontInputRef: RefObject<HTMLInputElement | null>
  onFontInputChange: ChangeEventHandler<HTMLInputElement>
  interchangeProps?: EditorInterchangeOverlaysProps
  recoveryProps?: DraftRecoveryDialogProps
  onOpenWallet?: ComponentProps<typeof WalletStudioHost>['onOpen']
}

export function EditorOverlayHost({
  modalStackProps,
  projectMemoModalProps,
  pieceInspectorModalProps,
  nestingModalProps,
  hiddenInputsProps,
  fontInputRef,
  onFontInputChange,
  interchangeProps,
  recoveryProps,
  onOpenWallet,
}: EditorOverlayHostProps) {
  return (
    <>
      <ErrorBoundary>
        <EditorModalStack {...modalStackProps} />
      </ErrorBoundary>
      <DeferredModal open={projectMemoModalProps.open}>
        <ProjectMemoModal {...projectMemoModalProps} />
      </DeferredModal>
      {pieceInspectorModalProps ? <PieceInspectorModal {...pieceInspectorModalProps} /> : null}
      <DeferredModal open={nestingModalProps.open}>
        <NestingModal {...nestingModalProps} />
      </DeferredModal>
      <ErrorBoundary>
        <CuttingListHost />
        <ClosureLibraryHost />
      </ErrorBoundary>
      {onOpenWallet && <ErrorBoundary><WalletStudioHost onOpen={onOpenWallet} /></ErrorBoundary>}
      <ErrorBoundary>
        <PhotoTraceHost />
      </ErrorBoundary>
      <EditorHiddenInputs {...hiddenInputsProps} />
      {interchangeProps ? <div className="editor-interchange-overlays"><EditorInterchangeOverlays {...interchangeProps} /></div> : null}
      {recoveryProps ? <DraftRecoveryDialog {...recoveryProps} /> : null}
      <input
        ref={fontInputRef}
        type="file"
        accept=".ttf,.otf,.woff"
        style={{ display: 'none' }}
        onChange={onFontInputChange}
      />
    </>
  )
}
