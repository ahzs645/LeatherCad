import type { ComponentProps, RefObject } from 'react'
import { useTranslate } from '../hooks/useTranslate'
import { useOptionalEditorToolState } from '../state/providers/EditorToolStateProvider'
import { DimensionToolOptions } from './DimensionToolOptions'
import { EditCommandBar } from './EditCommandBar'
import { EditorCanvasPane } from './EditorCanvasPane'
import { MobileFaceJoinBar } from './FaceJoinBar'
import { ErrorBoundary } from './ErrorBoundary'
import { EditorPreviewPane } from './EditorPreviewPane'
import { EditorStatusBar } from './EditorStatusBar'
import { EditorTopbar } from './EditorTopbar'
import { MobileLeatherSheet } from './MobileLeatherSheet'
import { PrecisionCommandPanel } from './PrecisionCommandPanel'

type EditorMobileShellProps = {
  workspaceRef: RefObject<HTMLElement | null>
  workspaceClassName: string
  topbarProps: ComponentProps<typeof EditorTopbar>
  canvasPaneProps: ComponentProps<typeof EditorCanvasPane>
  hideCanvasPane: boolean
  previewPaneProps: ComponentProps<typeof EditorPreviewPane>
  precisionPanelProps: Omit<ComponentProps<typeof PrecisionCommandPanel>, 'variant'>
  statusBarProps: ComponentProps<typeof EditorStatusBar>
}

export function EditorMobileShell({
  workspaceRef,
  workspaceClassName,
  topbarProps,
  canvasPaneProps,
  hideCanvasPane,
  previewPaneProps,
  precisionPanelProps,
  statusBarProps,
}: EditorMobileShellProps) {
  const toolState = useOptionalEditorToolState()
  const commandMode = toolState?.cadCommandMode
  const t = useTranslate()
  return (
    <>
      <EditorTopbar {...topbarProps} />

      <main ref={workspaceRef} className={workspaceClassName}>
        {/* The stage wrapper — not just the pane inside it — has to go when the 2D
            lane is hidden. It is a grid item, so leaving it mounted lets it claim
            the workspace's only explicit row and pushes the 3D pane into an
            auto-sized implicit row. On a phone that cost the 3D canvas 170px. */}
        <div className={`canvas-stage ${hideCanvasPane ? 'panel-hidden' : ''}`}>
          <ErrorBoundary>
            {commandMode && (
              <EditCommandBar
                mode={commandMode}
                displayUnit={canvasPaneProps.displayUnit}
                selectionCount={canvasPaneProps.selectedShapeIdSet.size}
                onRunCommand={precisionPanelProps.onRunCommand}
              />
            )}
            {!commandMode && toolState?.tool === 'dimension' && (
              <div className="tool-options-bar edit-command-bar dimension-tool-bar" role="toolbar" aria-label={t('Tool options')}>
                <DimensionToolOptions displayUnit={canvasPaneProps.displayUnit} />
              </div>
            )}
            {!commandMode && <MobileFaceJoinBar tool={toolState?.tool} onRunCommand={precisionPanelProps.onRunCommand} />}
            <EditorCanvasPane {...canvasPaneProps} hideCanvasPane={hideCanvasPane} />
            {commandMode === 'leather' && <MobileLeatherSheet selectedShapeIdSet={canvasPaneProps.selectedShapeIdSet} onFitView={canvasPaneProps.onFitView} />}
          </ErrorBoundary>
        </div>

        <ErrorBoundary>
          <EditorPreviewPane {...previewPaneProps} />
        </ErrorBoundary>
      </main>

      <PrecisionCommandPanel {...precisionPanelProps} />

      <EditorStatusBar {...statusBarProps} />
    </>
  )
}
