import { useTranslate, type Translator } from '../hooks/useTranslate'
import { fillText } from '../ops/fill-text'
import { useEffect, useMemo, useState } from 'react'
import type { StoredEditorDocument } from '../localdb/app-data-client'
import { withEditorLocalDataClient } from '../localdb/editor-local-data-client'
import { ModalWindow } from './ModalWindow'

type LocalProjectsModalProps = {
  open: boolean
  activeLocalDocumentId: string | null
  onClose: () => void
  onSaveCurrent: () => Promise<void>
  onLoadProject: (documentId: string) => Promise<void>
  onDeleteProject: (documentId: string) => Promise<void>
}

function formatDate(timestamp: number) {
  return new Date(timestamp).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function projectMeta(project: StoredEditorDocument, t: Translator) {
  const shapeCount = project.doc.objects.length
  const layerCount = project.doc.layers.length
  return fillText(t('{contents} · updated {date}'), {
    contents: [fillText(t(shapeCount === 1 ? '{count} shape' : '{count} shapes'), { count: shapeCount }), fillText(t(layerCount === 1 ? '{count} layer' : '{count} layers'), { count: layerCount })].join(', '),
    date: formatDate(project.updatedAt),
  })
}

export function LocalProjectsModal({
  open,
  activeLocalDocumentId,
  onClose,
  onSaveCurrent,
  onLoadProject,
  onDeleteProject,
}: LocalProjectsModalProps) {
  const t = useTranslate()
  const [projects, setProjects] = useState<StoredEditorDocument[]>([])
  const [manualSelectedProjectId, setManualSelectedProjectId] = useState<string | null | undefined>(undefined)
  const [loading, setLoading] = useState(false)
  const selectedProjectId = manualSelectedProjectId === undefined ? activeLocalDocumentId : manualSelectedProjectId

  const selectedProject = useMemo(
    () => projects.find((project) => project.id === selectedProjectId) ?? null,
    [projects, selectedProjectId],
  )

  const refreshProjects = async () => {
    setLoading(true)
    const nextProjects = await withEditorLocalDataClient((client) => client.documents.list())
    setProjects(nextProjects ?? [])
    setLoading(false)
  }

  useEffect(() => {
    if (!open) {
      return
    }
    const timeout = window.setTimeout(() => {
      void refreshProjects()
    }, 0)
    return () => window.clearTimeout(timeout)
  }, [activeLocalDocumentId, open])

  if (!open) {
    return null
  }

  const openSelected = () => {
    if (selectedProject) void onLoadProject(selectedProject.id).then(onClose)
  }
  const deleteSelected = () => {
    if (!selectedProject) return
    void onDeleteProject(selectedProject.id).then(() => {
      setManualSelectedProjectId(null)
      return refreshProjects()
    })
  }

  return (
    <ModalWindow
      title={t('Local projects')} subtitle={t('Open, save, or remove projects stored in this browser.')} onClose={onClose}
      footerStart={<button type="button" className="button-danger" onClick={deleteSelected} disabled={!selectedProject}>{t('Delete project')}</button>}
      footer={<>
        <button type="button" onClick={onClose}>{t('Cancel')}</button>
        <button type="button" className="button-primary" onClick={openSelected} disabled={!selectedProject}>{t('Open project')}</button>
      </>}
    >
      <div className="button-row">
        <button type="button" onClick={() => void onSaveCurrent().then(refreshProjects)}>{t('Save current project')}</button>
        <button type="button" onClick={() => void refreshProjects()}>{t('Refresh')}</button>
      </div>
      {loading ? (
        <p className="hint">{t('Loading local projects...')}</p>
      ) : projects.length === 0 ? (
        <p className="hint">{t('No local projects saved yet.')}</p>
      ) : (
        <div className="window-list">
          {projects.map((project) => (
            <label key={project.id}>
              <input
                type="radio"
                name="local-project"
                checked={selectedProjectId === project.id}
                onChange={() => setManualSelectedProjectId(project.id)}
              />
              <span className="window-list-name">
                {project.name}
                {activeLocalDocumentId === project.id && t(' (current)')}
              </span>
              <small>{projectMeta(project, t)}</small>
            </label>
          ))}
        </div>
      )}
    </ModalWindow>
  )
}
