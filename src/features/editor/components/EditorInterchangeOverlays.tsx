import { lazy, Suspense, useMemo, type ReactNode } from 'react'
import type { DocFile } from '../cad/cad-types'
import type { DxfImportActionsParams } from '../hooks/useDxfImportActions'
import type { useInterchangePanels } from '../hooks/useInterchangePanels'
import { useTranslate } from '../hooks/useTranslate'
import { ErrorBoundary } from './ErrorBoundary'
import type { ManufacturingSettings } from '../io/manufacturing/manufacturing-settings'
import { LibraryBackupPanel } from './LibraryBackupPanel'
import { ModalWindow } from './ModalWindow'
import './EditorInterchangeOverlays.css'

const DxfImportButton = lazy(() => import('./DxfImportButton').then((mod) => ({ default: mod.DxfImportButton })))
const StlExportModal = lazy(() => import('./StlExportModal').then((mod) => ({ default: mod.StlExportModal })))
const CloudCommunityDialog = lazy(() => import('./CloudCommunityDialog').then((mod) => ({ default: mod.CloudCommunityDialog })))

export type EditorInterchangeOverlaysProps = {
  panels: ReturnType<typeof useInterchangePanels>
  documentSessionKey?: number
  buildCurrentDocFile: () => DocFile
  onSaveLcad: () => void
  onLoadDocument: (doc: DocFile) => void
  onStatus: (message: string) => void
  selectedShapeIds: string[]
  dxfImportProps: DxfImportActionsParams
  onManufacturingSettingsChange?: (settings: ManufacturingSettings) => void
}

function ToolLoadingDialog({ onClose }: { onClose: () => void }) {
  const t = useTranslate()
  return (
    <ModalWindow title={t('interchange.opening', 'Opening tool')} size="s" onClose={onClose}>
      <p role="status">{t('common.loading', 'Loading…')}</p>
    </ModalWindow>
  )
}

function ToolFailureDialog({ onClose }: { onClose: () => void }) {
  const t = useTranslate()
  return (
    <ModalWindow title={t('interchange.unavailable', 'Tool unavailable')} size="s" onClose={onClose}>
      <p className="window-notice is-problem" role="alert">{t('interchange.loadFailed', 'Could not open this tool. Close it to continue editing; save your drawing before reloading to try again.')}</p>
    </ModalWindow>
  )
}

function FileToolsDialog({ panels, onSaveLcad, onStatus, children }: Pick<EditorInterchangeOverlaysProps, 'panels' | 'onSaveLcad' | 'onStatus'> & { children: ReactNode }) {
  const t = useTranslate()
  return (
    <ModalWindow title={t('interchange.title', 'File tools')} onClose={panels.close}>
      <section className="window-section">
        <h3>{t('interchange.dxfTitle', 'Import DXF')}</h3>
        <p className="hint">{t('interchange.dxfHint', 'Add CAD geometry to the current drawing. Choose file units or override them before importing.')}</p>
        <Suspense fallback={<span role="status">{t('common.loading', 'Loading…')}</span>}>{children}</Suspense>
      </section>
      <LibraryBackupPanel onStatus={onStatus} />
      <section className="window-section">
        <h3>{t('interchange.exportsTitle', 'Export and share')}</h3>
        <div className="button-row">
          <button type="button" onClick={onSaveLcad}>{t('interchange.saveLcad', 'Save LCAD')}</button>
          <button type="button" onClick={panels.openStl}>{t('interchange.exportStl', 'Export STL / jig')}</button>
          <button type="button" onClick={panels.openCloud}>{t('interchange.cloud', 'Cloud / Community')}</button>
        </div>
      </section>
    </ModalWindow>
  )
}

export function EditorInterchangeOverlays(props: EditorInterchangeOverlaysProps) {
  const { panels, documentSessionKey, buildCurrentDocFile } = props
  const t = useTranslate()
  const selectedShapeIds = useMemo(() => new Set(props.selectedShapeIds), [props.selectedShapeIds])
  // The builder returns a new object. Keep a snapshot until drawing state or
  // session changes, so unrelated status updates cannot restart a mesh worker.
  const documentSnapshot = useMemo(() => ({
    sessionKey: documentSessionKey,
    doc: panels.panel ? buildCurrentDocFile() : null,
  }), [documentSessionKey, buildCurrentDocFile, panels.panel])

  const doc = documentSnapshot.doc
  if (!panels.panel || !doc) return null
  return (
    <ErrorBoundary key={panels.panel} fallback={
      <ToolFailureDialog onClose={panels.close} />
    }>
      <Suspense fallback={<ToolLoadingDialog onClose={panels.close} />}>
        {panels.panel === 'files' ? (
          <FileToolsDialog panels={panels} onSaveLcad={props.onSaveLcad} onStatus={props.onStatus}>
            <DxfImportButton {...props.dxfImportProps} />
          </FileToolsDialog>
        ) : null}
        {panels.panel === 'stl' ? (
          <StlExportModal key={documentSnapshot.sessionKey ?? 0} open onClose={panels.close} doc={doc} selectedShapeIds={selectedShapeIds} onManufacturingSettingsChange={props.onManufacturingSettingsChange} onExported={() => props.onStatus(t('interchange.stlExported', 'Exported STL'))} />
        ) : null}
        {panels.panel === 'cloud' ? (
          <CloudCommunityDialog open onClose={panels.close} currentDoc={doc} onLoadDocument={props.onLoadDocument} onStatus={props.onStatus} />
        ) : null}
      </Suspense>
    </ErrorBoundary>
  )
}
