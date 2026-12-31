import { useRef } from 'react'
import { useTranslate } from '../hooks/useTranslate'
import { ModalWindow } from './ModalWindow'
import './ProjectMemoModal.css'

export type ProjectMemoModalProps = {
  open: boolean
  onClose: () => void
  value: string
  onChange: (value: string) => void
}

export function ProjectMemoModal({ open, onClose, value, onChange }: ProjectMemoModalProps) {
  const t = useTranslate()
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)

  if (!open) {
    return null
  }

  return (
    <ModalWindow title={t('Project memo')} onClose={onClose} initialFocusRef={textareaRef}>
      <label className="field-stack">
        <span>{t('Notes')}</span>
        <textarea
          ref={textareaRef}
          className="project-memo-text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={t('Global project notes for this pattern…')}
        />
      </label>
    </ModalWindow>
  )
}
